// NetScaler Inventory · © 2026 r33net.de · SPDX-License-Identifier: MIT
// Blanks out secrets in an ns.conf before it leaves the server. Every user gets the blanked text,
// admins included: encrypted passwords and keys are of no use in the browser.
//
// The parameter names come from the NITRO SDK (data/commands.json in NetScaler Syntax): every
// parameter whose name or description points to a password, key, token or shared secret.

export const REDACTED = '"••••••"';

const PARAMS = [
  'password', 'secondaryPassword', 'adcPassword', 'rpcNodePassword', 'sitePassword', 'kcdPassword', 'domainUserPasswd',
  'authPasswd', 'privPasswd', 'challengePassword', 'proxyPassword', 'userPassword', 'soPassword', 'oldSoPassword',
  'ldapBindDnPassword', 'radKey', 'tacacsSecret', 'sharedSecret', 'clientSecret', 'applicationSecret', 'secretKey',
  'otpSecret', 'sourceSecret', 'targetSecret', 'passphrase', 'cookiePassphrase', 'passcrypt', 'passplain',
  'keyValue', 'kek', 'psk', 'hapsk', 'apiKey', 'authToken', 'analyticsAuthToken', 'metricsAuthToken', 'httpAuthToken',
  'communityName', 'snmpCommunity', 'userDataEncryptionKey', 'encryptionKey',
];

const VALUE = '("(?:[^"\\\\]|\\\\.)*"|\'(?:[^\'\\\\]|\\\\.)*\'|[^\\s"\']\\S*)';
const PARAM_RE = new RegExp(`(\\s-(?:${PARAMS.join('|')})\\s+)${VALUE}`, 'gi');
// Positional secrets: the password of a system user and the SNMP community string.
const SYSTEM_USER_RE = new RegExp(`^(\\s*(?:add|set)\\s+system\\s+user\\s+${VALUE}\\s+)(?!-)${VALUE}`, 'i');
const SNMP_COMMUNITY_RE = new RegExp(`^(\\s*(?:add|rm)\\s+snmp\\s+community\\s+)${VALUE}`, 'i');

export function redactLine(line) {
  let s = line.replace(PARAM_RE, (_, pre) => pre + REDACTED);
  s = s.replace(SYSTEM_USER_RE, (_, pre) => pre + REDACTED);
  s = s.replace(SNMP_COMMUNITY_RE, (_, pre) => pre + REDACTED);
  return s;
}

export function redact(text) {
  if (typeof text !== 'string') return text;
  return text.split('\n').map(redactLine).join('\n');
}

/** True if a command still carries a blanked value, e.g. copied from a redacted line. */
export function hasRedacted(cmd) { return typeof cmd === 'string' && cmd.includes('••••••'); }
