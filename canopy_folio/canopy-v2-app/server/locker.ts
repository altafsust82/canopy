/* One secret of this Canopy, in a file of its own beside the data. It signs prepared links, and locks what nobody may
   read from a copied data file. */
import { createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { store } from './settings.ts';

const file = path.join(store, 'canopy.key');

const read = (): Buffer => {
  try {
    const k = Buffer.from(fs.readFileSync(file, 'utf8').trim(), 'hex');
    if (k.length === 32) return k;
    throw new Error(`The key in ${file} is damaged. Put the right one back, or locked things stay locked.`);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e;
  }
  const k = randomBytes(32);
  fs.writeFileSync(file, k.toString('hex') + '\n', { mode: 0o600, flag: 'wx' });
  return k;
};
const KEY = read();
/** A key for one purpose only. */
export const keyFor = (what: string) => createHmac('sha256', KEY).update(what).digest();

export const sign = (what: string, text: string): string =>
  createHmac('sha256', keyFor('sign ' + what))
    .update(text)
    .digest('base64url')
    .slice(0, 27);
export const signed = (what: string, text: string, sig: string): boolean => {
  const a = Buffer.from(sign(what, text));
  const b = Buffer.from(sig);
  return a.length === b.length && timingSafeEqual(a, b);
};
export const lock = (text: string): string => {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', keyFor('lock'), iv);
  const x = Buffer.concat([c.update(text, 'utf8'), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), x]).toString('base64url');
};
export const unlock = (text: string): string => {
  const b = Buffer.from(text, 'base64url');
  const d = createDecipheriv('aes-256-gcm', keyFor('lock'), b.subarray(0, 12), { authTagLength: 16 });
  d.setAuthTag(b.subarray(12, 28));
  return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8');
};
