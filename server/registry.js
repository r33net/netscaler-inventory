// NetScaler Inventory · © 2026 r33net.de · SPDX-License-Identifier: MIT
// Users and appliances from three sources:
//   config  – config.json (read-only in the admin area)
//   env     – the admin password from NSI_PASSWORD / NSI_PASSWORD_FILE (user "admin")
//   ui      – created in the admin area, stored in /data/users.json and /data/appliances.json
// On the very first start without any user the server creates admin / r33net, which must be
// changed at the first login before anything else works.
import fs from 'node:fs';
import path from 'node:path';
import { hashPassword, parseHash } from './auth.js';
import { normalizeAppliance, secret } from './config.js';

export const DEFAULT_USER = 'admin';
export const DEFAULT_PASSWORD = 'r33net';
export const USER_NAME = /^[A-Za-z0-9][A-Za-z0-9._@-]{0,63}$/;

const err = (status, message) => Object.assign(new Error(message), { status });

export function checkNewPassword(pw) {
  if (typeof pw !== 'string' || pw.length < 12) throw err(400, 'the password needs at least 12 characters');
  if (pw.length > 1024) throw err(400, 'the password is too long');
}

function writeJson(file, data) {
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', { mode: 0o600 });
  fs.renameSync(tmp, file);
}
function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return fallback; throw new Error(`${file}: ${e.message}`); }
}

export class Registry {
  constructor({ cfg, dataDir, vault, envPassword = '', allowDefault = true, log = () => {} }) {
    this.cfg = cfg; this.vault = vault; this.log = log;
    this.usersFile = path.join(dataDir, 'users.json');
    this.applFile = path.join(dataDir, 'appliances.json');
    fs.mkdirSync(dataDir, { recursive: true, mode: 0o700 });

    // Appliances: config.json first, then the admin area
    const uiAppl = readJson(this.applFile, { appliances: [] }).appliances || [];
    this.uiAppliances = uiAppl.map((a, i) => normalizeAppliance(a, `appliances.json[${i}]`));
    for (const a of this.uiAppliances) if (cfg.appliances.some((c) => c.id === a.id)) throw new Error(`appliance "${a.id}" exists in config.json and in the admin area`);
    // A wrong key shows up only when fetching; say it at start already
    for (const a of this.uiAppliances) {
      const blob = (a.nitro && a.nitro.password_enc) || (a.ssh && (a.ssh.password_enc || a.ssh.key_enc));
      if (!blob) continue;
      try { vault.decrypt(blob); } catch { log(`WARNING: the stored credentials of "${a.id}" cannot be decrypted – was the key (NSI_KEY_FILE or /data/secret.key) changed? Enter them again in the administration.`); }
    }

    // Users
    const ui = readJson(this.usersFile, { users: [] }).users || [];
    this.uiUsers = ui.map((u, i) => {
      const hash = parseHash(u.password_hash);
      if (!USER_NAME.test(u.name || '') || !hash || !['read', 'admin'].includes(u.role)) throw new Error(`users.json[${i}]: damaged entry`);
      return { name: u.name, password_hash: u.password_hash, hash, role: u.role, appliances: Array.isArray(u.appliances) ? u.appliances : null, disabled: !!u.disabled, mustChange: !!u.mustChange, changed: Number(u.changed || 0) };
    });
    this.envAdmin = null;
    const taken = new Set(cfg.users.map((u) => u.name.toLowerCase()));
    for (const u of this.uiUsers) {
      if (taken.has(u.name.toLowerCase())) throw new Error(`user "${u.name}" exists in config.json and in the admin area`);
      taken.add(u.name.toLowerCase());
    }
    if (envPassword && !taken.has(DEFAULT_USER)) this.envAdmin = { name: DEFAULT_USER, hash: parseHash(hashPassword(envPassword)), role: 'admin', appliances: null, source: 'env', changed: 0 };
    if (allowDefault && !cfg.users.length && !this.uiUsers.length && !this.envAdmin) {
      this.uiUsers.push({ name: DEFAULT_USER, password_hash: hashPassword(DEFAULT_PASSWORD), role: 'admin', appliances: null, disabled: false, mustChange: true, changed: Date.now() });
      this.uiUsers[0].hash = parseHash(this.uiUsers[0].password_hash);
      this.saveUsers();
      log(`first start: created user "${DEFAULT_USER}" with the default password – it has to be changed at the first login`);
    }
    if (this.uiUsers.some((u) => u.mustChange && u.name === DEFAULT_USER)) log(`WARNING: user "${DEFAULT_USER}" still has the default password`);
  }

