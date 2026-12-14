/* NetScaler Inventory · © 2026 r33net.de · SPDX-License-Identifier: MIT */
'use strict';
/* ------------------------------------------------------------------
   Texte DE / EN
   ------------------------------------------------------------------ */
const L = {
de: {
  h1: 'NetScaler-Inventar',
  heroSub: 'Du lädst eine ns.conf und durchsuchst jeden Weg vom Content Switch über den Load Balancer bis zum Server, mit IPs, Ports, Monitoren, Zertifikaten und Policies. Das Tool meldet fehlende oder ungenutzte Objekte und schwache Cipher und baut für Änderungen die CLI-Befehle samt Rückweg. Die Datei bleibt in deinem Browser.',
  loadH: 'Konfiguration laden', open: 'ns.conf öffnen', sample: 'Beispiel laden', drop: 'oder Datei hierher ziehen',
  local: 'Die ns.conf wird nur in deinem Browser gelesen. Nichts wird gespeichert oder übertragen.',
  localSrv: 'Eine geöffnete ns.conf liest nur dein Browser. Abgerufene Stände speichert dieser Server und gibt sie an niemanden weiter.',
  searchPh: 'Suchen: IP, Name, Zertifikat, Policy, Kommentar … (mehrere Begriffe = UND)',
  close: 'Schließen', mask: 'Passwörter und Schlüssel ausblenden', toPlan: 'In die Änderungsliste', copyCmds: 'Befehle kopieren',
  notesH: 'Gut zu wissen', rights: 'Alle Rechte vorbehalten', cliRef: 'NetScaler CLI-Referenz', syntaxLink: 'NetScaler Syntax für VS Code',
  sampleNote: 'Beispieldaten, alle Werte erfunden, mit absichtlich eingebauten Fehlern',
  noHost: 'ohne Hostname', verUnknown: 'Version unbekannt',
  cmdLines: n => n === 1 ? '1 Befehlszeile' : `${n.toLocaleString('de-DE')} Befehlszeilen`,
  sVs: 'vServer', sSrv: 'Server', sSg: 'Servicegroups / Services', sCert: 'Zertifikate', sProb: 'Probleme',
  tabPaths: 'Pfade', tabObjects: 'Objekte', tabCerts: 'Zertifikate', tabPol: 'Policies', tabDns: 'DNS', tabProb: 'Probleme', tabConf: 'Konfiguration', tabChg: 'Änderungen', tabCmp: 'Vergleich',
  rows: n => n === 1 ? '1 Zeile' : `${n.toLocaleString('de-DE')} Zeilen`, rowsOf: (a, b) => `${a.toLocaleString('de-DE')} von ${b.toLocaleString('de-DE')} Zeilen`,
  more: n => `Weitere ${n.toLocaleString('de-DE')} anzeigen`, noHits: 'Keine Treffer.', csv: 'Als CSV kopieren', copied: 'Kopiert', copyFail: 'Kopieren nicht erlaubt',
  cEntry: 'Einstieg', cVip: 'VIP', cCond: 'Bedingung', cLb: 'LB vServer', cMember: 'Member', cServer: 'Server', cIpPort: 'IP:Port', cMon: 'Monitor', cCert: 'Zertifikat', cMeth: 'Methode / Persistenz', cAct: 'Ändern',
  cType: 'Typ', cName: 'Name', cDetails: 'Details', cComment: 'Kommentar', cFile: 'Datei', cKey: 'Key', cChain: 'Kette', cBound: 'Gebunden an', cExpiry: 'Ablaufwarnung',
  cPolicy: 'Policy', cRule: 'Regel', cAction: 'Aktion', cValue: 'Wert', cVsIp: 'vServer auf dieser IP', cLevel: 'Stufe', cCat: 'Art', cProblem: 'Problem', cWhere: 'Wo',
  backup: 'Backup', off: 'aus', missing: 'fehlt', unused: 'ungenutzt', noKey: 'kein Key (CA/Intermediate)', notBound: 'nicht gebunden', asChain: n => `als Kette von ${n}`, none: 'aus',
  filter: 'Filter', filterOff: 'Filter aufheben',
  bRemove: 'Entfernen', bAddSrv: 'Server hinzufügen', bCsDown: 'CS abbauen', bLbDown: 'LB abbauen',
  origHits: n => `Im Original ${n === 1 ? 'gibt es 1 Treffer' : 'gibt es ' + n + ' Treffer'}, die geplanten Änderungen entfernen ${n === 1 ? 'ihn' : 'sie'}.`,
  tCsDown: 'Content Switch abbauen', aCsDown: 'Content Switch abbauen',
  csAll: 'Content Switch mit allen LB dahinter abbauen', csAllD: 'LB vServer, Servicegroups, Server, Monitore, Policies und Zertifikate kommen mit weg, soweit sie nur an diesem Content Switch hängen.',
  csOnly: 'Nur den Content Switch abbauen', csOnlyD: 'Die LB vServer dahinter bleiben stehen. Ohne eigene VIP sind sie danach nicht mehr erreichbar.',
  lvl: { fehler: 'Fehler', warnung: 'Warnung', hinweis: 'Hinweis' },
  cat: { fehlt: 'Fehlt', doppelt: 'Doppelt', ungenutzt: 'Ungenutzt', krypto: 'Schwache Verschlüsselung', aufbau: 'Aufbau', status: 'Status', monitor: 'Monitor', zertifikat: 'Zertifikat', gslb: 'GSLB' },
  all: 'Alle', line: n => `Zeile ${n}`, didYouMean: s => ` Meintest du „${s}“?`, partial: 'Die Datei sieht nicht nach einer vollständigen ns.conf aus (keine Zeile #NS…, wenig Befehle). Fehlende und ungenutzte Objekte werden deshalb nicht gemeldet.',
  confMask: 'Geheimnisse ausblenden', confAll: n => `Alle ${n.toLocaleString('de-DE')} Zeilen anzeigen`, confCut: (a, b) => `Erste ${a.toLocaleString('de-DE')} von ${b.toLocaleString('de-DE')} Zeilen`,
  planOn: (n, k) => `<b>Geplanter Stand:</b> ${n === 1 ? '1 Änderung' : n + ' Änderungen'} eingeplant${k ? `, <b>${k === 1 ? '1 davon passt' : k + ' davon passen'} nicht</b>` : ''}. Alle Ansichten zeigen den Stand danach.`,
  planOrig: '<b>Original:</b> Die Ansichten zeigen die geladene Datei ohne die geplanten Änderungen.',
  showOrig: 'Original anzeigen', showPlan: 'Geplanten Stand anzeigen', toChanges: 'Zur Änderungsliste',
  // Detail
  dUses: 'Nutzt', dUsedBy: 'Wird genutzt von', dPaths: n => `Pfade (${n})`, dConf: n => n === 1 ? 'Konfiguration (1 Zeile)' : `Konfiguration (${n} Zeilen)`, dNoLine: 'keine eigene Zeile', dChange: 'Ändern', dNotDefined: 'nicht angelegt',
  dOrigHint: 'Änderungen lassen sich nur im geplanten Stand anlegen.',
  rel: { member: 'Member', server: 'Server', monitor: 'Monitor', policy: 'Policy', default: 'Standard-LB', target: 'Ziel-LB', action: 'Aktion', cert: 'Zertifikat', ca: 'CA-Zertifikat', chain: 'Kette', backup: 'Backup-vServer', sslprofile: 'SSL-Profil', cipher: 'Cipher-Gruppe', domain: 'Domain', site: 'Site' },
  port: 'Port', prio: 'Prio', disabledW: 'deaktiviert',
  aRemoveFrom: n => `Aus ${n} entfernen`, aRemoveSvc: n => `Service ${n} entfernen`, aMaint: 'Wartung (deaktivieren)', aIp: 'IP ändern', aTeardown: 'LB komplett abbauen', aSwap: 'Zertifikat tauschen', aRemoveMember: m => `${m} entfernen`,
  nCapture: 'Mitschnitt-Filter', nCert: 'Zertifikat live prüfen', nDns: 'DNS prüfen',
  // Dialog
  tRemove: 'Server entfernen', tTeardown: 'LB komplett abbauen', tAdd: 'Server hinzufügen', tSwap: 'Zertifikat tauschen', tMaint: 'Wartung', tIp: 'IP ändern', tNew: 'Neue Anwendung',
  keepSrv: 'Server-Objekt behalten (nur Bindung lösen)',
  lastAll: lb => `Gesamten LB ${lb} abbauen`, lastAllD: 'Das ist der letzte Server. vServer, Servicegroup, Monitore, Zertifikat, Policies, CS-Bindung, VIP und DNS kommen mit weg, soweit nichts anderes sie nutzt.',
  lastOne: 'Nur den Server entfernen', lastOneD: 'Der LB bleibt leer stehen und ist danach DOWN.',
  fSg: 'Servicegroup', fName: 'Servername', fIp: 'IP oder FQDN', fPort: 'Port', fComment: 'Kommentar (optional, z. B. Ticket)', fDis: 'Erst deaktiviert hinzufügen', fMon: 'Monitor', fNoMon: '– keiner –',
  emptyLb: 'Der LB hat noch keine Member. Das Tool legt dafür eine neue Servicegroup an.',
  swUpd: 'Aktualisieren (update)', swUpdD: 'Gleicher CertKey-Name, neue Dateien. Alle Bindungen bleiben, kein Unbind nötig.', swNew: 'Neuen CertKey anlegen und umbinden', swNewD: 'Das alte Zertifikat bleibt als Rückfall erhalten.',
  fNewName: 'Neuer CertKey-Name (nur bei „neu“)', fCertFile: 'Zertifikatsdatei in /nsconfig/ssl', fKeyFile: 'Key-Datei', fInter: 'Zwischenzertifikat', fNdc: '-noDomainCheck (CN/SAN weicht ab)', fNone: '– keins –',
  fDelay: 'Auslaufzeit in Sekunden', fNewIp: old => `Neue IP (bisher ${old})`,
  oPre: 'Optional vorher: sanft herausnehmen', oCmds: 'Befehle', oRb: 'Rückweg', oRemoved: n => `Wird entfernt (${n})`, oNotes: 'Hinweise', copy: 'Kopieren',
  // Neue Anwendung
  naApp: 'Name der Anwendung', naAppPh: 'z. B. shop', naNames: 'Objektnamen:', naEntry: 'Einstieg', naVip: 'Eigene VIP', naCs: 'Hinter Content Switch',
  naProto: 'Protokoll', naVipIp: 'VIP', naVipPort: 'Port', naCsVs: 'CS vServer', naMatch: 'Regel', naHost: 'Hostname', naPath: 'Pfad beginnt mit', naMatchVal: 'Wert', naPrio: 'Priorität',
  naBackend: 'Backend', naBProto: 'Protokoll', naBPort: 'Port', naServers: 'Server (je Zeile „Name IP“ oder nur IP)', naMon: 'Monitor', naMonNew: 'Neu: HTTP 200 auf Pfad', naMonTcp: 'Neu: TCP-Verbindung', naMonPath: 'Pfad für den Monitor',
  naMethod: 'LB-Methode', naPersist: 'Persistenz', naCert: 'Zertifikat', naCertNew: 'Neues Zertifikat', naFeProfile: 'SSL-Profil (Frontend)', naBeProfile: 'SSL-Profil (Backend)', naRedirect: 'HTTP → HTTPS auf Port 80 umleiten', naDns: 'DNS-A-Eintrag auf dem NetScaler', naDnsName: 'DNS-Name', naComment: 'Kommentar für alle Objekte (z. B. Ticket)',
  // Änderungen
  chEmpty: 'Noch keine Änderungen. Über „Ändern“ in den Pfaden, in der Detailansicht eines Objekts oder mit „Neue Anwendung“ kommen sie hierher.',
  chAllCli: 'Alle Befehle kopieren', chTicket: 'Ticket-Text kopieren', chClear: 'Liste leeren', chNew: 'Neue Anwendung', chRb: 'Rückweg anzeigen', chDiff: 'Auswirkung ansehen',
  chHint: 'Jede Änderung wird auf den Stand nach den vorherigen angewendet. Was nicht mehr passt, steht rot darunter.',
  chConflict: 'Passt nicht (mehr):', chCount: n => n === 1 ? '1 Änderung' : `${n} Änderungen`,
  ticketRb: '--- Rückweg (in dieser Reihenfolge) ---', ticketTo: n => `zu ${n}.`,
  // Vergleich
  cmpPlan: 'Original ↔ geplanter Stand', cmpFile: 'Mit zweiter Datei', cmpLoad: 'Zweite ns.conf öffnen', cmpNoPlan: 'Noch keine Änderungen geplant. Du kannst auch eine zweite ns.conf zum Vergleich öffnen.',
  cmpNoFile: 'Zweite ns.conf öffnen (z. B. Stand von letzter Woche oder vom HA-Partner). Die geladene Datei gilt als „vorher“, die zweite als „nachher“.',
  cmpSame: 'Keine Unterschiede.', kNew: 'neu', kGone: 'entfernt', kChanged: 'geändert', kPaths: 'Pfade',
  dPathsNew: 'Neue Pfade', dPathsGone: 'Entfallene Pfade', dObjNew: 'Neue Objekte', dObjGone: 'Entfernte Objekte', dObjCh: 'Geänderte Objekte', dOther: 'Sonstige Zeilen',
  cmpWith: (a, b) => `Vorher: ${a} · Nachher: ${b}`, planned: 'geplanter Stand',
  loaded: 'Konfiguration geladen', readErr: 'Datei konnte nicht gelesen werden.',
  notes: `<ul>
<li><b>Was ausgewertet wird:</b> LB- und CS-vServer, Servicegroups, Services, Server, Monitore, Zertifikate mit Kette, SSL-Profile und Cipher-Gruppen, Responder-, Rewrite-, CS- und Authentifizierungs-Policies, DNS-Einträge. GSLB als Pfad Domain → GSLB vServer → GSLB-Service je Site → lokaler vServer, mit Prüfungen (Domain, Site, Monitor, ADNS). Gateway- und AAA-vServer werden eingelesen und durchsucht, aber noch nicht als Pfad gezeigt.</li>
<li><b>Probleme:</b> Die Prüfungen auf fehlende, ungenutzte und doppelt angelegte Objekte sowie schwache Cipher und SSLv3/TLS 1.0/TLS 1.1 kommen aus der VS-Code-Erweiterung NetScaler Syntax und melden dasselbe wie dort. Dazu kommen LB ohne Server, Servicegroups ohne Monitor, SSL-vServer ohne Zertifikat und Zertifikate ohne Ablaufwarnung.</li>
<li><b>Änderungen:</b> Die Befehle werden aus der geladenen Konfiguration berechnet und gegen sie durchgespielt. Das Tool prüft anhand der Datei, ob ein Objekt frei ist. Bindungen, die nur auf dem Gerät existieren (z. B. aus nicht gespeicherten Änderungen), kennt es nicht. Vor dem Einspielen mit <code>show running | grep</code> gegenprüfen.</li>
<li><b>Reihenfolge beim Abbauen:</b> erst CS-Bindungen und CS-Policies, dann der vServer, danach Servicegroups, Server, Monitore und Zertifikate (erst <code>unlink</code>, dann <code>rm</code>). Sonst bricht NetScaler mit „Resource is in use“ ab. Zertifikatsdateien in <code>/nsconfig/ssl</code> bleiben liegen.</li>
<li><b>Zertifikat tauschen:</b> <code>update ssl certKey</code> behält Name und alle Bindungen. Weichen CN/SAN ab, braucht es <code>-noDomainCheck</code>. Alternativ legt das Tool einen neuen CertKey an und bindet ihn an jedem vServer um.</li>
<li><b>Sanft herausnehmen:</b> <code>disable serviceGroup &lt;sg&gt; &lt;server&gt; &lt;port&gt; -delay 300 -graceFul YES</code> lässt bestehende Verbindungen auslaufen, bevor der Server entfernt wird.</li>
<li><b>Vergleich:</b> zeigt neue, entfernte und geänderte Objekte und die Pfade, die dazukommen oder wegfallen. Du vergleichst Original und geplanten Stand oder zwei Dateien.</li>
<li><b>Selbst betreiben:</b> Das Inventar gibt es als Docker-Image zum eigenen Betrieb, mit Abruf der Konfiguration über die NITRO-API und optionalem Einspielen der Änderungen per SSH: <a href="https://github.com/r33net/netscaler-inventory">github.com/r33net/netscaler-inventory</a>.</li>
<li><b>Datenschutz:</b> Dein Browser liest die ns.conf nur lokal. Passwörter und Schlüssel sind in der Anzeige standardmäßig ausgeblendet. Für Foren oder Support-Fälle die Datei trotzdem vorher anonymisieren.</li>
</ul>`
},
en: {
  h1: 'NetScaler Inventory',
  heroSub: 'Load an ns.conf and search every path from content switch through load balancer to server, with IPs, ports, monitors, certificates and policies. The tool flags missing or unused objects and weak ciphers and builds the CLI commands for changes, including the rollback. The file stays in your browser.',
  loadH: 'Load configuration', open: 'Open ns.conf', sample: 'Load sample', drop: 'or drop the file here',
  local: 'The ns.conf is only read in your browser. Nothing is stored or sent.',
  localSrv: 'An ns.conf you open is only read in your browser. Fetched snapshots are stored on this server and shared with no one.',
  searchPh: 'Search: IP, name, certificate, policy, comment … (several terms = AND)',
  close: 'Close', mask: 'Hide passwords and keys', toPlan: 'Add to change list', copyCmds: 'Copy commands',
  notesH: 'Good to know', rights: 'All rights reserved', cliRef: 'NetScaler CLI reference', syntaxLink: 'NetScaler Syntax for VS Code',
  sampleNote: 'sample data, all values made up, with deliberate mistakes',
  noHost: 'no host name', verUnknown: 'unknown version',
  cmdLines: n => n === 1 ? '1 command line' : `${n.toLocaleString('en-US')} command lines`,
  sVs: 'vServers', sSrv: 'Servers', sSg: 'Service groups / services', sCert: 'Certificates', sProb: 'Problems',
  tabPaths: 'Paths', tabObjects: 'Objects', tabCerts: 'Certificates', tabPol: 'Policies', tabDns: 'DNS', tabProb: 'Problems', tabConf: 'Configuration', tabChg: 'Changes', tabCmp: 'Compare',
  rows: n => n === 1 ? '1 row' : `${n.toLocaleString('en-US')} rows`, rowsOf: (a, b) => `${a.toLocaleString('en-US')} of ${b.toLocaleString('en-US')} rows`,
  more: n => `Show ${n.toLocaleString('en-US')} more`, noHits: 'No matches.', csv: 'Copy as CSV', copied: 'Copied', copyFail: 'Copying not allowed',
  cEntry: 'Entry', cVip: 'VIP', cCond: 'Condition', cLb: 'LB vServer', cMember: 'Member', cServer: 'Server', cIpPort: 'IP:port', cMon: 'Monitor', cCert: 'Certificate', cMeth: 'Method / persistence', cAct: 'Change',
  cType: 'Type', cName: 'Name', cDetails: 'Details', cComment: 'Comment', cFile: 'File', cKey: 'Key', cChain: 'Chain', cBound: 'Bound to', cExpiry: 'Expiry alert',
  cPolicy: 'Policy', cRule: 'Rule', cAction: 'Action', cValue: 'Value', cVsIp: 'vServers on this IP', cLevel: 'Level', cCat: 'Kind', cProblem: 'Problem', cWhere: 'Where',
  backup: 'Backup', off: 'off', missing: 'missing', unused: 'unused', noKey: 'no key (CA/intermediate)', notBound: 'not bound', asChain: n => `as chain of ${n}`, none: 'off',
  filter: 'Filter', filterOff: 'Clear filter',
  bRemove: 'Remove', bAddSrv: 'Add server', bCsDown: 'Remove CS', bLbDown: 'Remove LB',
  origHits: n => `The original has ${n === 1 ? '1 match' : n + ' matches'}, the planned changes remove ${n === 1 ? 'it' : 'them'}.`,
  tCsDown: 'Remove content switch', aCsDown: 'Remove content switch',
  csAll: 'Remove content switch with all LBs behind it', csAllD: 'LB vServers, service groups, servers, monitors, policies and certificates are removed as well, as far as they only belong to this content switch.',
  csOnly: 'Remove the content switch only', csOnlyD: 'The LB vServers behind it stay. Without a VIP of their own they are no longer reachable afterwards.',
  lvl: { fehler: 'Error', warnung: 'Warning', hinweis: 'Hint' },
  cat: { fehlt: 'Missing', doppelt: 'Duplicate', ungenutzt: 'Unused', krypto: 'Weak crypto', aufbau: 'Structure', status: 'State', monitor: 'Monitor', zertifikat: 'Certificate', gslb: 'GSLB' },
  all: 'All', line: n => `line ${n}`, didYouMean: s => ` Did you mean "${s}"?`, partial: 'The file does not look like a complete ns.conf (no #NS… line, few commands). Missing and unused objects are therefore not reported.',
  confMask: 'Hide secrets', confAll: n => `Show all ${n.toLocaleString('en-US')} lines`, confCut: (a, b) => `First ${a.toLocaleString('en-US')} of ${b.toLocaleString('en-US')} lines`,
  planOn: (n, k) => `<b>Planned state:</b> ${n === 1 ? '1 change' : n + ' changes'} planned${k ? `, <b>${k} ${k === 1 ? 'does' : 'do'} not fit</b>` : ''}. All views show the state afterwards.`,
  planOrig: '<b>Original:</b> the views show the loaded file without the planned changes.',
  showOrig: 'Show original', showPlan: 'Show planned state', toChanges: 'Go to change list',
  dUses: 'Uses', dUsedBy: 'Used by', dPaths: n => `Paths (${n})`, dConf: n => n === 1 ? 'Configuration (1 line)' : `Configuration (${n} lines)`, dNoLine: 'no line of its own', dChange: 'Change', dNotDefined: 'not defined',
  dOrigHint: 'Changes can only be added in the planned state.',
  rel: { member: 'Member', server: 'Server', monitor: 'Monitor', policy: 'Policy', default: 'Default LB', target: 'Target LB', action: 'Action', cert: 'Certificate', ca: 'CA certificate', chain: 'Chain', backup: 'Backup vServer', sslprofile: 'SSL profile', cipher: 'Cipher group', domain: 'Domain', site: 'Site' },
  port: 'port', prio: 'prio', disabledW: 'disabled',
  aRemoveFrom: n => `Remove from ${n}`, aRemoveSvc: n => `Remove service ${n}`, aMaint: 'Maintenance (disable)', aIp: 'Change IP', aTeardown: 'Remove LB completely', aSwap: 'Replace certificate', aRemoveMember: m => `Remove ${m}`,
  nCapture: 'Capture filter', nCert: 'Check certificate live', nDns: 'Check DNS',
  tRemove: 'Remove server', tTeardown: 'Remove LB completely', tAdd: 'Add server', tSwap: 'Replace certificate', tMaint: 'Maintenance', tIp: 'Change IP', tNew: 'New application',
  keepSrv: 'Keep the server object (unbind only)',
  lastAll: lb => `Remove LB ${lb} completely`, lastAllD: 'This is the last server. vServer, service group, monitors, certificate, policies, CS binding, VIP and DNS are removed as well, as far as nothing else uses them.',
  lastOne: 'Remove the server only', lastOneD: 'The LB stays without members and is DOWN afterwards.',
  fSg: 'Service group', fName: 'Server name', fIp: 'IP or FQDN', fPort: 'Port', fComment: 'Comment (optional, e.g. ticket)', fDis: 'Add disabled first', fMon: 'Monitor', fNoMon: '– none –',
  emptyLb: 'The LB has no members yet. The tool adds a new service group for it.',
  swUpd: 'Update', swUpdD: 'Same certKey name, new files. All bindings stay, no unbind needed.', swNew: 'Add a new certKey and rebind', swNewD: 'The old certificate stays as a fallback.',
  fNewName: 'New certKey name (only for "new")', fCertFile: 'Certificate file in /nsconfig/ssl', fKeyFile: 'Key file', fInter: 'Intermediate certificate', fNdc: '-noDomainCheck (CN/SAN differs)', fNone: '– none –',
  fDelay: 'Drain time in seconds', fNewIp: old => `New IP (currently ${old})`,
  oPre: 'Optional first: drain gracefully', oCmds: 'Commands', oRb: 'Rollback', oRemoved: n => `Removed (${n})`, oNotes: 'Notes', copy: 'Copy',
  naApp: 'Application name', naAppPh: 'e.g. shop', naNames: 'Object names:', naEntry: 'Entry', naVip: 'Own VIP', naCs: 'Behind content switch',
  naProto: 'Protocol', naVipIp: 'VIP', naVipPort: 'Port', naCsVs: 'CS vServer', naMatch: 'Rule', naHost: 'Host name', naPath: 'Path starts with', naMatchVal: 'Value', naPrio: 'Priority',
  naBackend: 'Backend', naBProto: 'Protocol', naBPort: 'Port', naServers: 'Servers (one per line: "name IP" or just IP)', naMon: 'Monitor', naMonNew: 'New: HTTP 200 on path', naMonTcp: 'New: TCP connect', naMonPath: 'Monitor path',
  naMethod: 'LB method', naPersist: 'Persistence', naCert: 'Certificate', naCertNew: 'New certificate', naFeProfile: 'SSL profile (frontend)', naBeProfile: 'SSL profile (backend)', naRedirect: 'Redirect HTTP → HTTPS on port 80', naDns: 'DNS A record on NetScaler', naDnsName: 'DNS name', naComment: 'Comment for all objects (e.g. ticket)',
  chEmpty: 'No changes yet. Use "Change" in the paths, in the detail view of an object or "New application" to add some.',
  chAllCli: 'Copy all commands', chTicket: 'Copy ticket text', chClear: 'Clear list', chNew: 'New application', chRb: 'Show rollback', chDiff: 'View impact',
  chHint: 'Each change is applied to the state after the previous ones. Anything that no longer fits is shown in red.',
  chConflict: 'Does not fit (any more):', chCount: n => n === 1 ? '1 change' : `${n} changes`,
  ticketRb: '--- Rollback (in this order) ---', ticketTo: n => `for ${n}.`,
  cmpPlan: 'Original ↔ planned state', cmpFile: 'With a second file', cmpLoad: 'Open second ns.conf', cmpNoPlan: 'No changes planned yet. You can also open a second ns.conf to compare.',
  cmpNoFile: 'Open a second ns.conf (e.g. last week\'s state or the HA partner). The loaded file counts as "before", the second as "after".',
  cmpSame: 'No differences.', kNew: 'new', kGone: 'removed', kChanged: 'changed', kPaths: 'paths',
  dPathsNew: 'New paths', dPathsGone: 'Removed paths', dObjNew: 'New objects', dObjGone: 'Removed objects', dObjCh: 'Changed objects', dOther: 'Other lines',
  cmpWith: (a, b) => `Before: ${a} · After: ${b}`, planned: 'planned state',
  loaded: 'Configuration loaded', readErr: 'The file could not be read.',
  notes: `<ul>
<li><b>What is analysed:</b> LB and CS vServers, service groups, services, servers, monitors, certificates with chain, SSL profiles and cipher groups, responder, rewrite, CS and authentication policies, DNS records. GSLB as a path domain → GSLB vServer → GSLB service per site → local vServer, with checks (domain, site, monitor, ADNS). Gateway and AAA vServers are read and searchable but not yet shown as paths.</li>
<li><b>Problems:</b> the checks for missing, unused and duplicate objects as well as weak ciphers and SSLv3/TLS 1.0/TLS 1.1 come from the VS Code extension NetScaler Syntax and report the same as there. In addition: LBs without servers, service groups without a monitor, SSL vServers without a certificate and certificates without an expiry alert.</li>
<li><b>Changes:</b> the commands are derived from the loaded configuration and replayed against it. The tool checks the file to see whether an object is unused. It does not know bindings that only exist on the appliance (e.g. from unsaved changes). Double-check with <code>show running | grep</code> before applying.</li>
<li><b>Order when removing:</b> CS bindings and CS policies first, then the vServer, then service groups, servers, monitors and certificates (<code>unlink</code> before <code>rm</code>). Otherwise NetScaler stops with "Resource is in use". Certificate files in <code>/nsconfig/ssl</code> stay.</li>
<li><b>Replacing a certificate:</b> <code>update ssl certKey</code> keeps the name and all bindings. If CN/SAN differ, <code>-noDomainCheck</code> is required. Alternatively the tool adds a new certKey and rebinds it on every vServer.</li>
<li><b>Graceful removal:</b> <code>disable serviceGroup &lt;sg&gt; &lt;server&gt; &lt;port&gt; -delay 300 -graceFul YES</code> lets existing connections drain before the server is removed.</li>
<li><b>Compare:</b> shows new, removed and changed objects and the paths that appear or disappear. Compare the original with the planned state or two files.</li>
<li><b>Self-hosting:</b> the inventory is also available as a Docker image, with retrieval of the configuration via the NITRO API and optional execution of changes via SSH: <a href="https://github.com/r33net/netscaler-inventory">github.com/r33net/netscaler-inventory</a>.</li>
<li><b>Privacy:</b> the ns.conf is only read in your browser. Passwords and keys are hidden in the display by default. Still anonymise the file before posting it in forums or support cases.</li>
</ul>`
}};
let lang = 'de';
const t = (k, ...a) => { const v = L[lang][k] ?? L.de[k]; return typeof v === 'function' ? v(...a) : (v ?? k); };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* egal */ } };
function toast(msg) { const el = $('#toast'); el.textContent = msg; el.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove('on'), 1600); }
async function copyText(txt) { try { await navigator.clipboard.writeText(txt); toast(t('copied')); } catch (e) { toast(t('copyFail')); } }

