/* Codes that change every 30 seconds (RFC 6238), as every authenticator app makes them. */
import { createHmac } from 'node:crypto';

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export const base32 = (b: Buffer): string => {
  let bits = '';
  for (const x of b) bits += x.toString(2).padStart(8, '0');
  return (bits.match(/.{1,5}/g) || []).map((x) => ABC[parseInt(x.padEnd(5, '0'), 2)]).join('');
};
export const codeAt = (secret: Buffer, step: number): string => {
  const b = Buffer.alloc(8);
  b.writeBigUInt64BE(BigInt(step));
  const h = createHmac('sha1', secret).update(b).digest();
  const o = h[19]! & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1e6).padStart(6, '0');
};
/** Which half minute this code belongs to: now, or one before or after for a clock that runs a little off. 0: none. */
export const stepOf = (secret: Buffer, code: string, now = Date.now()): number => {
  const n = Math.floor(now / 3e4);
  return [n, n - 1, n + 1].find((x) => codeAt(secret, x) === code) || 0;
};
