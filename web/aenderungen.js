/* NetScaler Inventory · © 2026 r33net.de · SPDX-License-Identifier: MIT */
/* NetScaler-Inventar: erzeugt CLI-Befehle samt Rückweg, spielt Befehle auf eine Konfiguration (Simulation)
   und vergleicht zwei Stände. Nutzt NSParser und T() aus modell.js. */
'use strict';
const NSChanges = (() => {
  const q = v => { v = String(v ?? ''); return /[\s"\\]/.test(v) || v === '' ? '"' + v.replace(/(["\\])/g, '\\$1') + '"' : v; };
  const K = (t, n) => t.toLowerCase() + '|' + n;
  const sslKind = t => /vserver$/.test(t) ? 'vserver' : t;
  const addLine = o => o && (o.lines.find(l => /^add /i.test(l.raw)) || {}).raw;
  const uniqSorted = lines => { const m = new Map(); for (const l of lines) if (l && !m.has(l.no)) m.set(l.no, l); return [...m.values()].sort((a, b) => a.no - b.no).map(l => l.raw); };
  const rebuild = toks => toks.map(t => t.q ? q(t.v) : t.v).join(' ');
  const res = title => ({ title, cmds: [], pre: [], rollback: [], notes: [], warn: [], error: '' });
  const isIp = v => /^(\d{1,3}\.){3}\d{1,3}$/.test(v) && v.split('.').every(x => +x <= 255);
  const isName = v => /^[A-Za-z0-9_][A-Za-z0-9_#.:@=-]*$/.test(v);
  const objs = R => [...R.objs.values()].filter(o => !o.implicit);
  const serverUsers = (R, srv) => R.inc('server', srv);
  function membersOf(R, type, name) {
    if (type === 'serviceGroup') return R.out('serviceGroup', name).filter(r => r.kind === 'server');
    return R.out('lb vserver', name).filter(r => r.kind === 'member');
  }

  // ---------- Server aus LB/Servicegroup entfernen ----------
  function removeMember(R, { memberType, member, server, port, keepServer }) {
    const c = res(T(`Server ${server} aus ${member} entfernen`, `Remove server ${server} from ${member}`));
    if (memberType === 'serviceGroup') {
      const lbs = R.inc('serviceGroup', member).filter(r => r.kind === 'member').map(r => r.fn);
      const mem = membersOf(R, 'serviceGroup', member);
      const rel = mem.find(r => r.tn === server && String(r.info.port) === String(port));
      if (!rel) { c.error = T('Diesen Member gibt es (nicht mehr).', 'This member does not exist (any more).'); return c; }
      c.last = mem.length <= 1; c.lbs = lbs;
      if (lbs.length > 1) c.warn.push(T(`Die Servicegroup ${member} hängt an ${lbs.length} vServern (${lbs.join(', ')}), der Server fällt überall weg.`, `Service group ${member} is bound to ${lbs.length} vServers (${lbs.join(', ')}), the server is removed from all of them.`));
      c.pre.push(`disable serviceGroup ${q(member)} ${q(server)} ${port} -delay 300 -graceFul YES`);
      c.cmds.push(`unbind serviceGroup ${q(member)} ${q(server)} ${port}`);
      const rb = [rel.ln];
      const others = serverUsers(R, server).filter(r => r !== rel);
      if (!others.length && !keepServer) { c.cmds.push(`rm server ${q(server)}`); rb.unshift(R.get('server', server).lines.find(l => /^add /i.test(l.raw))); }
      else if (others.length) c.notes.push(T(`Server ${server} bleibt bestehen, er wird noch von ${others.map(r => r.fn).join(', ')} genutzt.`, `Server ${server} stays, it is still used by ${others.map(r => r.fn).join(', ')}.`));
      c.rollback = uniqSorted(rb);
      if (c.last) c.warn.push(T(`${server} ist der letzte Server in ${member}. Danach ist ${lbs.join(', ') || 'der vServer'} DOWN.`, `${server} is the last server in ${member}. Afterwards ${lbs.join(', ') || 'the vServer'} is DOWN.`));
    } else {
      const svc = R.get('service', member);
      if (!svc) { c.error = T('Diesen Service gibt es (nicht mehr).', 'This service does not exist (any more).'); return c; }
      const lbs = R.inc('service', member).filter(r => r.kind === 'member').map(r => r.fn);
      const siblings = lbs[0] ? membersOf(R, 'lb vserver', lbs[0]) : [];
      c.last = siblings.length <= 1; c.lbs = lbs;
      c.pre.push(`disable service ${q(member)} 300 -graceFul YES`);
      for (const l of lbs) c.cmds.push(`unbind lb vserver ${q(l)} ${q(member)}`);
      c.cmds.push(`rm service ${q(member)}`);
      const rb = [...svc.lines];
      const srv = svc.pos[0];
      if (serverUsers(R, srv).length <= 1 && !keepServer) { c.cmds.push(`rm server ${q(srv)}`); rb.push(...(R.get('server', srv) ? R.get('server', srv).lines.filter(l => /^add /i.test(l.raw)) : [])); }
      else if (serverUsers(R, srv).length > 1) c.notes.push(T(`Server ${srv} bleibt bestehen, er wird noch woanders genutzt.`, `Server ${srv} stays, it is used elsewhere.`));
      const sslS = R.get('ssl service', member); if (sslS) rb.push(...sslS.lines);
      c.rollback = uniqSorted(rb);
      if (c.last) c.warn.push(T(`${member} ist der letzte Service in ${lbs[0]}. Danach ist der vServer DOWN.`, `${member} is the last service in ${lbs[0]}. Afterwards the vServer is DOWN.`));
    }
    c.cmds.push('save ns config');
    return c;
  }

  // ---------- LB vServer komplett abbauen ----------
  const REMOVABLE = ['serviceGroup', 'service', 'server', 'lb monitor', 'ssl certKey', 'ssl cipher', 'responder policy', 'rewrite policy', 'responder action', 'rewrite action', 'cs action', 'cs policy'];
  function teardownLB(R, lbName) {
    const c = res(T(`LB vServer ${lbName} komplett abbauen`, `Remove LB vServer ${lbName} completely`));
    const lb = R.get('lb vserver', lbName);
    if (!lb || lb.implicit) { c.error = T('Diesen LB vServer gibt es (nicht mehr).', 'This LB vServer does not exist (any more).'); return c; }
    const rm = new Map(); const put = (t, n) => { const o = R.get(t, n); if (o && !o.implicit) rm.set(K(t, n), o); };
    put('lb vserver', lbName);
    for (const r of R.inc('lb vserver', lbName).filter(r => r.kind === 'target')) {
      if (R.inc('cs action', r.fn).filter(p => p.kind === 'action').every(p => true)) put('cs action', r.fn);
      for (const p of R.inc('cs action', r.fn)) if (p.kind === 'action') put('cs policy', p.fn);
    }
    let changed = true;
    while (changed) {
      changed = false;
      for (const o of [...rm.values()]) for (const r of R.out(o.type, o.name)) {
        if (['backup', 'sslprofile'].includes(r.kind) || !REMOVABLE.includes(r.tt) || rm.has(K(r.tt, r.tn))) continue;
        const child = R.get(r.tt, r.tn); if (!child || child.implicit) continue;
        if (R.inc(r.tt, r.tn).every(u => rm.has(K(u.ft, u.fn)))) { rm.set(K(r.tt, r.tn), child); changed = true; }
      }
    }
    const has = t => [...rm.values()].filter(o => o.type === t).map(o => o.name);
    const rb = [...lb.lines];
    const sslv = R.get('ssl vserver', lbName); if (sslv) rb.push(...sslv.lines);
    const rbExtra = [];
    for (const r of R.inc('lb vserver', lbName)) {
      if (r.kind === 'default') { c.cmds.push(`unbind cs vserver ${q(r.fn)} -lbvserver ${q(lbName)}`); rb.push(r.ln); c.warn.push(T(`CS vServer ${r.fn} verliert seinen Standard-LB, Anfragen ohne passende Policy laufen danach ins Leere.`, `CS vServer ${r.fn} loses its default LB, requests without a matching policy will fail afterwards.`)); }
      if (r.kind === 'backup') { c.cmds.push(`unset lb vserver ${q(r.fn)} -backupVServer`); rbExtra.push(`set lb vserver ${q(r.fn)} -backupVServer ${q(lbName)}`); }
    }
    for (const p of has('cs policy')) for (const r of R.inc('cs policy', p).filter(r => r.kind === 'policy')) { c.cmds.push(`unbind cs vserver ${q(r.fn)} -policyName ${q(p)}`); rb.push(r.ln); }
    for (const o of objs(R)) if (o.type === 'cs vserver') for (const r of R.out('cs vserver', o.name)) if (r.kind === 'policy' && r.info.target === lbName && !rm.has(K(r.tt, r.tn))) { c.cmds.push(`unbind cs vserver ${q(o.name)} -policyName ${q(r.tn)}`); rb.push(r.ln); }
    for (const [t, cmd] of [['cs policy', 'rm cs policy'], ['cs action', 'rm cs action']]) for (const n of has(t)) { c.cmds.push(`${cmd} ${q(n)}`); rb.push(...R.get(t, n).lines); }
    c.cmds.push(`rm lb vserver ${q(lbName)}`);
    const order = [['responder policy', 'rm responder policy'], ['rewrite policy', 'rm rewrite policy'], ['responder action', 'rm responder action'], ['rewrite action', 'rm rewrite action'], ['serviceGroup', 'rm serviceGroup'], ['service', 'rm service'], ['server', 'rm server'], ['lb monitor', 'rm lb monitor'], ['ssl cipher', 'rm ssl cipher']];
    for (const [t, cmd] of order) for (const n of has(t)) { c.cmds.push(`${cmd} ${q(n)}`); rb.push(...R.get(t, n).lines); const s = R.get('ssl ' + t, n); if (s) rb.push(...s.lines); }
    const certs = has('ssl certKey').sort((a, b) => R.inc('ssl certKey', a).filter(r => r.kind === 'chain').length - R.inc('ssl certKey', b).filter(r => r.kind === 'chain').length);
    for (const n of certs) {
      if (R.out('ssl certKey', n).some(r => r.kind === 'chain')) c.cmds.push(`unlink ssl certKey ${q(n)}`);
      c.cmds.push(`rm ssl certKey ${q(n)}`); rb.push(...R.get('ssl certKey', n).lines);
      const o = R.get('ssl certKey', n), files = [o.opts.cert, o.opts.key].filter(v => typeof v === 'string');
      if (files.length) c.notes.push(T(`Die Dateien von ${n} bleiben in /nsconfig/ssl liegen: ${files.join(', ')}`, `The files of ${n} stay in /nsconfig/ssl: ${files.join(', ')}`));
    }
    const ip = lb.pos[1];
    if (ip && ip !== '0.0.0.0') {
      const others = objs(R).filter(o => /vserver$/.test(o.type) && o.name !== lbName && o.pos[1] === ip);
      const nsip = R.get('ns ip', ip);
      if (!others.length) {
        for (const d of objs(R).filter(o => o.type === 'dns addRec' && o.pos[0] === ip)) {
          c.cmds.push(`rm dns addRec ${q(d.name)} ${ip}`); rb.push(...d.lines);
          for (const x of objs(R).filter(o => o.type === 'dns cnameRec' && o.pos[0] === d.name)) c.warn.push(T(`CNAME ${x.name} zeigt auf ${d.name} und läuft danach ins Leere.`, `CNAME ${x.name} points to ${d.name} and will be dangling afterwards.`));
        }
        if (nsip && !nsip.implicit) { c.cmds.push(`rm ns ip ${ip}`); rb.push(...nsip.lines); c.notes.push(T(`Meldet „rm ns ip ${ip}“ einen Fehler, ist die VIP schon mit dem vServer verschwunden, unkritisch.`, `If "rm ns ip ${ip}" reports an error, the VIP was already removed with the vServer, harmless.`)); }
      } else c.notes.push(T(`VIP ${ip} bleibt, sie wird noch von ${others.map(o => o.name).join(', ')} genutzt.`, `VIP ${ip} stays, it is still used by ${others.map(o => o.name).join(', ')}.`));
    }
    for (const r of R.out('lb vserver', lbName)) {
      if (r.kind === 'backup') c.notes.push(T(`Backup-vServer ${r.tn} bleibt bestehen, bei Bedarf separat abbauen.`, `Backup vServer ${r.tn} stays, remove it separately if needed.`));
      else if (r.kind === 'sslprofile') c.notes.push(T(`SSL-Profil ${r.tn} bleibt bestehen.`, `SSL profile ${r.tn} stays.`));
      else if (REMOVABLE.includes(r.tt) && !rm.has(K(r.tt, r.tn)) && R.get(r.tt, r.tn) && !R.get(r.tt, r.tn).implicit) c.notes.push(T(`${r.tt} ${r.tn} bleibt, es wird noch woanders genutzt.`, `${r.tt} ${r.tn} stays, it is used elsewhere.`));
    }
    for (const sg of has('serviceGroup')) for (const r of R.out('serviceGroup', sg)) if (r.kind === 'server' && !rm.has(K('server', r.tn))) c.notes.push(T(`Server ${r.tn} bleibt, er wird noch woanders genutzt.`, `Server ${r.tn} stays, it is used elsewhere.`));
    for (const x of rm.values()) for (const g of (R.paths || []).filter(p => p.gslb && p.lb === x.name && p.lbType === x.type))
      c.warn.push(T(`GSLB-Service ${g.member} (${g.entry}, Site ${g.site}) zeigt auf ${x.name}. Danach hat er auf dieser Appliance kein Ziel mehr, den GSLB-Service vorher anpassen oder entfernen.`, `GSLB service ${g.member} (${g.entry}, site ${g.site}) points to ${x.name}. Afterwards it has no target on this appliance, adjust or remove the GSLB service first.`));
    c.warn = [...new Set(c.warn)];
    c.cmds.push('save ns config');
    c.removed = [...rm.values()].map(o => ({ type: o.type, name: o.name }));
    c.rollback = uniqSorted(rb).concat(rbExtra);
    c.notes = [...new Set(c.notes)];
    return c;
  }

  // ---------- Content Switch (Einstieg) abbauen ----------
  function teardownCS(R, { cs, withLbs }) {
    const c = res(withLbs ? T(`Content Switch ${cs} mit allen LB dahinter abbauen`, `Remove content switch ${cs} with all LBs behind it`) : T(`Content Switch ${cs} abbauen`, `Remove content switch ${cs}`));
    const o = R.get('cs vserver', cs);
    if (!o || o.implicit) { c.error = T('Diesen CS vServer gibt es (nicht mehr).', 'This CS vServer does not exist (any more).'); return c; }
    const rm = new Map(); const put = (t, n) => { const x = R.get(t, n); if (x && !x.implicit) rm.set(K(t, n), x); };
    put('cs vserver', cs);
    // Ziel-LBs dieses CS (Standard, Policies über Actions, -targetLBVserver)
    const targets = new Set();
    for (const r of R.out('cs vserver', cs)) {
      if (r.kind === 'default') targets.add(r.tn);
      if (r.kind === 'policy' && r.info.target) targets.add(r.info.target);
      if (r.kind === 'policy' && r.tt === 'cs policy') { const p = R.get('cs policy', r.tn); const a = p && (p.opts.action || ''); const ao = a && R.get('cs action', a); if (ao && ao.opts.targetLBVserver) targets.add(ao.opts.targetLBVserver); }
    }
    const allow = REMOVABLE.concat(withLbs ? ['lb vserver'] : []);
    let changed = true;
    while (changed) {
      changed = false;
      for (const x of [...rm.values()]) for (const r of R.out(x.type, x.name)) {
        if (['backup', 'sslprofile'].includes(r.kind) || !allow.includes(r.tt) || rm.has(K(r.tt, r.tn))) continue;
        const child = R.get(r.tt, r.tn); if (!child || child.implicit) continue;
        if (R.inc(r.tt, r.tn).every(u => rm.has(K(u.ft, u.fn)))) { rm.set(K(r.tt, r.tn), child); changed = true; }
      }
      // LB, auf die nur noch zu löschende CS-Actions/-vServer zeigen
      if (withLbs) for (const lb of targets) if (!rm.has(K('lb vserver', lb)) && R.get('lb vserver', lb) && !R.get('lb vserver', lb).implicit && R.inc('lb vserver', lb).every(u => rm.has(K(u.ft, u.fn)) || (u.kind === 'backup' && rm.has(K('lb vserver', u.fn))))) { put('lb vserver', lb); changed = true; }
    }
    const has = t => [...rm.values()].filter(x => x.type === t).map(x => x.name);
    const rb = []; const rbExtra = [];
    const pushLines = (t, n) => { const x = R.get(t, n); if (x) rb.push(...x.lines); for (const st of ['ssl vserver', 'ssl ' + t]) { const y = R.get(st, n); if (y && y !== x) rb.push(...y.lines); } };
    // andere LBs, die einen zu löschenden LB als Backup nutzen
    for (const lb of has('lb vserver')) for (const r of R.inc('lb vserver', lb)) if (r.kind === 'backup' && !rm.has(K('lb vserver', r.fn))) { c.cmds.push(`unset lb vserver ${q(r.fn)} -backupVServer`); rbExtra.push(`set lb vserver ${q(r.fn)} -backupVServer ${q(lb)}`); }
    // CS-Policies, die an weiteren (bleibenden) CS hängen: nur von diesem CS lösen geht über rm cs vserver
    c.cmds.push(`rm cs vserver ${q(cs)}`); pushLines('cs vserver', cs);
    for (const [t, cmd] of [['cs policy', 'rm cs policy'], ['cs action', 'rm cs action'], ['lb vserver', 'rm lb vserver'], ['responder policy', 'rm responder policy'], ['rewrite policy', 'rm rewrite policy'], ['responder action', 'rm responder action'], ['rewrite action', 'rm rewrite action'], ['serviceGroup', 'rm serviceGroup'], ['service', 'rm service'], ['server', 'rm server'], ['lb monitor', 'rm lb monitor'], ['ssl cipher', 'rm ssl cipher']])
      for (const n of has(t)) { c.cmds.push(`${cmd} ${q(n)}`); pushLines(t, n); }
    // Bindungs-Zeilen anderer Objekte, die mit wegfallen (z. B. bind lb vserver … an gelöschte Policy)
    for (const x of rm.values()) for (const r of R.inc(x.type, x.name)) if (r.ln) rb.push(r.ln);
    const certs = has('ssl certKey').sort((a, b) => R.inc('ssl certKey', a).filter(r => r.kind === 'chain').length - R.inc('ssl certKey', b).filter(r => r.kind === 'chain').length);
    for (const n of certs) {
      if (R.out('ssl certKey', n).some(r => r.kind === 'chain')) c.cmds.push(`unlink ssl certKey ${q(n)}`);
      c.cmds.push(`rm ssl certKey ${q(n)}`); pushLines('ssl certKey', n);
      const x = R.get('ssl certKey', n), files = [x.opts.cert, x.opts.key].filter(v => typeof v === 'string');
      if (files.length) c.notes.push(T(`Die Dateien von ${n} bleiben in /nsconfig/ssl liegen: ${files.join(', ')}`, `The files of ${n} stay in /nsconfig/ssl: ${files.join(', ')}`));
    }
    // VIPs und DNS der gelöschten vServer
    const vips = new Set([o.pos[1], ...has('lb vserver').map(n => R.get('lb vserver', n).pos[1])].filter(ip => ip && ip !== '0.0.0.0'));
    for (const ip of vips) {
      const others = objs(R).filter(x => /vserver$/.test(x.type) && !rm.has(K(x.type, x.name)) && x.pos[1] === ip);
      if (others.length) { c.notes.push(T(`VIP ${ip} bleibt, sie wird noch von ${others.map(x => x.name).join(', ')} genutzt.`, `VIP ${ip} stays, it is still used by ${others.map(x => x.name).join(', ')}.`)); continue; }
      for (const d of objs(R).filter(x => x.type === 'dns addRec' && x.pos[0] === ip)) {
        c.cmds.push(`rm dns addRec ${q(d.name)} ${ip}`); rb.push(...d.lines);
        for (const x of objs(R).filter(y => y.type === 'dns cnameRec' && y.pos[0] === d.name)) c.warn.push(T(`CNAME ${x.name} zeigt auf ${d.name} und läuft danach ins Leere.`, `CNAME ${x.name} points to ${d.name} and will be dangling afterwards.`));
      }
      const nsip = R.get('ns ip', ip);
      if (nsip && !nsip.implicit) { c.cmds.push(`rm ns ip ${ip}`); rb.push(...nsip.lines); c.notes.push(T(`Meldet „rm ns ip ${ip}“ einen Fehler, ist die VIP schon mit dem vServer verschwunden, unkritisch.`, `If "rm ns ip ${ip}" reports an error, the VIP was already removed with the vServer, harmless.`)); }
    }
    // was bleibt
    for (const lb of targets) if (!rm.has(K('lb vserver', lb)) && R.get('lb vserver', lb)) {
      const x = R.get('lb vserver', lb), addr = x.pos[1] && x.pos[1] !== '0.0.0.0';
      if (withLbs) c.notes.push(T(`LB vServer ${lb} bleibt, er wird noch woanders genutzt.`, `LB vServer ${lb} stays, it is used elsewhere.`));
      else if (!addr && R.inc('lb vserver', lb).every(u => u.fn === cs || rm.has(K(u.ft, u.fn)))) c.warn.push(T(`LB vServer ${lb} bleibt stehen, ist danach aber über nichts mehr erreichbar (keine eigene VIP).`, `LB vServer ${lb} stays but is no longer reachable afterwards (no VIP of its own).`));
    }
    for (const x of rm.values()) for (const r of R.out(x.type, x.name)) if (r.kind === 'sslprofile') c.notes.push(T(`SSL-Profil ${r.tn} bleibt bestehen.`, `SSL profile ${r.tn} stays.`));
    for (const lb of has('lb vserver')) for (const r of R.out('lb vserver', lb)) if (r.kind === 'backup' && !rm.has(K('lb vserver', r.tn))) c.notes.push(T(`Backup-vServer ${r.tn} bleibt bestehen, bei Bedarf separat abbauen.`, `Backup vServer ${r.tn} stays, remove it separately if needed.`));
    for (const x of rm.values()) for (const g of (R.paths || []).filter(p => p.gslb && p.lb === x.name && p.lbType === x.type))
      c.warn.push(T(`GSLB-Service ${g.member} (${g.entry}, Site ${g.site}) zeigt auf ${x.name}. Danach hat er auf dieser Appliance kein Ziel mehr, den GSLB-Service vorher anpassen oder entfernen.`, `GSLB service ${g.member} (${g.entry}, site ${g.site}) points to ${x.name}. Afterwards it has no target on this appliance, adjust or remove the GSLB service first.`));
    c.warn = [...new Set(c.warn)];
    c.cmds.push('save ns config');
    c.removed = [...rm.values()].map(x => ({ type: x.type, name: x.name }));
    c.rollback = uniqSorted(rb).concat(rbExtra, 'save ns config');
    c.notes = [...new Set(c.notes)];
    c.targets = [...targets];
    return c;
  }

  // ---------- Server hinzufügen ----------
  function addServer(R, { lb, sg, name, ip, port, comment, disabled }) {
    name = (name || '').trim(); ip = (ip || '').trim(); port = String(port || '').trim();
    const c = res(T(`Server ${name || '…'} zu ${sg || lb} hinzufügen`, `Add server ${name || '…'} to ${sg || lb}`));
    if (!name || !isName(name)) { c.error = T('Bitte einen Servernamen ohne Leerzeichen angeben.', 'Please enter a server name without spaces.'); return c; }
    if (!isIp(ip) && !/^[0-9a-f:]+:[0-9a-f:.]*$/i.test(ip) && !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(ip)) { c.error = T('Bitte eine gültige IP oder einen FQDN angeben.', 'Please enter a valid IP or FQDN.'); return c; }
    if (!/^\d+$/.test(port) || +port < 1 || +port > 65535) { c.error = T('Bitte einen gültigen Port angeben (1–65535).', 'Please enter a valid port (1–65535).'); return c; }
    const servers = objs(R).filter(o => o.type === 'server');
    const byName = R.get('server', name), byIp = servers.find(s => s.pos[0] === ip);
    let srv = name; const rbTail = [];
    if (byName && !byName.implicit && byName.pos[0] !== ip) { c.error = T(`Server ${name} gibt es schon mit ${byName.pos[0]}.`, `Server ${name} already exists with ${byName.pos[0]}.`); return c; }
    if (byIp && byIp.name !== name) { srv = byIp.name; c.warn.push(T(`Die IP ${ip} ist schon als Server ${byIp.name} angelegt, der wird verwendet (NetScaler erlaubt dieselbe IP nicht zweimal).`, `IP ${ip} already exists as server ${byIp.name}, it is reused (NetScaler does not allow the same IP twice).`)); }
    else if (!byName || byName.implicit) { c.cmds.push(`add server ${q(name)} ${ip}` + (comment ? ` -comment ${q(comment)}` : '')); rbTail.push(`rm server ${q(name)}`); }
    if (sg) {
      if (membersOf(R, 'serviceGroup', sg).some(r => r.tn === srv && String(r.info.port) === port)) { c.error = T(`${srv}:${port} ist schon Member von ${sg}.`, `${srv}:${port} is already a member of ${sg}.`); return c; }
      c.cmds.push(`bind serviceGroup ${q(sg)} ${q(srv)} ${port}` + (disabled ? ' -state DISABLED' : ''));
      c.rollback.push(`unbind serviceGroup ${q(sg)} ${q(srv)} ${port}`);
      if (disabled) c.notes.push(T(`Zum Aktivieren später: enable serviceGroup ${sg} ${srv} ${port}`, `To enable it later: enable serviceGroup ${sg} ${srv} ${port}`));
      const lbs = R.inc('serviceGroup', sg).filter(r => r.kind === 'member').map(r => r.fn);
      if (lbs.length > 1) c.warn.push(T(`Die Servicegroup hängt an ${lbs.join(', ')}, der Server kommt überall dazu.`, `The service group is bound to ${lbs.join(', ')}, the server is added to all of them.`));
    } else {
      const sib = membersOf(R, 'lb vserver', lb).map(r => R.get('service', r.tn)).find(o => o && !o.implicit);
      if (!sib) { c.error = T('Der LB hat weder Servicegroup noch Service als Vorlage.', 'The LB has neither a service group nor a service to copy from.'); return c; }
      const svcName = 'svc_' + srv.replace(/^srv_/, '') + '_' + port;
      if (R.get('service', svcName)) { c.error = T(`Service ${svcName} gibt es schon.`, `Service ${svcName} already exists.`); return c; }
      const t = NSParser.tokenize(addLine(sib));
      t[2] = { v: svcName, q: false }; t[3] = { v: srv, q: false }; t[5] = { v: port, q: false };
      const ci = t.findIndex(x => !x.q && /^-comment$/i.test(x.v)); if (ci > 0) t.splice(ci, 2);
      c.cmds.push(rebuild(t) + (disabled ? ' -state DISABLED' : ''));
      for (const l of sib.lines) if (/^bind (ssl )?service /i.test(l.raw)) { const bt = NSParser.tokenize(l.raw); bt[/^bind ssl/i.test(l.raw) ? 3 : 2] = { v: svcName, q: false }; c.cmds.push(rebuild(bt)); }
      const lbs = R.inc('service', sib.name).filter(r => r.kind === 'member').map(r => r.fn);
      for (const l of lbs.length ? lbs : [lb]) c.cmds.push(`bind lb vserver ${q(l)} ${q(svcName)}`);
      c.notes.push(T(`Service ${svcName} übernimmt Protokoll, Optionen, Monitore und SSL-Bindungen von ${sib.name}.`, `Service ${svcName} copies protocol, options, monitors and SSL bindings from ${sib.name}.`));
      c.rollback.push(...(lbs.length ? lbs : [lb]).map(l => `unbind lb vserver ${q(l)} ${q(svcName)}`), `rm service ${q(svcName)}`);
    }
    c.rollback.push(...rbTail);
    c.cmds.push('save ns config');
    return c;
  }

  // Leerer LB: neue Servicegroup mit erstem Server
  function addFirstServer(R, { lb, name, ip, port, comment, disabled, monitor }) {
    const o = R.get('lb vserver', lb);
    const sg = 'sg_' + lb.replace(/^lb_vs_/, '');
    const c = addServer(R, { sg: sg, name, ip, port, comment, disabled });
    c.title = T(`Servicegroup ${sg} mit Server ${name} an ${lb}`, `Service group ${sg} with server ${name} on ${lb}`);
    if (/schon Member|already a member/.test(c.error)) c.error = '';
    if (c.error) return c;
    if (R.get('serviceGroup', sg)) { c.error = T(`Servicegroup ${sg} gibt es schon, bitte dort hinzufügen.`, `Service group ${sg} already exists, please add the server there.`); return c; }
    const proto = (o.pos[0] || 'HTTP').toUpperCase();
    c.cmds = c.cmds.filter(l => !/^save/.test(l));
    c.cmds.splice(c.cmds.findIndex(l => /^bind serviceGroup/.test(l)), 0, `add serviceGroup ${q(sg)} ${proto}`);
    if (monitor) c.cmds.push(`bind serviceGroup ${q(sg)} -monitorName ${q(monitor)}`);
    c.cmds.push(`bind lb vserver ${q(lb)} ${q(sg)}`, 'save ns config');
    c.rollback = [`unbind lb vserver ${q(lb)} ${q(sg)}`, `rm serviceGroup ${q(sg)}`, ...c.rollback.filter(l => !/serviceGroup/.test(l))];
    if (!monitor) c.notes.push(T('Ohne Monitor prüft der NetScaler nur per Ping/TCP. Monitor später: bind serviceGroup ' + sg + ' -monitorName <monitor>', 'Without a monitor NetScaler only checks via ping/TCP. Add one later: bind serviceGroup ' + sg + ' -monitorName <monitor>'));
    return c;
  }

  // ---------- Zertifikat tauschen ----------
  function swapCert(R, { cert, mode, newName, certFile, keyFile, inter, noDomainCheck }) {
    const c = res(T(`Zertifikat ${cert} tauschen`, `Replace certificate ${cert}`));
    const o = R.get('ssl certKey', cert);
    if (!o || o.implicit) { c.error = T('Dieses Zertifikat gibt es (nicht mehr).', 'This certificate does not exist (any more).'); return c; }
    certFile = (certFile || '').trim(); keyFile = (keyFile || '').trim();
    if (!certFile) { c.error = T('Bitte den Dateinamen des neuen Zertifikats angeben (liegt in /nsconfig/ssl).', 'Please enter the file name of the new certificate (in /nsconfig/ssl).'); return c; }
    const binds = R.inc('ssl certKey', cert).filter(r => r.kind === 'cert' || r.kind === 'ca');
    const chain = R.out('ssl certKey', cert).filter(r => r.kind === 'chain').map(r => r.tn);
    if (mode !== 'new') {
      c.title = T(`Zertifikat ${cert} aktualisieren (gleicher Name)`, `Update certificate ${cert} (same name)`);
      c.cmds.push(`update ssl certKey ${q(cert)} -cert ${q(certFile)}` + (keyFile ? ` -key ${q(keyFile)}` : '') + (noDomainCheck ? ' -noDomainCheck' : ''));
      c.rollback.push(`update ssl certKey ${q(cert)} -cert ${q(o.opts.cert || '')}` + (typeof o.opts.key === 'string' ? ` -key ${q(o.opts.key)}` : '') + ' -noDomainCheck');
      if (inter && !chain.includes(inter)) {
        c.cmds.push(...(chain.length ? [`unlink ssl certKey ${q(cert)}`] : []), `link ssl certKey ${q(cert)} ${q(inter)}`);
        c.rollback.unshift(`unlink ssl certKey ${q(cert)}`, ...(chain.length ? [`link ssl certKey ${q(cert)} ${q(chain[0])}`] : []));
      }
      c.notes.push(binds.length ? T(`Alle Bindungen bleiben erhalten (${binds.map(b => b.fn).join(', ')}).`, `All bindings are kept (${binds.map(b => b.fn).join(', ')}).`) : T('Das Zertifikat ist nirgends gebunden.', 'The certificate is not bound anywhere.'));
      if (o.opts.passcrypt) c.notes.push(T('Der alte Key ist verschlüsselt. Hat der neue ein Kennwort, „-password“ anhängen, die CLI fragt es ab.', 'The old key is encrypted. If the new one has a passphrase, append "-password", the CLI will prompt for it.'));
    } else {
      newName = (newName || '').trim();
      if (!newName || !isName(newName)) { c.error = T('Bitte einen neuen CertKey-Namen ohne Leerzeichen angeben.', 'Please enter a new certKey name without spaces.'); return c; }
      if (R.get('ssl certKey', newName)) { c.error = T(`CertKey ${newName} gibt es schon.`, `CertKey ${newName} already exists.`); return c; }
      c.title = T(`Zertifikat ${cert} durch ${newName} ersetzen`, `Replace certificate ${cert} with ${newName}`);
      c.cmds.push(`add ssl certKey ${q(newName)} -cert ${q(certFile)}` + (keyFile ? ` -key ${q(keyFile)}` : '') + ' -expiryMonitor ENABLED -notificationPeriod 30');
      if (inter) c.cmds.push(`link ssl certKey ${q(newName)} ${q(inter)}`);
      const rbB = [];
      for (const b of binds) {
        const kind = sslKind(b.ft), extra = (b.kind === 'ca' ? ' -CA' : '') + (b.info.sni ? ' -SNICert' : '');
        c.cmds.push(`unbind ssl ${kind} ${q(b.fn)} -certkeyName ${q(cert)}` + extra, `bind ssl ${kind} ${q(b.fn)} -certkeyName ${q(newName)}` + extra);
        rbB.push(`unbind ssl ${kind} ${q(b.fn)} -certkeyName ${q(newName)}` + extra, `bind ssl ${kind} ${q(b.fn)} -certkeyName ${q(cert)}` + extra);
      }
      c.rollback.push(...rbB, ...(inter ? [`unlink ssl certKey ${q(newName)}`] : []), `rm ssl certKey ${q(newName)}`);
      if (binds.length) c.warn.push(T('Zwischen unbind und bind hat der vServer kurz kein Zertifikat, die Befehle direkt hintereinander ausführen.', 'Between unbind and bind the vServer briefly has no certificate, run the commands back to back.'));
      c.notes.push(T(`Altes Zertifikat später entfernen: ${chain.length ? 'unlink ssl certKey ' + cert + ' · ' : ''}rm ssl certKey ${cert}`, `Remove the old certificate later: ${chain.length ? 'unlink ssl certKey ' + cert + ' · ' : ''}rm ssl certKey ${cert}`));
    }
    c.pre.push('shell ls -l /nsconfig/ssl/' + certFile.replace(/[^\w.\-]/g, ''));
    c.cmds.push('save ns config');
    return c;
  }

  // ---------- Wartung / IP ändern ----------
  function maintenance(R, { server, delay }) {
    const c = res(T(`Server ${server} in Wartung nehmen`, `Put server ${server} into maintenance`));
    const d = /^\d+$/.test(String(delay)) ? String(delay) : '300';
    c.cmds.push(`disable server ${q(server)} ${d} -graceFul YES`, 'save ns config');
    c.rollback.push(`enable server ${q(server)}`, 'save ns config');
    const paths = [...new Set(R.paths.filter(p => p.server === server).map(p => p.entry + ' → ' + p.lb))];
    if (paths.length) c.notes.push(T('Betroffen: ', 'Affected: ') + paths.join(', '));
    c.notes.push(T(`Der Server nimmt ${d} Sekunden lang keine neuen Verbindungen an, bestehende laufen aus (graceful).`, `For ${d} seconds the server accepts no new connections, existing ones drain (graceful).`));
    return c;
  }
  function changeIp(R, { server, ip }) {
    const c = res(T(`IP von Server ${server} ändern`, `Change IP of server ${server}`));
    const o = R.get('server', server); ip = (ip || '').trim();
    if (!isIp(ip)) { c.error = T('Bitte eine gültige IPv4-Adresse angeben.', 'Please enter a valid IPv4 address.'); return c; }
    if (!isIp(o.pos[0] || '')) { c.error = T('Der Server ist per FQDN angelegt, die IP kommt aus dem DNS.', 'The server is defined by FQDN, its IP comes from DNS.'); return c; }
    const dup = objs(R).find(s => s.type === 'server' && s.pos[0] === ip);
    if (dup) { c.error = T(`Die IP ${ip} gehört schon zu Server ${dup.name}.`, `IP ${ip} already belongs to server ${dup.name}.`); return c; }
    c.cmds.push(`set server ${q(server)} -IPAddress ${ip}`, 'save ns config');
    c.rollback.push(`set server ${q(server)} -IPAddress ${o.pos[0]}`, 'save ns config');
    c.notes.push(T('Alle Bindungen bleiben erhalten, die Monitore prüfen danach die neue IP.', 'All bindings are kept, monitors check the new IP afterwards.'));
    return c;
  }

  // ---------- Neue Anwendung ----------
  function nextCsPrio(R, cs) {
    const ps = R.out('cs vserver', cs).filter(r => r.kind === 'policy' && r.tt === 'cs policy').map(r => +r.info.prio || 0);
    return ps.length ? Math.max(...ps) + 10 : 100;
  }
  function newApp(R, a) {
    const app = (a.app || '').trim();
    const c = res(T(`Neue Anwendung ${app || '…'}`, `New application ${app || '…'}`));
    if (!app || !/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(app)) { c.error = T('Bitte einen kurzen Namen für die Anwendung angeben (Buchstaben, Ziffern, _ und -).', 'Please enter a short application name (letters, digits, _ and -).'); return c; }
    const N = { lb: 'lb_vs_' + app, sg: 'sg_' + app, mon: 'mon_' + app, csa: 'csa_' + app, csp: 'csp_' + app, ck: 'ck_' + app, http: 'cs_vs_' + app + '_http' };
    c.names = N;
    for (const [t, n] of [['lb vserver', N.lb], ['serviceGroup', N.sg]]) if (R.get(t, n)) { c.error = T(`${t} ${n} gibt es schon, bitte einen anderen Namen wählen.`, `${t} ${n} already exists, please choose another name.`); return c; }
    const bport = String(a.bport || '').trim();
    if (!/^\d+$/.test(bport) || +bport < 1 || +bport > 65535) { c.error = T('Bitte den Backend-Port angeben.', 'Please enter the backend port.'); return c; }
    // Server
    const lines = String(a.servers || '').split(/\n/).map(l => l.trim()).filter(Boolean);
    if (!lines.length) { c.error = T('Bitte mindestens einen Server angeben (je Zeile „Name IP“ oder nur die IP).', 'Please enter at least one server (one per line: "name IP" or just the IP).'); return c; }
    const srv = [];
    lines.forEach((l, i) => {
      const p = l.split(/[\s,;]+/); let name, ip;
      if (p.length === 1) { ip = p[0]; name = 'srv_' + app + '_' + String(i + 1).padStart(2, '0'); } else { name = p[0]; ip = p[1]; }
      srv.push({ name, ip });
    });
    for (const s of srv) {
      if (!isIp(s.ip) && !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(s.ip)) { c.error = T(`„${s.ip}“ ist keine gültige IP und kein FQDN.`, `"${s.ip}" is not a valid IP or FQDN.`); return c; }
      if (!isName(s.name)) { c.error = T(`„${s.name}“ ist kein gültiger Servername.`, `"${s.name}" is not a valid server name.`); return c; }
    }
    const fe = a.mode === 'cs' ? 'HTTP' : (a.proto || 'HTTP').toUpperCase();
    const be = (a.bproto || 'HTTP').toUpperCase();
    const httpish = /^(HTTP|SSL)$/.test(be);
    const comment = (a.comment || '').trim();
    const cm = comment ? ` -comment ${q(comment)}` : '';
    const rb = [];
    // 1. Server
    for (const s of srv) {
      const byIp = objs(R).find(o => o.type === 'server' && o.pos[0] === s.ip);
      if (byIp) { s.name = byIp.name; c.notes.push(T(`IP ${s.ip} gibt es schon als Server ${byIp.name}, der wird verwendet.`, `IP ${s.ip} already exists as server ${byIp.name}, it is reused.`)); continue; }
      if (R.get('server', s.name) && !R.get('server', s.name).implicit) { c.error = T(`Server ${s.name} gibt es schon mit einer anderen IP.`, `Server ${s.name} already exists with a different IP.`); return c; }
      c.cmds.push(`add server ${q(s.name)} ${s.ip}${cm}`); rb.unshift(`rm server ${q(s.name)}`);
    }
    // 2. Monitor
    let mon = a.monitor || '';
    if (mon === '__new') {
      const path = (a.monPath || '/').trim() || '/';
      mon = N.mon;
      if (R.get('lb monitor', mon)) { c.error = T(`Monitor ${mon} gibt es schon, bitte vorhandenen auswählen.`, `Monitor ${mon} already exists, please select it instead.`); return c; }
      if (httpish) c.cmds.push(`add lb monitor ${q(mon)} HTTP -respCode 200 -httpRequest ${q('GET ' + path)}${be === 'SSL' ? ' -secure YES' : ''} -LRTM DISABLED`);
      else c.cmds.push(`add lb monitor ${q(mon)} TCP -LRTM DISABLED`);
      rb.unshift(`rm lb monitor ${q(mon)}`);
    }
    // 3. Servicegroup
    c.cmds.push(`add serviceGroup ${q(N.sg)} ${be}` + (httpish ? ' -cip ENABLED X-Forwarded-For' : '') + cm);
    rb.unshift(`rm serviceGroup ${q(N.sg)}`);
    for (const s of srv) c.cmds.push(`bind serviceGroup ${q(N.sg)} ${q(s.name)} ${bport}`);
    if (mon) c.cmds.push(`bind serviceGroup ${q(N.sg)} -monitorName ${q(mon)}`);
    if (be === 'SSL' && a.beProfile) c.cmds.push(`set ssl serviceGroup ${q(N.sg)} -sslProfile ${q(a.beProfile)}`);
    // 4. LB vServer
    const lbMethod = a.method && a.method !== 'LEASTCONNECTION' ? ` -lbMethod ${a.method}` : '';
    const persist = ` -persistenceType ${a.persist || 'NONE'}`;
    let vip = '';
    if (a.mode === 'cs') {
      c.cmds.push(`add lb vserver ${q(N.lb)} ${fe === 'SSL' ? 'HTTP' : fe} 0.0.0.0 0${persist}${lbMethod}${cm}`);
    } else {
      vip = (a.vip || '').trim(); const vport = String(a.vport || '').trim();
      if (!isIp(vip)) { c.error = T('Bitte eine gültige VIP angeben.', 'Please enter a valid VIP.'); return c; }
      if (!/^\d+$/.test(vport)) { c.error = T('Bitte den Port der VIP angeben.', 'Please enter the VIP port.'); return c; }
      const clash = objs(R).find(o => /vserver$/.test(o.type) && o.pos[1] === vip && o.pos[2] === vport);
      if (clash) { c.error = T(`${vip}:${vport} ist schon von ${clash.name} belegt.`, `${vip}:${vport} is already used by ${clash.name}.`); return c; }
      c.cmds.push(`add lb vserver ${q(N.lb)} ${fe} ${vip} ${vport}${persist}${lbMethod}${cm}`);
      const known = R.get('ns ip', vip);
      if (!known) c.notes.push(T(`Die VIP ${vip} legt der NetScaler mit dem vServer automatisch an.`, `NetScaler creates VIP ${vip} automatically with the vServer.`));
    }
    rb.unshift(`rm lb vserver ${q(N.lb)}`);
    c.cmds.push(`bind lb vserver ${q(N.lb)} ${q(N.sg)}`);
    // 5. Zertifikat
    if (a.mode !== 'cs' && fe === 'SSL') {
      let ck = a.cert || '';
      if (ck === '__new') {
        const cf = (a.certFile || '').trim(), kf = (a.keyFile || '').trim();
        if (!cf || !kf) { c.error = T('Bitte Zertifikats- und Key-Datei angeben (liegen in /nsconfig/ssl).', 'Please enter certificate and key file (in /nsconfig/ssl).'); return c; }
        ck = N.ck;
        if (R.get('ssl certKey', ck)) { c.error = T(`CertKey ${ck} gibt es schon, bitte vorhandenen auswählen.`, `CertKey ${ck} already exists, please select it instead.`); return c; }
        c.cmds.push(`add ssl certKey ${q(ck)} -cert ${q(cf)} -key ${q(kf)} -expiryMonitor ENABLED -notificationPeriod 30`);
        if (a.inter) c.cmds.push(`link ssl certKey ${q(ck)} ${q(a.inter)}`);
        rb.push(...(a.inter ? [`unlink ssl certKey ${q(ck)}`] : []), `rm ssl certKey ${q(ck)}`);
      }
      if (!ck) { c.error = T('Für einen SSL-vServer bitte ein Zertifikat wählen.', 'Please choose a certificate for an SSL vServer.'); return c; }
      c.cmds.push(`bind ssl vserver ${q(N.lb)} -certkeyName ${q(ck)}`);
      if (a.feProfile) c.cmds.push(`set ssl vserver ${q(N.lb)} -sslProfile ${q(a.feProfile)}`);
    }
    // 6. Content Switch
    if (a.mode === 'cs') {
      const cs = a.cs; const val = (a.match || '').trim();
      if (!cs || !R.get('cs vserver', cs)) { c.error = T('Bitte einen CS vServer wählen.', 'Please choose a CS vServer.'); return c; }
      if (!val) { c.error = T('Bitte Hostname oder Pfad für die Regel angeben.', 'Please enter the host name or path for the rule.'); return c; }
      const rule = a.matchType === 'path' ? `HTTP.REQ.URL.PATH.STARTSWITH("${val.replace(/"/g, '')}")` : `HTTP.REQ.HOSTNAME.SET_TEXT_MODE(IGNORECASE).EQ("${val.replace(/"/g, '')}")`;
      const prio = /^\d+$/.test(String(a.prio || '')) ? String(a.prio) : String(nextCsPrio(R, cs));
      const taken = R.out('cs vserver', cs).find(r => r.kind === 'policy' && r.tt === 'cs policy' && String(r.info.prio) === prio);
      if (taken) { c.error = T(`Priorität ${prio} ist am ${cs} schon von ${taken.tn} belegt.`, `Priority ${prio} on ${cs} is already used by ${taken.tn}.`); return c; }
      c.cmds.push(`add cs action ${q(N.csa)} -targetLBVserver ${q(N.lb)}`, `add cs policy ${q(N.csp)} -rule ${q(rule)} -action ${q(N.csa)}`, `bind cs vserver ${q(cs)} -policyName ${q(N.csp)} -priority ${prio}`);
      rb.unshift(`unbind cs vserver ${q(cs)} -policyName ${q(N.csp)}`, `rm cs policy ${q(N.csp)}`, `rm cs action ${q(N.csa)}`);
      const csObj = R.get('cs vserver', cs);
      c.notes.push(T(`Erreichbar über ${cs} (${csObj.pos[1]}:${csObj.pos[2]}) bei ${a.matchType === 'path' ? 'Pfad ' + val + '…' : 'Host ' + val}.`, `Reachable via ${cs} (${csObj.pos[1]}:${csObj.pos[2]}) for ${a.matchType === 'path' ? 'path ' + val + '…' : 'host ' + val}.`));
      if (/^SSL$/i.test(csObj.pos[0]) && a.matchType !== 'path') {
        const cks = R.out('cs vserver', cs).filter(r => r.kind === 'cert').map(r => r.tn);
        c.notes.push(T(`Prüfen, ob das Zertifikat am CS (${cks.join(', ') || '–'}) den Hostnamen ${val} abdeckt.`, `Check that the certificate on the CS (${cks.join(', ') || '–'}) covers host name ${val}.`));
      }
    }
    // 7. Redirect HTTP → HTTPS
    if (a.mode !== 'cs' && fe === 'SSL' && a.redirect) {
      if (objs(R).find(o => /vserver$/.test(o.type) && o.pos[1] === vip && o.pos[2] === '80')) c.warn.push(T(`Auf ${vip}:80 läuft schon ein vServer, Redirect übersprungen.`, `A vServer already runs on ${vip}:80, redirect skipped.`));
      else {
        let rsp = objs(R).find(o => o.type === 'responder policy' && /https:\/\//.test((R.get('responder action', o.pos[1]) || { pos: [] }).pos.join(' ')));
        if (!rsp) {
          c.cmds.push(`add responder action rsa_${app}_https redirect ${q('"https://" + HTTP.REQ.HOSTNAME.HTTP_URL_SAFE + HTTP.REQ.URL.PATH_AND_QUERY.HTTP_URL_SAFE')} -responseStatusCode 301`, `add responder policy rsp_${app}_https true rsa_${app}_https`);
          rb.push(`rm responder policy rsp_${app}_https`, `rm responder action rsa_${app}_https`);
          rsp = { name: `rsp_${app}_https` };
        } else c.notes.push(T(`Redirect nutzt die vorhandene Responder-Policy ${rsp.name}.`, `Redirect uses the existing responder policy ${rsp.name}.`));
        c.cmds.push(`add cs vserver ${q(N.http)} HTTP ${vip} 80${cm}`, `bind cs vserver ${q(N.http)} -policyName ${q(rsp.name)} -priority 100 -gotoPriorityExpression END -type REQUEST`);
        rb.unshift(`rm cs vserver ${q(N.http)}`);
        c.notes.push(T('Für den Redirect wird ein CS vServer verwendet: Er ist auch ohne Ziel UP, ein leerer LB vServer wäre DOWN und würde nicht antworten.', 'A CS vServer is used for the redirect: it is UP without a target, an empty LB vServer would be DOWN and not respond.'));
      }
    }
    // 8. DNS
    if (a.mode !== 'cs' && a.dns && (a.dnsName || '').trim()) {
      const dn = a.dnsName.trim();
      if (R.get('dns addRec', dn)) c.warn.push(T(`DNS-Eintrag ${dn} gibt es schon auf dem NetScaler, nicht angelegt.`, `DNS record ${dn} already exists on NetScaler, not added.`));
      else { c.cmds.push(`add dns addRec ${q(dn)} ${vip}`); rb.unshift(`rm dns addRec ${q(dn)} ${vip}`); }
    }
    c.cmds.push('save ns config');
    c.rollback = rb.concat('save ns config');
    if (!mon) c.warn.push(T('Ohne Monitor prüft der NetScaler die Server nur per Ping bzw. TCP.', 'Without a monitor NetScaler only checks the servers via ping or TCP.'));
    return c;
  }

  // ---------- Simulation: Befehle auf eine Konfiguration anwenden ----------
  const HEAD = l => { const p = NSParser.parseLine(l, 0); return p ? { verb: p.verb, type: p.type.toLowerCase(), name: p.pos[0], pos: p.pos, opts: p.opts } : null; };
  // Gehört die Zeile zum Objekt type/name? (für rm: add/set/bind/link des Objekts, auch „ssl vserver“ zum LB/CS)
  const ownsLine = (x, type, name) => {
    if (!x || x.name !== name) return false;
    if (x.type === type) return true;
    if (x.type === 'ssl vserver' && /vserver$/.test(type)) return true;
    if ((x.type === 'ssl service' && type === 'service') || (x.type === 'ssl servicegroup' && type === 'servicegroup')) return true;
    return false;
  };
  function setOpt(line, flag, value) {
    const t = NSParser.tokenize(line);
    const i = t.findIndex(x => !x.q && x.v.toLowerCase() === '-' + flag.toLowerCase());
    if (i < 0) { if (value !== null) t.push({ v: '-' + flag, q: false }, { v: value, q: /\s/.test(value) }); return rebuild(t); }
    let j = i + 1; while (j < t.length && !(!t[j].q && /^-[A-Za-z]/.test(t[j].v))) j++;
    if (value === null) t.splice(i, j - i); else t.splice(i + 1, j - i - 1, { v: value, q: /\s/.test(value) });
    return rebuild(t);
  }
  function simulate(text, cmds) {
    let L = text.split(/\r?\n/);
    const errors = [];
    const err = (cmd, msg) => errors.push({ cmd, msg });
    const find = (pred) => L.findIndex(l => { const h = HEAD(l.trim()); return h && pred(h, l); });
    const findAll = (pred) => L.map((l, i) => [HEAD(l.trim()), i]).filter(([h]) => h && pred(h)).map(([, i]) => i);
    const ieq = (a, b) => String(a ?? '').toLowerCase() === String(b ?? '').toLowerCase();
    for (const raw of cmds) {
      const cmd = raw.trim();
      const h = HEAD(cmd); if (!h || /^(save|show|shell)$/.test(h.verb)) continue;
      const type = h.type, name = h.name;
      const isAdd = (x) => x.verb === 'add' && ieq(x.type, type) && x.name === name;
      if (h.verb === 'add') {
        if (find(isAdd) >= 0) { err(cmd, T(`${type} ${name} gibt es schon.`, `${type} ${name} already exists.`)); continue; }
        L.push(cmd);
      } else if (h.verb === 'rm') {
        const ai = type === 'dns addrec' ? find(x => x.verb === 'add' && x.type === type && x.name === name && x.pos[1] === h.pos[1]) : find(isAdd);
        if (ai < 0) { err(cmd, T(`${type} ${name} gibt es nicht.`, `${type} ${name} does not exist.`)); continue; }
        const own = new Set(findAll(x => x.verb !== 'rm' && ownsLine(x, type, name)));
        if (type === 'dns addrec') { own.clear(); own.add(ai); }
        // noch verwendet?
        const users = L.map((l, i) => [l, i]).filter(([l, i]) => {
          if (own.has(i) || !l.trim() || l.trim().startsWith('#')) return false;
          const p = NSParser.parseLine(l.trim(), 0); if (!p) return false;
          const toks = NSParser.tokenize(l.trim()).slice(1);
          return p.pos[0] !== name && toks.some(tk => !tk.q && tk.v === name);
        });
        if (users.length && !['ns ip', 'dns addrec'].includes(type)) { err(cmd, T(`${type} ${name} wird noch verwendet: ${users.slice(0, 2).map(([l]) => l.trim().slice(0, 70)).join(' · ')}`, `${type} ${name} is still in use: ${users.slice(0, 2).map(([l]) => l.trim().slice(0, 70)).join(' · ')}`)); continue; }
        L = L.filter((_, i) => !own.has(i));
      } else if (h.verb === 'unbind') {
        const keyFlags = ['policyname', 'lbvserver', 'certkeyname', 'monitorname', 'ciphername', 'type'];
        const given = Object.keys(h.opts).filter(f => keyFlags.includes(f.toLowerCase()));
        if (h.pos.length < 2 && !given.length) { err(cmd, T('Unvollständiger unbind-Befehl.', 'Incomplete unbind command.')); continue; }
        const idx = find(x => {
          if (x.verb !== 'bind' || !ieq(x.type, type) || x.name !== name) return false;
          for (let i = 1; i < h.pos.length; i++) if (String(x.pos[i]) !== String(h.pos[i])) return false;
          for (const f of given) { const k = Object.keys(x.opts).find(o => ieq(o, f)); if (!k || !ieq(x.opts[k], h.opts[f])) return false; }
          return true;
        });
        if (idx < 0) { err(cmd, T('Diese Bindung gibt es nicht.', 'This binding does not exist.')); continue; }
        L.splice(idx, 1);
      } else if (h.verb === 'bind' || h.verb === 'link') {
        const norm = cmd.replace(/\s+/g, ' ');
        if (L.some(l => l.trim().replace(/\s+/g, ' ') === norm)) { err(cmd, T('Diese Bindung gibt es schon.', 'This binding already exists.')); continue; }
        L.push(cmd);
      } else if (h.verb === 'unlink') {
        const before = L.length; L = L.filter(l => { const x = HEAD(l.trim()); return !(x && x.verb === 'link' && ieq(x.type, type) && x.name === name); });
        if (L.length === before) err(cmd, T('Es gibt keine Verknüpfung.', 'There is no link.'));
      } else if (h.verb === 'set' || h.verb === 'unset' || h.verb === 'update' || h.verb === 'enable' || h.verb === 'disable') {
        if (h.verb === 'set' && type === 'server' && Object.keys(h.opts).some(k => ieq(k, 'IPAddress'))) {
          const ai = find(isAdd); if (ai < 0) { err(cmd, T(`server ${name} gibt es nicht.`, `server ${name} does not exist.`)); continue; }
          const t = NSParser.tokenize(L[ai]); t[3] = { v: h.opts[Object.keys(h.opts).find(k => ieq(k, 'IPAddress'))], q: false }; L[ai] = rebuild(t); continue;
        }
        if (h.verb === 'update') {
          const ai = find(isAdd); if (ai < 0) { err(cmd, T(`${type} ${name} gibt es nicht.`, `${type} ${name} does not exist.`)); continue; }
          for (const f of ['cert', 'key']) if (h.opts[f]) L[ai] = setOpt(L[ai], f, h.opts[f]);
          continue;
        }
        if (h.verb === 'enable' || h.verb === 'disable') {
          const st = h.verb === 'disable' ? 'DISABLED' : null;
          if (type === 'servicegroup' && h.pos.length >= 3) {
            const bi = find(x => x.verb === 'bind' && x.type === 'servicegroup' && x.name === name && x.pos[1] === h.pos[1] && String(x.pos[2]) === String(h.pos[2]));
            if (bi < 0) { err(cmd, T('Diesen Member gibt es nicht.', 'This member does not exist.')); continue; }
            L[bi] = setOpt(L[bi], 'state', st);
          } else if (['server', 'service', 'lb vserver', 'cs vserver', 'servicegroup'].includes(type)) {
            const ai = find(isAdd); if (ai < 0) { err(cmd, T(`${type} ${name} gibt es nicht.`, `${type} ${name} does not exist.`)); continue; }
            L[ai] = setOpt(L[ai], 'state', st);
          }
          continue;
        }
        if (h.verb === 'unset') {
          const rows = findAll(x => (x.verb === 'add' || x.verb === 'set') && ieq(x.type, type) && x.name === name);
          for (const f of Object.keys(h.opts)) for (const i of rows) L[i] = setOpt(L[i], f, null);
          L = L.filter(l => { const x = HEAD(l.trim()); return !(x && x.verb === 'set' && !Object.keys(x.opts).length); });
          continue;
        }
        L.push(cmd);
      }
    }
    return { text: L.join('\n'), errors };
  }

  // ---------- Vergleich zweier Stände ----------
  function diff(A, B) {
    const norm = l => l.raw.replace(/\s+/g, ' ').trim();
    const keyOf = o => o.type + '|' + o.name;
    const mapOf = R => { const m = new Map(); for (const o of R.objs.values()) if (!o.implicit || o.lines.length) m.set(keyOf(o), o); return m; };
    const ma = mapOf(A), mb = mapOf(B);
    const out = { added: [], removed: [], changed: [], paths: { added: [], removed: [] }, other: { added: [], removed: [] } };
    const owned = R => { const s = new Set(); for (const o of R.objs.values()) for (const l of o.lines) s.add(norm(l)); return s; };
    for (const [k, o] of mb) if (!ma.has(k) || (ma.get(k).implicit && !o.implicit)) { if (!o.implicit) out.added.push({ type: o.type, name: o.name, plus: o.lines.map(norm), minus: [] }); }
    for (const [k, o] of ma) if (!o.implicit && (!mb.has(k) || mb.get(k).implicit)) out.removed.push({ type: o.type, name: o.name, plus: [], minus: o.lines.map(norm) });
    for (const [k, a] of ma) {
      const b = mb.get(k); if (!b || a.implicit || b.implicit) continue;
      const la = new Set(a.lines.map(norm)), lbs = new Set(b.lines.map(norm));
      const plus = [...lbs].filter(x => !la.has(x)), minus = [...la].filter(x => !lbs.has(x));
      if (plus.length || minus.length) out.changed.push({ type: a.type, name: a.name, plus, minus });
    }
    const sig = p => [p.entry, p.vip, p.cond, p.lb, p.member, p.ip && p.ip + ':' + p.port].filter(Boolean).join(' → ') + (p.srvState === 'DISABLED' ? ' (DISABLED)' : '');
    const pa = new Set(A.paths.map(sig)), pb = new Set(B.paths.map(sig));
    out.paths.added = [...pb].filter(x => !pa.has(x)); out.paths.removed = [...pa].filter(x => !pb.has(x));
    const oa = owned(A), ob = owned(B);
    const rest = (R, own) => R.lines.map(l => l.trim()).filter(l => l && !l.startsWith('#') && !own.has(l.replace(/\s+/g, ' ')) && !/^(set ns hostName|set ns config)/i.test(l));
    const ra = new Set(rest(A, oa)), rbb = new Set(rest(B, ob));
    out.other.added = [...rbb].filter(x => !ra.has(x)); out.other.removed = [...ra].filter(x => !rbb.has(x));
    const ord = (x, y) => x.type.localeCompare(y.type) || x.name.localeCompare(y.name);
    out.added.sort(ord); out.removed.sort(ord); out.changed.sort(ord);
    out.count = out.added.length + out.removed.length + out.changed.length + out.other.added.length + out.other.removed.length;
    return out;
  }

  return { removeMember, teardownLB, teardownCS, addServer, addFirstServer, swapCert, maintenance, changeIp, newApp, nextCsPrio, simulate, diff, membersOf, q };
})();