/* ------------------------------------------------------------------
   Zustand
   ------------------------------------------------------------------ */
const TYPEF = { vs: o => /vserver$/.test(o.type), srv: o => o.type === 'server', sg: o => o.type === 'serviceGroup' || o.type === 'service' };
const S = { typeF: '', base: null, plan: [], showOrig: false, cmp: null, cmpMode: 'plan', view: 'pfade', sort: { k: null, dir: 'asc' }, terms: [], limit: 400, confAll: false, confMask: true, probCat: '', planText: '' };
let FIRST = new WeakSet();
let RB = null, RP = null, R = null, AN = null, PROB = [], UNUSED = new Set(), LINEDIAG = new Map(), FULL = true;

const SECRET_PARAMS = new Set(['password', 'secondarypassword', 'ldapbinddnpassword', 'radkey', 'tacacssecret', 'passcrypt', 'sharedsecret', 'clientsecret', 'encryptionkey', 'authpassword', 'privpassword', 'communityname', 'kek', 'secret']);
function maskLine(l) {
  let s = l.replace(/(-(?:password|secondaryPassword|ldapBindDnPassword|radKey|tacacsSecret|passcrypt|sharedSecret|clientSecret|encryptionKey|authPassword|privPassword|communityName)\s+)("(?:[^"\\]|\\.)*"|\S+)/gi, '$1••••••');
  s = s.replace(/^((?:set|add) system user \S+ )(\S+)/i, '$1••••••').replace(/^(add snmp community )(\S+)/i, '$1••••••');
  return s;
}

