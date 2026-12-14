/* NetScaler Inventory · © 2026 r33net.de · SPDX-License-Identifier: MIT */
/* Server part of the self-hosted version: login, appliances, snapshots, execution over SSH.
   Talks to the API of server/server.js. Without that API (e.g. opened as a plain file) it stays silent. */
'use strict';
(function () {
  if (document.documentElement.dataset.server !== '1') return;
  const TX = {
    de: {
      h: 'Appliances', none: 'Noch keine Appliance eingerichtet. Ein Admin legt sie unter „Verwaltung“ an oder trägt sie in config.json ein.', manage: 'Verwaltung', chpw: 'Passwort ändern', modeRead: 'Lesemodus (NSI_MODE=read): Ausführen auf Appliances ist abgeschaltet.', modeWrite: 'Schreibmodus (NSI_MODE=write): Admins können Änderungen auf Appliances mit „Ausführen erlaubt“ einspielen.',
      srcL: 'Von Appliance', stand: 'Letzter Stand', allOpt: 'Alle Appliances durchsuchen …', allH: 'Alle Appliances durchsuchen', allPh: 'IP, Name, Zertifikat, Kommentar … (mehrere Begriffe = UND)', allLoad: n => `Lade die letzten Stände von ${n} Appliances …`, allNone: 'Keine Treffer.', allNoSnap: n => `${n}: noch kein Stand, nicht durchsucht.`, allHits: (n, m) => `${n} ${n === 1 ? 'Treffer' : 'Treffer'} auf ${m} ${m === 1 ? 'Appliance' : 'Appliances'}`, allMore: n => `… und ${n} weitere, Suche genauer fassen.`, allOpen: 'Öffnen', allHint: 'Durchsucht Pfade und Objekte im letzten Stand jeder Appliance, die du sehen darfst. „Öffnen“ lädt die Appliance mit diesem Suchbegriff.', kPath: 'Pfad', kObj: 'Objekt', noneYet: 'noch kein Stand', noAppl: 'Noch keine Appliance eingerichtet.', addAppl: 'In der Verwaltung anlegen',
      signedIn: n => `Angemeldet als ${n}`, roleD: { admin: 'Rolle Admin: darf abrufen, Benutzer und Appliances verwalten.', read: 'Rolle Lesen: Konfiguration und gespeicherte Stände ansehen, Änderungen planen und Befehle kopieren. Abrufen und Ausführen darf nur ein Admin.' }, modeD: { read: 'Lesemodus (NSI_MODE=read): Ausführen auf Appliances ist abgeschaltet.', write: 'Schreibmodus (NSI_MODE=write): Admins können Änderungen auf Appliances mit „Ausführen erlaubt“ einspielen.' }, secretsD: 'Passwörter und Schlüssel aus den Konfigurationen sind geschwärzt.', pwElsewhere: { env: 'Dein Passwort wird über NSI_PASSWORD verwaltet.', config: 'Dein Passwort wird in config.json verwaltet.' }, menu: 'Benutzermenü',
      pwH: 'Passwort ändern', pwForced: 'Bitte lege zuerst ein eigenes Passwort fest. Vorher ist nichts freigeschaltet.', pwCur: 'Aktuelles Passwort', pwNew: 'Neues Passwort (mindestens 12 Zeichen)', pwNew2: 'Neues Passwort wiederholen', pwDiff: 'Die beiden neuen Passwörter unterscheiden sich.', pwSave: 'Passwort speichern', pwOk: 'Passwort geändert.', pwShort: 'Mindestens 12 Zeichen.',
      fetch: 'Abrufen', snaps: 'Stände', host: 'Host', last: 'Letzter Stand', never: 'noch keiner', lines: n => n === 1 ? '1 Zeile' : `${n.toLocaleString('de-DE')} Zeilen`,
      exec: 'Ausführen erlaubt', readOnly: 'ohne Ausführen', fetching: 'Rufe ab …', fetched: 'Konfiguration abgerufen', unchanged: 'unverändert seit', newSnap: 'neuer Stand',
      loginH: 'Anmelden', user: 'Benutzer', userHint: 'leer lassen für den Admin-Zugang aus NSI_PASSWORD', pw: 'Passwort', login: 'Anmelden', logout: 'Abmelden', wrong: 'Benutzer oder Passwort falsch.', role: { read: 'nur lesen', admin: 'Admin' }, readNote: 'Du hast Lesezugriff: Konfiguration und gespeicherte Stände ansehen, Änderungen planen und Befehle kopieren. Abrufen und Ausführen darf nur ein Admin. Geheimnisse wie Passwörter und Schlüssel sind geschwärzt.',
      snapsH: n => `Gespeicherte Stände von ${n}`, load: 'Laden', compare: 'Vergleichen', time: 'Zeit', source: 'Quelle', noSnaps: 'Noch keine Stände gespeichert.',
      loadedFrom: (n, t) => `${n} · ${t}`, close: 'Schließen',
      run: n => `Auf ${n} ausführen`, runH: n => `Änderungen auf ${n} ausführen`, conflicts: 'Erst die rot markierten Änderungen klären.',
      runInfo: 'Der Server holt vorher die aktuelle Konfiguration. Hat sie sich seit dem Laden geändert, bricht er ab. Danach laufen die Befehle der Reihe nach per SSH, beim ersten Fehler hört er auf. Den Rückweg findest du in der Änderungsliste („Ticket-Text kopieren“).',
      confirm: id => `Zur Bestätigung die Kennung „${id}“ eingeben`, runBtn: 'Jetzt ausführen', running: 'Läuft …', okAll: 'Alle Befehle ausgeführt. Die neue Konfiguration ist geladen.', stopped: 'Abgebrochen beim ersten Fehler. Die Befehle davor sind ausgeführt – Rückweg prüfen.',
      changed: 'Die Konfiguration auf der Appliance hat sich seit dem Laden geändert. Die neue ist jetzt geladen – Plan bitte neu erstellen.',
      notFromAppl: 'Ausführen geht nur, wenn die Konfiguration von dieser Appliance geladen ist.', cmds: n => n === 1 ? '1 Befehl' : `${n} Befehle`,
    },
    en: {
      h: 'Appliances', none: 'No appliance set up yet. An admin adds them under “Administration” or in config.json.', manage: 'Administration', chpw: 'Change password', modeRead: 'Read mode (NSI_MODE=read): running changes on appliances is switched off.', modeWrite: 'Write mode (NSI_MODE=write): admins can run changes on appliances with “execution allowed”.',
      srcL: 'From appliance', stand: 'Latest snapshot', allOpt: 'Search all appliances …', allH: 'Search all appliances', allPh: 'IP, name, certificate, comment … (several terms = AND)', allLoad: n => `Loading the latest snapshots of ${n} appliances …`, allNone: 'No matches.', allNoSnap: n => `${n}: no snapshot yet, not searched.`, allHits: (n, m) => `${n} ${n === 1 ? 'match' : 'matches'} on ${m} ${m === 1 ? 'appliance' : 'appliances'}`, allMore: n => `… and ${n} more, narrow the search.`, allOpen: 'Open', allHint: 'Searches paths and objects in the latest snapshot of every appliance you may see. “Open” loads the appliance with this search.', kPath: 'Path', kObj: 'Object', noneYet: 'no snapshot yet', noAppl: 'No appliance set up yet.', addAppl: 'Add one in the administration',
      signedIn: n => `Signed in as ${n}`, roleD: { admin: 'Admin role: may fetch and manage users and appliances.', read: 'Read role: view the configuration and stored snapshots, plan changes and copy commands. Only an admin can fetch and run changes.' }, modeD: { read: 'Read mode (NSI_MODE=read): running changes on appliances is switched off.', write: 'Write mode (NSI_MODE=write): admins can run changes on appliances with “execution allowed”.' }, secretsD: 'Passwords and keys in the configurations are blanked out.', pwElsewhere: { env: 'Your password is managed through NSI_PASSWORD.', config: 'Your password is managed in config.json.' }, menu: 'User menu',
      pwH: 'Change password', pwForced: 'Please set your own password first. Nothing else is available before that.', pwCur: 'Current password', pwNew: 'New password (at least 12 characters)', pwNew2: 'Repeat the new password', pwDiff: 'The two new passwords differ.', pwSave: 'Save password', pwOk: 'Password changed.', pwShort: 'At least 12 characters.',
      fetch: 'Fetch', snaps: 'Snapshots', host: 'Host', last: 'Latest snapshot', never: 'none yet', lines: n => n === 1 ? '1 line' : `${n.toLocaleString('en-US')} lines`,
      exec: 'execution allowed', readOnly: 'no execution', fetching: 'Fetching …', fetched: 'Configuration fetched', unchanged: 'unchanged since', newSnap: 'new snapshot',
      loginH: 'Sign in', user: 'User', userHint: 'leave empty for the admin login from NSI_PASSWORD', pw: 'Password', login: 'Sign in', logout: 'Sign out', wrong: 'Wrong user or password.', role: { read: 'read only', admin: 'admin' }, readNote: 'You have read access: view the configuration and stored snapshots, plan changes and copy commands. Only an admin can fetch and run changes. Secrets such as passwords and keys are blanked out.',
      snapsH: n => `Stored snapshots of ${n}`, load: 'Load', compare: 'Compare', time: 'Time', source: 'Source', noSnaps: 'No snapshots stored yet.',
      loadedFrom: (n, t) => `${n} · ${t}`, close: 'Close',
      run: n => `Run on ${n}`, runH: n => `Run changes on ${n}`, conflicts: 'Resolve the changes marked red first.',
      runInfo: 'The server first fetches the current configuration. If it changed since you loaded it, it stops. Then the commands run one after another over SSH, stopping at the first error. The rollback is in the change list ("Copy ticket text").',
      confirm: id => `Type the id "${id}" to confirm`, runBtn: 'Run now', running: 'Running …', okAll: 'All commands ran. The new configuration is loaded.', stopped: 'Stopped at the first error. The commands before it ran – check the rollback.',
      changed: 'The configuration on the appliance changed since you loaded it. The new one is loaded now – please plan again.',
      notFromAppl: 'Running is only possible when the configuration was loaded from this appliance.', cmds: n => n === 1 ? '1 command' : `${n} commands`,
    }
  };
  const lang = () => (document.documentElement.lang === 'en' ? 'en' : 'de');
  const tx = (k, ...a) => { const v = TX[lang()][k]; return typeof v === 'function' ? v(...a) : v; };
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const when = iso => { try { return new Date(iso).toLocaleString(lang() === 'en' ? 'en-GB' : 'de-DE', { dateStyle: 'short', timeStyle: 'short' }); } catch (e) { return iso; } };
  let info = null, appliances = [], card = null;

  async function call(method, url, body) {
    const r = await fetch(url, { method, credentials: 'same-origin', headers: body !== undefined || method === 'POST' ? { 'Content-Type': 'application/json', 'X-NSI': '1' } : {}, body: body !== undefined ? JSON.stringify(body) : (method === 'POST' ? '{}' : undefined) });
    let data = {};
    try { data = await r.json(); } catch (e) { /* not JSON */ }
    if (r.status === 401 && url !== '/api/login') { showLogin(); throw new Error(data.error || 'login required'); }
    if (r.status === 403 && data.mustChange) { showPassword(true); throw new Error(data.error); }
    if (!r.ok) throw Object.assign(new Error(data.error || ('HTTP ' + r.status)), { status: r.status, data });
    return data;
  }

  /* ---------- Overlay (login, snapshots, execution) ---------- */
  let veil = null;
  function overlay(html) {
    if (!veil) {
      veil = document.createElement('div');
      veil.className = 'veil'; veil.id = 'nsiVeil';
      document.body.appendChild(veil);
      veil.addEventListener('click', e => { if (e.target === veil && !veil.dataset.locked) closeOverlay(); });
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && veil && !veil.hidden && !veil.dataset.locked) closeOverlay(); });
    }
    veil.innerHTML = `<div class="dlg" role="dialog" aria-modal="true">${html}</div>`;
    veil.hidden = false;
    const f = veil.querySelector('input,button'); if (f) f.focus();
    return veil;
  }
  function closeOverlay() { if (veil) { veil.hidden = true; veil.innerHTML = ''; delete veil.dataset.locked; } }

  function showLogin(msg) {
    const last = (() => { try { return localStorage.getItem('nsi-user') || ''; } catch (e) { return ''; } })();
    const v = overlay(`<h2>${esc(tx('loginH'))}</h2><form id="nsiLogin"><div class="fg"><label class="lbl" for="nsiUser">${esc(tx('user'))}<input type="text" id="nsiUser" autocomplete="username" autocapitalize="none" spellcheck="false" value="${esc(last)}"></label><span class="small dim">${esc(tx('userHint'))}</span></div><div class="fg"><label class="lbl" for="nsiPw">${esc(tx('pw'))}<input type="password" id="nsiPw" autocomplete="current-password" required></label></div>${msg ? `<p class="msg err">${esc(msg)}</p>` : ''}<div class="btns"><button class="btn pri" type="submit">${esc(tx('login'))}</button></div></form>`);
    v.dataset.locked = '1';
    v.querySelector(last ? '#nsiPw' : '#nsiUser').focus();
    v.querySelector('#nsiLogin').addEventListener('submit', async e => {
      e.preventDefault();
      const user = v.querySelector('#nsiUser').value.trim();
      try {
        const r = await call('POST', '/api/login', { user, password: v.querySelector('#nsiPw').value });
        try { if (user) localStorage.setItem('nsi-user', user); else localStorage.removeItem('nsi-user'); } catch (err) { /* private mode */ }
        delete v.dataset.locked; closeOverlay();
        if (r.mustChange) { info = await call('GET', '/api/info'); renderUser(); showPassword(true); return; }
        await start();
      }
      catch (err) { showLogin(err.status === 401 ? tx('wrong') : err.message); }
    });
  }

  /* ---------- Own password (forced after the default password or a reset) ---------- */
  function showPassword(forced) {
    const v = overlay(`<div class="dhead"><h2>${esc(tx('pwH'))}</h2>${forced ? '' : `<button class="btn sm" type="button" data-x="close">${esc(tx('close'))}</button>`}</div>
      ${forced ? `<p class="msg warn">${esc(tx('pwForced'))}</p>` : ''}
      <form id="nsiPwForm"><div class="fg"><label class="lbl wide" for="nsiPwCur">${esc(tx('pwCur'))}<input type="password" id="nsiPwCur" autocomplete="current-password" required></label>
      <label class="lbl" for="nsiPwNew">${esc(tx('pwNew'))}<input type="password" id="nsiPwNew" autocomplete="new-password" minlength="12" required></label>
      <label class="lbl" for="nsiPwNew2">${esc(tx('pwNew2'))}<input type="password" id="nsiPwNew2" autocomplete="new-password" minlength="12" required></label></div>
      <div id="nsiPwMsg"></div><div class="btns"><button class="btn pri" type="submit">${esc(tx('pwSave'))}</button></div></form>`);
    if (forced) v.dataset.locked = '1';
    const msg = t => { v.querySelector('#nsiPwMsg').innerHTML = `<p class="msg err">${esc(t)}</p>`; };
    v.querySelector('[data-x="close"]')?.addEventListener('click', closeOverlay);
    v.querySelector('#nsiPwForm').addEventListener('submit', async e => {
      e.preventDefault();
      const cur = v.querySelector('#nsiPwCur').value, n1 = v.querySelector('#nsiPwNew').value, n2 = v.querySelector('#nsiPwNew2').value;
      if (n1.length < 12) return msg(tx('pwShort'));
      if (n1 !== n2) return msg(tx('pwDiff'));
      try {
        const r = await fetch('/api/me/password', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-NSI': '1' }, body: JSON.stringify({ current: cur, password: n1 }) });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) return msg(d.error || ('HTTP ' + r.status));
        delete v.dataset.locked; closeOverlay(); window.NSI.toast(tx('pwOk')); await start();
      } catch (err) { msg(err.message); }
    });
  }

  /* ---------- Card with the appliances ---------- */
  // Appliances are a line in the load card ("From appliance"), not a card of their own:
  // day to day the page is for looking at a configuration, not for picking appliances.
  let selId = '';
  function renderCard() {
    if (!card) {
      card = document.createElement('div');
      card.className = 'nsi-src'; card.id = 'nsiAppl';
      const load = document.querySelector('.page > section.card .load');
      load.parentNode.insertBefore(card, load.nextSibling);
      card.addEventListener('click', onCardClick);
      card.addEventListener('change', e => { if (e.target.id !== 'nsiSel') return; if (e.target.value === '*') { e.target.value = selId; showSearchAll(); return; } selId = e.target.value; renderCard(); });
    }
    const u = info && info.user, isAdmin = u && u.role === 'admin';
    if (!appliances.length) {
      card.hidden = !isAdmin;
      card.innerHTML = isAdmin ? `<span class="small muted">${esc(tx('noAppl'))}</span><button type="button" class="btn sm" data-nsi="admin">${esc(tx('addAppl'))}</button>` : '';
      return;
    }
    card.hidden = false;
    const loaded = window.NSI.base && window.NSI.base.meta && window.NSI.base.meta.appliance;
    if (!appliances.some(x => x.id === selId)) selId = (appliances.find(x => x.id === loaded) || appliances[0]).id;
    const a = appliances.find(x => x.id === selId);
    const pick = appliances.length > 1
      ? `<select id="nsiSel" aria-label="${esc(tx('srcL'))}">${appliances.map(x => `<option value="${esc(x.id)}" ${x.id === selId ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}<option value="*">${esc(tx('allOpt'))}</option></select>`
      : `<b>${esc(a.name)}</b>`;
    const state = a.latest ? `${esc(tx('stand'))}: ${esc(when(a.latest.time))}` : esc(tx('noneYet'));
    card.innerHTML = `<span class="nsi-src-l">${esc(tx('srcL'))}</span>${pick}<span class="small muted" title="${esc(a.host)} · ${esc(a.canExecute ? tx('exec') : tx('readOnly'))}">${state}</span>` +
      `<span class="acts">${a.canFetch ? `<button type="button" class="btn sm pri" data-nsi="fetch" data-id="${esc(a.id)}">${esc(tx('fetch'))}</button>` : ''}<button type="button" class="btn sm" data-nsi="snaps" data-id="${esc(a.id)}">${esc(tx('snaps'))}</button></span>`;
  }

  /* ---------- Search across all appliances ---------- */
  // Each appliance is parsed on its own (NSParser from modell.js), so objects with the same name on
  // two appliances stay apart. Snapshots come blanked from the server like everywhere else.
  const models = new Map(); // snapshot id → { model, text }
  async function modelOf(a) {
    if (!a.latest) return null;
    const key = a.id + '/' + a.latest.id;
    if (!models.has(key)) {
      const r = await call('GET', `/api/appliances/${a.id}/snapshots/${a.latest.id}`);
      models.set(key, { model: NSParser.parse(r.text), text: r.text, snapshot: r.snapshot });
    }
    return models.get(key);
  }
  function searchModel(m, terms) {
    const tests = terms.map(NSI.termTest);
    const hit = h => { const l = h.replace(/"?••••••"?/g, ' ').toLowerCase(); return tests.every(t => t(l)); };
    const out = [], inPaths = new Set();
    for (const p of m.paths) {
      if (!hit(Object.values(p).join(' '))) continue;
      [p.entry, p.lb, p.member, p.server].forEach(n => n && inPaths.add(n));
      const parts = [(p.entryType === 'cs vserver' ? 'CS ' : 'LB ') + p.entry + (p.vip ? ' (' + p.vip + ')' : ''), p.lb && p.lb !== p.entry ? p.lb : '', p.server ? p.server + (p.ip ? ' ' + p.ip + ':' + p.port : '') : ''].filter(Boolean);
      out.push({ kind: 'path', text: parts.join(' → '), sub: [p.cond && !/^(direkt|direct|Standard|Default)/.test(p.cond) ? p.cond : '', p.cert, p.monitor].filter(Boolean).join(' · ') });
    }
    for (const o of m.objects) {
      if (o.implicit || inPaths.has(o.name) || !hit(o.type + ' ' + o.name + ' ' + o.detail + ' ' + o.comment + ' ' + ((m.get(o.type, o.name) || { lines: [] }).lines.map(l => l.raw).join(' ')))) continue;
      out.push({ kind: 'obj', text: o.type + ' ' + o.name, sub: [o.detail, o.comment].filter(Boolean).join(' · ') });
    }
    return out;
  }
  async function showSearchAll() {
    const v = overlay(`<div class="dhead"><h2>${esc(tx('allH'))}</h2><button class="btn sm" type="button" data-x="close">${esc(tx('close'))}</button></div>
      <p class="small muted">${esc(tx('allHint'))}</p>
      <input type="search" id="nsiAllQ" autocomplete="off" spellcheck="false" placeholder="${esc(tx('allPh'))}" aria-label="${esc(tx('allH'))}" value="${esc((document.getElementById('q') || {}).value || '')}">
      <div id="nsiAllOut" class="nsi-all"><p class="small muted">${esc(tx('allLoad', appliances.length))}</p></div>`);
    const out = v.querySelector('#nsiAllOut'), q = v.querySelector('#nsiAllQ');
    const loaded = [];
    for (const a of appliances) {
      try { const m = await modelOf(a); loaded.push({ a, m }); } catch (err) { loaded.push({ a, m: null, err: err.message }); }
    }
    let timer;
    const run = () => {
      const terms = q.value.trim().toLowerCase().split(/\s+/).filter(x => x && !/^["•]+$/.test(x));
      if (!terms.length) { out.innerHTML = loaded.filter(x => !x.m).map(x => `<p class="small dim">${esc(x.err || tx('allNoSnap', x.a.name))}</p>`).join(''); return; }
      let total = 0, apps = 0, html = '';
      const LIMIT = 400;
      for (const { a, m, err } of loaded) {
        if (!m) { html += `<p class="small dim">${esc(err || tx('allNoSnap', a.name))}</p>`; continue; }
        const hits = searchModel(m.model, terms);
        if (!hits.length) continue;
        apps++; total += hits.length;
        const show = hits.slice(0, Math.max(0, LIMIT - (total - hits.length)));
        html += `<div class="nsi-all-g"><div class="dhead"><h3>${esc(a.name)} <span class="dim small">${esc(hits.length)} · ${esc(when(m.snapshot.time))}</span></h3><button type="button" class="btn sm pri" data-open="${esc(a.id)}">${esc(tx('allOpen'))}</button></div>` +
          show.map(h => `<div class="nsi-all-r"><span class="tag i">${esc(h.kind === 'path' ? tx('kPath') : tx('kObj'))}</span> <span class="mono">${esc(h.text)}</span>${h.sub ? `<div class="small dim mono">${esc(h.sub)}</div>` : ''}</div>`).join('') + '</div>';
      }
      out.innerHTML = (total ? `<p class="small muted">${esc(tx('allHits', total, apps))}</p>` : `<p class="muted">${esc(tx('allNone'))}</p>`) + html + (total > LIMIT ? `<p class="small dim">${esc(tx('allMore', total - LIMIT))}</p>` : '');
    };
    q.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 150); });
    v.onclick = async e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.x === 'close') return closeOverlay();
      if (b.dataset.open) {
        const a = appliances.find(x => x.id === b.dataset.open), m = a && await modelOf(a);
        if (!m) return;
        const term = q.value.trim();
        closeOverlay(); selId = a.id; loadSnapshot(a, m.snapshot, m.text); renderCard();
        const main = document.getElementById('q');
        if (main) { main.value = term; NSI.setTerms ? NSI.setTerms(term) : main.dispatchEvent(new Event('input')); }
      }
    };
    run(); q.focus();
  }

  function loadSnapshot(a, snap, text) {
    window.NSI.load(text, tx('loadedFrom', a.name, when(snap.time)), false, { appliance: a.id, name: a.name, snapshot: { id: snap.id, hash: snap.hash, time: snap.time } });
  }

  async function onCardClick(e) {
    const b = e.target.closest('button[data-nsi]'); if (!b) return;
    if (b.dataset.nsi === 'pw') return showPassword(false);
    if (b.dataset.nsi === 'admin') { if (window.NSI_ADMIN) window.NSI_ADMIN.open(); return; }
    const a = appliances.find(x => x.id === b.dataset.id); if (!a) return;
    if (b.dataset.nsi === 'fetch') {
      const label = b.textContent; b.disabled = true; b.textContent = tx('fetching');
      try {
        const r = await call('POST', `/api/appliances/${a.id}/fetch`);
        a.latest = r.snapshot; loadSnapshot(a, r.snapshot, r.text);
        window.NSI.toast(r.snapshot.unchanged ? `${tx('unchanged')} ${when(r.snapshot.time)}` : `${tx('fetched')} · ${tx('newSnap')}`);
        renderCard();
      } catch (err) { window.NSI.toast(err.message); b.disabled = false; b.textContent = label; }
      return;
    }
    if (b.dataset.nsi === 'snaps') showSnapshots(a);
  }

  async function showSnapshots(a) {
    let list = [];
    try { list = (await call('GET', `/api/appliances/${a.id}/snapshots`)).snapshots; } catch (err) { window.NSI.toast(err.message); return; }
    const v = overlay(`<div class="dhead"><h2>${esc(tx('snapsH', a.name))}</h2><button class="btn sm" type="button" data-x="close">${esc(tx('close'))}</button></div>` +
      (list.length ? `<div class="tw"><table class="stack"><thead><tr><th>${esc(tx('time'))}</th><th>${esc(tx('source'))}</th><th></th></tr></thead><tbody>` + list.map(s => `<tr><td data-l="${esc(tx('time'))}">${esc(when(s.time))} <span class="dim small">· ${esc(tx('lines', s.lines))} · ${esc(s.hash.slice(0, 10))}</span></td><td data-l="${esc(tx('source'))}">${esc(s.source)}</td><td><div class="acts"><button class="btn sm pri" type="button" data-x="load" data-s="${esc(s.id)}">${esc(tx('load'))}</button><button class="btn sm" type="button" data-x="cmp" data-s="${esc(s.id)}">${esc(tx('compare'))}</button></div></td></tr>`).join('') + '</tbody></table></div>' : `<p class="muted">${esc(tx('noSnaps'))}</p>`));
    v.onclick = async e => {
      const b = e.target.closest('button[data-x]'); if (!b) return;
      if (b.dataset.x === 'close') return closeOverlay();
      try {
        const r = await call('GET', `/api/appliances/${a.id}/snapshots/${b.dataset.s}`);
        closeOverlay();
        if (b.dataset.x === 'load') loadSnapshot(a, r.snapshot, r.text);
        else window.NSI.setCompare(r.text, tx('loadedFrom', a.name, when(r.snapshot.time)));
      } catch (err) { window.NSI.toast(err.message); }
    };
  }

  /* ---------- Execution ---------- */
  function currentAppliance() {
    const m = window.NSI.base && window.NSI.base.meta;
    return m && appliances.find(a => a.id === m.appliance);
  }
  function showRun() {
    const a = currentAppliance();
    if (!a) { window.NSI.toast(tx('notFromAppl')); return; }
    const cmds = window.NSI.planCommands(), conflicts = window.NSI.planConflicts();
    const v = overlay(`<div class="dhead"><h2>${esc(tx('runH', a.name))}</h2><button class="btn sm" type="button" data-x="close">${esc(tx('close'))}</button></div>
      <p class="small muted">${esc(tx('runInfo'))}</p>${conflicts ? `<p class="msg err">${esc(tx('conflicts'))}</p>` : ''}
      <h3>${esc(tx('cmds', cmds.length))}</h3><pre class="cmd">${esc(cmds.join('\n'))}</pre>
      <div class="fg"><label class="lbl" for="nsiConfirm">${esc(tx('confirm', a.id))}<input type="text" id="nsiConfirm" autocomplete="off" spellcheck="false"></label></div>
      <div id="nsiRunOut"></div><div class="btns"><button class="btn pri danger" type="button" id="nsiRunBtn" disabled>${esc(tx('runBtn'))}</button></div>`);
    const inp = v.querySelector('#nsiConfirm'), btn = v.querySelector('#nsiRunBtn');
    inp.addEventListener('input', () => { btn.disabled = conflicts > 0 || inp.value.trim() !== a.id; });
    inp.focus();
    v.onclick = async e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.x === 'close') return closeOverlay();
      if (b !== btn || btn.disabled) return;
      btn.disabled = true; btn.textContent = tx('running'); v.dataset.locked = '1';
      const out = v.querySelector('#nsiRunOut');
      try {
        const r = await call('POST', `/api/appliances/${a.id}/execute`, { commands: cmds, confirm: inp.value.trim(), baseHash: window.NSI.base.meta.snapshot.hash });
        out.innerHTML = `<p class="msg ${r.ok ? 'ok' : 'err'}">${esc(r.ok ? tx('okAll') : tx('stopped'))}</p>` + r.log.map(l => `<div class="ci"><b class="${l.ok ? '' : 'lvl fehler'}">${l.ok ? '✓' : '✕'} </b><code>${esc(l.cmd)}</code>${l.output ? `<pre class="cmd rb">${esc(l.output)}</pre>` : ''}</div>`).join('');
        if (r.text && r.snapshot) { a.latest = r.snapshot; loadSnapshot(a, r.snapshot, r.text); renderCard(); }
      } catch (err) {
        out.innerHTML = `<p class="msg err">${esc(err.status === 409 && err.data && err.data.text ? tx('changed') : err.message)}</p>`;
        if (err.status === 409 && err.data && err.data.text) { a.latest = err.data.snapshot; loadSnapshot(a, err.data.snapshot, err.data.text); renderCard(); }
      }
      delete v.dataset.locked; btn.textContent = tx('runBtn');
    };
  }

  /* ---------- Shared with admin-ui.js ---------- */
  window.NSI_SRV = { call, overlay, closeOverlay, esc, lang, when, get info() { return info; }, reload: () => start() };

  /* ---------- Hooks for app.js ---------- */
  window.NSI_EXT = {
    changesButtons() {
      const a = currentAppliance();
      return a && a.canExecute ? `<button type="button" class="btn sm pri danger" id="nsiRun">${esc(tx('run', a.name))}</button>` : '';
    },
    onStart() { start(); },
    onLoad() { /* nothing yet */ }
  };
  document.addEventListener('click', e => { if (e.target.closest('#nsiRun')) showRun(); });
  new MutationObserver(() => { if (card) renderCard(); renderUser(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  const PERSON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>';
  function renderUser() {
    const box = document.getElementById('nsi-user');
    if (!box || !info) return;
    if (!info.authenticated || !info.user || info.mode === 'browser') { box.innerHTML = ''; return; }
    const u = info.user, T = TX[lang()];
    const items = (u.role === 'admin' ? `<button type="button" role="menuitem" data-nsi="admin">${esc(tx('manage'))}</button>` : '') +
      (u.source === 'ui' ? `<button type="button" role="menuitem" data-nsi="pw">${esc(tx('chpw'))}</button>` : '') +
      (info.authRequired ? `<button type="button" role="menuitem" id="nsiLogout">${esc(tx('logout'))}</button>` : '');
    const open = box.querySelector('.nsi-menu') && !box.querySelector('.nsi-menu').hidden;
    box.innerHTML = `<button type="button" class="nsi-btn nsi-userbtn" id="nsiUserBtn" aria-haspopup="menu" aria-expanded="${open}" aria-label="${esc(tx('menu'))}: ${esc(u.name)}">${PERSON}<span class="nsi-who">${esc(u.name)}</span></button>` +
      `<div class="nsi-menu" role="menu" ${open ? '' : 'hidden'}><div class="nsi-menu-h"><b>${esc(tx('signedIn', u.name))}</b><span>${esc(T.roleD[u.role] || '')}</span><span>${esc(T.modeD[info.mode] || '')}</span><span>${esc(tx('secretsD'))}</span>${T.pwElsewhere[u.source] ? `<span>${esc(T.pwElsewhere[u.source])}</span>` : ''}</div>${items}</div>`;
  }
  function toggleMenu(show) {
    const m = document.querySelector('#nsi-user .nsi-menu'), b = document.getElementById('nsiUserBtn');
    if (!m || !b) return;
    const on = show === undefined ? m.hidden : show;
    m.hidden = !on; b.setAttribute('aria-expanded', String(on));
    if (on) { const f = m.querySelector('button'); if (f) f.focus(); }
  }
  document.addEventListener('click', e => {
    if (e.target.closest('#nsiUserBtn')) return toggleMenu();
    const item = e.target.closest('#nsi-user .nsi-menu button[data-nsi]');
    if (item) { toggleMenu(false); if (item.dataset.nsi === 'pw') showPassword(false); else if (window.NSI_ADMIN) window.NSI_ADMIN.open(); return; }
    if (!e.target.closest('#nsi-user')) toggleMenu(false);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { const m = document.querySelector('#nsi-user .nsi-menu'); if (m && !m.hidden) { toggleMenu(false); document.getElementById('nsiUserBtn').focus(); } } });
  document.addEventListener('click', async e => {
    if (!e.target.closest('#nsiLogout')) return;
    try { await call('POST', '/api/logout'); } catch (err) { /* ignore */ }
    location.reload();
  });

  async function start() {
    try { info = await call('GET', '/api/info'); } catch (e) { return; } // no server: plain page
    const v = document.getElementById('nsiVersion'); if (v) v.textContent = info.version;
    const rv = document.getElementById('repoVersion'); if (rv && info.version) rv.textContent = 'v' + info.version;
    if (info.mode === 'browser') {
      // Like the website: no login, no appliances, the file stays in the browser
      document.documentElement.dataset.server = 'browser';
      if (window.NSI.applyLang) window.NSI.applyLang();
      return;
    }
    if (info.authRequired && !info.authenticated) { showLogin(); return; }
    renderUser();
    if (info.user && info.user.mustChange) { showPassword(true); return; }
    try { appliances = (await call('GET', '/api/appliances')).appliances; } catch (e) { return; }
    renderCard();
    // Start with the latest snapshot of the first appliance instead of the sample, if there is one
    const first = appliances.find(a => a.latest);
    if (first && window.NSI.base && window.NSI.base.sample) {
      try { const r = await call('GET', `/api/appliances/${first.id}/snapshots/${first.latest.id}`); loadSnapshot(first, r.snapshot, r.text); } catch (e) { /* stay with the sample */ }
    }
  }
})();
