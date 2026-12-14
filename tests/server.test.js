import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import ssh2 from 'ssh2';
import { createServer, checkCommands } from '../server/server.js';
import { loadConfig } from '../server/config.js';
import { Store, hash } from '../server/store.js';
import { fetchRunningConfig } from '../server/nitro.js';
import { runCommands, fingerprint } from '../server/ssh.js';
import { sample } from './helpers.js';

const PW = 'correct horse battery';
const listen = (srv) => new Promise((r) => srv.listen(0, '127.0.0.1', () => r(srv.address().port)));
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'nsi-'));

/** NITRO stand-in: answers nsrunningconfig for user nsi_read / secret. */
function fakeNitro(getText) {
  return http.createServer((req, res) => {
    if (req.url !== '/nitro/v1/config/nsrunningconfig') { res.writeHead(404); return res.end('{}'); }
    if (req.headers['x-nitro-user'] !== 'nsi_read' || req.headers['x-nitro-pass'] !== 'secret') { res.writeHead(401, { 'Content-Type': 'application/json' }); return res.end('{"errorcode":354,"message":"Invalid username or password"}'); }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ errorcode: 0, message: 'Done', nsrunningconfig: { response: getText() } }));
  });
}

/** SSH stand-in: answers like the NetScaler CLI, "ERROR:" for commands containing "fail". */
function fakeSsh(seen) {
  // ssh2 now and then writes an ed25519 key it cannot read back (about 1 in 400): generate until it parses
  let keys, key;
  do { keys = ssh2.utils.generateKeyPairSync('ed25519'); key = ssh2.utils.parseKey(keys.private); } while (key instanceof Error);
  const srv = new ssh2.Server({ hostKeys: [keys.private] }, (client) => {
    client.on('error', () => {}); // a refused handshake ends with an error on this side
    client.on('authentication', (ctx) => (ctx.method === 'password' && ctx.username === 'nsi_change' && ctx.password === 'sshpw' ? ctx.accept() : ctx.reject(['password'])));
    client.on('ready', () => client.on('session', (accept) => {
      const s = accept();
      s.on('exec', (acc, rej, info) => {
        const st = acc(); seen.push(info.command);
        st.write(/fail/.test(info.command) ? 'ERROR: No such resource [name, x]\n' : ' Done\n');
        st.exit(0); st.end();
      });
    }));
  });
  return { srv, fp: fingerprint(key.getPublicSSH()) };
}

test('command check allows configuration verbs only', () => {
  assert.equal(checkCommands(['bind serviceGroup sg a 80', 'save ns config']), '');
  assert.match(checkCommands(['shell rm -rf /']), /not allowed/);
  assert.match(checkCommands(['show ns runningconfig']), /not allowed/);
  assert.match(checkCommands(['set system user nsroot -password x']), /not allowed/);
  assert.match(checkCommands(['add server a 1.1.1.1\nrm server b']), /line break/);
});

test('config rejects passwords inside config.json and bad host keys', () => {
  const d = tmp(), f = path.join(d, 'c.json');
  fs.writeFileSync(f, JSON.stringify({ appliances: [{ id: 'a', host: 'h', nitro: { user: 'u', password: 'x' } }] }));
  assert.throws(() => loadConfig(f), /environment variable/);
  fs.writeFileSync(f, JSON.stringify({ appliances: [{ id: 'a', host: 'h', execute: true, ssh: { user: 'u', host_key: 'abc' } }] }));
  assert.throws(() => loadConfig(f), /host_key/);
});

test('store keeps a snapshot only when the configuration changed', () => {
  const s = new Store(tmp(), 3);
  const a = s.save('x', 'add server a 1.1.1.1\n', 'nitro');
  const b = s.save('x', '# Last modified by `save config`, now\nadd server a 1.1.1.1\n', 'nitro');
  assert.equal(b.unchanged, true);
  for (let i = 0; i < 5; i++) s.save('x', `add server a${i} 1.1.1.${i}\n`, 'nitro');
  assert.equal(s.index('x').length, 3);
  assert.equal(s.read('x', a.id), null);
});

