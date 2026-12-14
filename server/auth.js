// NetScaler Inventory · © 2026 r33net.de · SPDX-License-Identifier: MIT
// Login: named users from config.json (role "read" or "admin", optionally limited to some appliances)
// and/or one admin password (NSI_PASSWORD or NSI_PASSWORD_FILE). Sessions live in memory.
import fs from 'node:fs';
import crypto from 'node:crypto';

const SESSION_HOURS = 8;
// scrypt cost: 32 MiB and roughly 50–100 ms per login on a small ARM server
const N = 32768, R = 8, P = 1, KEYLEN = 32, MAXMEM = 64 * 1024 * 1024;

export function loadPassword() {
  if (process.env.NSI_PASSWORD_FILE) {
    try { return fs.readFileSync(process.env.NSI_PASSWORD_FILE, 'utf8').replace(/\r?\n$/, ''); } catch (e) {
      // No file is fine when config.json has users; the server checks at start that some login exists
      if (e.code === 'ENOENT') return '';
      throw new Error(`cannot read NSI_PASSWORD_FILE: ${e.message}`);
    }
  }
  return process.env.NSI_PASSWORD || '';
}

/** Hash for config.json: scrypt$N$r$p$salt$hash (salt and hash base64). */
export function hashPassword(password, salt = crypto.randomBytes(16)) {
  const h = crypto.scryptSync(password, salt, KEYLEN, { N, r: R, p: P, maxmem: MAXMEM });
  return `scrypt$${N}$${R}$${P}$${salt.toString('base64')}$${h.toString('base64')}`;
}

export function parseHash(s) {
  const m = /^scrypt\$(\d+)\$(\d+)\$(\d+)\$([A-Za-z0-9+/]+=*)\$([A-Za-z0-9+/]+=*)$/.exec(s || '');
  if (!m) return null;
  const n = Number(m[1]), r = Number(m[2]), p = Number(m[3]);
  if (n < 16384 || n > 1048576 || (n & (n - 1)) !== 0 || r < 8 || r > 32 || p < 1 || p > 4) return null;
  const salt = Buffer.from(m[4], 'base64'), hash = Buffer.from(m[5], 'base64');
  if (salt.length < 16 || hash.length < 32) return null;
  return { n, r, p, salt, hash };
}

function verify(parsed, password) {
  const h = crypto.scryptSync(password, parsed.salt, parsed.hash.length, { N: parsed.n, r: parsed.r, p: parsed.p, maxmem: 256 * parsed.n * parsed.r + MAXMEM });
  return crypto.timingSafeEqual(h, parsed.hash);
}

export class Auth {
  /**
   * @param {{disabled?: boolean, registry?: object, users?: Array}} opts
   *   registry: users from config.json, NSI_PASSWORD and the admin area (see registry.js).
   *   users: plain list, only for small setups and tests without a registry.
   */
  constructor({ disabled = false, registry = null, users = [] } = {}) {
    this.disabled = disabled;
    this.registry = registry || { getUser: (n) => users.find((u) => u.name.toLowerCase() === String(n).toLowerCase()) || null };
    this.dummy = parseHash(hashPassword(crypto.randomBytes(12).toString('hex')));
    this.sessions = new Map();
    this.attempts = new Map();
  }

  /** Password check for a user name. Takes the same time for unknown names. Empty name = "admin". */
  verifyUser(name, password) {
    if (typeof password !== 'string' || !password || password.length > 1024) return null;
    const key = typeof name === 'string' && name.trim() ? name.trim() : 'admin';
    const u = this.registry.getUser(key);
    const ok = verify(u ? u.hash : this.dummy, password);
    return u && ok && !u.disabled ? u : null;
  }
  check(name, password) { return this.verifyUser(name, password); }

  /** At most 5 failed logins per address and 10 minutes. */
  limited(ip) {
    const now = Date.now(), a = (this.attempts.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000);
    this.attempts.set(ip, a);
    return a.length >= 5;
  }
  failedLogin(ip) { (this.attempts.get(ip) || this.attempts.set(ip, []).get(ip)).push(Date.now()); }

  create(user) {
    const token = crypto.randomBytes(32).toString('base64url');
    this.sessions.set(token, { user: user.name, created: Date.now(), expires: Date.now() + SESSION_HOURS * 3600 * 1000 });
    return token;
  }

  /**
   * Session of a token, or null. Role, appliances and "must change password" come from the user
   * on every request, so changes in the admin area apply at once. A changed password, role or
   * lock ends older sessions. With the login switched off everyone is an admin.
   */
  session(token) {
    if (this.disabled) return { user: 'anonymous', role: 'admin', appliances: null, mustChange: false, source: 'none' };
    const s = token && this.sessions.get(token);
    if (!s) return null;
    const u = this.registry.getUser(s.user);
    if (s.expires < Date.now() || !u || u.disabled || (u.changed && s.created < u.changed)) { this.sessions.delete(token); return null; }
    return { user: u.name, role: u.role, appliances: u.appliances || null, mustChange: !!u.mustChange, source: u.source || 'config' };
  }

  valid(token) { return !!this.session(token); }

  drop(token) { if (token) this.sessions.delete(token); }
}

/** May this session see the appliance? */
export function mayView(s, id) { return !!s && (!s.appliances || s.appliances.includes(id)); }

export function cookieToken(req) {
  const m = /(?:^|;\s*)nsi_session=([A-Za-z0-9_-]{20,})/.exec(req.headers.cookie || '');
  return m ? m[1] : '';
}

export function sessionCookie(token, secure, maxAge = SESSION_HOURS * 3600) {
  return `nsi_session=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure ? '; Secure' : ''}`;
}
