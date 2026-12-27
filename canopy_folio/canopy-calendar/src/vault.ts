// Passwords of the owner's own mailbox and accounts are kept locked. The key lives outside the data file,
// so a copy of the data file alone gives none of them away.
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import fs from 'node:fs';

/** Reads the key from a file, and makes it the first time. */
export const keyIn = (file: string): Buffer => {
  try {
    const k = Buffer.from(fs.readFileSync(file, 'utf8').trim(), 'hex');
    if (k.length === 32) return k;
    throw new Error(`The key in ${file} is damaged. Put the right one back, or saved passwords stay locked.`);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e;
  }
  const k = randomBytes(32);
  fs.writeFileSync(file, k.toString('hex') + '\n', { mode: 0o600, flag: 'wx' });
  return k;
};

/** what: names the place it belongs to, so a locked text cannot be moved somewhere else. */
export const vault = (key: Buffer) => ({
  shut(what: string, text: string): string {
    const iv = randomBytes(12),
      c = createCipheriv('aes-256-gcm', key, iv).setAAD(Buffer.from(what)),
      b = Buffer.concat([c.update(text, 'utf8'), c.final()]);
    return Buffer.concat([iv, c.getAuthTag(), b]).toString('base64');
  },
  /** '' when it cannot be opened: another key, or damaged. */
  open(what: string, v: string): string {
    if (!v) return '';
    try {
      const b = Buffer.from(v, 'base64'),
        d = createDecipheriv('aes-256-gcm', key, b.subarray(0, 12)).setAAD(Buffer.from(what));
      d.setAuthTag(b.subarray(12, 28));
      return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8');
    } catch {
      return '';
    }
  },
});
export type Vault = ReturnType<typeof vault>;
