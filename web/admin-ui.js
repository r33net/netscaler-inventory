/* NetScaler Inventory · © 2026 r33net.de · SPDX-License-Identifier: MIT */
/* Admin area of the self-hosted version: users and appliances. Uses the helpers of server-ui.js.
   Passwords and keys only go to the server; it never sends them back (only "set" / "not set"). */
'use strict';
(function () {
  if (document.documentElement.dataset.server !== '1') return;
  const TX = {
    de: {
      h: 'Verwaltung', close: 'Schließen', users: 'Benutzer', appl: 'Appliances',
      locked: 'Die Verwaltung ist gesperrt (NSI_CONFIG_LOCKED=true). Benutzer und Appliances werden in config.json gepflegt.',
      src: { config: 'config.json', env: 'NSI_PASSWORD', ui: 'Verwaltung' }, srcH: 'Quelle', fromFile: 'Kommt aus config.json bzw. der Umgebung und wird dort geändert.',
      name: 'Name', role: 'Rolle', roles: { read: 'Lesen', admin: 'Admin' }, applH: 'Appliances', all: 'alle', status: 'Status',
      active: 'aktiv', disabled: 'gesperrt', mustChange: 'muss Passwort ändern', edit: 'Bearbeiten', del: 'Löschen', add: 'Benutzer anlegen', addAppl: 'Appliance anlegen',
      pw: 'Passwort (mindestens 12 Zeichen)', pwNew: 'Neues Passwort (leer = unverändert)', gen: 'Erzeugen', pwNote: 'Der Benutzer muss es beim ersten Anmelden ändern. Gib es ihm auf sicherem Weg, z. B. über ghostdrop.de.',
      onlyThese: 'Nur diese Appliances (keine Auswahl = alle)', lock: 'Gesperrt', confirm: 'Dein Passwort zur Bestätigung', save: 'Speichern', cancel: 'Abbrechen',
      delQ: n => `„${n}“ wirklich löschen? Zur Bestätigung dein Passwort eingeben.`, saved: 'Gespeichert.', deleted: 'Gelöscht.',
      id: 'Kennung (klein, Ziffern, -)', host: 'Host oder IP', title: 'Anzeigename', fetch: 'Abrufen über', none: 'gar nicht', every: 'Automatisch alle … Minuten (0 = nur auf Knopfdruck)',
      nitroH: 'NITRO (HTTPS-API)', sshH: 'SSH', user: 'Benutzer', port: 'Port', proto: 'Protokoll', tls: 'Zertifikat prüfen', tlsV: 'ja (empfohlen)', tlsI: 'nein, nur fürs Labor',
      ca: 'CA-Zertifikat (PEM, optional)', set: 'gesetzt – leer = behalten', notSet: 'nicht gesetzt', clear: 'entfernen',
      key: 'Privater Schlüssel (statt Passwort, optional)', hostKey: 'Host-Key-Fingerprint', getKey: 'Host-Key holen',
      keyCheck: fp => `Gelesen: ${fp}. Vergleiche ihn mit der Appliance (z. B. Konsole: shell ssh-keygen -lf /nsconfig/ssh/ssh_host_ed25519_key.pub), bevor du speicherst.`,
      exec: 'Ausführen erlauben', execNote: m => m === 'write' ? 'Ausführen braucht den SSH-Zugang. Nur Admins, mit Bestätigung.' : 'Wirkt erst mit NSI_MODE=write. Im Lesemodus bleibt Ausführen abgeschaltet.',
      test: 'Verbindung testen', testNeedsPw: 'Für den Test bitte dein Passwort unten eingeben.', testing: 'Teste …', testOk: n => `Verbindung klappt, ${n.toLocaleString('de-DE')} Konfigurationszeilen gelesen.`, testBad: e => `Verbindung fehlgeschlagen: ${e}`,
      keyData: 'Die Zugangsdaten liegen verschlüsselt in /data. Der Schlüssel liegt ebenfalls in /data (secret.key). Für mehr Schutz setze NSI_KEY_FILE (siehe README).',
      keyFile: 'Die Zugangsdaten liegen verschlüsselt in /data, der Schlüssel kommt aus NSI_KEY_FILE.',
      execY: 'Ausführen erlaubt', execN: 'ohne Ausführen', noUsers: 'Noch keine Benutzer.', noAppl: 'Noch keine Appliance.', min: 'Min.',
    },
    en: {
      h: 'Administration', close: 'Close', users: 'Users', appl: 'Appliances',
      locked: 'The administration is locked (NSI_CONFIG_LOCKED=true). Users and appliances are kept in config.json.',
      src: { config: 'config.json', env: 'NSI_PASSWORD', ui: 'administration' }, srcH: 'Source', fromFile: 'Comes from config.json or the environment and is changed there.',
      name: 'Name', role: 'Role', roles: { read: 'Read', admin: 'Admin' }, applH: 'Appliances', all: 'all', status: 'Status',
      active: 'active', disabled: 'locked', mustChange: 'has to change password', edit: 'Edit', del: 'Delete', add: 'Add user', addAppl: 'Add appliance',
      pw: 'Password (at least 12 characters)', pwNew: 'New password (empty = unchanged)', gen: 'Generate', pwNote: 'The user has to change it at the first login. Hand it over safely, e.g. through ghostdrop.de.',
      onlyThese: 'Only these appliances (none selected = all)', lock: 'Locked', confirm: 'Your password to confirm', save: 'Save', cancel: 'Cancel',
      delQ: n => `Really delete “${n}”? Enter your password to confirm.`, saved: 'Saved.', deleted: 'Deleted.',
      id: 'Id (lower case, digits, -)', host: 'Host or IP', title: 'Display name', fetch: 'Fetch through', none: 'not at all', every: 'Automatically every … minutes (0 = on demand only)',
      nitroH: 'NITRO (HTTPS API)', sshH: 'SSH', user: 'User', port: 'Port', proto: 'Protocol', tls: 'Check certificate', tlsV: 'yes (recommended)', tlsI: 'no, lab only',
      ca: 'CA certificate (PEM, optional)', set: 'set – empty = keep', notSet: 'not set', clear: 'remove',
      key: 'Private key (instead of a password, optional)', hostKey: 'Host key fingerprint', getKey: 'Get host key',
      keyCheck: fp => `Read: ${fp}. Compare it with the appliance (e.g. console: shell ssh-keygen -lf /nsconfig/ssh/ssh_host_ed25519_key.pub) before saving.`,
      exec: 'Allow execution', execNote: m => m === 'write' ? 'Execution needs the SSH login. Admins only, with confirmation.' : 'Takes effect with NSI_MODE=write only. In read mode execution stays off.',
      test: 'Test connection', testNeedsPw: 'Enter your password below for the test.', testing: 'Testing …', testOk: n => `Connection works, ${n.toLocaleString('en-US')} configuration lines read.`, testBad: e => `Connection failed: ${e}`,
      keyData: 'Credentials are stored encrypted in /data. The key is in /data as well (secret.key). For better protection set NSI_KEY_FILE (see README).',
      keyFile: 'Credentials are stored encrypted in /data, the key comes from NSI_KEY_FILE.',
      execY: 'execution allowed', execN: 'no execution', noUsers: 'No users yet.', noAppl: 'No appliance yet.', min: 'min',
    }
  };
  const S = () => window.NSI_SRV;
  const lang = () => (document.documentElement.lang === 'en' ? 'en' : 'de');
  const tx = (k, ...a) => { const v = TX[lang()][k]; return typeof v === 'function' ? v(...a) : v; };
  const esc = v => S().esc(v);
  let tab = 'users', data = { users: [], appliances: [], locked: false, mode: 'read', keySource: 'data' }, v = null;

  async function load() {
    const [u, a] = await Promise.all([S().call('GET', '/api/admin/users'), S().call('GET', '/api/admin/appliances')]);
    data = { users: u.users, locked: u.locked, appliances: a.appliances, mode: a.mode, keySource: a.keySource };
  }

  async function open(which) {
    if (which) tab = which;
    try { await load(); } catch (e) { window.NSI.toast(e.message); return; }
    v = S().overlay('<div id="admRoot"></div>');
    v.onclick = onClick;
    render();
  }

  function render(form) {
    const root = v && v.querySelector('#admRoot'); if (!root) return;
    const tabs = `<div class="tabs adm-tabs" role="tablist"><button type="button" role="tab" data-a="tab" data-v="users" class="${tab === 'users' ? 'on' : ''}">${esc(tx('users'))}</button><button type="button" role="tab" data-a="tab" data-v="appl" class="${tab === 'appl' ? 'on' : ''}">${esc(tx('appl'))}</button></div>`;
    root.innerHTML = `<div class="dhead"><h2>${esc(tx('h'))}</h2><button class="btn sm" type="button" data-a="close">${esc(tx('close'))}</button></div>${tabs}` +
      (data.locked ? `<p class="msg warn">${esc(tx('locked'))}</p>` : '') + (form || (tab === 'users' ? usersView() : applView())) + '<div id="admMsg"></div>';
    const f = root.querySelector('form input:not([type=hidden]),form select'); if (f && form) f.focus();
  }

  const srcBadge = s => `<span class="badge">${esc(tx('src')[s] || s)}</span>`;
  const confirmField = () => `<label class="lbl wide" for="admConfirm">${esc(tx('confirm'))}<input type="password" id="admConfirm" name="confirm" autocomplete="current-password" required></label>`;
  const msg = (text, ok) => { const m = v && v.querySelector('#admMsg'); if (m) m.innerHTML = `<p class="msg ${ok ? 'ok' : 'err'}">${esc(text)}</p>`; };

  /* ---------- users ---------- */
  function usersView() {
    const rows = data.users.map(u => `<tr><td data-l="${esc(tx('name'))}"><b>${esc(u.name)}</b> ${srcBadge(u.source)}</td>
      <td data-l="${esc(tx('role'))}">${esc(tx('roles')[u.role] || u.role)}</td>
      <td data-l="${esc(tx('applH'))}">${u.appliances ? u.appliances.map(esc).join(', ') : `<span class="dim">${esc(tx('all'))}</span>`}</td>
      <td data-l="${esc(tx('status'))}">${esc(u.disabled ? tx('disabled') : u.mustChange ? tx('mustChange') : tx('active'))}</td>
      <td>${u.source === 'ui' && !data.locked ? `<div class="acts"><button type="button" class="btn sm" data-a="uedit" data-v="${esc(u.name)}">${esc(tx('edit'))}</button><button type="button" class="btn sm" data-a="udel" data-v="${esc(u.name)}">${esc(tx('del'))}</button></div>` : `<span class="small dim" title="${esc(tx('fromFile'))}">${esc(tx('src')[u.source] || '')}</span>`}</td></tr>`).join('');
    return (data.locked ? '' : `<div class="btns"><button type="button" class="btn sm pri" data-a="uadd">${esc(tx('add'))}</button></div>`) +
      (rows ? `<div class="tw"><table class="stack"><thead><tr><th>${esc(tx('name'))}</th><th>${esc(tx('role'))}</th><th>${esc(tx('applH'))}</th><th>${esc(tx('status'))}</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>` : `<p class="muted">${esc(tx('noUsers'))}</p>`);
  }

  function applChecks(sel) {
    if (!data.appliances.length) return '';
    return `<fieldset class="wide adm-checks"><legend>${esc(tx('onlyThese'))}</legend>` + data.appliances.map(a => `<label><input type="checkbox" name="appl" value="${esc(a.id)}" ${sel && sel.includes(a.id) ? 'checked' : ''}> ${esc(a.name)} <span class="dim small">${esc(a.id)}</span></label>`).join('') + '</fieldset>';
  }

  function userForm(u) {
    const isNew = !u;
    return `<form id="admForm" data-kind="user" data-name="${esc(u ? u.name : '')}"><h3>${esc(isNew ? tx('add') : u.name)}</h3><div class="fg">
      ${isNew ? `<label class="lbl" for="aName">${esc(tx('name'))}<input type="text" id="aName" name="name" autocomplete="off" spellcheck="false" required maxlength="64"></label>` : ''}
      <label class="lbl" for="aRole">${esc(tx('role'))}<select id="aRole" name="role"><option value="read" ${u && u.role === 'read' ? 'selected' : ''}>${esc(tx('roles').read)}</option><option value="admin" ${u && u.role === 'admin' ? 'selected' : ''}>${esc(tx('roles').admin)}</option></select></label>
      <label class="lbl" for="aPw">${esc(isNew ? tx('pw') : tx('pwNew'))}<span class="adm-row"><input type="text" id="aPw" name="password" autocomplete="off" spellcheck="false" ${isNew ? 'required minlength="12"' : ''}><button type="button" class="btn sm" data-a="gen">${esc(tx('gen'))}</button></span></label>
      <p class="small dim wide">${esc(tx('pwNote'))}</p>
      ${applChecks(u && u.appliances)}
      ${isNew ? '' : `<label class="lbl wide adm-check"><input type="checkbox" name="disabled" ${u.disabled ? 'checked' : ''}> ${esc(tx('lock'))}</label>`}
      ${confirmField()}</div>
      <div class="btns"><button type="submit" class="btn pri">${esc(tx('save'))}</button><button type="button" class="btn" data-a="back">${esc(tx('cancel'))}</button></div></form>`;
  }

  /* ---------- appliances ---------- */
  function applView() {
    const rows = data.appliances.map(a => `<tr><td data-l="${esc(tx('appl'))}"><b>${esc(a.name)}</b> <span class="dim small">${esc(a.id)}</span> ${srcBadge(a.source)}</td>
      <td data-l="${esc(tx('host'))}"><span class="ip">${esc(a.host)}</span></td>
      <td data-l="${esc(tx('fetch'))}">${a.fetch ? esc(a.fetch.toUpperCase()) + (a.fetch_every_minutes ? ` · ${a.fetch_every_minutes} ${esc(tx('min'))}` : '') : `<span class="dim">${esc(tx('none'))}</span>`}</td>
      <td data-l="${esc(tx('exec'))}">${esc(a.execute ? tx('execY') : tx('execN'))}</td>
      <td>${a.source === 'ui' && !data.locked ? `<div class="acts"><button type="button" class="btn sm" data-a="aedit" data-v="${esc(a.id)}">${esc(tx('edit'))}</button><button type="button" class="btn sm" data-a="adel" data-v="${esc(a.id)}">${esc(tx('del'))}</button></div>` : `<span class="small dim" title="${esc(tx('fromFile'))}">${esc(tx('src')[a.source] || '')}</span>`}</td></tr>`).join('');
    return `<p class="small muted">${esc(tx(data.keySource === 'file' ? 'keyFile' : 'keyData'))}</p>` +
      (data.locked ? '' : `<div class="btns"><button type="button" class="btn sm pri" data-a="aadd">${esc(tx('addAppl'))}</button></div>`) +
      (rows ? `<div class="tw"><table class="stack"><tbody>${rows}</tbody></table></div>` : `<p class="muted">${esc(tx('noAppl'))}</p>`);
  }

  function secretField(id, label, isSet, name, area) {
    const ph = isSet ? tx('set') : tx('notSet');
    const input = area ? `<textarea id="${id}" name="${name}" rows="3" spellcheck="false" placeholder="${esc(ph)}"></textarea>` : `<input type="password" id="${id}" name="${name}" autocomplete="new-password" placeholder="${esc(ph)}">`;
    return `<label class="lbl${area ? ' wide' : ''}" for="${id}">${esc(label)}${input}${isSet ? `<span class="adm-check small"><input type="checkbox" name="clear_${name}"> ${esc(tx('clear'))}</span>` : ''}</label>`;
  }

  function applForm(a) {
    const isNew = !a, n = (a && a.nitro) || {}, s = (a && a.ssh) || {};
    return `<form id="admForm" data-kind="appl" data-id="${esc(a ? a.id : '')}"><h3>${esc(isNew ? tx('addAppl') : a.name)}</h3><div class="fg">
      ${isNew ? `<label class="lbl" for="aId">${esc(tx('id'))}<input type="text" id="aId" name="id" pattern="[a-z0-9][a-z0-9\\-]{0,62}" autocomplete="off" spellcheck="false" required></label>` : ''}
      <label class="lbl" for="aTitle">${esc(tx('title'))}<input type="text" id="aTitle" name="name" maxlength="80" value="${esc(a ? a.name : '')}"></label>
      <label class="lbl" for="aHost">${esc(tx('host'))}<input type="text" id="aHost" name="host" autocomplete="off" spellcheck="false" required value="${esc(a ? a.host : '')}"></label>
      <label class="lbl" for="aFetch">${esc(tx('fetch'))}<select id="aFetch" name="fetch"><option value="" ${a && !a.fetch ? 'selected' : ''}>${esc(tx('none'))}</option><option value="nitro" ${!a || a.fetch === 'nitro' ? 'selected' : ''}>NITRO</option><option value="ssh" ${a && a.fetch === 'ssh' ? 'selected' : ''}>SSH</option></select></label>
      <label class="lbl" for="aEvery">${esc(tx('every'))}<input type="number" id="aEvery" name="fetch_every_minutes" min="0" max="10080" value="${esc(a ? a.fetch_every_minutes : 60)}"></label>
      <fieldset class="wide"><legend>${esc(tx('nitroH'))}</legend><div class="fg">
        <label class="lbl" for="aNUser">${esc(tx('user'))}<input type="text" id="aNUser" name="n_user" autocomplete="off" spellcheck="false" value="${esc(n.user || '')}"></label>
        ${secretField('aNPw', 'Passwort / Password', !!n.password, 'n_password')}
        <label class="lbl" for="aNProto">${esc(tx('proto'))}<select id="aNProto" name="n_protocol"><option value="https">HTTPS</option><option value="http" ${n.protocol === 'http' ? 'selected' : ''}>HTTP</option></select></label>
        <label class="lbl" for="aNPort">${esc(tx('port'))}<input type="number" id="aNPort" name="n_port" min="1" max="65535" placeholder="443" value="${esc(n.port && n.port !== 443 && n.port !== 80 ? n.port : '')}"></label>
        <label class="lbl" for="aNTls">${esc(tx('tls'))}<select id="aNTls" name="n_tls"><option value="verify">${esc(tx('tlsV'))}</option><option value="insecure" ${n.tls === 'insecure' ? 'selected' : ''}>${esc(tx('tlsI'))}</option></select></label>
        ${secretField('aNCa', tx('ca'), !!n.ca, 'n_ca', true)}
      </div></fieldset>
      <fieldset class="wide"><legend>${esc(tx('sshH'))}</legend><div class="fg">
        <label class="lbl" for="aSUser">${esc(tx('user'))}<input type="text" id="aSUser" name="s_user" autocomplete="off" spellcheck="false" value="${esc(s.user || '')}"></label>
        <label class="lbl" for="aSPort">${esc(tx('port'))}<input type="number" id="aSPort" name="s_port" min="1" max="65535" placeholder="22" value="${esc(s.port && s.port !== 22 ? s.port : '')}"></label>
        ${secretField('aSPw', 'Passwort / Password', !!s.password, 's_password')}
        ${secretField('aSKey', tx('key'), !!s.key, 's_key', true)}
        <label class="lbl wide" for="aSHk">${esc(tx('hostKey'))}<span class="adm-row"><input type="text" id="aSHk" name="s_host_key" autocomplete="off" spellcheck="false" placeholder="SHA256:…" value="${esc(s.host_key || '')}"><button type="button" class="btn sm" data-a="hostkey">${esc(tx('getKey'))}</button></span></label>
        <p class="small dim wide" id="aHkNote"></p>
      </div></fieldset>
      <label class="lbl wide adm-check"><input type="checkbox" name="execute" ${a && a.execute ? 'checked' : ''}> ${esc(tx('exec'))} <span class="small dim">– ${esc(tx('execNote', data.mode))}</span></label>
      ${confirmField()}</div>
      <div class="btns"><button type="submit" class="btn pri">${esc(tx('save'))}</button><button type="button" class="btn" data-a="test">${esc(tx('test'))}</button><button type="button" class="btn" data-a="back">${esc(tx('cancel'))}</button></div></form>`;
  }

  function applFromForm(f) {
    const g = n => (f.elements[n] ? f.elements[n].value : '');
    const c = n => !!(f.elements[n] && f.elements[n].checked);
    const num = n => (g(n) === '' ? undefined : Number(g(n)));
    return {
      id: f.dataset.id || g('id').trim(), name: g('name').trim(), host: g('host').trim(), fetch: g('fetch'), fetch_every_minutes: Number(g('fetch_every_minutes') || 0), execute: c('execute'),
      nitro: { user: g('n_user'), password: g('n_password'), clear_password: c('clear_n_password'), protocol: g('n_protocol'), port: num('n_port'), tls: g('n_tls'), ca_pem: g('n_ca'), clear_ca: c('clear_n_ca') },
      ssh: { user: g('s_user'), port: num('s_port'), password: g('s_password'), clear_password: c('clear_s_password'), private_key: g('s_key'), clear_key: c('clear_s_key'), host_key: g('s_host_key').trim() },
    };
  }

  /* ---------- events ---------- */
  function genPassword() {
    const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
    const r = crypto.getRandomValues(new Uint32Array(18));
    return Array.from(r, x => abc[x % abc.length]).join('');
  }

  function askDelete(kind, name) {
    render(`<form id="admForm" data-kind="${kind}del" data-name="${esc(name)}"><p>${esc(tx('delQ', name))}</p><div class="fg">${confirmField()}</div><div class="btns"><button type="submit" class="btn pri danger">${esc(tx('del'))}</button><button type="button" class="btn" data-a="back">${esc(tx('cancel'))}</button></div></form>`);
  }

  async function onClick(e) {
    const b = e.target.closest('button[data-a]'); if (!b) return;
    const a = b.dataset.a;
    if (a === 'close') return S().closeOverlay();
    if (a === 'tab') { tab = b.dataset.v; return render(); }
    if (a === 'back') return render();
    if (a === 'uadd') return render(userForm(null));
    if (a === 'uedit') return render(userForm(data.users.find(u => u.name === b.dataset.v)));
    if (a === 'udel') return askDelete('user', b.dataset.v);
    if (a === 'aadd') return render(applForm(null));
    if (a === 'aedit') return render(applForm(data.appliances.find(x => x.id === b.dataset.v)));
    if (a === 'adel') return askDelete('appl', b.dataset.v);
    if (a === 'gen') { const i = v.querySelector('#aPw'); i.value = genPassword(); i.select(); return; }
    const f = v.querySelector('#admForm');
    if (a === 'hostkey') {
      const host = f.elements.host.value.trim(), port = Number(f.elements.s_port.value || 22);
      b.disabled = true;
      try { const r = await S().call('POST', '/api/admin/hostkey', { host, port }); f.elements.s_host_key.value = r.fingerprint; v.querySelector('#aHkNote').textContent = tx('keyCheck', r.fingerprint); }
      catch (err) { msg(err.message); }
      b.disabled = false; return;
    }
    if (a === 'test') {
      if (!f.elements.confirm.value) { msg(tx('testNeedsPw')); f.elements.confirm.focus(); return; }
      const label = b.textContent; b.disabled = true; b.textContent = tx('testing');
      try { const r = await S().call('POST', '/api/admin/appliances/test', { appliance: applFromForm(f), confirm: f.elements.confirm.value }); msg(r.ok ? tx('testOk', r.lines) : tx('testBad', r.error), r.ok); }
      catch (err) { msg(err.message); }
      b.disabled = false; b.textContent = label;
    }
  }

  document.addEventListener('submit', async e => {
    // getAttribute: the form has a field named "id", which hides the form's own id property
    const f = e.target; if (!f || f.getAttribute('id') !== 'admForm') return;
    e.preventDefault();
    const confirm = f.elements.confirm ? f.elements.confirm.value : '';
    const kind = f.dataset.kind;
    const checked = Array.from(f.querySelectorAll('input[name=appl]:checked')).map(x => x.value);
    const btn = f.querySelector('button[type=submit]'); btn.disabled = true;
    try {
      if (kind === 'user') {
        const user = { role: f.elements.role.value, appliances: checked.length ? checked : null };
        if (f.elements.password.value) user.password = f.elements.password.value;
        if (f.dataset.name) { if (f.elements.disabled) user.disabled = f.elements.disabled.checked; await S().call('POST', `/api/admin/users/${encodeURIComponent(f.dataset.name)}`, { user, confirm }); }
        else { user.name = f.elements.name.value.trim(); await S().call('POST', '/api/admin/users', { user, confirm }); }
      } else if (kind === 'appl') {
        await S().call('POST', '/api/admin/appliances', { appliance: applFromForm(f), create: !f.dataset.id, confirm });
      } else if (kind === 'userdel') {
        await S().call('POST', `/api/admin/users/${encodeURIComponent(f.dataset.name)}/delete`, { confirm });
      } else if (kind === 'appldel') {
        await S().call('POST', `/api/admin/appliances/${encodeURIComponent(f.dataset.name)}/delete`, { confirm });
      }
      await load(); render(); msg(kind.endsWith('del') ? tx('deleted') : tx('saved'), true);
      S().reload();
    } catch (err) { btn.disabled = false; msg(err.message); }
  });

  new MutationObserver(() => { if (v && !v.hidden && v.querySelector('#admRoot') && !v.querySelector('#admForm')) render(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  window.NSI_ADMIN = { open };
})();