function compute() {
  NSL.lang = lang;
  RB = NSParser.parse(S.base.text);
  let text = S.base.text, cur = RB;
  for (const e of S.plan) {
    e.res = NSChanges[e.fn](cur, e.args);
    e.errors = [];
    if (e.res.error) { e.errors.push(e.res.error); continue; }
    const sim = NSChanges.simulate(text, e.res.cmds);
    e.errors = sim.errors.map(x => x.msg + ' — ' + x.cmd);
    text = sim.text; cur = NSParser.parse(text);
  }
  S.planText = text; RP = cur;
  R = S.plan.length && !S.showOrig ? RP : RB;
  analyse();
}
function lev(a, b) {
  if (Math.abs(a.length - b.length) > 3) return 9;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
function analyse() {
  const first = (R.lines.find(l => l.trim()) || '').trim();
  FULL = /^#NS\d/.test(first) || R.meta.lines > 40;
  const tr = (msg, ...a) => ((lang === 'de' && NSAnalyze.de[msg]) || msg).replace(/\{(\d+)\}/g, (_, i) => String(a[i]));
  AN = NSAnalyze.analyze(R.lines, { undefinedObjects: FULL ? 'always' : 'never', unusedObjects: FULL ? 'always' : 'never', t: tr });
  const names = [...AN.defs.keys()];
  const objByName = (n, key) => { for (const o of R.objs.values()) if (o.name === n && !o.implicit && (!key || o.type.toLowerCase() === key)) return o; for (const o of R.objs.values()) if (o.name === n && !o.implicit) return o; return null; };
  const catOf = { duplicate: 'doppelt', undefined: 'fehlt', unused: 'ungenutzt', 'weak-cipher': 'krypto', 'weak-protocol': 'krypto' };
  UNUSED = new Set(); LINEDIAG = new Map();
  PROB = AN.diags.map(d => {
    const txt = R.lines[d.line] || '';
    const tok = txt.slice(d.start, d.end);
    let text = d.message, obj = null;
    if (d.code === 'undefined') {
      let best = null, bd = 9;
      for (const n of names) { const x = n.toLowerCase() === tok.toLowerCase() ? 0.5 : lev(tok, n); if (x < bd && x <= 2 && n !== tok) { bd = x; best = n; } }
      if (best) text += t('didYouMean', best);
    }
    if (d.code === 'unused') UNUSED.add(tok);
    const p = NSAnalyze.parseDocument([txt])[0];
    if (p && p.name) obj = objByName(p.name.text, p.key);
    const level = d.severity === 'error' ? 'fehler' : d.severity === 'warning' ? 'warnung' : 'hinweis';
    const e = { level, cat: catOf[d.code] || 'aufbau', text, obj: obj ? { type: obj.type, name: obj.name } : null, line: d.line + 1 };
    (LINEDIAG.get(d.line + 1) || LINEDIAG.set(d.line + 1, []).get(d.line + 1)).push(e);
    return e;
  });
  for (const f of R.findings) { PROB.push(f); if (f.line) (LINEDIAG.get(f.line) || LINEDIAG.set(f.line, []).get(f.line)).push(f); }
  const ord = { fehler: 0, warnung: 1, hinweis: 2 };
  PROB.sort((a, b) => ord[a.level] - ord[b.level] || a.line - b.line);
}

/* ------------------------------------------------------------------
   Tabellen
   ------------------------------------------------------------------ */
function hl(v) {
  let s = esc(v);
  for (const x of S.terms) { const e = esc(x).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); s = s.replace(new RegExp('(' + e + ')(?![^<]*>)', 'gi'), '<mark>$1</mark>'); }
  return s;
}
const lnk = (type, name) => name ? `<a class="o${UNUSED.has(name) ? ' un' : ''}" href="#" data-ot="${esc(type)}" data-on="${esc(name)}">${hl(name)}</a>` : '';
const off = s => String(s || '').toUpperCase() === 'DISABLED' ? `<span class="tag">${esc(t('off'))}</span>` : '';
const actBtn = (act, p, label, cls) => `<button type="button" class="btn sm${cls ? ' ' + cls : ''}" data-act="${act}" data-p="${esc(JSON.stringify(p))}">${esc(label)}</button>`;
// A full IPv4 address (four octets, optionally /prefix) matches exactly: 10.10.20.1 does not find 10.10.20.11.
// Anything shorter (10.20.30.) stays a substring search.
const termTest = w => {
  const l = w.toLowerCase();
  if (/^\d{1,3}(\.\d{1,3}){3}(\/\d{1,2})?$/.test(l)) { const re = new RegExp('(^|[^\\d.])' + l.replace(/\./g, '\\.') + '(?![\\d])'); return x => re.test(x); }
  return x => x.includes(l);
};
const matches = (h) => { const x = h.toLowerCase(); return S.terms.every(w => termTest(w)(x)); };

