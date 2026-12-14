// NetScaler Inventory · © 2026 r33net.de · SPDX-License-Identifier: MIT
// Small HTTP server: serves the web page and a JSON API to fetch configurations from
// NetScaler appliances (NITRO or SSH), keep them as snapshots and run planned changes over SSH.
//
// NSI_MODE  browser – only the page, like the website: no login, no appliances, no connections
//           read    – (default) appliances, fetching, snapshots, users and roles
//           write   – also running changes over SSH (appliance with "execute": true, admin role)
// NSI_CONFIG_LOCKED=true – admin area shows users and appliances but does not change them
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadConfig, setVault } from './config.js';
import { Store, hash, localTime } from './store.js';
import { fetchRunningConfig } from './nitro.js';
import { runCommands, fetchViaSsh, hostKeyFingerprint } from './ssh.js';
import { Auth, loadPassword, cookieToken, sessionCookie, mayView } from './auth.js';
import { Registry } from './registry.js';
import { Vault } from './vault.js';
import { redact, hasRedacted } from './redact.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(fs.readFileSync(path.join(here, '..', 'package.json'), 'utf8'));
export const VERSION = pkg.version;

// Commands that may be run on an appliance: only configuration verbs, one per line.
const VERBS = /^(add|rm|set|unset|bind|unbind|link|unlink|enable|disable|update|save ns config$)\b/i;
export function checkCommands(list) {
  if (!Array.isArray(list) || !list.length) return 'no commands';
  if (list.length > 1000) return 'more than 1000 commands';
  for (const c of list) {
    if (typeof c !== 'string' || !c.trim()) return 'empty command';
    if (/[\r\n\0]/.test(c)) return 'line break inside a command';
    if (c.length > 4000) return 'command longer than 4000 characters';
    if (!VERBS.test(c.trim())) return `not allowed: "${c.trim().split(/\s+/).slice(0, 2).join(' ')}" (only add, rm, set, unset, bind, unbind, link, unlink, enable, disable, update, save ns config)`;
    if (/^\s*(shell|batch)\b/i.test(c) || /\bsystem (user|cmdPolicy|group)\b/i.test(c)) return `not allowed: "${c.trim().slice(0, 40)}"`;
  }
  return '';
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json' };
const SECURITY_HEADERS = {
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

const flag = (v, name) => {
  if (v === undefined || v === '') return false;
  if (/^(1|true|yes|on)$/i.test(v)) return true;
  if (/^(0|false|no|off)$/i.test(v)) return false;
  throw new Error(`${name} must be true or false`);
};
const httpError = (status, message, extra) => Object.assign(new Error(message), { status, extra });

export function createServer(opts = {}) {
  const env = { ...process.env, ...(opts.env || {}) };
  const mode = (env.NSI_MODE || 'read').toLowerCase();
  if (!['browser', 'read', 'write'].includes(mode)) throw new Error('NSI_MODE must be browser, read or write');
  const locked = flag(env.NSI_CONFIG_LOCKED, 'NSI_CONFIG_LOCKED');
  const webDir = opts.webDir || path.join(here, '..', 'web');
  const log = opts.log || ((...a) => console.log(localTime(), ...a));
  const secureCookie = flag(env.NSI_SECURE_COOKIE, 'NSI_SECURE_COOKIE');
  const trustProxy = flag(env.NSI_TRUST_PROXY, 'NSI_TRUST_PROXY');
  const browserOnly = mode === 'browser';
  const authOff = browserOnly || env.NSI_AUTH === 'none';

  let cfg = { appliances: [], users: [], keepSnapshots: 200 };
  let store = null, registry = null, auth = new Auth({ disabled: true });
  if (browserOnly && fs.existsSync(env.NSI_CONFIG || '/config/config.json')) log('NSI_MODE=browser: config.json is ignored, no appliances and no login');
  if (!browserOnly) {
    cfg = opts.config || loadConfig(env.NSI_CONFIG || '/config/config.json');
    const dataDir = env.NSI_DATA || '/data';
    store = opts.store || new Store(dataDir, cfg.keepSnapshots);
    const vault = opts.vault || Vault.load(env, dataDir);
    setVault(vault);
    const password = opts.password !== undefined ? opts.password : loadPassword();
    if (password && password.length < 12) throw new Error('NSI_PASSWORD must have at least 12 characters');
    registry = new Registry({ cfg, dataDir, vault, envPassword: password, allowDefault: !authOff, log });
    auth = new Auth({ disabled: authOff, registry });
  }
  const fetcher = opts.fetcher || { nitro: fetchRunningConfig, ssh: fetchViaSsh };
  const runner = opts.runner || runCommands;
  const hostKey = opts.hostKey || hostKeyFingerprint;
  const busy = new Set(); // one fetch or execution per appliance at a time
  const appliances = () => (registry ? registry.appliances() : []);
  const getAppliance = (id) => (registry ? registry.getAppliance(id) : null);

  // Behind one reverse proxy: the proxy appends the address it saw as the last entry of X-Forwarded-For.
  // Earlier entries come from the client and can be forged, so only the last one counts.
  const clientIp = (req) => (trustProxy && String(req.headers['x-forwarded-for'] || '').split(',').pop().trim()) || req.socket.remoteAddress || '';

  function send(res, status, body, headers = {}) {
    const isJson = typeof body !== 'string' && !Buffer.isBuffer(body);
    const data = isJson ? JSON.stringify(body) : body;
    res.writeHead(status, { ...SECURITY_HEADERS, ...(secureCookie ? { 'Strict-Transport-Security': 'max-age=31536000' } : {}), 'Cache-Control': 'no-store', ...(isJson ? { 'Content-Type': 'application/json; charset=utf-8' } : {}), ...headers });
    res.end(data);
  }

  function readJson(req, limit = 2 * 1024 * 1024) {
    return new Promise((resolve, reject) => {
      if (!/^application\/json\b/i.test(req.headers['content-type'] || '')) return reject(httpError(415, 'Content-Type must be application/json'));
      let size = 0; const chunks = [];
      req.on('data', (c) => { size += c.length; if (size > limit) { reject(httpError(413, 'request too large')); req.destroy(); } else chunks.push(c); });
      req.on('end', () => { try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}); } catch { reject(httpError(400, 'invalid JSON')); } });
      req.on('error', reject);
    });
  }

  async function getConfig(a) {
    if (a.fetch === 'nitro') return { text: await fetcher.nitro(a), source: 'nitro' };
    if (a.fetch === 'ssh') return { text: await fetcher.ssh(a), source: 'ssh' };
    throw httpError(400, 'no way to fetch the configuration (neither "nitro" nor "ssh" configured)');
  }

  async function fetchAndStore(a, who) {
    const { text, source } = await getConfig(a);
    const entry = store.save(a.id, text, source);
    log(`fetch ${a.id} by ${who}: ${entry.unchanged ? 'unchanged' : 'new snapshot ' + entry.id} (${entry.lines} lines)`);
    return { entry, text };
  }

  /** What the browser may see about an appliance: no users, no secrets. */
  function publicView(a, role) {
    const admin = role === 'admin';
    return { id: a.id, name: a.name, host: a.host, canFetch: admin && !!a.fetch, canExecute: admin && a.execute && mode === 'write', executeConfigured: a.execute, fetchVia: a.fetch || null, fetchEveryMinutes: a.fetchEveryMinutes };
  }

  async function staticFile(req, res, pathname) {
    let rel = decodeURIComponent(pathname).replace(/^\/+/, '') || 'index.html';
    if (rel.endsWith('/')) rel += 'index.html';
    const file = path.resolve(webDir, rel);
    if (!file.startsWith(path.resolve(webDir) + path.sep)) return send(res, 404, 'not found', { 'Content-Type': 'text/plain' });
    let data;
    try { data = await fs.promises.readFile(file); } catch { return send(res, 404, 'not found', { 'Content-Type': 'text/plain' }); }
    send(res, 200, data, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': rel === 'index.html' ? 'no-cache' : 'public, max-age=300' });
  }

  /* ---------- admin area ---------- */
  function requireConfirm(sess, body) {
    // Changes in the admin area need the admin's own password once more
    if (authOff) return;
    if (!auth.verifyUser(sess.user, body && body.confirm)) throw httpError(403, 'confirm with your own password');
  }

  async function adminApi(req, res, p, sess, ip) {
    const who = `${sess.user}@${ip}`;
    const audit = (rec) => store.audit({ user: sess.user, ip, ...rec });
    if (p === '/api/admin/users' && req.method === 'GET') return send(res, 200, { locked, users: registry.publicUsers() });
    if (p === '/api/admin/appliances' && req.method === 'GET') return send(res, 200, { locked, mode, keySource: registry.vault.source, appliances: appliances().map((a) => registry.adminAppliance(a)) });
    if (req.method !== 'POST') return send(res, 405, { error: 'method not allowed' });
    const body = await readJson(req, 256 * 1024);

    if (p === '/api/admin/hostkey') {
      const host = String(body.host || '').trim(), port = Number(body.port || 22);
      if (!/^[A-Za-z0-9.:_-]{1,253}$/.test(host) || !Number.isInteger(port) || port < 1 || port > 65535) throw httpError(400, 'host or port is not valid');
      const fp = await hostKey(host, port);
      log(`host key of ${host}:${port} read by ${who}: ${fp}`);
      return send(res, 200, { fingerprint: fp });
    }
    if (p === '/api/admin/appliances/test') {
      // The test sends credentials to a host: same confirmation as saving
      requireConfirm(sess, body);
      const existing = body.appliance && getAppliance(body.appliance.id);
      const a = registry.draftAppliance({ ...body.appliance, id: (body.appliance && body.appliance.id) || 'test' }, existing && existing.source === 'ui' ? existing : null);
      if (!a.fetch) throw httpError(400, 'choose NITRO or SSH for fetching first');
      try {
        const { text } = await getConfig(a);
        log(`connection test ${a.host} (${a.fetch}) by ${who}: ok`);
        return send(res, 200, { ok: true, lines: text.split('\n').filter((l) => l.trim() && !/^\s*#/.test(l)).length });
      } catch (e) {
        log(`connection test ${a.host} (${a.fetch}) by ${who}: ${e.message}`);
        return send(res, 200, { ok: false, error: e.message });
      }
    }

    if (locked) throw httpError(403, 'the admin area is locked (NSI_CONFIG_LOCKED=true): change users and appliances in config.json');
    requireConfirm(sess, body);
    let m;
    if (p === '/api/admin/users') {
      const u = registry.addUser(body.user || {});
      audit({ action: 'user-add', name: u.name, role: u.role, appliances: u.appliances });
      log(`user ${u.name} (${u.role}) added by ${who}`);
      return send(res, 200, { users: registry.publicUsers() });
    }
    if ((m = /^\/api\/admin\/users\/([^/]+)\/delete$/.exec(p))) {
      const name = decodeURIComponent(m[1]);
      if (name.toLowerCase() === sess.user.toLowerCase()) throw httpError(409, 'you cannot delete yourself');
      registry.deleteUser(name);
      audit({ action: 'user-delete', name });
      log(`user ${name} deleted by ${who}`);
      return send(res, 200, { users: registry.publicUsers() });
    }
    if ((m = /^\/api\/admin\/users\/([^/]+)$/.exec(p))) {
      const name = decodeURIComponent(m[1]);
      const ch = body.user || {};
      if (name.toLowerCase() === sess.user.toLowerCase() && (ch.disabled || (ch.role && ch.role !== 'admin'))) throw httpError(409, 'you cannot lock yourself out or take away your own admin role');
      const u = registry.updateUser(name, { role: ch.role, appliances: ch.appliances, disabled: ch.disabled, password: ch.password });
      audit({ action: 'user-change', name: u.name, role: u.role, appliances: u.appliances, disabled: u.disabled, passwordReset: !!ch.password });
      log(`user ${u.name} changed by ${who}`);
      return send(res, 200, { users: registry.publicUsers() });
    }
    if (p === '/api/admin/appliances') {
      const a = registry.upsertAppliance(body.appliance || {}, !!body.create);
      audit({ action: body.create ? 'appliance-add' : 'appliance-change', appliance: a.id, host: a.host, fetch: a.fetch, execute: a.execute });
      log(`appliance ${a.id} ${body.create ? 'added' : 'changed'} by ${who}`);
      schedule();
      return send(res, 200, { appliances: appliances().map((x) => registry.adminAppliance(x)) });
    }
    if ((m = /^\/api\/admin\/appliances\/([a-z0-9-]+)\/delete$/.exec(p))) {
      registry.deleteAppliance(m[1]);
      audit({ action: 'appliance-delete', appliance: m[1] });
      log(`appliance ${m[1]} deleted by ${who} (stored snapshots stay in /data)`);
      schedule();
      return send(res, 200, { appliances: appliances().map((x) => registry.adminAppliance(x)) });
    }
    return send(res, 404, { error: 'not found' });
  }

  async function api(req, res, url) {
    const p = url.pathname;
    const token = cookieToken(req);
    const ip = clientIp(req);
    if (req.method === 'POST' && req.headers['x-nsi'] !== '1') return send(res, 403, { error: 'missing header X-NSI' });

    if (p === '/api/info' && req.method === 'GET') {
      const s = auth.session(token);
      return send(res, 200, { version: VERSION, mode, locked, authRequired: !authOff, authenticated: !!s, user: s && !browserOnly ? { name: s.user, role: s.role, mustChange: s.mustChange, source: s.source } : null });
    }
    if (browserOnly) return send(res, 404, { error: 'NSI_MODE=browser: the server only serves the page' });
    if (p === '/api/login' && req.method === 'POST') {
      if (authOff) return send(res, 200, { ok: true });
      if (auth.limited(ip)) return send(res, 429, { error: 'too many attempts, try again in 10 minutes' });
      const body = await readJson(req, 4096);
      const user = auth.check(body.user, body.password);
      if (!user) { auth.failedLogin(ip); log(`login failed from ${ip}`); return send(res, 401, { error: 'wrong user or password' }); }
      const t = auth.create(user);
      log(`login ${user.name} (${user.role}) from ${ip}${user.mustChange ? ' – has to change the password' : ''}`);
      return send(res, 200, { ok: true, mustChange: !!user.mustChange }, { 'Set-Cookie': sessionCookie(t, secureCookie) });
    }
    if (p === '/api/logout' && req.method === 'POST') {
      auth.drop(token);
      return send(res, 200, { ok: true }, { 'Set-Cookie': sessionCookie('x'.repeat(20), secureCookie, 0) });
    }
    const sess = auth.session(token);
    if (!sess) return send(res, 401, { error: 'login required' });
    const who = `${sess.user}@${ip}`;
    const admin = sess.role === 'admin';

    if (p === '/api/me/password' && req.method === 'POST') {
      if (auth.limited(ip)) return send(res, 429, { error: 'too many attempts, try again in 10 minutes' });
      const body = await readJson(req, 4096);
      if (sess.source !== 'ui') return send(res, 409, { error: sess.source === 'env' ? 'this login comes from NSI_PASSWORD and is changed there' : 'this user comes from config.json and is changed there' });
      if (!auth.verifyUser(sess.user, body.current)) { auth.failedLogin(ip); return send(res, 403, { error: 'current password is wrong' }); }
      const u = registry.setOwnPassword(sess.user, body.password);
      auth.drop(token);
      const t = auth.create(u);
      store.audit({ user: sess.user, ip, action: 'password-change' });
      log(`password changed by ${who}`);
      return send(res, 200, { ok: true }, { 'Set-Cookie': sessionCookie(t, secureCookie) });
    }
    // With the default password, or after a reset by an admin, nothing else works until it is changed
    if (sess.mustChange) return send(res, 403, { error: 'change your password first', mustChange: true });

    if (p.startsWith('/api/admin/')) {
      if (!admin) return send(res, 403, { error: 'the admin area needs the admin role' });
      return adminApi(req, res, p, sess, ip);
    }

    if (p === '/api/appliances' && req.method === 'GET') {
      return send(res, 200, { mode, appliances: appliances().filter((a) => mayView(sess, a.id)).map((a) => ({ ...publicView(a, sess.role), latest: store.latest(a.id) })) });
    }
    const m = /^\/api\/appliances\/([a-z0-9-]+)(\/[a-z]+)?(?:\/([0-9TZ-]+))?$/.exec(p);
    const a = m && getAppliance(m[1]);
    // Appliances a user may not see do not exist for them
    if (!a || !mayView(sess, a.id)) return send(res, 404, { error: 'unknown appliance' });
    const action = m[2] || '';

    if (action === '/snapshots' && req.method === 'GET' && !m[3]) return send(res, 200, { snapshots: store.index(a.id).slice().reverse() });
    if (action === '/snapshots' && req.method === 'GET' && m[3]) {
      const s = store.read(a.id, m[3]);
      return s ? send(res, 200, { snapshot: s.entry, text: redact(s.text) }) : send(res, 404, { error: 'unknown snapshot' });
    }
    if ((action === '/fetch' || action === '/execute') && req.method === 'POST' && !admin) {
      return send(res, 403, { error: 'read-only user: fetching and running changes need the admin role' });
    }
    if (action === '/fetch' && req.method === 'POST') {
      if (busy.has(a.id)) return send(res, 409, { error: 'another fetch or execution is running for this appliance' });
      busy.add(a.id);
      try {
        const { entry, text } = await fetchAndStore(a, who);
        return send(res, 200, { snapshot: entry, text: redact(text) });
      } finally { busy.delete(a.id); }
    }
    if (action === '/execute' && req.method === 'POST') {
      if (mode !== 'write') return send(res, 403, { error: 'the server runs in NSI_MODE=read: running changes needs NSI_MODE=write' });
      if (!a.execute) return send(res, 403, { error: 'execution is switched off for this appliance' });
      const body = await readJson(req);
      const bad = checkCommands(body.commands);
      if (bad) return send(res, 400, { error: bad });
      if (body.commands.some(hasRedacted)) return send(res, 400, { error: 'a command contains a blanked secret (••••••) – write that command by hand on the appliance' });
      if (body.confirm !== a.id) return send(res, 400, { error: 'confirmation does not match the appliance id' });
      if (!/^[0-9a-f]{64}$/.test(body.baseHash || '')) return send(res, 400, { error: 'baseHash missing: load the configuration from this appliance first' });
      if (busy.has(a.id)) return send(res, 409, { error: 'another fetch or execution is running for this appliance' });
      busy.add(a.id);
      try {
        // The plan was made for one state of the configuration. If someone changed it since, stop.
        const before = await fetchAndStore(a, who);
        if (before.entry.hash !== body.baseHash) {
          store.audit({ appliance: a.id, user: sess.user, ip, action: 'execute-refused', reason: 'configuration changed', commands: body.commands.length });
          return send(res, 409, { error: 'the configuration on the appliance changed since you loaded it – load it again and check the plan', snapshot: before.entry, text: redact(before.text) });
        }
        log(`execute ${a.id} by ${who}: ${body.commands.length} commands`);
        const result = await runner(a, body.commands);
        store.audit({ appliance: a.id, user: sess.user, ip, action: 'execute', ok: result.ok, base: body.baseHash, log: result.log });
        let after = null;
        try { after = await fetchAndStore(a, who); } catch (e) { log(`fetch after execute ${a.id} failed: ${e.message}`); }
        return send(res, 200, { ok: result.ok, log: result.log, snapshot: after && after.entry, text: after && redact(after.text) });
      } finally { busy.delete(a.id); }
    }
    return send(res, 405, { error: 'method not allowed' });
  }

  const server = http.createServer(async (req, res) => {
    let url;
    try { url = new URL(req.url, 'http://localhost'); } catch { return send(res, 400, 'bad request', { 'Content-Type': 'text/plain' }); }
    try {
      if (url.pathname === '/healthz') return send(res, 200, 'ok', { 'Content-Type': 'text/plain' });
      if (url.pathname.startsWith('/api/')) return await api(req, res, url);
      if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'method not allowed', { 'Content-Type': 'text/plain' });
      return await staticFile(req, res, url.pathname);
    } catch (e) {
      const status = e.status || 502;
      if (status >= 500) log(`error ${req.method} ${url.pathname}: ${e.message}`);
      if (!res.headersSent) send(res, status, { error: e.message, ...(e.extra || {}) });
    }
  });

  // Scheduled fetches, rebuilt whenever appliances change in the admin area
  let timers = [];
  function schedule() {
    timers.forEach((t) => clearTimeout(t));
    timers = [];
    for (const a of appliances()) {
      if (!a.fetch || !a.fetchEveryMinutes) continue;
      const run = async () => {
        const cur = getAppliance(a.id);
        if (!cur || busy.has(cur.id)) return;
        busy.add(cur.id);
        try { await fetchAndStore(cur, 'schedule'); } catch (e) { log(`scheduled fetch ${cur.id} failed: ${e.message}`); } finally { busy.delete(cur.id); }
      };
      timers.push(setTimeout(run, 5000), setInterval(run, a.fetchEveryMinutes * 60 * 1000));
    }
  }
  if (!browserOnly) schedule();
  server.on('close', () => timers.forEach((t) => clearTimeout(t)));
  server.nsi = { store, cfg, auth, hash, registry, mode, locked, appliances };
  return server;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  try {
    const server = createServer();
    const port = Number(process.env.NSI_PORT || 8080);
    const host = process.env.NSI_HOST || '0.0.0.0';
    server.listen(port, host, () => {
      const n = server.nsi;
      const extra = n.mode === 'browser' ? ' – browser only: no login, no appliances' : ` – ${n.appliances().length} appliance(s)${n.locked ? ' – admin area locked' : ''}${process.env.NSI_AUTH === 'none' ? ' – WARNING: login switched off (NSI_AUTH=none)' : ''}`;
      console.log(`NetScaler Inventory ${VERSION} on http://${host}:${port} – mode ${n.mode}${extra}`);
    });
    const stop = () => server.close(() => process.exit(0));
    process.on('SIGTERM', stop); process.on('SIGINT', stop);
  } catch (e) {
    console.error('NetScaler Inventory cannot start:', e.message);
    process.exit(1);
  }
}
