// Gives one person a new password. Run on the server's own computer: node tools/reset-password.mjs person@email.com
import path from 'node:path';import crypto from 'node:crypto';import {fileURLToPath} from 'node:url';import {open} from '../server/store.mjs';import {hash} from '../server/auth.mjs';
const s=open(process.env.CANOPY_DATA||path.join(path.dirname(fileURLToPath(import.meta.url)),'../storage')),u=s.get('SELECT * FROM users WHERE email=?',process.argv[2]||'');
if(!u){console.log('No account has that email.');process.exit(1)}
const pw=crypto.randomBytes(9).toString('base64url');s.run('UPDATE users SET pass=? WHERE id=?',await hash(pw),u.id);s.run('DELETE FROM sessions WHERE user=?',u.id);console.log(`New password for ${u.email}: ${pw}\nThey are signed out everywhere. Ask them to change it under My account.`);
