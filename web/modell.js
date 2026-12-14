/* NetScaler Inventory · © 2026 r33net.de · SPDX-License-Identifier: MIT */
/* NetScaler-Inventar: liest eine ns.conf in ein Modell (Objekte, Beziehungen, Pfade, Befunde). Läuft komplett im Browser. */
'use strict';
const NSL = { lang: 'de' };
const T = (de, en) => (NSL.lang === 'en' ? en : de);
const NSParser = (() => {
  const TYPES = [
    'lb vserver','lb monitor','cs vserver','cs action','cs policy','cs policylabel',
    'gslb vserver','gslb service','gslb site',
    'ssl certKey','ssl vserver','ssl service','ssl serviceGroup','ssl profile','ssl cipher',
    'responder action','responder policy','rewrite action','rewrite policy',
    'authentication vserver','authentication ldapAction','authentication radiusAction','authentication samlAction','authentication Policy','authentication policylabel',
    'vpn vserver','aaa group','aaa user',
    'dns addRec','dns cnameRec','dns nameServer','dns aaaaRec','dns mxRec',
    'audit syslogAction','audit syslogPolicy','audit syslogGlobal',
    'system user','system group','system parameter',
    'ns ip','ns ip6','ns config','ns hostName','ns feature','ns mode','ns rpcNode',
    'snmp community','snmp trapDest','snmp manager','ntp server',
    'serviceGroup','service','server','vlan','route','policy patset','policy stringmap','policy expression'
  ].sort((a, b) => b.split(' ').length - a.split(' ').length);
  const LTYPES = TYPES.map(t => t.toLowerCase().split(' '));

  function tokenize(line) {
    const out = []; let i = 0;
    while (i < line.length) {
      while (line[i] === ' ' || line[i] === '\t') i++;
      if (i >= line.length) break;
      if (line[i] === '"') {
        let v = ''; i++;
        while (i < line.length && line[i] !== '"') {
          if (line[i] === '\\' && i + 1 < line.length) { v += line[i + 1]; i += 2; }
          else v += line[i++];
        }
        i++; out.push({ v, q: true });
      } else {
        let v = '';
        while (i < line.length && line[i] !== ' ' && line[i] !== '\t') v += line[i++];
        out.push({ v, q: false });
      }
    }
    return out;
  }

  function parseLine(line, no) {
    const t = tokenize(line);
    if (!t.length) return null;
    const verb = t[0].v.toLowerCase();
    const rest = t.slice(1);
    let type = null, n = 0;
    for (let k = 0; k < LTYPES.length; k++) {
      const lt = LTYPES[k];
      if (lt.every((w, j) => rest[j] && !rest[j].q && rest[j].v.toLowerCase() === w)) { type = TYPES[k]; n = lt.length; break; }
    }
    if (!type) { type = rest[0] ? rest[0].v : ''; n = rest.length ? 1 : 0; }
    const args = rest.slice(n), pos = [], opts = {};
    let cur = null;
    for (const a of args) {
      if (!a.q && /^-[A-Za-z]/.test(a.v)) { cur = a.v.slice(1); opts[cur] = opts[cur] || []; if (!opts[cur].length) opts[cur] = []; opts[cur].__set = true; }
      else if (cur) opts[cur].push(a.v);
      else pos.push(a.v);
    }
    const o = {};
    for (const k in opts) o[k] = opts[k].length ? opts[k].join(' ') : true;
    return { verb, type, pos, opts: o, raw: line, no };
  }

  function lc(o, k) { // case-insensitive Option lesen
    const key = Object.keys(o).find(x => x.toLowerCase() === k.toLowerCase());
    return key === undefined ? undefined : o[key];
  }

  function parse(text) {
    const lines = text.split(/\r?\n/);
    const objs = new Map(); const binds = []; const meta = { version: '', host: '', nsip: '', lines: 0, unknown: 0 };
    const key = (t, n) => t.toLowerCase() + '|' + n;
    const get = (t, n) => objs.get(key(t, n));
    const ensure = (t, n, ln) => {
      const k = key(t, n);
      if (!objs.has(k)) objs.set(k, { type: t, name: n, pos: [], opts: {}, lines: [], implicit: true });
      const o = objs.get(k); if (ln) o.lines.push(ln); return o;
    };
    lines.forEach((raw, i) => {
      const line = raw.trim();
      if (!line) return;
      if (line.startsWith('#')) { const m = line.match(/^#NS([\d.]+ Build [\d.]+)/); if (m) meta.version = m[1]; return; }
      meta.lines++;
      const p = parseLine(line, i + 1); if (!p) return;
      const ln = { no: p.no, raw: p.raw };
      if (p.type === 'ns hostName') { meta.host = p.pos[0] || ''; return; }
      if (p.type === 'ns config' && p.verb === 'set') { meta.nsip = lc(p.opts, 'IPAddress') || ''; return; }
      const name = p.pos[0];
      if (p.verb === 'add' && name !== undefined) {
        const o = ensure(p.type, name, ln); o.implicit = false;
        o.pos = p.pos.slice(1); Object.assign(o.opts, p.opts);
      } else if (p.verb === 'set' && name !== undefined) {
        const o = ensure(p.type, name, ln); Object.assign(o.opts, p.opts);
        if (p.type.startsWith('ssl ')) { const base = p.type.slice(4); const t = get(base === 'vserver' ? 'lb vserver' : base, name) || get('cs vserver', name); if (t) Object.assign(t.opts, prefix(p.opts, 'ssl.')); }
      } else if (p.verb === 'bind' || p.verb === 'link') {
        binds.push(p);
      } else if (!['enable', 'disable', 'set', 'add'].includes(p.verb)) meta.unknown++;
    });
    function prefix(o, pre) { const r = {}; for (const k in o) r[pre + k] = o[k]; return r; }

    // Beziehungen
    const rel = []; // {from:[type,name], to:[type,name], kind, info}
    const addRel = (ft, fn, tt, tn, kind, info, ln) => rel.push({ ft, fn, tt, tn, kind, info: info || {}, ln });
    const vsType = n => get('cs vserver', n) ? 'cs vserver' : get('lb vserver', n) ? 'lb vserver' : get('vpn vserver', n) ? 'vpn vserver' : get('authentication vserver', n) ? 'authentication vserver' : get('gslb vserver', n) ? 'gslb vserver' : 'lb vserver';
    const polType = n => ['cs policy', 'responder policy', 'rewrite policy', 'authentication Policy', 'audit syslogPolicy'].find(t => get(t, n)) || 'policy';

    for (const o of objs.values()) {
      if (o.type === 'service' && o.pos[0]) addRel('service', o.name, 'server', o.pos[0], 'server', { port: o.pos[2] });
      if (o.type === 'gslb service') {
        if (o.pos[0]) addRel('gslb service', o.name, 'server', o.pos[0], 'server', { port: o.pos[2] });
        const site = lc(o.opts, 'siteName'); if (site) addRel('gslb service', o.name, 'gslb site', site, 'site');
      }
      if (o.type === 'gslb vserver') { const b = lc(o.opts, 'backupVServer'); if (b) addRel('gslb vserver', o.name, 'gslb vserver', b, 'backup'); }
      if (o.type === 'cs action') { const t = lc(o.opts, 'targetLBVserver'); if (t) addRel('cs action', o.name, 'lb vserver', t, 'target'); }
      if (o.type === 'cs policy') { const a = lc(o.opts, 'action'); if (a) addRel('cs policy', o.name, 'cs action', a, 'action'); }
      if (['responder policy', 'rewrite policy'].includes(o.type) && o.pos[1] && !/^(DROP|RESET|NOOP|NOREWRITE)$/i.test(o.pos[1])) addRel(o.type, o.name, o.type.replace('policy', 'action'), o.pos[1], 'action');
      if (o.type === 'authentication Policy') { const a = lc(o.opts, 'action'); if (a) addRel(o.type, o.name, 'authentication ldapAction', a, 'action'); }
      if (o.type === 'lb vserver') { const b = lc(o.opts, 'backupVServer'); if (b) addRel('lb vserver', o.name, 'lb vserver', b, 'backup'); }
      for (const k of ['ssl.sslProfile']) { const v = o.opts[k]; if (v) addRel(o.type, o.name, 'ssl profile', v, 'sslprofile'); }
    }
    for (const b of binds) {
      const ln = { no: b.no, raw: b.raw }; const n = b.pos[0]; const o = b.opts;
      const t = b.type;
      if (b.verb === 'link' && t === 'ssl certKey') { addRel('ssl certKey', n, 'ssl certKey', b.pos[1], 'chain', {}, ln); const co = get('ssl certKey', n); if (co) co.lines.push(ln); continue; }
      if (t === 'gslb vserver' && (lc(o, 'serviceName') || lc(o, 'domainName'))) {
        const sv = lc(o, 'serviceName'), dn = lc(o, 'domainName');
        if (sv) addRel('gslb vserver', n, 'gslb service', sv, 'member', { weight: lc(o, 'weight') || '', order: lc(o, 'order') || '' }, ln);
        if (dn) { const d = ensure('gslb domain', dn); d.lines.push(ln); addRel('gslb vserver', n, 'gslb domain', dn, 'domain', { ttl: lc(o, 'TTL') || '', backupIP: lc(o, 'backupIP') || '' }, ln); }
      } else if (t === 'gslb service') {
        if (lc(o, 'monitorName')) addRel('gslb service', n, 'lb monitor', lc(o, 'monitorName'), 'monitor', { weight: lc(o, 'weight') || '' }, ln);
      } else if (t === 'lb vserver' || t === 'cs vserver' || t === 'vpn vserver' || t === 'authentication vserver' || t === 'gslb vserver') {
        const pol = lc(o, 'policyName');
        if (pol) addRel(t, n, polType(pol), pol, 'policy', { prio: lc(o, 'priority'), type: lc(o, 'type'), goto: lc(o, 'gotoPriorityExpression'), target: lc(o, 'targetLBVserver') }, ln);
        else if (lc(o, 'lbvserver')) addRel(t, n, 'lb vserver', lc(o, 'lbvserver'), 'default', {}, ln);
        else if (b.pos[1]) addRel(t, n, get('serviceGroup', b.pos[1]) ? 'serviceGroup' : 'service', b.pos[1], 'member', {}, ln);
      } else if (t === 'serviceGroup') {
        if (lc(o, 'monitorName')) addRel('serviceGroup', n, 'lb monitor', lc(o, 'monitorName'), 'monitor', {}, ln);
        else if (b.pos[1]) addRel('serviceGroup', n, 'server', b.pos[1], 'server', { port: b.pos[2], state: lc(o, 'state') || 'ENABLED', weight: lc(o, 'weight') }, ln);
      } else if (t === 'service') {
        if (lc(o, 'monitorName')) addRel('service', n, 'lb monitor', lc(o, 'monitorName'), 'monitor', {}, ln);
      } else if (t.startsWith('ssl ')) {
        const ck = lc(o, 'certkeyName');
        const base = t.slice(4); const ot = base === 'vserver' ? vsType(n) : base;
        if (ck) addRel(ot, n, 'ssl certKey', ck, o.CA ? 'ca' : 'cert', { sni: !!lc(o, 'SNICert') }, ln);
        const ci = lc(o, 'cipherName');
        if (ci && t !== 'ssl cipher' && get('ssl cipher', ci)) addRel(ot, n, 'ssl cipher', ci, 'cipher', {}, ln);
      }
      // Bind-Zeile auch am Objekt merken
      const host = get(t, n) && !get(t, n).implicit ? t : t.startsWith('ssl ') ? (t === 'ssl vserver' ? vsType(n) : t.slice(4)) : t;
      const ho = get(host, n); if (ho) ho.lines.push(ln);
    }
    for (const r of rel) { const a = get(r.tt, r.tn); if (a && r.ln) { if (!a.lines.some(l => l.no === r.ln.no)) a.lines.push(r.ln); } }
    for (const o of objs.values()) o.lines.sort((a, b) => a.no - b.no);

    const out = (t, n) => rel.filter(r => r.ft === t && r.fn === n);
    const inc = (t, n) => rel.filter(r => r.tt === t && r.tn === n);
    const O = (t, n) => get(t, n);
    const ipOf = o => o ? (o.type === 'server' ? o.pos[0] : o.pos[1]) : '';
    const vip = o => { if (!o) return ''; const ip = o.pos[1], port = o.pos[2]; return ip && ip !== '0.0.0.0' ? ip + ':' + port : ''; };
    const state = o => (o && String(lc(o.opts, 'state') || 'ENABLED').toUpperCase()) || 'ENABLED';
    const certs = (t, n) => out(t, n).filter(r => r.kind === 'cert').map(r => r.tn);

    // Pfade: Einstieg → Bedingung → LB → Member → Server
    const paths = [];
    function lbRows(entry, cond, lbName, via) {
      const lb = O('lb vserver', lbName);
      const mem = out('lb vserver', lbName).filter(r => r.kind === 'member');
      const base = { entry: entry.name, entryType: entry.type, vip: vip(entry), proto: entry.pos[0] || '', entryState: state(entry), cond, prio: via.prio || '', lb: lbName, lbState: state(lb), lbVip: entry.type === 'lb vserver' ? '' : vip(lb), method: lb ? (lc(lb.opts, 'lbMethod') || 'LEASTCONNECTION') : '', persist: lb ? (lc(lb.opts, 'persistenceType') || 'NONE') : '', cert: [...new Set([...certs(entry.type, entry.name), ...(entry.type === 'lb vserver' ? [] : certs('lb vserver', lbName))])].join(', '), backup: lb ? (lc(lb.opts, 'backupVServer') || '') : '', missing: !lb };
      if (!mem.length) { paths.push({ ...base, member: '', memberType: '', server: '', ip: '', port: '', srvState: '', monitor: '' }); return; }
      for (const m of mem) {
        if (m.tt === 'serviceGroup') {
          const mons = out('serviceGroup', m.tn).filter(r => r.kind === 'monitor').map(r => r.tn).join(', ');
          const srvs = out('serviceGroup', m.tn).filter(r => r.kind === 'server');
          if (!srvs.length) paths.push({ ...base, member: m.tn, memberType: 'serviceGroup', server: '', ip: '', port: '', srvState: '', monitor: mons });
          for (const s of srvs) paths.push({ ...base, member: m.tn, memberType: 'serviceGroup', server: s.tn, ip: ipOf(O('server', s.tn)), port: s.info.port, srvState: s.info.state, monitor: mons });
        } else {
          const svc = O('service', m.tn);
          const srv = svc ? svc.pos[0] : '';
          paths.push({ ...base, member: m.tn, memberType: 'service', server: srv, ip: ipOf(O('server', srv)), port: svc ? svc.pos[2] : '', srvState: state(svc), monitor: out('service', m.tn).filter(r => r.kind === 'monitor').map(r => r.tn).join(', ') });
        }
      }
    }
    const allObjs = [...objs.values()];
    for (const cs of allObjs.filter(o => o.type === 'cs vserver')) {
      const rs = out('cs vserver', cs.name);
      let any = false;
      for (const r of rs.filter(r => r.kind === 'policy' && r.tt === 'cs policy')) {
        const pol = O('cs policy', r.tn); const rule = pol ? (lc(pol.opts, 'rule') || '') : '';
        const act = pol && lc(pol.opts, 'action'); const target = r.info.target || (act && O('cs action', act) && lc(O('cs action', act).opts, 'targetLBVserver'));
        if (target) { lbRows(cs, r.tn + ': ' + rule, target, r.info); any = true; }
      }
      for (const r of rs.filter(r => r.kind === 'default')) { lbRows(cs, T('Standard', 'Default'), r.tn, {}); any = true; }
      if (!any) paths.push({ entry: cs.name, entryType: 'cs vserver', vip: vip(cs), proto: cs.pos[0], entryState: state(cs), cond: T('kein Ziel-LB (nur Policies)', 'no target LB (policies only)'), prio: '', lb: '', lbState: '', lbVip: '', method: '', persist: '', cert: certs('cs vserver', cs.name).join(', '), backup: '', member: '', memberType: '', server: '', ip: '', port: '', srvState: '', monitor: '' });
    }
    for (const lb of allObjs.filter(o => o.type === 'lb vserver' && vip(o))) lbRows(lb, T('direkt', 'direct'), lb.name, {});

    // GSLB: Domain → GSLB vServer → GSLB-Service je Site → (lokal) vServer dieser Appliance
    const ownIPs = new Set([meta.nsip, ...allObjs.filter(o => o.type === 'ns ip' && !o.implicit).map(o => o.name)].filter(Boolean));
    const siteLocal = site => {
      const so = O('gslb site', site); if (!so) return null;
      const st = String(lc(so.opts, 'siteType') || '').toUpperCase();
      if (st === 'LOCAL') return true; if (st === 'REMOTE') return false;
      return ownIPs.has(so.pos[0]) || ownIPs.has(so.pos[1]);
    };
    const localVs = (ip, port) => allObjs.find(o => ['cs vserver', 'lb vserver', 'vpn vserver'].includes(o.type) && !o.implicit && o.pos[1] === ip && String(o.pos[2]) === String(port));
    const gslbSvc = name => {
      const g = O('gslb service', name);
      const srv = g ? g.pos[0] || '' : '', so = O('server', srv);
      const ip = so ? ipOf(so) : srv, port = g ? g.pos[2] || '' : '';
      const site = g ? lc(g.opts, 'siteName') || '' : '';
      const local = siteLocal(site);
      return { g, srv, ip, port, site, local, vs: local && g ? localVs(ip, port) : null, mons: out('gslb service', name).filter(r => r.kind === 'monitor').map(r => r.tn) };
    };
    for (const gv of allObjs.filter(o => o.type === 'gslb vserver' && !o.implicit)) {
      const doms = out('gslb vserver', gv.name).filter(r => r.kind === 'domain').map(r => r.tn);
      const mem = out('gslb vserver', gv.name).filter(r => r.kind === 'member');
      const backOf = inc('gslb vserver', gv.name).filter(r => r.kind === 'backup').map(r => r.fn);
      const base = { entry: gv.name, entryType: 'gslb vserver', vip: doms.length ? doms.join(', ') : backOf.length ? T('Backup von ', 'backup of ') + backOf.join(', ') : '', proto: gv.pos[0] || '', entryState: state(gv), prio: '', lbVip: '', method: lc(gv.opts, 'lbMethod') || 'LEASTCONNECTION', persist: lc(gv.opts, 'persistenceType') || 'NONE', backup: lc(gv.opts, 'backupVServer') || '', missing: false, gslb: true };
      if (!mem.length) { paths.push({ ...base, cond: T('keine GSLB-Services', 'no GSLB services'), lb: '', lbState: '', cert: '', member: '', memberType: '', server: '', ip: '', port: '', srvState: '', monitor: '', site: '', siteLocal: null }); continue; }
      for (const m of mem) {
        const x = gslbSvc(m.tn);
        const w = m.info.weight ? ' · ' + T('Gewicht ', 'weight ') + m.info.weight : '';
        const where = x.local === true ? T('lokal', 'local') : x.local === false ? T('entfernt', 'remote') : T('Site fehlt', 'site missing');
        paths.push({ ...base, cond: 'Site ' + (x.site || '–') + ' (' + where + ')' + w, lb: x.vs ? x.vs.name : '', lbType: x.vs ? x.vs.type : '', lbState: x.vs ? state(x.vs) : '', cert: x.vs ? certs(x.vs.type, x.vs.name).join(', ') : '', member: m.tn, memberType: 'gslb service', server: x.srv, ip: x.ip, port: x.port, srvState: state(x.g), monitor: x.mons.join(', '), site: x.site, siteLocal: x.local });
      }
    }

    // DNS
    const vipIndex = {};
    for (const o of allObjs) if (['cs vserver', 'lb vserver', 'gslb vserver', 'vpn vserver'].includes(o.type) && o.pos[1]) (vipIndex[o.pos[1]] = vipIndex[o.pos[1]] || []).push(o.name + ':' + o.pos[2]);
    const dns = allObjs.filter(o => o.type.startsWith('dns ') && o.type !== 'dns nameServer').map(o => ({ name: o.name, type: o.type.replace('dns ', '').replace('Rec', '').toUpperCase(), value: o.pos.join(' '), vservers: (vipIndex[o.pos[0]] || []).join(', ') }));

    // Zertifikate
    const certList = allObjs.filter(o => o.type === 'ssl certKey').map(o => ({
      name: o.name, file: lc(o.opts, 'cert') || '', key: lc(o.opts, 'key') || '',
      chain: out('ssl certKey', o.name).filter(r => r.kind === 'chain').map(r => r.tn).join(', '),
      usedBy: inc('ssl certKey', o.name).filter(r => r.kind !== 'chain').map(r => r.fn + (r.kind === 'ca' ? ' (CA)' : '')).join(', '),
      linkedFrom: inc('ssl certKey', o.name).filter(r => r.kind === 'chain').map(r => r.fn).join(', '),
      expiry: lc(o.opts, 'expiryMonitor') === 'ENABLED' ? (lc(o.opts, 'notificationPeriod') || '30') + T(' Tage', ' days') : ''
    }));

    // Policies
    const polList = [];
    for (const o of allObjs.filter(o => /policy$|Policy$/.test(o.type))) {
      const rule = o.type === 'cs policy' || o.type === 'authentication Policy' ? (lc(o.opts, 'rule') || '') : (o.pos[0] || '');
      const action = lc(o.opts, 'action') || o.pos[1] || '';
      const where = inc(o.type, o.name).filter(r => r.kind === 'policy').map(r => r.fn + (r.info.prio ? ' @' + r.info.prio : '') + (r.info.type ? ' ' + r.info.type : ''));
      if (o.type === 'audit syslogPolicy' && binds.some(b => lc(b.opts, 'policyName') === o.name)) where.push('global');
      polList.push({ name: o.name, type: o.type, rule, action, boundAt: where.join(', '), comment: lc(o.opts, 'comment') || '' });
    }

    // Befunde, die die Prüfungen aus NetScaler Syntax (ns-analyze.js) ergänzen
    const findings = [];
    const f = (level, cat, text, o) => findings.push({ level, cat, text, obj: o ? { type: o.type, name: o.name } : null, line: o && o.lines[0] ? o.lines[0].no : 0 });
    for (const o of allObjs) {
      if (o.implicit) continue;
      if (o.type === 'lb vserver' && !out('lb vserver', o.name).some(r => r.kind === 'member') && !inc('lb vserver', o.name).some(r => r.kind === 'backup') && !out('lb vserver', o.name).some(r => r.kind === 'policy'))
        f('warnung', 'aufbau', T(`LB vServer „${o.name}“ hat keine Server, er ist DOWN.`, `LB vServer "${o.name}" has no servers, it is DOWN.`), o);
      if (['lb vserver', 'cs vserver'].includes(o.type) && state(o) === 'DISABLED') f('hinweis', 'status', T(`${o.type} „${o.name}“ ist deaktiviert.`, `${o.type} "${o.name}" is disabled.`), o);
      if (o.type === 'server' && state(o) === 'DISABLED') f('hinweis', 'status', T(`Server „${o.name}“ ist deaktiviert.`, `Server "${o.name}" is disabled.`), o);
      if (['serviceGroup', 'service'].includes(o.type) && inc(o.type, o.name).length && !out(o.type, o.name).some(r => r.kind === 'monitor'))
        f('warnung', 'monitor', T(`${o.type} „${o.name}“ hat keinen eigenen Monitor (nur Ping/TCP-Standard).`, `${o.type} "${o.name}" has no monitor of its own (ping/TCP default only).`), o);
      if (['cs vserver', 'lb vserver'].includes(o.type) && /^SSL/i.test(o.pos[0] || '') && vip(o) && !certs(o.type, o.name).length)
        f('fehler', 'zertifikat', T(`SSL-vServer „${o.name}“ hat kein Zertifikat, er bleibt DOWN.`, `SSL vServer "${o.name}" has no certificate, it stays DOWN.`), o);
      if (o.type === 'ssl certKey' && lc(o.opts, 'key') && lc(o.opts, 'expiryMonitor') !== 'ENABLED')
        f('hinweis', 'zertifikat', T(`Zertifikat „${o.name}“ ohne Ablaufwarnung (-expiryMonitor).`, `Certificate "${o.name}" has no expiry alert (-expiryMonitor).`), o);
    }
    // GSLB
    const hasAdns = allObjs.some(o => o.type === 'service' && /^ADNS/i.test(o.pos[1] || ''));
    const gvs = allObjs.filter(o => o.type === 'gslb vserver' && !o.implicit);
    for (const gv of gvs) {
      const mem = out('gslb vserver', gv.name).filter(r => r.kind === 'member');
      const doms = out('gslb vserver', gv.name).filter(r => r.kind === 'domain');
      const isBackup = inc('gslb vserver', gv.name).some(r => r.kind === 'backup');
      if (!doms.length && !isBackup) f('warnung', 'gslb', T(`GSLB vServer „${gv.name}“ hat keine Domain, er beantwortet keine DNS-Anfrage.`, `GSLB vServer "${gv.name}" has no domain, it answers no DNS query.`), gv);
      if (!mem.length) f('warnung', 'gslb', T(`GSLB vServer „${gv.name}“ hat keine GSLB-Services, er ist DOWN.`, `GSLB vServer "${gv.name}" has no GSLB services, it is DOWN.`), gv);
      for (const m of mem) {
        const x = gslbSvc(m.tn), so = x.g;
        if (!so || so.implicit) { f('fehler', 'gslb', T(`GSLB vServer „${gv.name}“: GSLB-Service „${m.tn}“ ist nicht angelegt.`, `GSLB vServer "${gv.name}": GSLB service "${m.tn}" does not exist.`), gv); continue; }
      }
    }
    for (const g of allObjs.filter(o => o.type === 'gslb service' && !o.implicit)) {
      const x = gslbSvc(g.name);
      if (!x.site) f('fehler', 'gslb', T(`GSLB-Service „${g.name}“ hat keine Site.`, `GSLB service "${g.name}" has no site.`), g);
      else if (x.local === null) f('fehler', 'gslb', T(`GSLB-Service „${g.name}“: Site „${x.site}“ ist nicht angelegt.`, `GSLB service "${g.name}": site "${x.site}" does not exist.`), g);
      else if (x.local && !x.vs) f('warnung', 'gslb', T(`Lokaler GSLB-Service „${g.name}“ zeigt auf ${x.ip}:${x.port}, dort liegt auf dieser Appliance kein vServer. IP und Port prüfen.`, `Local GSLB service "${g.name}" points to ${x.ip}:${x.port}, but this appliance has no vServer there. Check IP and port.`), g);
      else if (x.local === false && !x.mons.length) {
        const so = O('gslb site', x.site), mep = String(lc(so.opts, 'metricExchange') || 'ENABLED').toUpperCase();
        if (mep === 'DISABLED') f('fehler', 'gslb', T(`Entfernter GSLB-Service „${g.name}“ ohne Monitor, und Site „${x.site}“ tauscht keine Metriken aus (MEP aus): Er gilt als DOWN.`, `Remote GSLB service "${g.name}" has no monitor and site "${x.site}" exchanges no metrics (MEP off): it counts as DOWN.`), g);
        else f('hinweis', 'gslb', T(`Entfernter GSLB-Service „${g.name}“ ohne Monitor: Sein Zustand kommt nur über MEP von Site „${x.site}“. Ist MEP aus, gilt er als DOWN.`, `Remote GSLB service "${g.name}" has no monitor: its state comes only via MEP from site "${x.site}". With MEP off, it counts as DOWN.`), g);
      }
      if (!inc('gslb service', g.name).some(r => r.ft === 'gslb vserver')) f('hinweis', 'gslb', T(`GSLB-Service „${g.name}“ hängt an keinem GSLB vServer.`, `GSLB service "${g.name}" is not bound to any GSLB vServer.`), g);
      if (state(g) === 'DISABLED') f('hinweis', 'status', T(`GSLB-Service „${g.name}“ ist deaktiviert.`, `GSLB service "${g.name}" is disabled.`), g);
    }
    if (gvs.some(gv => out('gslb vserver', gv.name).some(r => r.kind === 'domain')) && !hasAdns)
      f('hinweis', 'gslb', T('GSLB-Domains, aber kein ADNS-Service: Die Appliance beantwortet DNS-Anfragen für diese Domains nur, wenn ein ADNS-Service (oder DNS-Proxy) eingerichtet ist.', 'GSLB domains, but no ADNS service: the appliance answers DNS queries for these domains only if an ADNS service (or DNS proxy) is configured.'));
    for (const r of paths) if (r.srvState === 'DISABLED' && !r.gslb) { const o = O(r.memberType, r.member); f('hinweis', 'status', T(`Server ${r.server}:${r.port} in „${r.member}“ ist deaktiviert.`, `Server ${r.server}:${r.port} in "${r.member}" is disabled.`), o); }
    const seen = new Set();
    const uniqF = findings.filter(x => { const k = x.level + x.text; if (seen.has(k)) return false; seen.add(k); return true; });

    const objects = allObjs.filter(o => !o.implicit || ['lb vserver', 'cs vserver', 'serviceGroup', 'server'].includes(o.type)).map(o => ({
      type: o.type, name: o.name, detail: o.type === 'server' ? o.pos[0] : o.pos.join(' '), comment: lc(o.opts, 'comment') || '', implicit: o.implicit
    }));

    return { meta, objs, rel, paths, dns, certs: certList, policies: polList, findings: uniqF, objects, out, inc, get, text, lines };
  }
  return { parse, tokenize, parseLine };
})();

