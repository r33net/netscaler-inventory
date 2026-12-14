// NetScaler Inventory · © 2026 r33net.de · SPDX-License-Identifier: MIT
// Reads the appliance list (config.json) and the secrets it refers to.
import fs from 'node:fs';
import { parseHash } from './auth.js';

export const ID = /^[a-z0-9][a-z0-9-]{0,62}$/;

// Credentials entered in the admin area are stored encrypted; the vault is set at start (server.js).
let vault = null;
export function setVault(v) { vault = v; }
const dec = (blob) => { if (!vault) throw new Error('no key for stored credentials'); return vault.decrypt(blob); };

/** Secret from the admin area (encrypted), an environment variable or a file (Docker secrets). Never stored in config.json itself. */
export function secret(obj, what) {
  if (!obj) return '';
  if (obj.password_enc) return dec(obj.password_enc);
  if (obj.password_env) {
    const v = process.env[obj.password_env];
    if (v) return v;
  }
  if (obj.password_file) {
    try { return fs.readFileSync(obj.password_file, 'utf8').replace(/\r?\n$/, ''); } catch (e) { throw new Error(`${what}: cannot read ${obj.password_file}`); }
  }
  if (obj.password !== undefined) throw new Error(`${what}: put the password into an environment variable (password_env) or a file (password_file), not into config.json`);
  return '';
}

/** Private SSH key: pasted in the admin area (encrypted) or a file. */
export function privateKey(s) {
  if (s.key_enc) return dec(s.key_enc);
  if (s.key_file) return fs.readFileSync(s.key_file);
  return null;
}

/** CA for NITRO over HTTPS: pasted (PEM) or a file. */
export function caCert(n) {
  if (n.ca_pem) return n.ca_pem;
  if (n.ca_file) return fs.readFileSync(n.ca_file);
  return undefined;
}

/** Checks one appliance (from config.json or the admin area) and returns it in the form the server uses. */
export function normalizeAppliance(a, where = 'appliance') {
  if (!a || typeof a !== 'object') throw new Error(`${where}: must be an object`);
  if (!ID.test(a.id || '')) throw new Error(`${where}: "id" must be lower case letters, digits and "-"`);
  if (!a.host || typeof a.host !== 'string' || !/^[A-Za-z0-9.:_-]{1,253}$/.test(a.host)) throw new Error(`${where}: "host" is missing or not a host name / IP address`);
  const fetchVia = a.fetch || (a.nitro ? 'nitro' : a.ssh ? 'ssh' : '');
  if (fetchVia && !['nitro', 'ssh'].includes(fetchVia)) throw new Error(`${where}: "fetch" must be "nitro" or "ssh"`);
  if (fetchVia === 'nitro' && !a.nitro) throw new Error(`${where}: "fetch": "nitro" needs a "nitro" block`);
  if ((fetchVia === 'ssh' || a.execute) && !a.ssh) throw new Error(`${where}: ${a.execute ? '"execute"' : '"fetch": "ssh"'} needs an "ssh" block`);
  if (a.ssh && !/^SHA256:[A-Za-z0-9+/]{43}=?$/.test(a.ssh.host_key || '')) throw new Error(`${where}: "ssh.host_key" must be the host key fingerprint (SHA256:…), see README`);
  if (a.nitro && a.nitro.tls && !['verify', 'insecure'].includes(a.nitro.tls)) throw new Error(`${where}: "nitro.tls" must be "verify" or "insecure"`);
  const port = (p, d) => { const n = p === undefined || p === '' || p === null ? d : Number(p); if (!Number.isInteger(n) || n < 1 || n > 65535) throw new Error(`${where}: port must be 1–65535`); return n; };
  const every = Number(a.fetch_every_minutes || 0);
  if (!Number.isFinite(every) || every < 0 || every > 10080) throw new Error(`${where}: "fetch_every_minutes" must be 0 to 10080`);
  const http = a.nitro && a.nitro.protocol === 'http';
  return {
    id: a.id,
    name: String(a.name || a.id).slice(0, 80),
    host: a.host,
    fetch: fetchVia,
    nitro: a.nitro ? { user: a.nitro.user, password_env: a.nitro.password_env, password_file: a.nitro.password_file, password: a.nitro.password, password_enc: a.nitro.password_enc, tls: a.nitro.tls || 'verify', ca_file: a.nitro.ca_file, ca_pem: a.nitro.ca_pem, port: port(a.nitro.port, http ? 80 : 443), protocol: http ? 'http' : 'https' } : null,
    ssh: a.ssh ? { user: a.ssh.user, password_env: a.ssh.password_env, password_file: a.ssh.password_file, password: a.ssh.password, password_enc: a.ssh.password_enc, key_file: a.ssh.key_file, key_enc: a.ssh.key_enc, port: port(a.ssh.port, 22), host_key: a.ssh.host_key } : null,
    execute: a.execute === true,
    fetchEveryMinutes: every,
  };
}