test('API: login, fetch over NITRO, snapshots, execution over SSH', async (t) => {
  let text = sample();
  const nitro = fakeNitro(() => text); const nport = await listen(nitro);
  const seen = []; const { srv: sshSrv, fp } = fakeSsh(seen); const sport = await listen(sshSrv);
  process.env.T_NITRO = 'secret'; process.env.T_SSH = 'sshpw';
  const cfgFile = path.join(tmp(), 'config.json');
  fs.writeFileSync(cfgFile, JSON.stringify({ appliances: [{ id: 'lab', name: 'Lab', host: '127.0.0.1', fetch: 'nitro', execute: true,
    nitro: { user: 'nsi_read', password_env: 'T_NITRO', protocol: 'http', port: nport },
    ssh: { user: 'nsi_change', password_env: 'T_SSH', port: sport, host_key: fp } }] }));
  const app = createServer({ config: loadConfig(cfgFile), password: PW, env: { NSI_DATA: tmp(), NSI_MODE: 'write' }, log: () => {} });
  const port = await listen(app);
  t.after(() => { app.close(); nitro.close(); sshSrv.close(); });
  const base = `http://127.0.0.1:${port}`;
  let cookie = '';
  const req = async (method, url, body) => {
    const r = await fetch(base + url, { method, headers: { ...(cookie ? { Cookie: cookie } : {}), ...(method === 'POST' ? { 'Content-Type': 'application/json', 'X-NSI': '1' } : {}) }, body: body ? JSON.stringify(body) : (method === 'POST' ? '{}' : undefined) });
    const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
    return { status: r.status, json: await r.json().catch(() => null), headers: r.headers };
  };

  // page and security headers
  const page = await fetch(base + '/');
  assert.equal(page.status, 200);
  assert.match(page.headers.get('content-security-policy'), /script-src 'self'/);
  assert.equal((await fetch(base + '/../server/server.js')).status, 404);

  assert.equal((await req('GET', '/api/appliances')).status, 401);
  assert.equal((await req('POST', '/api/login', { password: 'wrong' })).status, 401);
  assert.equal((await fetch(base + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })).status, 403);
  assert.equal((await req('POST', '/api/login', { password: PW })).status, 200);
  assert.match(cookie, /^nsi_session=/);

  const list = await req('GET', '/api/appliances');
  assert.equal(list.json.appliances[0].canExecute, true);
  assert.equal(JSON.stringify(list.json).includes('nsi_change'), false, 'no user names to the browser');

  const f1 = await req('POST', '/api/appliances/lab/fetch');
  assert.equal(f1.status, 200);
  assert.equal(f1.json.snapshot.hash, hash(text));
  const f2 = await req('POST', '/api/appliances/lab/fetch');
  assert.equal(f2.json.snapshot.unchanged, true);
  const snaps = await req('GET', '/api/appliances/lab/snapshots');
  assert.equal(snaps.json.snapshots.length, 1);

  const cmds = ['unbind serviceGroup sg_web_http srv_web01 80', 'save ns config'];
  assert.equal((await req('POST', '/api/appliances/lab/execute', { commands: cmds, confirm: 'nope', baseHash: f1.json.snapshot.hash })).status, 400);
  assert.equal((await req('POST', '/api/appliances/lab/execute', { commands: ['shell id'], confirm: 'lab', baseHash: f1.json.snapshot.hash })).status, 400);

  // someone changed the appliance in between: refuse
  text = text + 'add server srv_new 10.9.9.9\n';
  const ref = await req('POST', '/api/appliances/lab/execute', { commands: cmds, confirm: 'lab', baseHash: f1.json.snapshot.hash });
  assert.equal(ref.status, 409);
  assert.equal(seen.length, 0, 'nothing ran');

  const ok = await req('POST', '/api/appliances/lab/execute', { commands: cmds, confirm: 'lab', baseHash: ref.json.snapshot.hash });
  assert.equal(ok.status, 200);
  assert.equal(ok.json.ok, true);
  assert.deepEqual(seen, cmds);

  const stop = await req('POST', '/api/appliances/lab/execute', { commands: ['rm server fail_me', 'rm server never_runs'], confirm: 'lab', baseHash: ok.json.snapshot.hash });
  assert.equal(stop.json.ok, false);
  assert.equal(stop.json.log.length, 1);
  assert.equal(seen.includes('rm server never_runs'), false);
});