  /* ---------- users ---------- */
  allUsers() {
    return [
      ...this.cfg.users.map((u) => ({ ...u, source: 'config', disabled: false, mustChange: false, changed: 0 })),
      ...(this.envAdmin ? [this.envAdmin] : []),
      ...this.uiUsers.map((u) => ({ ...u, source: 'ui' })),
    ];
  }
  getUser(name) {
    const key = String(name || '').toLowerCase();
    return this.allUsers().find((u) => u.name.toLowerCase() === key) || null;
  }
  publicUsers() {
    return this.allUsers().map((u) => ({ name: u.name, role: u.role, appliances: u.appliances, source: u.source, disabled: !!u.disabled, mustChange: !!u.mustChange }));
  }
  saveUsers() {
    writeJson(this.usersFile, { users: this.uiUsers.map(({ name, password_hash, role, appliances, disabled, mustChange, changed }) => ({ name, password_hash, role, appliances, disabled, mustChange, changed })) });
  }
  uiUser(name) {
    const u = this.uiUsers.find((x) => x.name.toLowerCase() === String(name).toLowerCase());
    if (!u) {
      const other = this.getUser(name);
      throw err(other ? 409 : 404, other ? `user "${other.name}" comes from ${other.source === 'env' ? 'NSI_PASSWORD' : 'config.json'} and is changed there` : 'unknown user');
    }
    return u;
  }
  activeAdmins(except) {
    return this.allUsers().filter((u) => u.role === 'admin' && !u.disabled && u.name.toLowerCase() !== String(except || '').toLowerCase()).length;
  }
  checkApplList(list) {
    if (list === null || list === undefined) return null;
    if (!Array.isArray(list) || !list.length) throw err(400, 'appliances: a list of ids, or none for all');
    for (const id of list) if (!this.getAppliance(id)) throw err(400, `unknown appliance "${id}"`);
    return [...new Set(list)];
  }
  addUser({ name, password, role, appliances }) {
    if (!USER_NAME.test(name || '')) throw err(400, 'name: letters, digits and . _ @ - (up to 64)');
    if (this.getUser(name)) throw err(409, 'this user exists already');
    if (!['read', 'admin'].includes(role)) throw err(400, 'role must be read or admin');
    checkNewPassword(password);
    const u = { name, password_hash: hashPassword(password), role, appliances: this.checkApplList(appliances), disabled: false, mustChange: true, changed: Date.now() };
    u.hash = parseHash(u.password_hash);
    this.uiUsers.push(u); this.saveUsers();
    return u;
  }
  updateUser(name, { role, appliances, disabled, password }) {
    const u = this.uiUser(name);
    const demote = (role !== undefined && role !== 'admin') || disabled === true;
    if (u.role === 'admin' && demote && !this.activeAdmins(u.name)) throw err(409, 'at least one admin has to stay');
    if (role !== undefined) { if (!['read', 'admin'].includes(role)) throw err(400, 'role must be read or admin'); u.role = role; }
    if (appliances !== undefined) u.appliances = this.checkApplList(appliances);
    if (disabled !== undefined) u.disabled = !!disabled;
    if (password !== undefined && password !== '') { checkNewPassword(password); u.password_hash = hashPassword(password); u.hash = parseHash(u.password_hash); u.mustChange = true; }
    u.changed = Date.now(); // ends the user's sessions
    this.saveUsers();
    return u;
  }
  deleteUser(name) {
    const u = this.uiUser(name);
    if (u.role === 'admin' && !u.disabled && !this.activeAdmins(u.name)) throw err(409, 'at least one admin has to stay');
    this.uiUsers = this.uiUsers.filter((x) => x !== u); this.saveUsers();
  }
  setOwnPassword(name, password) {
    const u = this.uiUser(name);
    checkNewPassword(password);
    u.password_hash = hashPassword(password); u.hash = parseHash(u.password_hash); u.mustChange = false; u.changed = Date.now();
    this.saveUsers();
    return u;
  }

