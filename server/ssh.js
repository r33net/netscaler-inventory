// NetScaler Inventory · © 2026 r33net.de · SPDX-License-Identifier: MIT
// Runs NetScaler CLI commands over SSH, one exec channel per command.
// The host key must match the fingerprint pinned in config.json (SHA256:… like ssh-keygen -lf).
import crypto from 'node:crypto';
import { Client } from 'ssh2';
import { secret, privateKey } from './config.js';

export const fingerprint = (key) => 'SHA256:' + crypto.createHash('sha256').update(key).digest('base64').replace(/=+$/, '');

function connect(appliance, timeoutMs) {
  const s = appliance.ssh;
  const pin = s.host_key.replace(/=+$/, '');
  return new Promise((resolve, reject) => {
    const conn = new Client();
    let seen = '';
    conn.on('ready', () => resolve(conn));
    conn.on('error', (e) => reject(new Error(seen && seen !== pin ? `SSH: host key ${seen} does not match the pinned ${pin}` : `SSH: ${e.message}`)));
    const opts = {
      host: appliance.host,
      port: s.port || 22,
      username: s.user,
      readyTimeout: timeoutMs,
      hostVerifier: (key) => { seen = fingerprint(key); return seen === pin; },
    };
    const key = privateKey(s);
    if (key) opts.privateKey = key;
    const pw = secret(s, `${appliance.id}.ssh`);
    if (pw) { if (opts.privateKey) opts.passphrase = pw; else opts.password = pw; }
    conn.connect(opts);
  });
}

function exec(conn, cmd, timeoutMs) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`no answer within ${timeoutMs / 1000} s`)), timeoutMs);
    conn.exec(cmd, (err, stream) => {
      if (err) { clearTimeout(timer); return reject(err); }
      let out = '';
      stream.on('data', (d) => { out += d; }).stderr.on('data', (d) => { out += d; });
      stream.on('close', (code) => { clearTimeout(timer); resolve({ output: out.replace(/\r/g, ''), code }); });
    });
  });
}

/** NetScaler CLI answers "ERROR: …" on failure and " Done" on success. */
export const failed = (output) => /^\s*ERROR:/m.test(output);

/**
 * Runs the commands in order and stops at the first error.
 * Returns { ok, log: [{ cmd, output, ok }] }.
 */
export async function runCommands(appliance, commands, { timeoutMs = 60000 } = {}) {
  const conn = await connect(appliance, 20000);
  const log = [];
  try {
    for (const cmd of commands) {
      let r;
      try { r = await exec(conn, cmd, timeoutMs); } catch (e) { log.push({ cmd, output: String(e.message), ok: false }); return { ok: false, log }; }
      const ok = !failed(r.output);
      log.push({ cmd, output: r.output.trim(), ok });
      if (!ok) return { ok: false, log };
    }
    return { ok: true, log };
  } finally {
    conn.end();
  }
}

/** Running configuration through the CLI (for appliances without NITRO access). */
export async function fetchViaSsh(appliance) {
  const conn = await connect(appliance, 20000);
  try {
    const r = await exec(conn, 'show ns runningconfig', 120000);
    if (failed(r.output)) throw new Error('SSH: ' + r.output.trim().split('\n')[0]);
    return r.output.replace(/\n\s*Done\s*$/, '\n');
  } finally {
    conn.end();
  }
}

/**
 * Fingerprint of the SSH host key, for pinning it in the admin area. Connects, reads the key and
 * stops before any login. The admin compares it with the appliance before saving.
 */
export function hostKeyFingerprint(host, port = 22, { timeoutMs = 10000 } = {}) {
  return new Promise((resolve, reject) => {
    const conn = new Client();
    let fp = '';
    const done = (fn) => { try { conn.end(); } catch { /* closed */ } fn(); };
    conn.on('error', (e) => done(() => (fp ? resolve(fp) : reject(new Error(`SSH: ${e.message}`)))));
    conn.on('ready', () => done(() => resolve(fp)));
    conn.connect({ host, port, username: 'nsi-hostkey-check', readyTimeout: timeoutMs, hostVerifier: (key) => { fp = fingerprint(key); return false; } });
  });
}