test('NITRO: wrong password gives a clear error', async (t) => {
  const nitro = fakeNitro(() => 'x'); const nport = await listen(nitro); t.after(() => nitro.close());
  process.env.T_BAD = 'nope';
  await assert.rejects(fetchRunningConfig({ id: 'a', host: '127.0.0.1', nitro: { user: 'nsi_read', password_env: 'T_BAD', protocol: 'http', port: nport } }), /Invalid username or password/);
});

test('SSH: a host key other than the pinned one is refused', async (t) => {
  const seen = []; const { srv } = fakeSsh(seen); const sport = await listen(srv); t.after(() => srv.close());
  process.env.T_SSH = 'sshpw';
  const other = 'SHA256:' + 'A'.repeat(43);
  await assert.rejects(runCommands({ id: 'a', host: '127.0.0.1', ssh: { user: 'nsi_change', password_env: 'T_SSH', port: sport, host_key: other } }, ['save ns config']), /host key/);
  assert.equal(seen.length, 0);
});

test('Login limit behind a proxy: a forged X-Forwarded-For does not reset it', async (t) => {
  const cfgFile = path.join(tmp(), 'config.json');
  fs.writeFileSync(cfgFile, JSON.stringify({ appliances: [] }));
  const app = createServer({ config: loadConfig(cfgFile), password: PW, env: { NSI_DATA: tmp(), NSI_TRUST_PROXY: '1' }, log: () => {} });
  const port = await listen(app); t.after(() => app.close());
  // The proxy appends the real client address (203.0.113.7); the first entry is chosen by the client.
  const login = (forged) => fetch(`http://127.0.0.1:${port}/api/login`, { method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-NSI': '1', 'X-Forwarded-For': `${forged}, 203.0.113.7` },
    body: JSON.stringify({ password: 'wrong password!' }) }).then((r) => r.status);
  for (let i = 0; i < 5; i++) assert.equal(await login(`198.51.100.${i}`), 401);
  assert.equal(await login('198.51.100.99'), 429);
});

test('Log and audit times are local time with offset', async () => {
  const { localTime } = await import('../server/store.js');
  const d = new Date('2026-12-14T17:20:05Z');
  const s = localTime(d);
  assert.match(s, /^2026-12-14T\d\d:20:05(Z|[+-]\d\d:\d\d)$/);
  assert.equal(new Date(s).getTime(), d.getTime());
});

test('Redaction: secrets are blanked, other values stay', async () => {
  const { redact, hasRedacted } = await import('../server/redact.js');
  const conf = [
    'add system user nsroot 2a1b3c -encrypted -hashmethod SHA512',
    'set system user rene -timeout 900',
    'add snmp community public GET',
    'add authentication ldapAction ad -serverIP 10.1.1.1 -ldapBindDnPassword 8f7e -encrypted',
    'add authentication radiusAction r1 -radKey "a b\\"c" -encrypted',
    'add ssl certKey ck1 -cert a.crt -key a.key -passcrypt "XyZ==" -encrypted',
    'set ns encryptionParams -method AES256 -keyValue 1234 -encrypted',
    'add ipsec profile p1 -psk s3cr3t -encrypted',
    'add server srv_web01 10.10.20.11 -comment "password reset portal"',
  ].join('\n');
  const out = redact(conf);
  for (const secret of ['2a1b3c', 'public', '8f7e', 'a b', 'XyZ==', '1234', 's3cr3t']) assert.equal(out.includes(secret), false, secret);
  for (const keep of ['-timeout 900', '-cert a.crt -key a.key', '-comment "password reset portal"', '-serverIP 10.1.1.1']) assert.ok(out.includes(keep), keep);
  assert.equal(hasRedacted('add server x 1.2.3.4'), false);
  assert.ok(hasRedacted(out.split('\n')[0]));
});

