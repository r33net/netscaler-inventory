// NetScaler Inventory · © 2026 r33net.de · SPDX-License-Identifier: MIT
// Stores fetched configurations per appliance as plain text files with a small index.
// A configuration that equals the latest one is not stored again, only its check time is updated.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const hash = (text) => crypto.createHash('sha256').update(normalize(text)).digest('hex');

/** Ignore what changes on every fetch without being configuration: comment lines (timestamps) and line endings. */
export function normalize(text) {
  return String(text).replace(/\r\n?/g, '\n').split('\n').filter((l) => !/^\s*#\s*Last modified/i.test(l) && !/^\s*Done\s*$/.test(l)).join('\n').trim() + '\n';
}

// Local time with offset, e.g. 2026-12-14T18:20:05+01:00 (TZ from the environment; Node brings its own time zone data).
export function localTime(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  const off = -d.getTimezoneOffset(), a = Math.abs(off);
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}` +
    (off === 0 ? 'Z' : `${off > 0 ? '+' : '-'}${p(Math.floor(a / 60))}:${p(a % 60)}`);
}

export class Store {
  constructor(dir, keep = 200) {
    this.dir = dir;
    this.keep = keep;
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  }

  folder(id) { const d = path.join(this.dir, 'appliances', id); fs.mkdirSync(d, { recursive: true, mode: 0o700 }); return d; }

  index(id) {
    try { return JSON.parse(fs.readFileSync(path.join(this.folder(id), 'index.json'), 'utf8')); } catch { return []; }
  }

  writeIndex(id, list) {
    const f = path.join(this.folder(id), 'index.json');
    fs.writeFileSync(f + '.tmp', JSON.stringify(list, null, 1), { mode: 0o600 });
    fs.renameSync(f + '.tmp', f);
  }

  /** Saves a configuration; returns the snapshot entry (new or the unchanged latest one). */
  save(id, text, source) {
    const list = this.index(id);
    const h = hash(text);
    const now = new Date().toISOString();
    const last = list[list.length - 1];
    if (last && last.hash === h) {
      last.checked = now;
      this.writeIndex(id, list);
      return { ...last, unchanged: true };
    }
    const sid = now.replace(/[:.]/g, '-');
    fs.writeFileSync(path.join(this.folder(id), sid + '.conf'), text, { mode: 0o600 });
    const entry = { id: sid, time: now, checked: now, hash: h, size: Buffer.byteLength(text), lines: String(text).split('\n').length, source };
    list.push(entry);
    while (list.length > this.keep) {
      const old = list.shift();
      fs.rmSync(path.join(this.folder(id), old.id + '.conf'), { force: true });
    }
    this.writeIndex(id, list);
    return entry;
  }

  latest(id) { const l = this.index(id); return l[l.length - 1] || null; }

  read(id, sid) {
    if (!/^[0-9TZ-]+$/.test(sid)) return null;
    const entry = this.index(id).find((e) => e.id === sid);
    if (!entry) return null;
    try { return { entry, text: fs.readFileSync(path.join(this.folder(id), sid + '.conf'), 'utf8') }; } catch { return null; }
  }

  /** One JSON line per action that changed or tried to change an appliance. */
  audit(record) {
    fs.appendFileSync(path.join(this.dir, 'audit.log'), JSON.stringify({ time: localTime(), ...record }) + '\n', { mode: 0o600 });
  }
}