const VIEWS = {
  pfade: { tab: 'tabPaths', rows: () => R.paths, group: r => r.entry, cols: () => [
    [t('cEntry'), r => `<span class="tag i">${r.entryType === 'cs vserver' ? 'CS' : r.entryType === 'gslb vserver' ? 'GSLB' : 'LB'}</span> ` + lnk(r.entryType, r.entry) + off(r.entryState), r => r.entry],
    [t('cVip'), r => `<span class="ip">${hl(r.vip)}</span>`, r => r.vip],
    [t('cCond'), r => { if (r.gslb && r.site) { const rest = r.cond.slice(('Site ' + r.site).length); return 'Site ' + lnk('gslb site', r.site) + `<span class="dim">${hl(rest)}</span>`; } const i = r.cond.indexOf(': '); return i > 0 ? `<span class="pn">${lnk('cs policy', r.cond.slice(0, i))}${r.prio ? ' <span class="dim">@' + esc(r.prio) + '</span>' : ''}</span>${hl(r.cond.slice(i + 2))}` : `<span class="dim">${hl(r.cond)}</span>`; }, r => r.cond, 'c'],
    [t('cLb'), r => lnk(r.lbType || 'lb vserver', r.lb) + off(r.lbState) + (r.backup ? `<div class="dim small">${esc(t('backup'))}: ${lnk(r.gslb ? 'gslb vserver' : 'lb vserver', r.backup)}</div>` : ''), r => r.lb],
    [t('cMember'), r => lnk(r.memberType, r.member), r => r.member],
    [t('cServer'), r => lnk('server', r.server), r => r.server],
    [t('cIpPort'), r => r.ip ? `<span class="ip">${hl(r.ip + ':' + r.port)}</span>` + off(r.srvState) : '', r => r.ip ? r.ip + ':' + r.port : ''],
    [t('cMon'), r => r.monitor.split(', ').filter(Boolean).map(m => lnk('lb monitor', m)).join(', '), r => r.monitor],
    [t('cCert'), r => r.cert.split(', ').filter(Boolean).map(c => lnk('ssl certKey', c)).join(', '), r => r.cert],
    [t('cMeth'), r => hl([r.method, r.persist].filter(Boolean).join(' / ')), r => r.method + ' ' + r.persist],
    [t('cAct'), r => (S.showOrig && S.plan.length) || r.gslb ? '' : '<div class="acts">' + (r.server ? actBtn('remove', { memberType: r.memberType, member: r.member, server: r.server, port: r.port }, t('bRemove')) : (r.lb && !r.member ? actBtn('add', { lb: r.lb }, t('bAddSrv')) : '')) + (FIRST.has(r) ? (r.entryType === 'cs vserver' ? actBtn('teardowncs', { cs: r.entry }, t('bCsDown'), 'danger') : actBtn('teardown', { lb: r.entry }, t('bLbDown'), 'danger')) : '') + '</div>', () => '']
  ], hay: r => Object.values(r).filter(v => typeof v === 'string').join(' ') },
  objekte: { tab: 'tabObjects', rows: () => R.objects.filter(o => !o.implicit && (!S.typeF || TYPEF[S.typeF](o))), cols: () => [
    [t('cType'), r => hl(r.type), r => r.type],
    [t('cName'), r => lnk(r.type, r.name) + (r.implicit ? `<span class="tag">${esc(t('missing'))}</span>` : UNUSED.has(r.name) ? `<span class="tag i">${esc(t('unused'))}</span>` : ''), r => r.name],
    [t('cDetails'), r => `<span class="c">${hl(r.detail)}</span>`, r => r.detail, 'c'],
    [t('cComment'), r => hl(r.comment), r => r.comment]
  ], hay: r => r.type + ' ' + r.name + ' ' + r.detail + ' ' + r.comment + ' ' + ((R.get(r.type, r.name) || { lines: [] }).lines.map(l => maskLine(l.raw)).join(' ')) },
  zert: { tab: 'tabCerts', rows: () => R.certs, cols: () => [
    [t('cCert'), r => lnk('ssl certKey', r.name), r => r.name],
    [t('cFile'), r => `<span class="c">${hl(r.file)}</span>`, r => r.file],
    [t('cKey'), r => r.key ? hl(r.key) : `<span class="dim">${esc(t('noKey'))}</span>`, r => r.key],
    [t('cChain'), r => r.chain ? lnk('ssl certKey', r.chain) : '', r => r.chain],
    [t('cBound'), r => r.usedBy ? hl(r.usedBy) : (r.linkedFrom ? `<span class="dim">${esc(t('asChain', r.linkedFrom))}</span>` : `<span class="tag i">${esc(t('notBound'))}</span>`), r => r.usedBy || r.linkedFrom],
    [t('cExpiry'), r => r.expiry ? hl(r.expiry) : `<span class="tag w">${esc(t('none'))}</span>`, r => r.expiry]
  ], hay: r => Object.values(r).join(' ') },
  policies: { tab: 'tabPol', rows: () => R.policies, cols: () => [
    [t('cPolicy'), r => lnk(r.type, r.name), r => r.name],
    [t('cType'), r => hl(r.type), r => r.type],
    [t('cRule'), r => `<span class="c">${hl(r.rule)}</span>`, r => r.rule, 'c'],
    [t('cAction'), r => hl(r.action), r => r.action],
    [t('cBound'), r => r.boundAt ? hl(r.boundAt) : `<span class="tag i">${esc(t('notBound'))}</span>`, r => r.boundAt],
    [t('cComment'), r => hl(r.comment), r => r.comment]
  ], hay: r => Object.values(r).join(' ') },
  dns: { tab: 'tabDns', rows: () => R.dns, cols: () => [
    [t('cName'), r => hl(r.name), r => r.name],
    [t('cType'), r => hl(r.type), r => r.type],
    [t('cValue'), r => `<span class="ip">${hl(r.value)}</span>`, r => r.value],
    [t('cVsIp'), r => hl(r.vservers), r => r.vservers]
  ], hay: r => Object.values(r).join(' ') },
  probleme: { tab: 'tabProb', rows: () => PROB.filter(p => !S.probCat || p.cat === S.probCat), cols: () => [
    [t('cLevel'), r => `<span class="lvl ${r.level}">${esc(t('lvl')[r.level])}</span>`, r => ({ fehler: 0, warnung: 1, hinweis: 2 }[r.level])],
    [t('cCat'), r => esc(t('cat')[r.cat] || r.cat), r => r.cat],
    [t('cProblem'), r => hl(r.text), r => r.text],
    [t('cWhere'), r => (r.obj ? lnk(r.obj.type, r.obj.name) + ' · ' : '') + (r.line ? `<a class="o" href="#" data-line="${r.line}">${esc(t('line', r.line))}</a>` : ''), r => r.line]
  ], hay: r => r.text + ' ' + (r.obj ? r.obj.name : '') + ' ' + t('cat')[r.cat] },
  konfig: { tab: 'tabConf', special: true, rows: () => R.lines, hay: l => l },
  aenderungen: { tab: 'tabChg', special: true, rows: () => S.plan, hay: e => (e.res ? e.res.title + ' ' + e.res.cmds.join(' ') : '') },
  vergleich: { tab: 'tabCmp', special: true, rows: () => [], hay: () => '' }
};

function filtered(v) {
  let rows = v.rows();
  if (S.terms.length) rows = rows.filter(r => matches(v.hay(r)));
  if (!v.special && S.sort.k !== null) {
    const f = v.cols()[S.sort.k][2];
    rows = [...rows].sort((a, b) => { const x = f(a), y = f(b); const c = typeof x === 'number' ? x - y : String(x).localeCompare(String(y), lang, { numeric: true }); return S.sort.dir === 'asc' ? c : -c; });
  }
  return rows;
}

// Suche findet im geplanten Stand nichts, im Original aber schon: Hinweis mit Schalter
function origHint(v, n) {
  if (n || !S.terms.length || !S.plan.length || S.showOrig) return '';
  const keep = R; R = RB; let k = 0;
  try { k = v.special ? R.lines.filter(l => l.trim() && matches(l)).length : v.rows().filter(r => matches(v.hay(r))).length; } finally { R = keep; }
  return k ? `<div class="msg info row" style="justify-content:space-between">${esc(t('origHits', k))}<button type="button" class="btn sm" id="togOrig2">${esc(t('showOrig'))}</button></div>` : '';
}
function renderStats() {
  const m = R.meta, b = S.base;
  $('#src').innerHTML = `<b>${esc(b.name)}</b> · ${esc(m.host || t('noHost'))} · NSIP ${esc(m.nsip || '–')} · ${esc(m.version ? 'NS' + m.version : t('verUnknown'))} · ${esc(t('cmdLines', m.lines))}` + (b.sample ? ` · <span class="sample">${esc(t('sampleNote'))}</span>` : '');
  const bad = PROB.filter(p => p.level !== 'hinweis').length;
  const st = [
    [R.objects.filter(o => TYPEF.vs(o) && !o.implicit).length, t('sVs'), 'objekte', 'vs'],
    [R.objects.filter(o => TYPEF.srv(o) && !o.implicit).length, t('sSrv'), 'objekte', 'srv'],
    [R.objects.filter(o => TYPEF.sg(o) && !o.implicit).length, t('sSg'), 'objekte', 'sg'],
    [R.certs.length, t('sCert'), 'zert', ''],
    [PROB.length, t('sProb'), 'probleme', '', PROB.some(p => p.level === 'fehler') ? 'bad' : bad ? 'wrn' : '']
  ];
  $('#stats').innerHTML = st.map(([n, l, v, q, c]) => `<button type="button" class="stat${c ? ' ' + c : ''}" data-go="${v}" data-tf="${esc(q)}"><b>${n.toLocaleString(lang === 'en' ? 'en-US' : 'de-DE')}</b><span>${esc(l)}</span></button>`).join('');
  const k = S.plan.filter(e => e.errors && e.errors.length).length;
  $('#plan').hidden = !S.plan.length;
  $('#plan').classList.toggle('orig', S.showOrig);
  if (S.plan.length) $('#plan').innerHTML = `<span>${S.showOrig ? t('planOrig') : t('planOn', S.plan.length, k)}</span><button type="button" class="btn sm" id="togOrig">${esc(S.showOrig ? t('showPlan') : t('showOrig'))}</button><button type="button" class="btn sm" data-go="aenderungen">${esc(t('toChanges'))}</button>`;
}

