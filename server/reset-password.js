// NetScaler Inventory · © 2026 r33net.de · SPDX-License-Identifier: MIT
// Forgotten password: sets a user from the administration back to the start password "r33net",
// which has to be changed at the next login. A locked user is unlocked as well.
// Restart the container afterwards.
//   docker compose exec netscaler-inventory node server/reset-password.js admin
//   docker compose restart netscaler-inventory
// Without a user name it lists the users of the administration. Users from config.json and
// NSI_PASSWORD are changed where they come from.
import fs from 'node:fs';
import path from 'node:path';
import { hashPassword } from './auth.js';
import { DEFAULT_PASSWORD } from './registry.js';

const file = path.join(process.env.NSI_DATA || '/data', 'users.json');
let data;
try { data = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { console.error(`cannot read ${file}: ${e.message}`); process.exit(1); }
const users = data.users || [];
const name = process.argv[2];
if (!name) { console.log(users.map((u) => `${u.name} (${u.role}${u.disabled ? ', locked' : ''})`).join('\n') || 'no users in the administration'); process.exit(0); }
const u = users.find((x) => x.name.toLowerCase() === name.toLowerCase());
if (!u) { console.error(`no user "${name}" in the administration`); process.exit(1); }
u.password_hash = hashPassword(DEFAULT_PASSWORD);
u.mustChange = true; u.disabled = false; u.changed = Date.now();
const tmp = file + '.tmp';
fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', { mode: 0o600 });
fs.renameSync(tmp, file);
console.log(`"${u.name}" can sign in with ${DEFAULT_PASSWORD} again and has to change it. Restart the container now.`);
