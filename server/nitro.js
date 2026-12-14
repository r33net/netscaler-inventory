// NetScaler Inventory · © 2026 r33net.de · SPDX-License-Identifier: MIT
// Fetches the running configuration as text through the NITRO API:
// GET /nitro/v1/config/nsrunningconfig, field "response". Read-only user is enough.
import http from 'node:http';
import https from 'node:https';
import { secret, caCert } from './config.js';

export function fetchRunningConfig(appliance, { timeoutMs = 30000 } = {}) {
  const n = appliance.nitro;
  const proto = n.protocol === 'http' ? http : https;
  const options = {
    host: appliance.host,
    port: n.port || (n.protocol === 'http' ? 80 : 443),
    path: '/nitro/v1/config/nsrunningconfig',
    method: 'GET',
    headers: {
      Accept: 'application/json',
      'X-NITRO-USER': n.user || '',
      'X-NITRO-PASS': secret(n, `${appliance.id}.nitro`),
    },
    timeout: timeoutMs,
  };
  if (n.protocol !== 'http') {
    options.rejectUnauthorized = n.tls !== 'insecure';
    const ca = caCert(n);
    if (ca) options.ca = ca;
    options.servername = /^[\d.]+$|:/.test(appliance.host) ? undefined : appliance.host;
  }
  return new Promise((resolve, reject) => {
    const req = proto.request(options, (res) => {
      const chunks = [];
      let size = 0;
      res.on('data', (c) => {
        size += c.length;
        if (size > 200 * 1024 * 1024) { req.destroy(new Error('NITRO answer larger than 200 MB')); return; }
        chunks.push(c);
      });
      res.on('end', () => {
        const body = Buffer.concat(chunks).toString('utf8');
        let json;
        try { json = JSON.parse(body); } catch { return reject(new Error(`NITRO: HTTP ${res.statusCode}, no JSON answer`)); }
        if (res.statusCode !== 200 || (json.errorcode && json.errorcode !== 0)) {
          return reject(new Error(`NITRO: HTTP ${res.statusCode}${json.message ? ', ' + json.message : ''}${json.errorcode ? ' (errorcode ' + json.errorcode + ')' : ''}`));
        }
        const r = json.nsrunningconfig;
        const text = Array.isArray(r) ? r[0] && r[0].response : r && r.response;
        if (typeof text !== 'string' || !text.trim()) return reject(new Error('NITRO: answer without configuration (nsrunningconfig.response)'));
        resolve(text);
      });
    });
    req.on('timeout', () => req.destroy(new Error(`NITRO: no answer within ${timeoutMs / 1000} s`)));
    req.on('error', (e) => reject(new Error(`NITRO: ${e.code === 'DEPTH_ZERO_SELF_SIGNED_CERT' || e.code === 'SELF_SIGNED_CERT_IN_CHAIN' || e.code === 'UNABLE_TO_VERIFY_LEAF_SIGNATURE' ? 'certificate not trusted – set "ca_file" or, for a test, "tls": "insecure"' : e.message}`)));
    req.end();
  });
}
