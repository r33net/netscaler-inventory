// NetScaler Inventory · © 2026 r33net.de · SPDX-License-Identifier: MIT
// Encrypts the appliance credentials entered in the admin area (AES-256-GCM).
// Key: NSI_KEY_FILE (any random content, e.g. a Docker secret) or, without it, /data/secret.key,
// created on first start. With the key in the same volume an encrypted backup of /data alone is
// not protected; with NSI_KEY_FILE it is.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export class Vault {
  constructor(key, source) { this.key = key; this.source = source; }

  static load(env, dataDir) {
    if (env.NSI_KEY_FILE) {
      let raw;
      try { raw = fs.readFileSync(env.NSI_KEY_FILE); } catch (e) { throw new Error(`cannot read NSI_KEY_FILE: ${e.message}`); }
      if (raw.toString('utf8').trim().length < 16) throw new Error('NSI_KEY_FILE: needs at least 16 random characters, e.g. openssl rand -base64 32');
      return new Vault(crypto.createHash('sha256').update(raw.toString('utf8').trim()).digest(), 'file');
    }
    const f = path.join(dataDir, 'secret.key');
    let raw = '';
    try { raw = fs.readFileSync(f, 'utf8').trim(); } catch { /* first start */ }
    if (!raw) {
      fs.mkdirSync(dataDir, { recursive: true, mode: 0o700 });
      raw = crypto.randomBytes(32).toString('base64');
      fs.writeFileSync(f, raw + '\n', { mode: 0o600 });
    }
    return new Vault(crypto.createHash('sha256').update(raw).digest(), 'data');
  }

  encrypt(text) {
    const iv = crypto.randomBytes(12);
    const c = crypto.createCipheriv('aes-256-gcm', this.key, iv);
    const ct = Buffer.concat([c.update(String(text), 'utf8'), c.final()]);
    return 'v1:' + Buffer.concat([iv, c.getAuthTag(), ct]).toString('base64');
  }

  decrypt(blob) {
    const m = /^v1:([A-Za-z0-9+/]+=*)$/.exec(blob || '');
    if (!m) throw new Error('stored credential has an unknown format');
    const b = Buffer.from(m[1], 'base64');
    try {
      const d = crypto.createDecipheriv('aes-256-gcm', this.key, b.subarray(0, 12));
      d.setAuthTag(b.subarray(12, 28));
      return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8');
    } catch {
      throw new Error('stored credential cannot be decrypted – was the key (NSI_KEY_FILE or /data/secret.key) changed?');
    }
  }
}