test('Users: read users see only their appliances, blanked, and cannot fetch or run', async (t) => {
  const { hashPassword } = await import('../server/auth.js');
  const secretConf = 'add server srv1 10.0.0.1\nadd authentication ldapAction ad -serverIP 10.1.1.1 -ldapBindDnPassword TOPSECRET -encrypted\n';
  const nitro = fakeNitro(() => secretConf); const nport = await listen(nitro);
  const seen = []; const { srv: sshSrv, fp } = fakeSsh(seen); const sport = await listen(sshSrv);
  process.env.T_NITRO = 'secret'; process.env.T_SSH = 'sshpw';
  const appl = (id) => ({ id, name: id, host: '127.0.0.1', fetch: 'nitro', execute: true,
    nitro: { user: 'nsi_read', password_env: 'T_NITRO', protocol: 'http', port: nport }, ssh: { user: 'nsi_change', password_env: 'T_SSH', port: sport, host_key: fp } });
  const cfgFile = path.join(tmp(), 'config.json');
  fs.writeFileSync(cfgFile, JSON.stringify({ appliances: [appl('prod'), appl('lab')], users: [
    { name: 'Lea', password_hash: hashPassword('lea password 1'), role: 'read', appliances: ['prod'] },
    { name: 'ops', password_hash: hashPassword('ops password 1'), role: 'admin' },
  ] }));
  // no NSI_PASSWORD: config users alone are enough
  const app = createServer({ config: loadConfig(cfgFile), password: '', env: { NSI_DATA: tmp(), NSI_MODE: 'write' }, log: () => {} });
  const port = await listen(app); t.after(() => { app.close(); nitro.close(); sshSrv.close(); });
  const base = `http://127.0.0.1:${port}`;
  const client = () => {
    let cookie = '';
    return async (method, url, body) => {
      const r = await fetch(base + url, { method, headers: { ...(cookie ? { Cookie: cookie } : {}), ...(method === 'POST' ? { 'Content-Type': 'application/json', 'X-NSI': '1' } : {}) }, body: method === 'POST' ? JSON.stringify(body || {}) : undefined });
      const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
      return { status: r.status, json: await r.json().catch(() => null) };
    };
  };
  const ops = client(), lea = client();
  assert.equal((await ops('POST', '/api/login', { user: 'ops', password: 'wrong password 1' })).status, 401);
  assert.equal((await ops('POST', '/api/login', { user: 'nobody', password: 'ops password 1' })).status, 401);
  assert.equal((await ops('POST', '/api/login', { password: 'ops password 1' })).status, 401, 'no admin password set, empty user fails');
  assert.equal((await ops('POST', '/api/login', { user: 'ops', password: 'ops password 1' })).status, 200);
  assert.equal((await lea('POST', '/api/login', { user: 'lea', password: 'lea password 1' })).status, 200, 'names are case-insensitive');
  assert.deepEqual((await lea('GET', '/api/info')).json.user, { name: 'Lea', role: 'read', mustChange: false, source: 'config' });

  // admin fetches; the text comes back blanked
  const f = await ops('POST', '/api/appliances/prod/fetch');
  assert.equal(f.status, 200);
  assert.equal(f.json.text.includes('TOPSECRET'), false);
  assert.ok(f.json.text.includes('-ldapBindDnPassword "••••••"'));

  // read user: only "prod", no fetch/execute flags, blanked snapshot
  const list = (await lea('GET', '/api/appliances')).json.appliances;
  assert.deepEqual(list.map((a) => a.id), ['prod']);
  assert.equal(list[0].canFetch, false); assert.equal(list[0].canExecute, false);
  assert.equal((await lea('GET', '/api/appliances/lab/snapshots')).status, 404, 'other appliances do not exist for her');
  const snap = await lea('GET', `/api/appliances/prod/snapshots/${f.json.snapshot.id}`);
  assert.equal(snap.status, 200);
  assert.equal(snap.json.text.includes('TOPSECRET'), false);
  assert.equal((await lea('POST', '/api/appliances/prod/fetch')).status, 403);
  assert.equal((await lea('POST', '/api/appliances/prod/execute', { commands: ['rm server srv1'], confirm: 'prod', baseHash: f.json.snapshot.hash })).status, 403);
  assert.equal(seen.length, 0);

  // admin may run, but never a command that carries a blanked value
  const bad = await ops('POST', '/api/appliances/prod/execute', { commands: ['add authentication ldapAction ad2 -ldapBindDnPassword "••••••"'], confirm: 'prod', baseHash: f.json.snapshot.hash });
  assert.equal(bad.status, 400);
  const ok = await ops('POST', '/api/appliances/prod/execute', { commands: ['rm server srv1'], confirm: 'prod', baseHash: f.json.snapshot.hash });
  assert.equal(ok.status, 200);
  assert.deepEqual(seen, ['rm server srv1']);
});

