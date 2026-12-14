// Loads the browser scripts from web/ into a sandbox so the tests can call NSParser and NSChanges.
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const web = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'web');
export function loadWeb(...files) {
  const ctx = { console };
  ctx.window = ctx;
  vm.createContext(ctx);
  for (const f of files) vm.runInContext(fs.readFileSync(path.join(web, f), 'utf8'), ctx, { filename: f });
  return ctx;
}
export const sample = () => loadWeb('beispiel.js').NS_BEISPIEL;
