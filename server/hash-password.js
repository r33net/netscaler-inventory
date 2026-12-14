// NetScaler Inventory · © 2026 r33net.de · SPDX-License-Identifier: MIT
// Prints the password hash for a user in config.json ("password_hash").
//   docker run --rm -it r33net/netscaler-inventory node server/hash-password.js
// Asks twice without echo. Reads one line from stdin when it is not a terminal.
import { hashPassword } from './auth.js';

function readHidden(prompt) {
  return new Promise((resolve) => {
    const { stdin, stderr } = process;
    stderr.write(prompt);
    stdin.setRawMode(true); stdin.resume(); stdin.setEncoding('utf8');
    let s = '';
    const on = (ch) => {
      for (const c of ch) {
        if (c === '\r' || c === '\n') { stdin.setRawMode(false); stdin.pause(); stdin.off('data', on); stderr.write('\n'); return resolve(s); }
        if (c === '\u0003') { stderr.write('\n'); process.exit(130); }
        if (c === '\u007f' || c === '\b') s = s.slice(0, -1); else s += c;
      }
    };
    stdin.on('data', on);
  });
}

async function readLine() {
  let s = '';
  for await (const chunk of process.stdin) s += chunk;
  return s.replace(/\r?\n$/, '');
}

const pw = process.stdin.isTTY ? await readHidden('Password: ') : await readLine();
if (process.stdin.isTTY && (await readHidden('Again: ')) !== pw) { console.error('The passwords differ.'); process.exit(1); }
if (pw.length < 12) { console.error('At least 12 characters, please.'); process.exit(1); }
console.log(hashPassword(pw));