export function loadConfig(file) {
  let raw = { appliances: [] };
  if (file && fs.existsSync(file)) {
    try { raw = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { throw new Error(`${file}: invalid JSON (${e.message})`); }
  }
  const list = Array.isArray(raw.appliances) ? raw.appliances : [];
  const seen = new Set();
  const appliances = list.map((a, i) => {
    const where = `appliances[${i}]`;
    if (a && (a.nitro && a.nitro.password_enc || a.ssh && (a.ssh.password_enc || a.ssh.key_enc))) throw new Error(`${where}: encrypted credentials only come from the admin area`);
    const n = normalizeAppliance(a, where);
    if (seen.has(n.id)) throw new Error(`${where}: id "${n.id}" is used twice`);
    seen.add(n.id);
    return n;
  });
  // Check secrets at start so a typo shows up in the log right away
  for (const a of appliances) {
    if (a.nitro) secret(a.nitro, `${a.id}.nitro`);
    if (a.ssh) secret(a.ssh, `${a.id}.ssh`);
    if (a.ssh && a.ssh.key_file && !fs.existsSync(a.ssh.key_file)) throw new Error(`${a.id}.ssh: key file ${a.ssh.key_file} not found`);
  }
  // Users: name, password_hash (from "node server/hash-password.js"), role read|admin, optionally appliances
  const userList = raw.users === undefined ? [] : raw.users;
  if (!Array.isArray(userList)) throw new Error('"users" must be a list');
  const names = new Set();
  const users = userList.map((u, i) => {
    const where = `users[${i}]`;
    if (!u || typeof u !== 'object') throw new Error(`${where}: must be an object`);
    if (!/^[A-Za-z0-9][A-Za-z0-9._@-]{0,63}$/.test(u.name || '')) throw new Error(`${where}: "name" must be letters, digits and . _ @ - (up to 64)`);
    const key = u.name.toLowerCase();
    if (names.has(key)) throw new Error(`${where}: name "${u.name}" is used twice`);
    names.add(key);
    if (u.password !== undefined) throw new Error(`${where}: no plain passwords in config.json – put the output of "node server/hash-password.js" into "password_hash"`);
    const hash = parseHash(u.password_hash);
    if (!hash) throw new Error(`${where}: "password_hash" is missing or not a scrypt hash from "node server/hash-password.js"`);
    if (!['read', 'admin'].includes(u.role)) throw new Error(`${where}: "role" must be "read" or "admin"`);
    let only = null;
    if (u.appliances !== undefined) {
      if (!Array.isArray(u.appliances) || !u.appliances.length) throw new Error(`${where}: "appliances" must be a list of appliance ids (leave it out for all)`);
      for (const id of u.appliances) if (!seen.has(id)) throw new Error(`${where}: unknown appliance "${id}"`);
      only = u.appliances.slice();
    }
    return { name: u.name, hash, role: u.role, appliances: only };
  });
  const keep = Number(raw.keep_snapshots || 200);
  return { appliances, users, keepSnapshots: Number.isFinite(keep) && keep > 0 ? Math.floor(keep) : 200 };
}

/** What the browser may see about an appliance: no users, no secrets. */
export function publicView(a, role = 'admin') {
  const admin = role === 'admin';
  return { id: a.id, name: a.name, host: a.host, canFetch: admin && !!a.fetch, canExecute: admin && a.execute, fetchVia: a.fetch || null, fetchEveryMinutes: a.fetchEveryMinutes };
}
