/* © 2026 r33net.de. Alle Rechte vorbehalten. / All rights reserved. */
/* Prüfungen aus NetScaler Syntax 2.2.0 (github.com/r33net/netscaler-syntax, MIT).
   Erzeugt von scripts/netscaler-analyze.mjs – nicht von Hand ändern. */
(function () {
'use strict';
const commands = {"groups":["aaa","adm","analytics","api","app","appflow","appfw","appqoe","audit","authentication","authorization","autoscale","azure","bfd","bot","cache","cloud","cloudtunnel","cluster","cmp","contentinspection","cr","cs","db","denylist","dns","dos","dps","endpoint","feo","filter","gslb","ha","ica","ipsec","ipsecalg","kafka","lb","lldp","lsn","metrics","ns","ntp","pcp","policy","pq","protocol","quic","quicbridge","rdp","reputation","responder","rewrite","router","sc","smpp","snmp","spillover","ssl","stream","subscriber","system","tm","transform","tunnel","ulfd","urlfiltering","user","videooptimization","vpn","wasm","wf","wi","xm"],"cmds":{"Interface":1,"aaa certparams":1,"aaa global":1,"aaa group":1,"aaa kcdaccount":1,"aaa ldapparams":1,"aaa otpparameter":1,"aaa parameter":1,"aaa preauthenticationaction":1,"aaa preauthenticationparameter":1,"aaa preauthenticationpolicy":1,"aaa proxyparam":1,"aaa radiusparams":1,"aaa session":1,"aaa ssoprofile":1,"aaa tacacsparams":1,"aaa user":1,"adm parameter":1,"analytics global":1,"analytics profile":1,"api profile":1,"api spec":1,"api specfile":1,"app lication":1,"appalgparam":1,"appflow action":1,"appflow collector":1,"appflow global":1,"appflow param":1,"appflow policy":1,"appflow policylabel":1,"appfw archive":1,"appfw confidfield":1,"appfw customsettings":1,"appfw fieldtype":1,"appfw global":1,"appfw grpccontenttype":1,"appfw grpcwebjsoncontenttype":1,"appfw grpcwebtextcontenttype":1,"appfw htmlerrorpage":1,"appfw jsoncontenttype":1,"appfw jsonerrorpage":1,"appfw learningdata":1,"appfw learningdatahealth":1,"appfw learningsettings":1,"appfw multipartformcontenttype":1,"appfw policy":1,"appfw policylabel":1,"appfw profile":1,"appfw protofile":1,"appfw settings":1,"appfw signatures":1,"appfw transactionrecords":1,"appfw urlencodedformcontenttype":1,"appfw wsdl":1,"appfw xmlcontenttype":1,"appfw xmlerrorpage":1,"appfw xmlschema":1,"appqoe action":1,"appqoe customresp":1,"appqoe parameter":1,"appqoe policy":1,"arp":1,"arpparam":1,"audit messageaction":1,"audit messages":1,"audit nslogaction":1,"audit nslogglobal":1,"audit nslogparams":1,"audit nslogpolicy":1,"audit syslogaction":1,"audit syslogglobal":1,"audit syslogparams":1,"audit syslogpolicy":1,"authentication adfsproxyprofile":1,"authentication authnprofile":1,"authentication azurekeyvault":1,"authentication captchaaction":1,"authentication certaction":1,"authentication certpolicy":1,"authentication citrixauthaction":1,"authentication dfaaction":1,"authentication dfapolicy":1,"authentication emailaction":1,"authentication epaaction":1,"authentication ldapaction":1,"authentication ldappolicy":1,"authentication localpolicy":1,"authentication loginschemapolicy":1,"authentication negotiateaction":1,"authentication negotiatepolicy":1,"authentication noauthaction":1,"authentication oauthaction":1,"authentication oauthidppolicy":1,"authentication oauthidpprofile":1,"authentication policy":1,"authentication policylabel":1,"authentication protecteduseraction":1,"authentication pushservice":1,"authentication radiusaction":1,"authentication radiuspolicy":1,"authentication samlaction":1,"authentication samlidppolicy":1,"authentication samlidpprofile":1,"authentication samlpolicy":1,"authentication smartaccesspolicy":1,"authentication smartaccessprofile":1,"authentication storefrontauthaction":1,"authentication tacacsaction":1,"authentication tacacspolicy":1,"authentication vserver":1,"authentication webauthaction":1,"authentication webauthpolicy":1,"authorization action":1,"authorization policy":1,"authorization policylabel":1,"autoscale action":1,"autoscale policy":1,"autoscale profile":1,"azure application":1,"azure keyvault":1,"bfd session":1,"bot global":1,"bot policy":1,"bot policylabel":1,"bot profile":1,"bot settings":1,"bot signature":1,"bridgegroup":1,"bridgetable":1,"cache contentgroup":1,"cache forwardproxy":1,"cache global":1,"cache object":1,"cache parameter":1,"cache policy":1,"cache policylabel":1,"cache selector":1,"callhome":1,"channel":1,"ci":1,"cloud allowedngsticketprofile":1,"cloud autoscalegroup":1,"cloud awsparam":1,"cloud credential":1,"cloud gcpstaticroutes":1,"cloud ngsparameter":1,"cloud parameter":1,"cloud paraminternal":1,"cloud profile":1,"cloud routes":1,"cloud service":1,"cloud trafficroutes":1,"cloud vserverip":1,"cloudtunnel parameter":1,"cloudtunnel vserver":1,"cluster files":1,"cluster instance":1,"cluster node":1,"cluster nodegroup":1,"cluster sync":1,"cluster syncfailures":1,"cmp action":1,"cmp global":1,"cmp parameter":1,"cmp policy":1,"cmp policylabel":1,"contentinspection action":1,"contentinspection callout":1,"contentinspection global":1,"contentinspection parameter":1,"contentinspection policy":1,"contentinspection policylabel":1,"contentinspection profile":1,"contentinspection wasmprofile":1,"cr action":1,"cr policy":1,"cr vserver":1,"cs action":1,"cs parameter":1,"cs policy":1,"cs policylabel":1,"cs vserver":1,"db dbprofile":1,"db user":1,"dbsmonitors":1,"denylist global":1,"dns aaaarec":1,"dns action":1,"dns action64":1,"dns addrec":1,"dns caarec":1,"dns cnamerec":1,"dns dsfile":1,"dns global":1,"dns key":1,"dns mxrec":1,"dns nameserver":1,"dns naptrrec":1,"dns negativecacherecords":1,"dns nsrec":1,"dns parameter":1,"dns policy":1,"dns policy64":1,"dns policylabel":1,"dns profile":1,"dns proxyrecords":1,"dns ptrrec":1,"dns resolverentry":1,"dns soarec":1,"dns srvrec":1,"dns subnetcache":1,"dns suffix":1,"dns svcbrec":1,"dns txtrec":1,"dns view":1,"dns zone":1,"dos policy":1,"dps parameter":1,"endpoint info":1,"extendedmemoryparam":1,"feo action":1,"feo global":1,"feo parameter":1,"feo policy":1,"filesystemencryption":1,"filter action":1,"filter global":1,"filter htmlinjectionparameter":1,"filter htmlinjectionvariable":1,"filter policy":1,"filter postbodyinjection":1,"filter prebodyinjection":1,"fis":1,"forwardingsession":1,"gslb config":1,"gslb domain":1,"gslb ldnsentries":1,"gslb ldnsentry":1,"gslb parameter":1,"gslb runningconfig":1,"gslb service":1,"gslb servicegroup":1,"gslb site":1,"gslb syncstatus":1,"gslb vserver":1,"ha failover":1,"ha files":1,"ha node":1,"ha secureheartbeats":1,"ha sync":1,"ha syncfailures":1,"ica accessprofile":1,"ica action":1,"ica global":1,"ica latencyprofile":1,"ica parameter":1,"ica policy":1,"inat":1,"inatparam":1,"interfacepair":1,"ip6tunnel":1,"ip6tunnelparam":1,"ipsec parameter":1,"ipsec profile":1,"ipsecalg profile":1,"ipsecalg session":1,"ipset":1,"iptunnel":1,"iptunnelparam":1,"ipv6":1,"kafka cluster":1,"l2param":1,"l3param":1,"l4param":1,"lacp":1,"lb action":1,"lb global":1,"lb group":1,"lb metrictable":1,"lb monbindings":1,"lb monitor":1,"lb parameter":1,"lb persistentsessions":1,"lb policy":1,"lb policylabel":1,"lb profile":1,"lb route":1,"lb route6":1,"lb sipparameters":1,"lb vserver":1,"lb wlm":1,"linkset":1,"lldp neighbors":1,"lldp param":1,"location":1,"locationdata":1,"locationfile":1,"locationfile6":1,"locationparameter":1,"lsn appsattributes":1,"lsn appsprofile":1,"lsn client":1,"lsn deterministicnat":1,"lsn group":1,"lsn httphdrlogprofile":1,"lsn ip6profile":1,"lsn logprofile":1,"lsn parameter":1,"lsn pool":1,"lsn rtspalgprofile":1,"lsn rtspalgsession":1,"lsn session":1,"lsn sipalgcall":1,"lsn sipalgprofile":1,"lsn static":1,"lsn transportprofile":1,"mapbmr":1,"mapdmr":1,"mapdomain":1,"mcpprofile":1,"metrics profile":1,"nat64":1,"nat64param":1,"nd6":1,"nd6ravariables":1,"netbridge":1,"netprofile":1,"ns acl":1,"ns acl6":1,"ns acls":1,"ns acls6":1,"ns aigwprofile":1,"ns appflowcollector":1,"ns appflowparam":1,"ns aptlicense":1,"ns assignment":1,"ns capacity":1,"ns centralmanagementserver":1,"ns config":1,"ns connectiontable":1,"ns consoleloginprompt":1,"ns cqaparam":1,"ns dhcpip":1,"ns dhcpparams":1,"ns diameter":1,"ns encryptionkey":1,"ns encryptionparams":1,"ns events":1,"ns extension":1,"ns feature":1,"ns hardware":1,"ns hmackey":1,"ns hostname":1,"ns httpparam":1,"ns httpprofile":1,"ns icapprofile":1,"ns ip":1,"ns ip6":1,"ns job":1,"ns keymanagerproxy":1,"ns laslicense":1,"ns license":1,"ns licenseactivationdata":1,"ns licenseparameters":1,"ns licenseproxyserver":1,"ns licenseserver":1,"ns licenseserverpool":1,"ns limitidentifier":1,"ns limitselector":1,"ns limitsessions":1,"ns memrecovery":1,"ns mgmtparam":1,"ns migration":1,"ns mode":1,"ns param":1,"ns partition":1,"ns partitionmac":1,"ns pbr":1,"ns pbr6":1,"ns pbrs":1,"ns ratecontrol":1,"ns rollbackcmd":1,"ns rpcnode":1,"ns runningconfig":1,"ns savedconfig":1,"ns servicefunction":1,"ns servicepath":1,"ns simpleacl":1,"ns simpleacl6":1,"ns sourceroutecachetable":1,"ns spparams":1,"ns stats":1,"ns surgeq":1,"ns tcpbufparam":1,"ns tcpparam":1,"ns tcpprofile":1,"ns testlicense":1,"ns timeout":1,"ns timer":1,"ns trafficdomain":1,"ns variable":1,"ns variablevalues":1,"ns version":1,"ns vpxparam":1,"ns weblogparam":1,"ns xmlnamespace":1,"nstrace":1,"ntp param":1,"ntp server":1,"ntp status":1,"ntp sync":1,"onlinkipv6prefix":1,"pcp map":1,"pcp profile":1,"pcp server":1,"policy dataset":1,"policy evaluation":1,"policy expression":1,"policy httpcallout":1,"policy map":1,"policy param":1,"policy patset":1,"policy patsetfile":1,"policy stringmap":1,"policy urlset":1,"portallocation":1,"pq binding":1,"pq policy":1,"protocol httpband":1,"ptp":1,"quic param":1,"quic profile":1,"quicbridge profile":1,"radiusnode":1,"raid":1,"rdp clientprofile":1,"rdp connections":1,"rdp serverprofile":1,"reporting":1,"reputation settings":1,"responder action":1,"responder global":1,"responder htmlpage":1,"responder param":1,"responder policy":1,"responder policylabel":1,"rewrite action":1,"rewrite global":1,"rewrite param":1,"rewrite policy":1,"rewrite policylabel":1,"rnat":1,"rnat6":1,"rnatglobal":1,"rnatparam":1,"rnatsession":1,"route":1,"route6":1,"router dynamicrouting":1,"rsskeytype":1,"sc parameter":1,"sc policy":1,"server":1,"service":1,"servicegroup":1,"servicegroupbindings":1,"smpp param":1,"smpp user":1,"snmp alarm":1,"snmp community":1,"snmp engineid":1,"snmp group":1,"snmp manager":1,"snmp mib":1,"snmp oid":1,"snmp option":1,"snmp trap":1,"snmp user":1,"snmp view":1,"spillover action":1,"spillover policy":1,"ssl action":1,"ssl cacertbundle":1,"ssl cacertgroup":1,"ssl cert":1,"ssl certbundle":1,"ssl certchain":1,"ssl certfile":1,"ssl certificatechain":1,"ssl certkey":1,"ssl certkeybundle":1,"ssl certlink":1,"ssl certreq":1,"ssl cipher":1,"ssl ciphersuite":1,"ssl crl":1,"ssl crlfile":1,"ssl dhfile":1,"ssl dhparam":1,"ssl dtlsprofile":1,"ssl dynamicclientcertcache":1,"ssl ecdsakey":1,"ssl echconfig":1,"ssl fips":1,"ssl fipskey":1,"ssl fipssimsource":1,"ssl fipssimtarget":1,"ssl global":1,"ssl hpkekey":1,"ssl hsmkey":1,"ssl keyfile":1,"ssl logprofile":1,"ssl ocspresponder":1,"ssl parameter":1,"ssl pkcs12":1,"ssl pkcs8":1,"ssl policy":1,"ssl policylabel":1,"ssl profile":1,"ssl rsakey":1,"ssl service":1,"ssl servicegroup":1,"ssl vserver":1,"ssl wrapkey":1,"ssl zerotouchparam":1,"stream identifier":1,"stream selector":1,"stream session":1,"subscriber gxinterface":1,"subscriber param":1,"subscriber profile":1,"subscriber radiusinterface":1,"subscriber sessions":1,"svcbindings":1,"system autorestorefeature":1,"system autosaveparam":1,"system backup":1,"system cmdpolicy":1,"system collectionparam":1,"system core":1,"system countergroup":1,"system counters":1,"system datasource":1,"system entity":1,"system entitydata":1,"system entitytype":1,"system eventhistory":1,"system file":1,"system fipsstatus":1,"system global":1,"system globaldata":1,"system group":1,"system hwerror":1,"system kek":1,"system parameter":1,"system restorepoint":1,"system scalablemgmtthreads":1,"system session":1,"system signedexereport":1,"system user":1,"techsupport":1,"tm formssoaction":1,"tm global":1,"tm samlssoprofile":1,"tm sessionaction":1,"tm sessionparameter":1,"tm sessionpolicy":1,"tm trafficaction":1,"tm trafficpolicy":1,"transform action":1,"transform global":1,"transform policy":1,"transform policylabel":1,"transform profile":1,"tunnel global":1,"tunnel trafficpolicy":1,"ulfd server":1,"urlfiltering categories":1,"urlfiltering categorization":1,"urlfiltering categorygroups":1,"urlfiltering parameter":1,"user protocol":1,"user vserver":1,"videooptimization detectionaction":1,"videooptimization detectionpolicy":1,"videooptimization detectionpolicylabel":1,"videooptimization globaldetection":1,"videooptimization globalpacing":1,"videooptimization pacingaction":1,"videooptimization pacingpolicy":1,"videooptimization pacingpolicylabel":1,"videooptimization parameter":1,"vlan":1,"vpn alwaysonprofile":1,"vpn clientlessaccesspolicy":1,"vpn clientlessaccessprofile":1,"vpn epaprofile":1,"vpn eula":1,"vpn formssoaction":1,"vpn global":1,"vpn icaconnection":1,"vpn icadtlsconnection":1,"vpn intranetapplication":1,"vpn nexthopserver":1,"vpn parameter":1,"vpn pcoipconnection":1,"vpn pcoipprofile":1,"vpn pcoipvserverprofile":1,"vpn portaltheme":1,"vpn samlssoprofile":1,"vpn secureprivateaccessprofile":1,"vpn sessionaction":1,"vpn sessionpolicy":1,"vpn sfconfig":1,"vpn storeinfo":1,"vpn trafficaction":1,"vpn trafficpolicy":1,"vpn url":1,"vpn urlaction":1,"vpn urlpolicy":1,"vpn vserver":1,"vrid":1,"vrid6":1,"vridparam":1,"vserver":1,"vxlan":1,"vxlanvlanmap":1,"wasm file":1,"wasm module":1,"wf package":1,"wf site":1,"wi package":1,"wi site":1,"xm deployment":1,"xm package":1}};
// © 2026 r33net.de – NetScaler Syntax (MIT)
// Splits NetScaler CLI lines (ns.conf, batch files) into commands, names and parameters.
// Deliberately free of the vscode API so it can be tested with plain node.


const CMD_KEYS = new Set(Object.keys(commands.cmds));
const GROUPS = new Set(commands.groups);

/** Split a line into tokens. Strings ("…", '…', q{…}, q/…/) stay one token. */
function tokenize(line) {
  const tokens = [];
  let i = 0;
  const n = line.length;
  while (i < n) {
    while (i < n && (line[i] === ' ' || line[i] === '\t')) i++;
    if (i >= n) break;
    const start = i;
    const c = line[i];
    if (c === '"' || c === "'") {
      i++;
      while (i < n && line[i] !== c) i += line[i] === '\\' ? 2 : 1;
      i = Math.min(i + 1, n);
      tokens.push({ text: line.slice(start + 1, Math.max(start + 1, i - 1)), start, end: i, quoted: true });
      continue;
    }
    if (c === 'q' && i + 1 < n && '{/|~^%[('.includes(line[i + 1]) ) {
      const open = line[i + 1];
      const close = { '{': '}', '[': ']', '(': ')' }[open] || open;
      const e = line.indexOf(close, i + 2);
      if (e !== -1) {
        i = e + 1;
        tokens.push({ text: line.slice(start + 2, e), start, end: i, quoted: true });
        continue;
      }
    }
    while (i < n && line[i] !== ' ' && line[i] !== '\t') i++;
    tokens.push({ text: line.slice(start, i), start, end: i, quoted: false });
  }
  return tokens;
}

const isParam = (t) => !t.quoted && /^-[A-Za-z]/.test(t.text);

/**
 * Parse one line.
 * @returns {null | {line, verb, key, head, name, positionals, params, tokens}}
 *   key   = command in lower case, e.g. "lb vserver" or "server"
 *   head  = tokens of the command head (verb, group, object)
 *   name  = first positional argument (usually the object name)
 *   params = [{name, nameTok, values:[tok]}]
 */
function parseLine(text, lineNo) {
  const trimmed = text.trimStart();
  if (!trimmed || trimmed.startsWith('#')) return null;
  const tokens = tokenize(text);
  if (!tokens.length) return null;
  const verb = tokens[0].text.toLowerCase();
  const t1 = tokens[1] && !tokens[1].quoted ? tokens[1].text.toLowerCase() : '';
  const t2 = tokens[2] && !tokens[2].quoted ? tokens[2].text.toLowerCase() : '';
  let headLen = 1;
  let key = '';
  if (t1 && t2 && CMD_KEYS.has(`${t1} ${t2}`)) { headLen = 3; key = `${t1} ${t2}`; }
  else if (t1 && CMD_KEYS.has(t1) && !GROUPS.has(t1)) { headLen = 2; key = t1; }
  else if (t1 && GROUPS.has(t1)) {
    if (t2 && !t2.startsWith('-')) { headLen = 3; key = `${t1} ${t2}`; } else { headLen = 2; key = t1; }
  } else if (t1 && !t1.startsWith('-')) { headLen = 2; key = t1; }

  const head = tokens.slice(0, headLen);
  const positionals = [];
  const params = [];
  let cur = null;
  for (const t of tokens.slice(headLen)) {
    if (isParam(t)) {
      cur = { name: t.text.slice(1).toLowerCase(), nameTok: t, values: [] };
      params.push(cur);
    } else if (cur) {
      cur.values.push(t);
    } else {
      positionals.push(t);
    }
  }
  return { line: lineNo, verb, key, head, name: positionals[0] || null, positionals, params, tokens };
}

/** Parse a whole document (array of lines). */
function parseDocument(lines) {
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const p = parseLine(lines[i], i);
    if (p) out.push(p);
  }
  return out;
}



// © 2026 r33net.de – NetScaler Syntax (MIT)
// Index of a configuration: definitions (add …), references, diagnostics.



// Names that ship with NetScaler itself (profiles, monitors, internal services …)
const BUILTIN_RE = /^(ns[_-]|_|ns(https?|rpcs?|krpcs|ssh|dns)[-_]|nshttp_|nstcp_|nsquic_|nsdns_)/i;
const BUILTIN_MONITORS = new Set(['ping', 'tcp', 'http', 'tcp-ecv', 'http-ecv', 'udp-ecv', 'dns', 'ftp', 'tcps', 'https',
  'https-ecv', 'ping-default', 'tcp-default', 'arp', 'nd6', 'ldns-ping', 'ldns-tcp', 'ldns-dns', 'stasecure', 'sta',
  'http-inline', 'icmp', 'mysql', 'mssql-ecv']);
const BUILTIN_ACTIONS = /^(NOREWRITE|RESET|DROP|NOOP|ALLOW|DENY|RESPONDWITH|CACHE|NOCACHE|MAY_CACHE|MAY_NOCACHE|INVAL|COMPRESS|NOCOMPRESS|GZIP|DEFLATE|BROWSER|DEFAULT|NONE|ON|OFF)$/i;
const IP_RE = /^(\d{1,3}\.){3}\d{1,3}$|^[0-9a-f:]+:[0-9a-f:.]*$/i;

const VSERVER_KEYS = ['lb vserver', 'cs vserver', 'gslb vserver', 'vpn vserver', 'authentication vserver', 'cr vserver'];

// Commands whose name argument must refer to an object added before
const NAME_MUST_EXIST = {
  'lb vserver': ['lb vserver'], 'cs vserver': ['cs vserver'], 'gslb vserver': ['gslb vserver'],
  'vpn vserver': ['vpn vserver'], 'authentication vserver': ['authentication vserver'], 'cr vserver': ['cr vserver'],
  'ssl vserver': VSERVER_KEYS, 'ssl service': ['service', 'gslb service'], 'ssl servicegroup': ['servicegroup', 'gslb servicegroup'],
  'servicegroup': ['servicegroup'], 'service': ['service'], 'server': ['server'], 'lb monitor': ['lb monitor'],
  'ssl certkey': ['ssl certkey'], 'gslb service': ['gslb service'], 'gslb servicegroup': ['gslb servicegroup'],
};
const CHECK_VERBS = new Set(['bind', 'unbind', 'set', 'unset', 'link', 'unlink', 'enable', 'disable']);

// Parameters whose value must be an added object
const PARAM_MUST_EXIST = {
  certkeyname: ['ssl certkey'], monitorname: ['lb monitor'], targetlbvserver: ['lb vserver'],
  lbvserver: ['lb vserver'], servicegroupname: ['servicegroup', 'gslb servicegroup'], servicename: ['service', 'gslb service'],
};

// Which added objects are expected to be used somewhere?
function unusedCandidate(key, def) {
  if (['server', 'servicegroup', 'service', 'lb monitor', 'ssl certkey', 'ssl profile', 'ssl cipher',
    'ns httpprofile', 'ns tcpprofile', 'policy patset', 'policy dataset', 'policy stringmap', 'policy httpcallout',
    'policy expression', 'gslb service', 'gslb servicegroup'].includes(key)) return true;
  if (/ (policy|action|policylabel)$/.test(key)) return true;
  if (/ (ldapaction|radiusaction|samlaction|oauthaction|certaction|loginschema|ldappolicy|radiuspolicy)$/.test(key)) return true;
  // LB vservers without their own IP (only useful behind content switching / GSLB)
  if (key === 'lb vserver') {
    const ip = def.cmd.positionals[2];
    return !ip || ip.text === '0.0.0.0' || ip.text === '::';
  }
  return false;
}

const WEAK_CIPHER = /(RC4|3DES|DES-CBC|-DES-|EXP-|EXPORT|NULL|ANON|ADH-|AECDH|MD5|SSL2|SSL3)/i;
const WEAK_PROTO_PARAMS = { ssl3: 'SSLv3', tls1: 'TLS 1.0', tls11: 'TLS 1.1', ssl2: 'SSLv2' };

/**
 * @param {string[]} lines
 * @param {{undefinedObjects?:'auto'|'always'|'never', unusedObjects?:'auto'|'always'|'never', weakCrypto?:boolean}} opts
 */
function analyze(lines, opts = {}) {
  // Messages: English text is the key, translated via opts.t (in VS Code: vscode.l10n.t)
  const t = opts.t || ((msg, ...args) => msg.replace(/\{(\d+)\}/g, (_, i) => String(args[i])));
  const cmds = parseDocument(lines);
  const firstLine = lines.find((l) => l.trim()) || '';
  const fullConfig = /^#NS\d/.test(firstLine.trim());
  const want = (o) => o === 'always' || ((o === undefined || o === 'auto') && fullConfig);

  /** name -> [{key, cmd, tok}] */
  const defs = new Map();
  for (const c of cmds) {
    if (c.verb !== 'add' || !c.key || !c.name) continue;
    const list = defs.get(c.name.text) || [];
    list.push({ key: c.key, cmd: c, tok: c.name, line: c.line });
    defs.set(c.name.text, list);
  }

  /** name -> [{line, start, end, self, inString}] – all occurrences of an added name */
  const refs = new Map();
  const addRef = (name, r) => { const l = refs.get(name) || []; l.push(r); refs.set(name, l); };
  // Words inside strings that may be object names (names may contain _ # . : @ = -)
  const WORD_RE = /[A-Za-z0-9_][A-Za-z0-9_#.:@=-]*/g;

  for (const c of cmds) {
    for (const t of c.tokens) {
      if (c.head.includes(t)) continue;
      if (!t.quoted) {
        if (defs.has(t.text)) {
          const isDef = c.verb === 'add' && t === c.name;
          const self = t === c.name && defs.get(t.text).some((d) => d.key === c.key);
          addRef(t.text, { line: c.line, start: t.start, end: t.end, def: isDef, self, cmd: c });
        }
      } else if (t.text.length) {
        // References inside expressions, e.g. CONTAINS_ANY(\"my_patset\") or SYS.HTTP_CALLOUT(co_x)
        const raw = lines[c.line].slice(t.start, t.end);
        WORD_RE.lastIndex = 0;
        let m;
        while ((m = WORD_RE.exec(raw))) {
          if (!defs.has(m[0])) continue;
          const s = t.start + m.index;
          addRef(m[0], { line: c.line, start: s, end: s + m[0].length, def: false, self: false, inString: true, cmd: c });
        }
      }
    }
  }

  const diags = [];
  const diag = (line, start, end, severity, message, code, tags) => diags.push({ line, start, end, severity, message, code, tags });
  const definedAs = (name, keys) => (defs.get(name) || []).some((d) => keys.includes(d.key));
  const isBuiltin = (name) => BUILTIN_RE.test(name);

  // --- defined more than once
  for (const [name, list] of defs) {
    const byKey = {};
    for (const d of list) (byKey[d.key] = byKey[d.key] || []).push(d);
    for (const [key, ds] of Object.entries(byKey)) {
      if (ds.length < 2 || !/(vserver|servicegroup|^service$|^server$|policy$|action$|certkey$|monitor$)/.test(key)) continue;
      for (const d of ds.slice(1)) {
        diag(d.line, d.tok.start, d.tok.end, 'warning', t('{0} "{1}" is defined more than once (first in line {2}).', key, name, ds[0].line + 1), 'duplicate');
      }
    }
  }

  // --- undefined objects
  if (want(opts.undefinedObjects)) {
    for (const c of cmds) {
      if (!c.name) continue;
      const missing = (tok, keys, what) => {
        if (!tok || tok.quoted || isBuiltin(tok.text) || IP_RE.test(tok.text)) return;
        if (keys.includes('lb monitor') && BUILTIN_MONITORS.has(tok.text.toLowerCase())) return;
        if (definedAs(tok.text, keys)) return;
        diag(c.line, tok.start, tok.end, 'warning', t('{0} "{1}" is not defined in this configuration.', what, tok.text), 'undefined');
      };
      if (CHECK_VERBS.has(c.verb) && NAME_MUST_EXIST[c.key]) missing(c.name, NAME_MUST_EXIST[c.key], c.key);
      if (c.verb === 'bind' && c.key === 'lb vserver' && c.positionals[1]) missing(c.positionals[1], ['service', 'servicegroup'], 'service/serviceGroup');
      if (c.verb === 'bind' && c.key === 'servicegroup' && c.positionals[1] && !/^\d+$/.test(c.positionals[1].text)) missing(c.positionals[1], ['server'], 'server');
      if (c.verb === 'add' && c.key === 'service' && c.positionals[1]) missing(c.positionals[1], ['server'], 'server');
      if (c.verb === 'add' && /^(rewrite|responder) policy$/.test(c.key) && c.positionals[2] && !BUILTIN_ACTIONS.test(c.positionals[2].text)) {
        missing(c.positionals[2], [c.key.replace('policy', 'action')], c.key.replace('policy', 'action'));
      }
      if (['bind', 'unbind', 'link', 'set', 'add'].includes(c.verb)) {
        for (const p of c.params) {
          if (PARAM_MUST_EXIST[p.name] && p.values[0]) missing(p.values[0], PARAM_MUST_EXIST[p.name], PARAM_MUST_EXIST[p.name][0]);
          if (p.name === 'policyname' && c.verb === 'bind' && p.values[0]) {
            const v = p.values[0];
            if (!v.quoted && !isBuiltin(v.text) && !(defs.get(v.text) || []).some((d) => / (policy|policylabel)$|^policy /.test(d.key) || /policy$/.test(d.key))) {
              diag(c.line, v.start, v.end, 'warning', t('{0} "{1}" is not defined in this configuration.', 'policy', v.text), 'undefined');
            }
          }
          if (p.name === 'action' && c.verb === 'add' && / policy$/.test(c.key) && p.values[0] && !BUILTIN_ACTIONS.test(p.values[0].text)) {
            const v = p.values[0];
            if (!v.quoted && !isBuiltin(v.text) && !(defs.get(v.text) || []).some((d) => /action$/.test(d.key))) {
              diag(c.line, v.start, v.end, 'warning', t('{0} "{1}" is not defined in this configuration.', 'action', v.text), 'undefined');
            }
          }
        }
      }
    }
  }

  // --- unused objects
  if (want(opts.unusedObjects)) {
    for (const [name, list] of defs) {
      if (isBuiltin(name)) continue;
      const used = (refs.get(name) || []).some((r) => !r.def && !r.self);
      if (used) continue;
      for (const d of list) {
        if (!unusedCandidate(d.key, d)) continue;
        diag(d.line, d.tok.start, d.tok.end, 'hint', t('{0} "{1}" is not used anywhere.', d.key, name), 'unused', ['unnecessary']);
      }
    }
  }

  // --- weak cryptography
  if (opts.weakCrypto !== false) {
    for (const c of cmds) {
      for (const p of c.params) {
        const v = p.values[0];
        if (!v) continue;
        if (p.name === 'ciphername' && WEAK_CIPHER.test(v.text)) {
          diag(c.line, v.start, v.end, 'warning', t('Weak cipher "{0}" (RC4, DES/3DES, MD5, EXPORT, NULL or SSLv2/v3).', v.text), 'weak-cipher');
        }
        if (WEAK_PROTO_PARAMS[p.name] && /^ENABLED$/i.test(v.text)) {
          diag(c.line, p.nameTok.start, v.end, 'warning', t('{0} is enabled – outdated and insecure.', WEAK_PROTO_PARAMS[p.name]), 'weak-protocol');
        }
      }
    }
  }

  return { cmds, defs, refs, diags, fullConfig };
}

/** Find the token at a position */
function tokenAt(result, line, ch) {
  for (const c of result.cmds) {
    if (c.line !== line) continue;
    for (const t of c.tokens) if (ch >= t.start && ch <= t.end) return { cmd: c, tok: t };
  }
  return null;
}

/** Find an added name at a position (also inside strings) */
function nameAt(result, line, ch) {
  for (const [name, list] of result.refs) {
    for (const r of list) if (r.line === line && ch >= r.start && ch <= r.end) return name;
  }
  return null;
}



window.NSAnalyze = { analyze, parseDocument, tokenize, version: "2.2.0", de: {"{0} \"{1}\" is defined more than once (first in line {2}).":"{0} „{1}“ wird mehrfach angelegt (zuerst in Zeile {2}).","{0} \"{1}\" is not defined in this configuration.":"{0} „{1}“ ist in dieser Konfiguration nicht angelegt.","{0} \"{1}\" is not used anywhere.":"{0} „{1}“ wird nirgends verwendet.","Weak cipher \"{0}\" (RC4, DES/3DES, MD5, EXPORT, NULL or SSLv2/v3).":"Schwacher Cipher „{0}“ (RC4, DES/3DES, MD5, EXPORT, NULL oder SSLv2/v3).","{0} is enabled – outdated and insecure.":"{0} ist aktiviert – veraltet und unsicher."} };
})();
