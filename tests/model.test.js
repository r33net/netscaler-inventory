import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { loadWeb, sample } from './helpers.js';

const ctx = loadWeb('ns-analyze.js', 'modell.js', 'aenderungen.js');
ctx.TXT = sample();
const run = (code) => vm.runInContext(code, ctx);
run('var R = NSParser.parse(TXT), C = NSChanges;');

test('paths from content switch to server', () => {
  const paths = run('R.paths');
  const shop = paths.filter((p) => p.lb === 'lb_vs_shop_http');
  assert.equal(shop.length, 2);
  assert.equal(shop[0].entry, 'cs_vs_portal_ssl');
  assert.match(shop[0].cond, /shop\.example\.com/);
  assert.ok(paths.some((p) => p.ip === '10.10.20.11' && p.port === '80'));
});

test('checks from NetScaler Syntax find the built-in mistakes', () => {
  const codes = run('Array.from(new Set(NSAnalyze.analyze(TXT.split("\\n")).diags.map(d => d.code))).sort()');
  for (const c of ['duplicate', 'undefined', 'unused', 'weak-cipher', 'weak-protocol']) assert.ok(codes.includes(c), c);
});

// Every change, applied and then rolled back, must give the original configuration again.
const cases = {
  'remove member': 'C.removeMember(R, { memberType: "serviceGroup", member: "sg_web_http", server: "srv_web01", port: "80" })',
  'remove service': 'C.removeMember(R, { memberType: "service", member: "svc_ldaps_dc02", server: "srv_dc02", port: "636" })',
  'teardown lb': 'C.teardownLB(R, "lb_vs_api_ssl")',
  'teardown cs only': 'C.teardownCS(R, { cs: "cs_vs_portal_http", withLbs: true })',
  'add server': 'C.addServer(R, { sg: "sg_web_http", name: "srv_web03", ip: "10.10.20.13", port: "80" })',
  'add service': 'C.addServer(R, { lb: "lb_vs_ldaps", name: "srv_dc03", ip: "10.10.20.43", port: "636" })',
  'swap cert': 'C.swapCert(R, { cert: "ck_wildcard_example_com", mode: "new", newName: "ck_wc_2027", certFile: "a.crt", keyFile: "a.key", inter: "ck_intermediate_ca" })',
  'change ip': 'C.changeIp(R, { server: "srv_web01", ip: "10.10.20.111" })',
  'new app': 'C.newApp(R, { app: "crm", mode: "vip", proto: "SSL", vip: "203.0.113.20", vport: "443", bproto: "HTTP", bport: "8080", servers: "10.10.20.71\\n10.10.20.72", monitor: "__new", monPath: "/health", cert: "__new", certFile: "crm.crt", keyFile: "crm.key", redirect: true })',
};
for (const [name, expr] of Object.entries(cases)) {
  test(`change and rollback: ${name}`, () => {
    const r = run(`(() => { const c = ${expr}; const s = C.simulate(TXT, c.cmds); const b = C.simulate(s.text, c.rollback); const d = C.diff(R, NSParser.parse(b.text)); return { error: c.error, sim: s.errors, back: b.errors, diff: d.count, changed: NSParser.parse(s.text) !== null }; })()`);
    assert.equal(r.error, '');
    assert.deepEqual(JSON.parse(JSON.stringify(r.sim)), []);
    assert.deepEqual(JSON.parse(JSON.stringify(r.back)), []);
    assert.equal(r.diff, 0);
  });
}

test('simulation reports conflicts', () => {
  const errs = run('C.simulate(TXT, ["rm server srv_web01", "unbind serviceGroup sg_web_http srv_web09 80", "add server srv_api01 1.1.1.1"]).errors.length');
  assert.equal(errs, 3);
});

test('GSLB: domain → GSLB vServer → service per site → local vServer', () => {
  const g = run('R.paths.filter(p => p.gslb)');
  const fra = g.find((p) => p.member === 'gs_portal_fra');
  assert.equal(fra.entry, 'gv_portal');
  assert.equal(fra.vip, 'portal.gslb.example.com');
  assert.equal(fra.siteLocal, true);
  assert.equal(fra.lb, 'cs_vs_portal_ssl');
  assert.equal(fra.lbType, 'cs vserver');
  const ham = g.find((p) => p.member === 'gs_portal_ham');
  assert.equal(ham.siteLocal, false);
  assert.equal(ham.lb, '');
  assert.equal(ham.monitor, 'mon_gslb_https');
  assert.equal(g.find((p) => p.entry === 'gv_api').backup, 'gv_api_ham');
  assert.match(g.find((p) => p.entry === 'gv_api_ham').vip, /gv_api/);
  const texts = run('R.findings.filter(f => f.cat === "gslb").map(f => f.obj.name + " " + f.level)');
  assert.equal(JSON.stringify([...texts].sort()), JSON.stringify(['gs_api_ham hinweis', 'gs_status_fra warnung', 'gv_status warnung']));
});

test('GSLB: MEP off and no monitor is an error; missing site is an error', () => {
  const r = run(`NSParser.parse(TXT + '\\nset gslb site site_ham -metricExchange DISABLED\\nadd gslb service gs_x 198.51.100.30 HTTP 80 -siteName site_nix\\n').findings.filter(f => f.cat === 'gslb').map(f => f.obj.name + ' ' + f.level)`);
  assert.ok(r.includes('gs_api_ham fehler'));
  assert.ok(r.includes('gs_x fehler'));
});

test('GSLB: tearing down the local vServer warns about the GSLB service', () => {
  const w = run('C.teardownLB(R, "lb_vs_api_ssl").warn.join(" ")');
  assert.match(w, /gs_api_fra/);
});