function renderTabs() {
  $('#tabs').innerHTML = Object.entries(VIEWS).map(([k, v]) => {
    let n = '';
    if (k === 'vergleich') n = '';
    else if (k === 'konfig') n = R.lines.filter(l => l.trim() && (!S.terms.length || matches(l))).length;
    else if (k === 'aenderungen') n = S.plan.length;
    else n = S.terms.length ? v.rows().filter(r => matches(v.hay(r))).length : v.rows().length;
    const alert = k === 'probleme' && PROB.some(p => p.level !== 'hinweis');
    return `<button type="button" role="tab" id="tab-${k}" data-tab="${k}" class="${k === S.view ? 'on' : ''}${alert ? ' alert' : ''}" aria-selected="${k === S.view}">${esc(t(v.tab))}${n !== '' ? `<small>${n.toLocaleString(lang === 'en' ? 'en-US' : 'de-DE')}</small>` : ''}</button>`;
  }).join('');
}

function render() {
  renderStats(); renderTabs();
  const v = VIEWS[S.view];
  $('#barBtns').innerHTML = '';
  if (S.view === 'konfig') return renderConf();
  if (S.view === 'aenderungen') return renderChanges();
  if (S.view === 'vergleich') return renderCompare();
  const all = filtered(v), rows = all.slice(0, S.limit), cols = v.cols();
  const total = v.rows().length;
  $('#count').textContent = S.terms.length ? t('rowsOf', all.length, total) : t('rows', total);
  $('#barBtns').innerHTML = `<button type="button" class="btn sm" id="csvBtn">${esc(t('csv'))}</button>`;
  let pre = origHint(v, all.length);
  if (S.view === 'objekte' && S.typeF) pre += `<div class="row" style="margin-bottom:10px"><span class="kpi">${esc(t('filter'))}: <b style="font-size:1rem">${esc({ vs: t('sVs'), srv: t('sSrv'), sg: t('sSg') }[S.typeF])}</b></span><button type="button" class="btn sm" id="typeFOff">${esc(t('filterOff'))}</button></div>`;
  if (S.view === 'probleme') {
    const cats = [...new Set(PROB.map(p => p.cat))];
    pre = (FULL ? '' : `<p class="msg info">${esc(t('partial'))}</p>`) + `<div class="seg" style="margin-bottom:10px;flex-wrap:wrap">` + [['', t('all')], ...cats.map(c => [c, t('cat')[c] || c])].map(([c, l]) => `<button type="button" data-cat="${esc(c)}" class="${S.probCat === c ? 'on' : ''}">${esc(l)} <span class="dim">${c ? PROB.filter(p => p.cat === c).length : PROB.length}</span></button>`).join('') + '</div>';
  }
  FIRST = new WeakSet();
  { let pe = null; for (const r of rows) { if (v.group && S.sort.k === null && v.group(r) !== pe) FIRST.add(r); if (v.group) pe = v.group(r); } }
  let prev = null;
  const body = rows.map(r => {
    const g = v.group && S.sort.k === null ? v.group(r) : null;
    const cls = g !== null && prev !== null && g !== prev ? ' class="grp"' : ''; prev = g;
    return `<tr${cls}>${cols.map(c => { const h = c[1](r); return `<td${c[3] ? ` class="${c[3]}"` : ''} data-l="${esc(c[0])}">${h}</td>`; }).join('')}</tr>`;
  }).join('');
  $('#view').innerHTML = pre + (rows.length ? `<div class="tw"><table class="stack"><thead><tr>${cols.map((c, i) => `<th data-i="${i}"${S.sort.k === i ? ` data-dir="${S.sort.dir}"` : ''}>${esc(c[0])}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>` : `<p class="empty">${esc(t('noHits'))}</p>`) +
    (all.length > rows.length ? `<div class="row" style="justify-content:center;margin-top:10px"><button type="button" class="btn" id="moreBtn">${esc(t('more', all.length - rows.length))}</button></div>` : '');
}

/* Konfiguration mit Hervorhebung und Markierungen */
function hlLine(no, raw) {
  const cmd = AN.cmds.find(c => c.line === no - 1);
  if (!cmd) return `<span class="${raw.trim().startsWith('#') ? 'dim' : ''}">${hl(raw)}</span>`;
  const maskStarts = new Set();
  if (S.confMask) {
    for (const p of cmd.params) if (SECRET_PARAMS.has(p.name) && p.values[0]) maskStarts.add(p.values[0].start);
    if (/^(set|add)$/.test(cmd.verb) && cmd.key === 'system user' && cmd.positionals[1]) maskStarts.add(cmd.positionals[1].start);
    if (cmd.verb === 'add' && cmd.key === 'snmp community' && cmd.positionals[0]) maskStarts.add(cmd.positionals[0].start);
  }
  const paramNames = new Set(cmd.params.map(p => p.nameTok.start));
  let out = '', pos = 0;
  cmd.tokens.forEach((tk, i) => {
    out += esc(raw.slice(pos, tk.start));
    const txt = raw.slice(tk.start, tk.end);
    const show = maskStarts.has(tk.start) ? '••••••' : txt;
    const cls = i === 0 ? 'hv' : cmd.head.includes(tk) ? 'ht' : paramNames.has(tk.start) ? 'ho' : tk.quoted ? 'hs' : '';
    out += cls ? `<span class="${cls}">${hl(show)}</span>` : hl(show);
    pos = tk.end;
  });
  return out + esc(raw.slice(pos));
}
function renderConf() {
  const lines = R.lines.map((l, i) => [i + 1, l]).filter(([, l]) => l.trim() && (!S.terms.length || matches(l)));
  const max = S.confAll ? lines.length : 1500, show = lines.slice(0, max);
  $('#count').textContent = lines.length > max ? t('confCut', max, lines.length) : t('rows', lines.length);
  $('#barBtns').innerHTML = `<label class="chk"><input type="checkbox" id="confMask"${S.confMask ? ' checked' : ''}> ${esc(t('confMask'))}</label>`;
  $('#view').innerHTML = origHint(VIEWS.konfig, lines.length) + (FULL ? '' : `<p class="msg info">${esc(t('partial'))}</p>`) + `<div class="conf">` + show.map(([no, l]) => {
    const ds = LINEDIAG.get(no) || [];
    const cls = ds.some(d => d.level === 'fehler') ? ' e' : ds.some(d => d.level === 'warnung') ? ' w' : ds.some(d => d.cat === 'ungenutzt') ? ' u' : '';
    return `<div class="cl${cls}" id="L${no}"><span class="n">${no}</span><span>${hlLine(no, l)}${ds.filter(d => d.cat !== 'ungenutzt' || cls !== ' u').map(d => `<span class="dg">${esc(d.text)}</span>`).join('')}${cls === ' u' ? `<span class="dg" style="color:var(--ink-2)">${esc(ds[0].text)}</span>` : ''}</span></div>`;
  }).join('') + `</div>` + (lines.length > max ? `<div class="row" style="justify-content:center;margin-top:10px"><button type="button" class="btn" id="confAllBtn">${esc(t('confAll', lines.length))}</button></div>` : '');
}

/* ------------------------------------------------------------------
   Änderungsliste und Vergleich
   ------------------------------------------------------------------ */
const noSave = l => !/^save ns config$/.test(l);
function renderChanges() {
  const rows = S.plan;
  $('#count').textContent = S.plan.length ? t('chCount', S.plan.length) : '';
  $('#barBtns').innerHTML = (RP ? `<button type="button" class="btn sm pri" data-act="newapp" data-p="{}">${esc(t('chNew'))}</button>` : '') +
    (S.plan.length && window.NSI_EXT && NSI_EXT.changesButtons ? NSI_EXT.changesButtons() : '') +
    (S.plan.length ? `<button type="button" class="btn sm" id="chCli">${esc(t('chAllCli'))}</button><button type="button" class="btn sm" id="chTicket">${esc(t('chTicket'))}</button><button type="button" class="btn sm danger" id="chClear">${esc(t('chClear'))}</button>` : '');
  if (!S.plan.length) { $('#view').innerHTML = `<p class="empty">${esc(t('chEmpty'))}</p>`; return; }
  $('#view').innerHTML = `<p class="small muted" style="margin:0 0 10px">${esc(t('chHint'))}</p>` + rows.map(e => {
    const i = S.plan.indexOf(e), c = e.res;
    return `<div class="ci"><h3><span>${i + 1}. ${hl(c.title)}</span><span class="row"><button type="button" class="btn sm" data-del="${i}">${esc(t('bRemove'))}</button></span></h3>` +
      (e.errors.length ? `<div class="msg err"><b>${esc(t('chConflict'))}</b> ${e.errors.map(esc).join('<br>')}</div>` : '') +
      c.warn.map(w => `<div class="msg warn">${esc(w)}</div>`).join('') +
      (c.error ? '' : `<pre class="cmd">${hl(c.cmds.filter(noSave).join('\n'))}</pre><details><summary class="small" style="cursor:pointer;margin-top:6px;color:var(--accent)">${esc(t('chRb'))}</summary><pre class="cmd rb">${esc(c.rollback.filter(noSave).join('\n'))}</pre></details>`) + '</div>';
  }).join('') + `<div class="row"><button type="button" class="btn" data-go="vergleich">${esc(t('chDiff'))}</button></div>`;
}
const allCli = () => S.plan.filter(e => !e.res.error).flatMap(e => e.res.cmds.filter(noSave)).concat('save ns config').join('\n');
const ticket = () => S.plan.map((e, i) => `${i + 1}. ${e.res.title}\n${e.res.warn.map(w => '   ! ' + w).join('\n')}${e.res.warn.length ? '\n' : ''}${e.errors.length ? '   ✕ ' + e.errors.join('\n   ✕ ') + '\n' : ''}\n${e.res.cmds.filter(noSave).join('\n')}\n`).join('\n') +
  '\nsave ns config\n\n' + t('ticketRb') + '\n' + [...S.plan].reverse().map((e, i) => `# ${t('ticketTo', S.plan.length - i)} ${e.res.title}\n${e.res.rollback.filter(noSave).join('\n')}`).join('\n\n') + '\nsave ns config\n';

function renderCompare() {
  const segs = `<div class="row" style="margin-bottom:12px"><div class="seg"><button type="button" data-cmp="plan" class="${S.cmpMode === 'plan' ? 'on' : ''}">${esc(t('cmpPlan'))}</button><button type="button" data-cmp="file" class="${S.cmpMode === 'file' ? 'on' : ''}">${esc(t('cmpFile'))}</button></div>` +
    (S.cmpMode === 'file' ? `<label class="btn sm" for="file2">${esc(t('cmpLoad'))}<input class="file" type="file" id="file2" accept=".conf,.txt,text/plain"></label>` : '') + '</div>';
  $('#count').textContent = '';
  let A, B, la, lb;
  if (S.cmpMode === 'plan') {
    if (!S.plan.length) { $('#view').innerHTML = segs + `<p class="empty">${esc(t('cmpNoPlan'))}</p>`; return; }
    A = RB; B = RP; la = S.base.name; lb = t('planned');
  } else {
    if (!S.cmp) { $('#view').innerHTML = segs + `<p class="empty">${esc(t('cmpNoFile'))}</p>`; return; }
    A = RB; B = NSParser.parse(S.cmp.text); la = S.base.name; lb = S.cmp.name;
  }
  const d = NSChanges.diff(A, B);
  const f = x => !S.terms.length || matches(x.type + ' ' + x.name + ' ' + x.plus.join(' ') + ' ' + x.minus.join(' '));
  const objBlock = (h, list, cls) => list.filter(f).length ? `<div class="dh">${esc(h)} (${list.filter(f).length})</div>` + list.filter(f).map(o => `<div class="dobj"><span class="dim small">${esc(o.type)}</span> ${lnk(o.type, o.name)}` + o.minus.map(l => `<div class="dl m">− ${hl(maskLine(l))}</div>`).join('') + o.plus.map(l => `<div class="dl p">+ ${hl(maskLine(l))}</div>`).join('') + '</div>').join('') : '';
  const pathBlock = (h, list, cls, sign) => list.length ? `<div class="dh">${esc(h)} (${list.length})</div>` + list.filter(x => !S.terms.length || matches(x)).map(p => `<div class="dl ${cls}">${sign} ${hl(p)}</div>`).join('') : '';
  $('#view').innerHTML = segs + `<p class="small muted" style="margin:0">${esc(t('cmpWith', la, lb))}</p>` +
    `<div class="kpis"><span class="kpi p"><b>${d.added.length}</b>${esc(t('kNew'))}</span><span class="kpi m"><b>${d.removed.length}</b>${esc(t('kGone'))}</span><span class="kpi c"><b>${d.changed.length}</b>${esc(t('kChanged'))}</span><span class="kpi"><b>+${d.paths.added.length} / −${d.paths.removed.length}</b>${esc(t('kPaths'))}</span></div>` +
    (d.count || d.paths.added.length || d.paths.removed.length ? '' : `<p class="empty">${esc(t('cmpSame'))}</p>`) +
    pathBlock(t('dPathsNew'), d.paths.added, 'p', '+') + pathBlock(t('dPathsGone'), d.paths.removed, 'm', '−') +
    objBlock(t('dObjNew'), d.added) + objBlock(t('dObjGone'), d.removed) + objBlock(t('dObjCh'), d.changed) +
    (d.other.added.length || d.other.removed.length ? `<div class="dh">${esc(t('dOther'))}</div>` + d.other.removed.map(l => `<div class="dl m">− ${hl(maskLine(l))}</div>`).join('') + d.other.added.map(l => `<div class="dl p">+ ${hl(maskLine(l))}</div>`).join('') : '');
}

/* ------------------------------------------------------------------
   Detailansicht
   ------------------------------------------------------------------ */
function relInfo(r) { const i = r.info || {}; return [i.port && t('port') + ' ' + i.port, i.prio && t('prio') + ' ' + i.prio, i.type, i.state === 'DISABLED' && t('disabledW')].filter(Boolean).join(' · '); }
function detailActions(o) {
  if (S.showOrig && S.plan.length) return `<h3>${esc(t('dChange'))}</h3><p class="small muted">${esc(t('dOrigHint'))}</p>`;
  const b = [];
  if (o.type === 'server') {
    for (const r of R.inc('server', o.name)) {
      if (r.ft === 'serviceGroup') b.push(actBtn('remove', { memberType: 'serviceGroup', member: r.fn, server: o.name, port: r.info.port }, t('aRemoveFrom', r.fn), 'danger'));
      if (r.ft === 'service') b.push(actBtn('remove', { memberType: 'service', member: r.fn, server: o.name, port: (R.get('service', r.fn) || { pos: [] }).pos[2] }, t('aRemoveSvc', r.fn), 'danger'));
    }
    b.push(actBtn('maint', { server: o.name }, t('aMaint')));
    if (/^(\d{1,3}\.){3}\d{1,3}$/.test(o.pos[0] || '')) b.push(actBtn('ip', { server: o.name }, t('aIp')));
  } else if (o.type === 'serviceGroup') {
    b.push(actBtn('add', { sg: o.name }, t('bAddSrv')));
    for (const r of NSChanges.membersOf(R, 'serviceGroup', o.name)) b.push(actBtn('remove', { memberType: 'serviceGroup', member: o.name, server: r.tn, port: r.info.port }, t('aRemoveMember', r.tn + ':' + r.info.port), 'danger'));
  } else if (o.type === 'service') {
    b.push(actBtn('remove', { memberType: 'service', member: o.name, server: o.pos[0], port: o.pos[2] }, t('aRemoveSvc', o.name), 'danger'));
  } else if (o.type === 'lb vserver') {
    b.push(actBtn('add', { lb: o.name }, t('bAddSrv')), actBtn('teardown', { lb: o.name }, t('aTeardown'), 'danger'));
  } else if (o.type === 'ssl certKey') b.push(actBtn('swap', { cert: o.name }, t('aSwap')));
  else if (o.type === 'cs vserver') b.push(actBtn('teardowncs', { cs: o.name }, t('aCsDown'), 'danger'));
  return b.length ? `<h3>${esc(t('dChange'))}</h3><div class="acts">${b.join('')}</div>` : '';
}
const TOOLS_BASE = document.documentElement.dataset.toolsBase || '';
function nextLinks(o) {
  const L2 = [], ln = lang === 'en' ? '&lang=en' : '';
  const ip = o.type === 'server' ? o.pos[0] : /vserver$/.test(o.type) ? o.pos[1] : '';
  const port = /vserver$/.test(o.type) ? o.pos[2] : '';
  if (/^(\d{1,3}\.){3}\d{1,3}$/.test(ip || '') && ip !== '0.0.0.0') {
    if (o.type === 'server') { const p = R.paths.find(x => x.server === o.name); L2.push({ href: `${TOOLS_BASE}/tools/capture/?dst=${ip}&proto=tcp${p && p.port ? '&dport=' + p.port : ''}${ln}`, label: t('nCapture'), sub: ip + (p && p.port ? ':' + p.port : '') }); }
    else { L2.push({ href: `${TOOLS_BASE}/tools/capture/?dst=${ip}&proto=tcp&dport=${port}${ln}`, label: t('nCapture'), sub: ip + ':' + port }); if (/^SSL/i.test(o.pos[0] || '')) L2.push({ href: `${TOOLS_BASE}/tools/cert/?host=${ip}&port=${port}${ln}`, label: t('nCert'), sub: ip + ':' + port }); }
  }
  if (o.type === 'dns addRec' || o.type === 'dns cnameRec' || (o.type === 'server' && /[a-z]/i.test(o.pos[0] || ''))) { const n = o.type === 'server' ? o.pos[0] : o.name; L2.push({ href: `${TOOLS_BASE}/tools/dns/?q=${encodeURIComponent(n)}${ln}`, label: t('nDns'), sub: n }); }
  return L2;
}
function openDetail(type, name) {
  const o = R.get(type, name) || [...R.objs.values()].find(x => x.name === name && !x.implicit) || [...R.objs.values()].find(x => x.name === name);
  if (!o) return;
  $('#dType').textContent = o.type + (o.implicit ? ' · ' + t('dNotDefined') : UNUSED.has(o.name) ? ' · ' + t('unused') : '');
  $('#dName').textContent = o.name;
  const outs = R.out(o.type, o.name), ins = R.inc(o.type, o.name);
  const li = (rs, dir) => rs.length ? '<ul>' + rs.map(r => { const tt = dir ? r.tt : r.ft, tn = dir ? r.tn : r.fn; const i = relInfo(r); return `<li><span class="dim">${esc(t('rel')[r.kind] || r.kind)}:</span> ${lnk(tt, tn)} <span class="dim small">${esc(tt)}${i ? ' · ' + esc(i) : ''}</span></li>`; }).join('') + '</ul>' : '<p class="dim small">–</p>';
  const mask = $('#mask').checked;
  const ps = R.paths.filter(p => [p.entry, p.lb, p.member, p.server].includes(o.name) || p.cert.split(', ').includes(o.name) || p.monitor.split(', ').includes(o.name));
  const ds = PROB.filter(p => p.obj && p.obj.name === o.name);
  $('#dBody').innerHTML = ds.map(p => `<div class="msg ${p.level === 'fehler' ? 'err' : p.level === 'warnung' ? 'warn' : 'info'}">${esc(p.text)}</div>`).join('') + detailActions(o) +
    `<h3>${esc(t('dUses'))}</h3>${li(outs, true)}<h3>${esc(t('dUsedBy'))}</h3>${li(ins, false)}` +
    (ps.length ? `<h3>${esc(t('dPaths', ps.length))}</h3><ul>${ps.slice(0, 50).map(p => `<li>${esc(p.entry)} <span class="dim">${esc(p.vip)}</span> → ${esc(p.lb)} → ${esc(p.member || '–')} → <span class="ip">${esc(p.ip ? p.ip + ':' + p.port : '–')}</span></li>`).join('')}</ul>` : '') +
    `<h3>${esc(t('dConf', o.lines.length))}</h3><pre>${o.lines.map(l => esc(l.no + '  ' + (mask ? maskLine(l.raw) : l.raw))).join('\n') || esc(t('dNoLine'))}</pre>`;
  const d = $('#detail'); d.hidden = false; d.dataset.t = o.type; d.dataset.n = o.name;
  if (window.R33) R33.next(nextLinks(o));
  $('#dClose').focus();
}
function closeDetail() { $('#detail').hidden = true; if (window.R33) R33.next([]); }

/* ------------------------------------------------------------------
   Änderungsdialog
   ------------------------------------------------------------------ */
let cur = null, curRes = null;
const fv = id => { const e = document.getElementById(id); return e ? (e.type === 'checkbox' ? e.checked : e.value) : undefined; };
const radio = n => (document.querySelector(`input[name="${n}"]:checked`) || {}).value;
const field = (id, label, val, attrs) => `<label class="lbl" for="${id}">${esc(label)}<input type="text" id="${id}" value="${esc(val ?? '')}" autocomplete="off" spellcheck="false"${attrs || ''}></label>`;
const check = (id, label, on) => `<label class="chk" for="${id}"><input type="checkbox" id="${id}"${on ? ' checked' : ''}> ${esc(label)}</label>`;
const select = (id, label, opts, selVal) => `<label class="lbl" for="${id}">${esc(label)}<select id="${id}">${opts.map(([v, l]) => `<option value="${esc(v)}"${v === selVal ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
const optBox = (name, val, title, desc, on) => `<label class="opt"><input type="radio" name="${name}" value="${val}"${on ? ' checked' : ''}><span><b>${esc(title)}</b><span>${esc(desc)}</span></span></label>`;
function commonPort(sg) { const c = {}; NSChanges.membersOf(RP, 'serviceGroup', sg).forEach(r => c[r.info.port] = (c[r.info.port] || 0) + 1); return Object.keys(c).sort((a, b) => c[b] - c[a])[0] || ''; }
const objsOf = type => [...RP.objs.values()].filter(o => o.type === type && !o.implicit);

const ACT = {
  remove: {
    title: 'tRemove',
    form: () => `<div class="fg">${check('fKeep', t('keepSrv'), false)}</div><div id="fLast"></div>`,
    build: p => {
      const probe = NSChanges.removeMember(RP, { ...p, keepServer: fv('fKeep') });
      const box = document.getElementById('fLast');
      if (probe.last && probe.lbs && probe.lbs.length) {
        if (!box.dataset.on) { box.dataset.on = '1'; box.innerHTML = `<div class="opts">${optBox('fMode', 'all', t('lastAll', probe.lbs[0]), t('lastAllD'), true)}${optBox('fMode', 'one', t('lastOne'), t('lastOneD'), false)}</div>`; }
        if (radio('fMode') === 'all') return { fn: 'teardownLB', args: probe.lbs[0] };
      }
      return { fn: 'removeMember', args: { ...p, keepServer: fv('fKeep') } };
    }
  },
  teardown: { title: 'tTeardown', form: () => '', build: p => ({ fn: 'teardownLB', args: p.lb }) },
  teardowncs: { title: 'tCsDown', form: () => `<div class="opts">${optBox('fCsMode', 'all', t('csAll'), t('csAllD'), true)}${optBox('fCsMode', 'one', t('csOnly'), t('csOnlyD'), false)}</div>`, build: p => ({ fn: 'teardownCS', args: { cs: p.cs, withLbs: radio('fCsMode') !== 'one' } }) },
  add: {
    title: 'tAdd',
    form: p => {
      let sel = '', port = '', empty = false;
      if (p.lb) {
        const mem = NSChanges.membersOf(RP, 'lb vserver', p.lb);
        const sgs = mem.filter(r => r.tt === 'serviceGroup').map(r => r.tn);
        if (sgs.length) { sel = select('fSg', t('fSg'), sgs.map(s => [s, s]), sgs[0]); port = commonPort(sgs[0]); }
        else if (!mem.length) { empty = true; sel = `<p class="msg info wide">${esc(t('emptyLb'))}</p>` + select('fMon', t('fMon'), [['', t('fNoMon')], ...objsOf('lb monitor').map(m => [m.name, m.name])], ''); }
        else { const s = mem.map(r => RP.get('service', r.tn)).find(Boolean); port = s ? s.pos[2] : ''; }
      } else port = commonPort(p.sg);
      return `<div class="fg">${sel}${field('fName', t('fName'), 'srv_')}${field('fIp', t('fIp'), '', ' inputmode="decimal"')}${field('fPort', t('fPort'), port, ' inputmode="numeric"')}${field('fCom', t('fComment'), '')}</div><div class="fg">${check('fDis', t('fDis'), false)}</div>`;
    },
    build: p => {
      const a = { name: fv('fName'), ip: fv('fIp'), port: fv('fPort'), comment: fv('fCom'), disabled: fv('fDis') };
      if (p.lb && !NSChanges.membersOf(RP, 'lb vserver', p.lb).length) return { fn: 'addFirstServer', args: { lb: p.lb, monitor: fv('fMon'), ...a } };
      return { fn: 'addServer', args: { lb: p.lb, sg: p.sg || fv('fSg'), ...a } };
    }
  },
  swap: {
    title: 'tSwap',
    form: p => {
      const inters = objsOf('ssl certKey').filter(o => typeof o.opts.key !== 'string' && o.name !== p.cert);
      const chain = (RP.out('ssl certKey', p.cert).find(r => r.kind === 'chain') || {}).tn || '';
      return `<div class="opts">${optBox('fMode', 'update', t('swUpd'), t('swUpdD'), true)}${optBox('fMode', 'new', t('swNew'), t('swNewD'), false)}</div>
      <div class="fg">${field('fNew', t('fNewName'), p.cert + '_' + (new Date().getFullYear() + 1))}${field('fCert', t('fCertFile'), '')}${field('fKey', t('fKeyFile'), '')}${select('fInter', t('fInter'), [['', t('fNone')], ...inters.map(i => [i.name, i.name])], chain)}</div><div class="fg">${check('fNdc', t('fNdc'), false)}</div>`;
    },
    build: p => ({ fn: 'swapCert', args: { cert: p.cert, mode: radio('fMode'), newName: fv('fNew'), certFile: fv('fCert'), keyFile: fv('fKey'), inter: fv('fInter'), noDomainCheck: fv('fNdc') } })
  },
  maint: { title: 'tMaint', form: () => `<div class="fg"><label class="lbl" for="fDelay">${esc(t('fDelay'))}<input type="number" id="fDelay" value="300" min="0" inputmode="numeric"></label></div>`, build: p => ({ fn: 'maintenance', args: { server: p.server, delay: fv('fDelay') } }) },
  ip: { title: 'tIp', form: p => `<div class="fg">${field('fIp', t('fNewIp', RP.get('server', p.server).pos[0]), '', ' inputmode="decimal"')}</div>`, build: p => ({ fn: 'changeIp', args: { server: p.server, ip: fv('fIp') } }) },
  newapp: {
    title: 'tNew',
    form: () => {
      const css = objsOf('cs vserver'), mons = objsOf('lb monitor'), cks = objsOf('ssl certKey').filter(o => typeof o.opts.key === 'string'), inters = objsOf('ssl certKey').filter(o => typeof o.opts.key !== 'string');
      const fe = objsOf('ssl profile').filter(o => !/BackEnd/i.test(o.opts.sslProfileType || '')), be = objsOf('ssl profile').filter(o => /BackEnd/i.test(o.opts.sslProfileType || ''));
      const vipIn = /\d/.test(fv('naVip') || '') ? fv('naVip') : '';
      return `<div class="fg">${field('naApp', t('naApp'), '', ` placeholder="${esc(t('naAppPh'))}"`)}${field('naCom', t('naComment'), '')}</div><div class="names" id="naNames"></div>
      <h3>${esc(t('naEntry'))}</h3><div class="seg" id="naModeSeg"><button type="button" data-m="vip" class="on">${esc(t('naVip'))}</button><button type="button" data-m="cs"${css.length ? '' : ' disabled'}>${esc(t('naCs'))}</button></div><input type="hidden" id="naMode" value="vip">
      <div id="naVipBox" class="fg">${select('naProto', t('naProto'), [['SSL', 'SSL (HTTPS)'], ['HTTP', 'HTTP'], ['TCP', 'TCP'], ['SSL_TCP', 'SSL_TCP']], 'SSL')}${field('naVip', t('naVipIp'), vipIn, ' inputmode="decimal"')}${field('naVport', t('naVipPort'), '443', ' inputmode="numeric"')}</div>
      <div id="naCsBox" class="fg" hidden>${select('naCs', t('naCsVs'), css.map(c => [c.name, c.name + ' (' + c.pos[1] + ':' + c.pos[2] + ')']), css[0] ? css[0].name : '')}${select('naMt', t('naMatch'), [['host', t('naHost')], ['path', t('naPath')]], 'host')}${field('naMatch', t('naMatchVal'), '')}${field('naPrio', t('naPrio'), css[0] ? String(NSChanges.nextCsPrio(RP, css[0].name)) : '100', ' inputmode="numeric"')}</div>
      <h3>${esc(t('naBackend'))}</h3><div class="fg">${select('naBproto', t('naBProto'), [['HTTP', 'HTTP'], ['SSL', 'SSL'], ['TCP', 'TCP'], ['SSL_TCP', 'SSL_TCP']], 'HTTP')}${field('naBport', t('naBPort'), '80', ' inputmode="numeric"')}
      <label class="lbl wide" for="naSrv">${esc(t('naServers'))}<textarea id="naSrv" rows="3" spellcheck="false" placeholder="10.10.20.71&#10;srv_app02 10.10.20.72"></textarea></label>
      ${select('naMon', t('naMon'), [['__new', t('naMonNew')], ['', t('fNoMon')], ...mons.map(m => [m.name, m.name])], '__new')}${field('naMonPath', t('naMonPath'), '/')}
      ${select('naMethod', t('naMethod'), [['LEASTCONNECTION', 'LEASTCONNECTION'], ['ROUNDROBIN', 'ROUNDROBIN'], ['SOURCEIPHASH', 'SOURCEIPHASH']], 'LEASTCONNECTION')}${select('naPersist', t('naPersist'), [['NONE', 'NONE'], ['COOKIEINSERT', 'COOKIEINSERT'], ['SOURCEIP', 'SOURCEIP']], 'NONE')}
      <span id="naBeBox">${select('naBeProf', t('naBeProfile'), [['', t('fNone')], ...be.map(o => [o.name, o.name])], '')}</span></div>
      <div id="naSslBox"><h3>${esc(t('naCert'))}</h3><div class="fg">${select('naCert', t('naCert'), [['__new', t('naCertNew')], ...cks.map(c => [c.name, c.name])], '__new')}${field('naCf', t('fCertFile'), '')}${field('naKf', t('fKeyFile'), '')}${select('naInter', t('fInter'), [['', t('fNone')], ...inters.map(i => [i.name, i.name])], inters[0] ? inters[0].name : '')}${select('naFeProf', t('naFeProfile'), [['', t('fNone')], ...fe.map(o => [o.name, o.name])], fe[0] ? fe[0].name : '')}</div>
      <div class="fg">${check('naRedir', t('naRedirect'), true)}</div></div>
      <div id="naDnsBox" class="fg">${check('naDns', t('naDns'), false)}${field('naDnsName', t('naDnsName'), '')}</div>`;
    },
    build: () => {
      const mode = fv('naMode');
      const sslFe = mode === 'vip' && fv('naProto') === 'SSL';
      const sh = (id, on) => { const e = document.getElementById(id); if (e) e.hidden = !on; };
      sh('naVipBox', mode === 'vip'); sh('naCsBox', mode === 'cs'); sh('naSslBox', sslFe); sh('naDnsBox', mode === 'vip'); sh('naBeBox', /^SSL/.test(fv('naBproto')));
      const m = fv('naMon'); const mp = document.getElementById('naMonPath'); if (mp) mp.closest('label').hidden = m !== '__new';
      const cf = document.getElementById('naCf'); if (cf) { cf.closest('label').hidden = fv('naCert') !== '__new'; document.getElementById('naKf').closest('label').hidden = fv('naCert') !== '__new'; document.getElementById('naInter').closest('label').hidden = fv('naCert') !== '__new'; }
      const app = (fv('naApp') || '').trim();
      const nm = document.getElementById('naNames'); if (nm) nm.textContent = app ? `${t('naNames')} lb_vs_${app} · sg_${app}${m === '__new' ? ' · mon_' + app : ''}${mode === 'cs' ? ` · csa_${app} · csp_${app}` : ''}${sslFe && fv('naCert') === '__new' ? ' · ck_' + app : ''}` : '';
      return { fn: 'newApp', args: { app, comment: fv('naCom'), mode, proto: fv('naProto'), vip: fv('naVip'), vport: fv('naVport'), cs: fv('naCs'), matchType: fv('naMt'), match: fv('naMatch'), prio: fv('naPrio'), bproto: fv('naBproto'), bport: fv('naBport'), servers: fv('naSrv'), monitor: m, monPath: fv('naMonPath'), method: fv('naMethod'), persist: fv('naPersist'), beProfile: /^SSL/.test(fv('naBproto')) ? fv('naBeProf') : '', cert: fv('naCert'), certFile: fv('naCf'), keyFile: fv('naKf'), inter: fv('naCert') === '__new' ? fv('naInter') : '', feProfile: fv('naFeProf'), redirect: fv('naRedir'), dns: fv('naDns'), dnsName: fv('naDnsName') } };
    }
  }
};
function openChange(act, p) {
  closeDetail();
  cur = { act, p };
  $('#cTitle').textContent = t(ACT[act].title);
  $('#cForm').innerHTML = ACT[act].form(p);
  $('#chg').hidden = false; update();
  (document.querySelector('#cForm input[type=text]') || $('#cClose')).focus();
}
const preBlock = (label, lines, cls) => lines.length ? `<h3>${esc(label)}<button type="button" class="btn sm" data-copytxt="${esc(lines.join('\n'))}">${esc(t('copy'))}</button></h3><pre class="cmd${cls ? ' ' + cls : ''}">${esc(lines.join('\n'))}</pre>` : '';
function update() {
  const b = ACT[cur.act].build(cur.p);
  cur.call = b;
  curRes = NSChanges[b.fn](RP, b.args);
  $('#cTitle').textContent = curRes.title || t(ACT[cur.act].title);
  const c = curRes;
  $('#cOut').innerHTML = (c.error ? `<p class="msg err">${esc(c.error)}</p>` : '') + c.warn.map(w => `<p class="msg warn">${esc(w)}</p>`).join('') +
    (c.error ? '' : preBlock(t('oPre'), c.pre || []) + preBlock(t('oCmds'), c.cmds) + preBlock(t('oRb'), c.rollback, 'rb')) +
    (c.removed && c.removed.length ? `<h3>${esc(t('oRemoved', c.removed.length))}</h3><ul class="notes">${c.removed.map(r => `<li>${esc(r.type)} ${esc(r.name)}</li>`).join('')}</ul>` : '') +
    (c.notes.length ? `<h3>${esc(t('oNotes'))}</h3><ul class="notes">${c.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : '');
  $('#cAdd').disabled = $('#cCopy').disabled = !!c.error;
}
function closeChange() { $('#chg').hidden = true; cur = null; }

/* ------------------------------------------------------------------
   Laden, Ereignisse
   ------------------------------------------------------------------ */
function load(text, name, sample, meta) {
  S.base = { text: String(text).replace(/^\uFEFF/, ''), name, sample, meta: meta || null };
  S.plan = []; S.showOrig = false; S.sort = { k: null, dir: 'asc' }; S.confAll = false; S.limit = 400; S.probCat = ''; S.typeF = '';
  compute(); closeDetail(); render();
  if (!sample) { toast(t('loaded')); if (window.R33 && R33.count) R33.count(); }
  if (window.NSI_EXT && NSI_EXT.onLoad) NSI_EXT.onLoad();
}
function readFile(f, cb) { if (!f) return; const r = new FileReader(); r.onload = () => cb(String(r.result), f.name); r.onerror = () => toast(t('readErr')); r.readAsText(f); }
// After a search coming from elsewhere: show the first list tab that has hits (paths before objects …)
function goFirstHit() {
  if (!S.terms.length) return;
  for (const [k, v] of Object.entries(VIEWS)) {
    if (['vergleich', 'aenderungen', 'konfig'].includes(k) || !v.rows || !v.hay) continue;
    if (v.rows().some(r => matches(v.hay(r)))) { if (k !== S.view) go(k); return; }
  }
  if (R.lines.some(l => l.trim() && matches(l))) go('konfig');
}
function go(view) { S.view = view; S.sort = { k: null, dir: 'asc' }; S.limit = 400; try { history.replaceState(null, '', '#' + view); } catch (e) { /* egal */ } render(); }
function applyLang() {
  if (document.documentElement.lang !== lang) document.documentElement.lang = lang;
  $$('[data-t]').forEach(el => el.textContent = t(el.dataset.t === 'local' && document.documentElement.dataset.server === '1' ? 'localSrv' : el.dataset.t));
  $$('[data-tp]').forEach(el => el.placeholder = t(el.dataset.tp));
  $('#notes').innerHTML = L[lang].notes;
  document.title = t('h1') + ' · r33net.de';
  if (S.base) { compute(); render(); }
  if (cur) { $('#cForm').innerHTML = ACT[cur.act].form(cur.p); update(); }
}

document.addEventListener('click', e => {
  const tg = e.target;
  const o = tg.closest('a.o'); if (o) { e.preventDefault(); if (o.dataset.line) { S.terms = []; $('#q').value = ''; S.confAll = true; go('konfig'); const el = document.getElementById('L' + o.dataset.line); if (el) el.scrollIntoView({ block: 'center' }); return; } openDetail(o.dataset.ot, o.dataset.on); return; }
  const ab = tg.closest('button[data-act]'); if (ab) { openChange(ab.dataset.act, JSON.parse(ab.dataset.p)); return; }
  const tb = tg.closest('#tabs button'); if (tb) { if (tb.dataset.tab !== S.view) S.typeF = ''; go(tb.dataset.tab); return; }
  const gb = tg.closest('[data-go]'); if (gb) { if (gb.classList.contains('stat')) { $('#q').value = ''; S.terms = []; S.typeF = gb.dataset.tf || ''; S.probCat = ''; } go(gb.dataset.go); return; }
  if (tg.closest('#typeFOff')) { S.typeF = ''; render(); return; }
  const th = tg.closest('#view th'); if (th) { const i = +th.dataset.i; S.sort = S.sort.k === i ? { k: i, dir: S.sort.dir === 'asc' ? 'desc' : 'asc' } : { k: i, dir: 'asc' }; render(); return; }
  const cb = tg.closest('[data-cat]'); if (cb) { S.probCat = cb.dataset.cat; render(); return; }
  const cm = tg.closest('[data-cmp]'); if (cm) { S.cmpMode = cm.dataset.cmp; render(); return; }
  const cp = tg.closest('[data-copytxt]'); if (cp) { copyText(cp.dataset.copytxt); return; }
  const dl = tg.closest('[data-del]'); if (dl) { S.plan.splice(+dl.dataset.del, 1); compute(); render(); return; }
  if (tg.id === 'moreBtn') { S.limit += 1000; render(); return; }
  if (tg.id === 'confAllBtn') { S.confAll = true; render(); return; }
  if (tg.id === 'togOrig' || tg.id === 'togOrig2') { S.showOrig = !S.showOrig; compute(); render(); return; }
  if (tg.id === 'csvBtn') { const v = VIEWS[S.view], cols = v.cols(), cell = s => '"' + String(s ?? '').replace(/"/g, '""') + '"'; copyText([cols.map(c => cell(c[0])).join(';'), ...filtered(v).map(r => cols.map(c => cell(c[2](r))).join(';'))].join('\n')); return; }
  if (tg.id === 'chCli') { copyText(allCli()); return; }
  if (tg.id === 'chTicket') { copyText(ticket()); return; }
  if (tg.id === 'chClear') { S.plan = []; S.showOrig = false; compute(); render(); return; }
  if (tg.id === 'chg') { closeChange(); return; }
  const seg = tg.closest('#naModeSeg button'); if (seg && !seg.disabled) { $$('#naModeSeg button').forEach(b => b.classList.toggle('on', b === seg)); $('#naMode').value = seg.dataset.m; update(); return; }
  const lb = tg.closest('button[data-lang]'); if (lb) { const l = lb.dataset.lang === 'en' ? 'en' : 'de'; if (l !== lang) { lang = l; store('paketrechner-lang', lang); applyLang(); } }
});
document.addEventListener('input', e => { if (cur && e.target.closest('#chg')) update(); });
document.addEventListener('change', e => {
  if (cur && e.target.closest('#chg')) { if (e.target.id === 'naCs') { const p = document.getElementById('naPrio'); if (p) p.value = String(NSChanges.nextCsPrio(RP, e.target.value)); } update(); return; }
  if (e.target.id === 'confMask') { S.confMask = e.target.checked; render(); }
  if (e.target.id === 'file2') readFile(e.target.files[0], (txt, n) => { S.cmp = { text: txt, name: n }; render(); });
});
$('#dClose').addEventListener('click', closeDetail);
$('#mask').addEventListener('change', () => { const d = $('#detail'); if (!d.hidden) openDetail(d.dataset.t, d.dataset.n); });
$('#cClose').addEventListener('click', closeChange);
$('#cCopy').addEventListener('click', () => { if (curRes && !curRes.error) copyText(curRes.cmds.join('\n')); });
$('#cAdd').addEventListener('click', () => { if (!curRes || curRes.error) return; S.plan.push({ fn: cur.call.fn, args: cur.call.args }); closeChange(); S.showOrig = false; compute(); go('aenderungen'); toast(t('chCount', S.plan.length)); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (cur) closeChange(); else if (!$('#detail').hidden) closeDetail(); } });
let qh; $('#q').addEventListener('input', e => { clearTimeout(qh); qh = setTimeout(() => { S.terms = e.target.value.trim().split(/\s+/).filter(Boolean); S.limit = 400; render(); }, 150); });
$('#file').addEventListener('change', e => readFile(e.target.files[0], (txt, n) => load(txt, n, false)));
$('#sampleBtn').addEventListener('click', () => load(window.NS_BEISPIEL, lang === 'en' ? 'sample ns.conf' : 'Beispiel-ns.conf', true));
document.body.addEventListener('dragover', e => { e.preventDefault(); $('#drop').classList.add('over'); });
document.body.addEventListener('dragleave', e => { if (!e.relatedTarget) $('#drop').classList.remove('over'); });
document.body.addEventListener('drop', e => { e.preventDefault(); $('#drop').classList.remove('over'); const f = e.dataTransfer.files[0]; if (!f) return; if (S.view === 'vergleich' && S.cmpMode === 'file' && S.base && !S.base.sample) readFile(f, (txt, n) => { S.cmp = { text: txt, name: n }; render(); }); else readFile(f, (txt, n) => load(txt, n, false)); });

/* Schnittstelle für den Server-Teil (Docker-Fassung) */
window.NSI = {
  load, render, compute, go, goFirstHit, termTest, setTerms: v => { clearTimeout(qh); S.terms = String(v).trim().split(/\s+/).filter(Boolean); S.limit = 400; render(); goFirstHit(); }, toast, copyText, esc, applyLang,
  get lang() { return lang; }, get state() { return S; }, get plan() { return S.plan; }, get base() { return S.base; },
  planCommands: () => S.plan.filter(e => e.res && !e.res.error).flatMap(e => e.res.cmds.filter(noSave)).concat(S.plan.length ? ['save ns config'] : []),
  planConflicts: () => S.plan.filter(e => (e.errors && e.errors.length) || (e.res && e.res.error)).length,
  clearPlan: () => { S.plan = []; S.showOrig = false; },
  setCompare: (text, name) => { S.cmp = { text, name }; S.cmpMode = 'file'; go('vergleich'); }
};

/* Start */
(function init() {
  lang = document.documentElement.lang === 'en' ? 'en' : 'de';
  NSL.lang = lang;
  const h = (location.hash || '').slice(1);
  if (Object.prototype.hasOwnProperty.call(VIEWS, h)) S.view = h;
  if (h === 'neu') S.view = 'aenderungen';
  applyLang();
  load(window.NS_BEISPIEL, lang === 'en' ? 'sample ns.conf' : 'Beispiel-ns.conf', true);
  if (window.NSI_EXT && NSI_EXT.onStart) NSI_EXT.onStart();
  if (h === 'neu') openChange('newapp', {});
})();