test('Config: users are checked at start', () => {
  const write = (obj) => { const f = path.join(tmp(), 'c.json'); fs.writeFileSync(f, JSON.stringify(obj)); return f; };
  assert.throws(() => loadConfig(write({ users: [{ name: 'a', password: 'plain', role: 'read' }] })), /no plain passwords/);
  assert.throws(() => loadConfig(write({ users: [{ name: 'a', password_hash: 'x', role: 'read' }] })), /password_hash/);
  assert.throws(() => loadConfig(write({ users: [{ name: 'a', password_hash: 'scrypt$32768$8$1$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=', role: 'boss' }] })), /role/);
  assert.throws(() => loadConfig(write({ users: [{ name: 'a', password_hash: 'scrypt$32768$8$1$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=', role: 'read', appliances: ['nope'] }] })), /unknown appliance/);
});

/* ---------- modes, default login, admin area ---------- */
function apiClient(base) {
  let cookie = '';
  return async (method, url, body) => {
    const r = await fetch(base + url, { method, headers: { ...(cookie ? { Cookie: cookie } : {}), ...(method === 'POST' ? { 'Content-Type': 'application/json', 'X-NSI': '1' } : {}) }, body: method === 'POST' ? JSON.stringify(body || {}) : undefined });
    const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
    return { status: r.status, json: await r.json().catch(() => null) };
  };
}
async function startApp(t, { env = {}, config = { appliances: [] }, password = '', ...rest } = {}) {
  const cfgFile = path.join(tmp(), 'config.json');
  fs.writeFileSync(cfgFile, JSON.stringify(config));
  const data = env.NSI_DATA || tmp();
  const app = createServer({ config: loadConfig(cfgFile), password, env: { NSI_DATA: data, ...env }, log: () => {}, ...rest });
  const port = await listen(app); t.after(() => app.close());
  return { base: `http://127.0.0.1:${port}`, data, app };
}

test('Mode browser: no login, no appliances, nothing stored', async (t) => {
  const data = tmp();
  const app = createServer({ env: { NSI_MODE: 'browser', NSI_DATA: data, NSI_CONFIG: '/nonexistent.json' }, log: () => {} });
  const port = await listen(app); t.after(() => app.close());
  const c = apiClient(`http://127.0.0.1:${port}`);
  const info = (await c('GET', '/api/info')).json;
  assert.equal(info.mode, 'browser'); assert.equal(info.authRequired, false);
  assert.equal((await c('GET', '/api/appliances')).status, 404);
  assert.equal((await c('POST', '/api/login', { password: 'r33net' })).status, 404);
  assert.equal((await fetch(`http://127.0.0.1:${port}/`)).status, 200);
  assert.deepEqual(fs.readdirSync(data), [], 'no files in /data');
  assert.throws(() => createServer({ env: { NSI_MODE: 'paranoid' }, log: () => {} }), /NSI_MODE/);
  assert.throws(() => createServer({ env: { NSI_MODE: 'browser', NSI_CONFIG_LOCKED: 'vielleicht' }, log: () => {} }), /NSI_CONFIG_LOCKED/);
});