  /* ---------- appliances ---------- */
  appliances() {
    return [...this.cfg.appliances.map((a) => ({ ...a, source: 'config' })), ...this.uiAppliances.map((a) => ({ ...a, source: 'ui' }))];
  }
  getAppliance(id) { return this.appliances().find((a) => a.id === id) || null; }

  /** View for the admin area: everything except credentials, which show only as set / not set. */
  adminAppliance(a) {
    return {
      id: a.id, name: a.name, host: a.host, fetch: a.fetch || '', fetch_every_minutes: a.fetchEveryMinutes, execute: a.execute, source: a.source,
      nitro: a.nitro ? { user: a.nitro.user || '', port: a.nitro.port, protocol: a.nitro.protocol, tls: a.nitro.tls, ca: !!(a.nitro.ca_pem || a.nitro.ca_file), password: !!(a.nitro.password_enc || a.nitro.password_env || a.nitro.password_file) } : null,
      ssh: a.ssh ? { user: a.ssh.user || '', port: a.ssh.port, host_key: a.ssh.host_key, password: !!(a.ssh.password_enc || a.ssh.password_env || a.ssh.password_file), key: !!(a.ssh.key_enc || a.ssh.key_file) } : null,
    };
  }

  /**
   * Turns input from the admin area into an appliance. Empty password / key fields keep what is
   * stored; "clear_password" / "clear_key" remove it. Plain values are encrypted right away.
   *
   * A stored credential is only reused for the same target: same host and, for NITRO, the same
   * protocol, port and user; for SSH the same port, user and host key. Otherwise someone with an
   * admin session could point a stored password at a host of their own (e.g. "Test connection").
   */
  draftAppliance(input, existing = null) {
    const i = input || {};
    const old = existing || {};
    const enc = (v) => this.vault.encrypt(v);
    const pick = (v) => (typeof v === 'string' ? v.trim() : '');
    const host = pick(i.host);
    const portOf = (p, d) => (p === undefined || p === '' || p === null ? d : Number(p));
    let nitro = null, ssh = null;
    if (i.nitro && (i.fetch === 'nitro' || pick(i.nitro.user))) {
      const o = old.nitro || {};
      const protocol = i.nitro.protocol === 'http' ? 'http' : 'https';
      const sameTarget = !!old.nitro && old.host === host && o.protocol === protocol && o.user === pick(i.nitro.user) && o.port === portOf(i.nitro.port, protocol === 'http' ? 80 : 443);
      if (!i.nitro.password && !i.nitro.clear_password && o.password_enc && !sameTarget) throw err(400, 'NITRO: host, protocol, port or user changed – enter the password again');
      nitro = { user: pick(i.nitro.user), protocol, port: i.nitro.port || undefined, tls: i.nitro.tls === 'insecure' ? 'insecure' : 'verify',
        password_enc: i.nitro.clear_password ? undefined : (i.nitro.password ? enc(i.nitro.password) : o.password_enc),
        ca_pem: i.nitro.clear_ca ? undefined : (pick(i.nitro.ca_pem) || o.ca_pem) };
      if (nitro.ca_pem && !/^-----BEGIN CERTIFICATE-----[\s\S]+-----END CERTIFICATE-----\s*$/.test(nitro.ca_pem)) throw err(400, 'CA: paste the certificate in PEM format (-----BEGIN CERTIFICATE-----)');
      if (!nitro.user) throw err(400, 'NITRO: user is missing');
    }
    if (i.execute && !(i.ssh && pick(i.ssh.user))) throw err(400, 'running changes needs an SSH login (user and password or key)');
    if (i.ssh && (i.fetch === 'ssh' || i.execute || pick(i.ssh.user))) {
      const o = old.ssh || {};
      const key = pick(i.ssh.private_key);
      const sameTarget = !!old.ssh && old.host === host && o.user === pick(i.ssh.user) && o.port === portOf(i.ssh.port, 22) && o.host_key === pick(i.ssh.host_key);
      const reuses = (!i.ssh.password && !i.ssh.clear_password && o.password_enc) || (!key && !i.ssh.clear_key && o.key_enc);
      if (reuses && !sameTarget) throw err(400, 'SSH: host, port, user or host key changed – enter the password or key again');
      if (key && !/^-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]+-----END [A-Z ]*PRIVATE KEY-----$/.test(key)) throw err(400, 'SSH: paste the private key in OpenSSH or PEM format');
      ssh = { user: pick(i.ssh.user), port: i.ssh.port || undefined, host_key: pick(i.ssh.host_key),
        password_enc: i.ssh.clear_password ? undefined : (i.ssh.password ? enc(i.ssh.password) : o.password_enc),
        key_enc: i.ssh.clear_key ? undefined : (key ? enc(key + '\n') : o.key_enc) };
      if (!ssh.user) throw err(400, 'SSH: user is missing');
      if (!ssh.password_enc && !ssh.key_enc) throw err(400, 'SSH: password or private key is missing');
    }
    try {
      return normalizeAppliance({ id: pick(i.id), name: pick(i.name), host, fetch: i.fetch || '', fetch_every_minutes: i.fetch_every_minutes, execute: !!i.execute, nitro, ssh }, 'appliance');
    } catch (e) { throw err(400, e.message.replace(/^appliance: /, '')); }
  }

  saveAppliances() {
    const strip = (a) => JSON.parse(JSON.stringify({ id: a.id, name: a.name, host: a.host, fetch: a.fetch, fetch_every_minutes: a.fetchEveryMinutes, execute: a.execute,
      nitro: a.nitro && { user: a.nitro.user, protocol: a.nitro.protocol, port: a.nitro.port, tls: a.nitro.tls, password_enc: a.nitro.password_enc, ca_pem: a.nitro.ca_pem },
      ssh: a.ssh && { user: a.ssh.user, port: a.ssh.port, host_key: a.ssh.host_key, password_enc: a.ssh.password_enc, key_enc: a.ssh.key_enc } }));
    writeJson(this.applFile, { appliances: this.uiAppliances.map(strip) });
  }

  upsertAppliance(input, create) {
    const id = input && input.id;
    const cfgOne = this.cfg.appliances.find((a) => a.id === id);
    if (cfgOne) throw err(409, `appliance "${id}" comes from config.json and is changed there`);
    const idx = this.uiAppliances.findIndex((a) => a.id === id);
    if (create && idx >= 0) throw err(409, 'an appliance with this id exists already');
    if (!create && idx < 0) throw err(404, 'unknown appliance');
    const a = this.draftAppliance(input, idx >= 0 ? this.uiAppliances[idx] : null);
    if (a.nitro) secret(a.nitro, a.id); // decrypts once: fails early on a broken key
    if (idx >= 0) this.uiAppliances[idx] = a; else this.uiAppliances.push(a);
    this.saveAppliances();
    return a;
  }

  deleteAppliance(id) {
    if (this.cfg.appliances.some((a) => a.id === id)) throw err(409, `appliance "${id}" comes from config.json and is removed there`);
    const before = this.uiAppliances.length;
    this.uiAppliances = this.uiAppliances.filter((a) => a.id !== id);
    if (before === this.uiAppliances.length) throw err(404, 'unknown appliance');
    for (const u of this.uiUsers) if (u.appliances) { u.appliances = u.appliances.filter((x) => x !== id); if (!u.appliances.length) { u.appliances = null; u.disabled = true; } }
    this.saveAppliances(); this.saveUsers();
  }
}