test('Default login admin / r33net has to be changed before anything else', async (t) => {
  const { base, data } = await startApp(t);
  const c = apiClient(base);
  assert.equal((await c('POST', '/api/login', { user: 'admin', password: 'r33net' })).json.mustChange, true);
  assert.equal((await c('GET', '/api/info')).json.user.mustChange, true);
  const blocked = await c('GET', '/api/appliances');
  assert.equal(blocked.status, 403); assert.equal(blocked.json.mustChange, true);
  assert.equal((await c('GET', '/api/admin/users')).status, 403);
  assert.equal((await c('POST', '/api/me/password', { current: 'r33net', password: 'short' })).status, 400);
  assert.equal((await c('POST', '/api/me/password', { current: 'r33net', password: 'r33net' })).status, 400);
  assert.equal((await c('POST', '/api/me/password', { current: 'wrong one', password: 'ein neues langes Passwort' })).status, 403);
  assert.equal((await c('POST', '/api/me/password', { current: 'r33net', password: 'ein neues langes Passwort' })).status, 200);
  assert.equal((await c('GET', '/api/appliances')).status, 200, 'the new session cookie works');
  const stored = fs.readFileSync(path.join(data, 'users.json'), 'utf8');
  assert.equal(stored.includes('ein neues langes Passwort'), false);
  assert.equal((await apiClient(base)('POST', '/api/login', { user: 'admin', password: 'r33net' })).status, 401, 'default password is gone');
});

test('Admin area: users need confirmation, at least one admin stays, changes end sessions', async (t) => {
  const { base } = await startApp(t);
  const adm = apiClient(base);
  await adm('POST', '/api/login', { user: 'admin', password: 'r33net' });
  await adm('POST', '/api/me/password', { current: 'r33net', password: 'admin password 1' });
  const confirm = 'admin password 1';
  assert.equal((await adm('POST', '/api/admin/users', { user: { name: 'lea', password: 'lea password 12', role: 'read' } })).status, 403, 'no confirmation');
  assert.equal((await adm('POST', '/api/admin/users', { user: { name: 'lea', password: 'kurz', role: 'read' }, confirm })).status, 400);
  assert.equal((await adm('POST', '/api/admin/users', { user: { name: 'lea', password: 'lea password 12', role: 'read', appliances: ['nope'] }, confirm })).status, 400);
  assert.equal((await adm('POST', '/api/admin/users', { user: { name: 'lea', password: 'lea password 12', role: 'read' }, confirm })).status, 200);
  assert.equal((await adm('POST', '/api/admin/users', { user: { name: 'LEA', password: 'lea password 12', role: 'read' }, confirm })).status, 409);

  // a new user has to change the password set by the admin
  const lea = apiClient(base);
  assert.equal((await lea('POST', '/api/login', { user: 'lea', password: 'lea password 12' })).json.mustChange, true);
  await lea('POST', '/api/me/password', { current: 'lea password 12', password: 'leas eigenes passwort' });
  assert.equal((await lea('GET', '/api/appliances')).status, 200);
  assert.equal((await lea('GET', '/api/admin/users')).status, 403, 'read users have no admin area');

  // locking lea ends her session at once
  assert.equal((await adm('POST', '/api/admin/users/lea', { user: { disabled: true }, confirm })).status, 200);
  assert.equal((await lea('GET', '/api/appliances')).status, 401);
  assert.equal((await apiClient(base)('POST', '/api/login', { user: 'lea', password: 'leas eigenes passwort' })).status, 401);

  // the only admin cannot lock, demote or delete himself
  assert.equal((await adm('POST', '/api/admin/users/admin', { user: { role: 'read' }, confirm })).status, 409);
  assert.equal((await adm('POST', '/api/admin/users/admin/delete', { confirm })).status, 409);
  const users = (await adm('GET', '/api/admin/users')).json.users;
  assert.deepEqual(users.map((u) => [u.name, u.role, u.disabled]), [['admin', 'admin', false], ['lea', 'read', true]]);
  assert.equal(JSON.stringify(users).includes('scrypt'), false, 'no hashes to the browser');
});

test('Admin area locked: shows but does not change', async (t) => {
  const { base } = await startApp(t, { env: { NSI_CONFIG_LOCKED: 'true' }, password: 'env admin password' });
  const adm = apiClient(base);
  assert.equal((await adm('POST', '/api/login', { password: 'env admin password' })).status, 200);
  assert.equal((await adm('GET', '/api/admin/users')).json.locked, true);
  assert.equal((await adm('POST', '/api/admin/users', { user: { name: 'x', password: 'x password 123', role: 'read' }, confirm: 'env admin password' })).status, 403);
  assert.equal((await adm('POST', '/api/me/password', { current: 'env admin password', password: 'another password 1' })).status, 409, 'NSI_PASSWORD is changed in the environment');
});

test('Admin area: appliances with encrypted credentials, test, host key, read mode', async (t) => {
  const nitro = fakeNitro(() => 'add server srv1 10.0.0.1\nadd authentication radiusAction r -radKey TOPSECRET -encrypted\n'); const nport = await listen(nitro);
  const seen = []; const { srv: sshSrv, fp } = fakeSsh(seen); const sport = await listen(sshSrv);
  t.after(() => { nitro.close(); sshSrv.close(); });
  const { base, data } = await startApp(t, { password: 'env admin password', config: { appliances: [{ id: 'fromfile', host: '10.9.9.9' }] } });
  const adm = apiClient(base);
  await adm('POST', '/api/login', { password: 'env admin password' });
  const confirm = 'env admin password';
  const appliance = { id: 'lab', name: 'Lab', host: '127.0.0.1', fetch: 'nitro', execute: true,
    nitro: { user: 'nsi_read', password: 'secret', protocol: 'http', port: nport },
    ssh: { user: 'nsi_change', password: 'sshpw', port: sport, host_key: fp } };

  // host key and connection test before saving
  assert.equal((await adm('POST', '/api/admin/hostkey', { host: '127.0.0.1', port: sport })).json.fingerprint, fp);
  assert.equal(seen.length, 0, 'reading the host key runs nothing');
  assert.equal((await adm('POST', '/api/admin/appliances/test', { appliance })).status, 403, 'test needs the confirmation too');
  assert.deepEqual((await adm('POST', '/api/admin/appliances/test', { appliance, confirm })).json, { ok: true, lines: 2 });
  assert.equal((await adm('POST', '/api/admin/appliances/test', { appliance: { ...appliance, nitro: { ...appliance.nitro, password: 'wrong' } }, confirm })).json.ok, false);

  assert.equal((await adm('POST', '/api/admin/appliances', { appliance, create: true })).status, 403, 'no confirmation');
  const saved = await adm('POST', '/api/admin/appliances', { appliance, create: true, confirm });
  assert.equal(saved.status, 200);
  const lab = saved.json.appliances.find((a) => a.id === 'lab');
  assert.equal(lab.nitro.password, true); assert.equal(lab.ssh.password, true);
  assert.equal(JSON.stringify(saved.json).includes('secret'), false, 'passwords never come back');
  const onDisk = fs.readFileSync(path.join(data, 'appliances.json'), 'utf8');
  assert.equal(onDisk.includes('"secret"') || onDisk.includes('sshpw'), false, 'stored encrypted');
  assert.match(onDisk, /"password_enc": "v1:/);

  // change the name, keep the stored password (empty field)
  const upd = await adm('POST', '/api/admin/appliances', { appliance: { ...appliance, name: 'Lab 2', nitro: { ...appliance.nitro, password: '' }, ssh: { ...appliance.ssh, password: '' } }, confirm });
  assert.equal(upd.status, 200);
  const f = await adm('POST', '/api/appliances/lab/fetch');
  assert.equal(f.status, 200, 'the kept password still works');
  assert.equal(f.json.text.includes('TOPSECRET'), false);

  // read mode (default): execute switched off even with "execute": true and admin role
  const list = (await adm('GET', '/api/appliances')).json;
  assert.equal(list.mode, 'read');
  assert.equal(list.appliances.find((a) => a.id === 'lab').canExecute, false);
  assert.equal((await adm('POST', '/api/appliances/lab/execute', { commands: ['rm server srv1'], confirm: 'lab', baseHash: f.json.snapshot.hash })).status, 403);
  assert.equal(seen.length, 0);

  // a stored password never goes to another target: a listener on another port gets nothing
  const heard = [];
  const listener = http.createServer((req, res) => { heard.push(req.headers['x-nitro-pass']); res.end('{}'); });
  const lport = await listen(listener); t.after(() => listener.close());
  const keep = { nitro: { ...appliance.nitro, password: '' }, ssh: { ...appliance.ssh, password: '' } };
  const steal = await adm('POST', '/api/admin/appliances/test', { appliance: { ...appliance, ...keep, nitro: { ...keep.nitro, port: lport } }, confirm });
  assert.equal(steal.status, 400);
  assert.match(steal.json.error, /enter the password again/);
  assert.equal((await adm('POST', '/api/admin/appliances/test', { appliance: { ...appliance, ...keep, host: 'localhost' }, confirm })).status, 400, 'other host name');
  assert.equal((await adm('POST', '/api/admin/appliances/test', { appliance: { ...appliance, ...keep, nitro: { ...keep.nitro, user: 'other' } }, confirm })).status, 400, 'other user');
  assert.equal((await adm('POST', '/api/admin/appliances', { appliance: { ...appliance, ...keep, nitro: { ...keep.nitro, protocol: 'https' } }, confirm })).status, 400, 'saving with another protocol');
  assert.equal((await adm('POST', '/api/admin/appliances', { appliance: { ...appliance, ...keep, ssh: { ...keep.ssh, port: lport } }, confirm })).status, 400, 'SSH to another port');
  assert.deepEqual(heard, [], 'the listener heard nothing');
  // with the password typed in again, another target is fine
  assert.equal((await adm('POST', '/api/admin/appliances/test', { appliance: { ...appliance, nitro: { ...appliance.nitro, port: lport } }, confirm })).status, 200);
  assert.deepEqual(heard, ['secret']);
  assert.match((await adm('POST', '/api/admin/appliances', { appliance: { id: 'x1', host: '1.2.3.4', execute: true }, create: true, confirm })).json.error, /SSH login/);

  // appliances from config.json cannot be changed here
  assert.equal((await adm('POST', '/api/admin/appliances', { appliance: { id: 'fromfile', host: '1.2.3.4' }, confirm })).status, 409);
  assert.equal((await adm('POST', '/api/admin/appliances/lab/delete', { confirm })).status, 200);
  assert.equal((await adm('GET', '/api/appliances')).json.appliances.some((a) => a.id === 'lab'), false);
});

test('Vault: credentials survive a restart, a different key gives a clear error', async () => {
  const { Vault } = await import('../server/vault.js');
  const d = tmp();
  const v1 = Vault.load({}, d), v2 = Vault.load({}, d);
  assert.equal(v2.decrypt(v1.encrypt('geheim')), 'geheim', 'same key from /data/secret.key');
  const keyFile = path.join(tmp(), 'k'); fs.writeFileSync(keyFile, 'a-different-random-key-1234567890');
  const v3 = Vault.load({ NSI_KEY_FILE: keyFile }, d);
  assert.equal(v3.source, 'file');
  assert.throws(() => v3.decrypt(v1.encrypt('geheim')), /key/);
  fs.writeFileSync(keyFile, 'short');
  assert.throws(() => Vault.load({ NSI_KEY_FILE: keyFile }, d), /16/);
});
