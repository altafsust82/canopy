/* A card with somebody's name, work and code for the wallet of their phone. Apple wants a signed file, Google a signed
   link. Each needs an account of the owner of this Canopy; without it the button does not appear. */
import crypto, { X509Certificate } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { zip } from './export.ts';
import { root } from './settings.ts';

export type Card = { id: string; name: string; work: string; town: string; url: string };
type Env = Record<string, string | undefined>;

/* ---- the signature Apple wants (CMS, detached), written by hand: a few boxes inside each other ---- */
const box = (tag: number, ...l: Uint8Array[]): Buffer => {
  const b = Buffer.concat(l);
  const n = b.length;
  const size =
    n < 128
      ? [n]
      : n < 256
        ? [0x81, n]
        : n < 65536
          ? [0x82, n >> 8, n & 255]
          : [0x83, n >> 16, (n >> 8) & 255, n & 255];
  return Buffer.concat([Buffer.from([tag, ...size]), b]);
};
const oid = (s: string): Buffer => {
  const [a, b, ...l] = s.split('.').map(Number) as [number, number, ...number[]];
  const o = [a * 40 + b];
  for (let n of l) {
    const x = [n & 127];
    while ((n = Math.floor(n / 128))) x.unshift((n & 127) | 128);
    o.push(...x);
  }
  return box(6, Buffer.from(o));
};
const SHA256 = box(0x30, oid('2.16.840.1.101.3.4.2.1'), box(5));
const DATA = oid('1.2.840.113549.1.7.1');
/** The first box in `b` at `p`: what it is, where it starts inside, and where it ends. */
const peek = (b: Buffer, p: number) => {
  let n = b[p + 1]!;
  let at = p + 2;
  if (n > 127) {
    const k = n & 127;
    n = b.readUIntBE(at, k);
    at += k;
  }
  return { tag: b[p]!, at, end: at + n };
};
/** Who gave out a certificate, and its number: this is how a signature names it. */
const namesOf = (cert: Buffer): Buffer[] => {
  let p = peek(cert, peek(cert, 0).at).at;
  if (cert[p] === 0xa0) p = peek(cert, p).end;
  const number = cert.subarray(p, (p = peek(cert, p).end));
  p = peek(cert, p).end;
  return [cert.subarray(p, peek(cert, p).end), number];
};
export const sign = (
  file: Buffer,
  cert: Buffer,
  more: Buffer,
  key: crypto.KeyObject,
  now = new Date(),
): Buffer => {
  const time = now.toISOString().replace(/[-:T]/g, '').slice(2, 14) + 'Z';
  const said = [
    box(0x30, oid('1.2.840.113549.1.9.3'), box(0x31, DATA)),
    box(0x30, oid('1.2.840.113549.1.9.5'), box(0x31, box(0x17, Buffer.from(time)))),
    box(
      0x30,
      oid('1.2.840.113549.1.9.4'),
      box(0x31, box(4, crypto.createHash('sha256').update(file).digest())),
    ),
  ].sort(Buffer.compare);
  const who = box(
    0x30,
    box(2, Buffer.from([1])),
    box(0x30, ...namesOf(cert)),
    SHA256,
    box(0xa0, ...said),
    box(0x30, oid('1.2.840.113549.1.1.1'), box(5)),
    box(4, crypto.sign('sha256', box(0x31, ...said), key)),
  );
  return box(
    0x30,
    oid('1.2.840.113549.1.7.2'),
    box(
      0xa0,
      box(
        0x30,
        box(2, Buffer.from([1])),
        box(0x31, SHA256),
        box(0x30, DATA),
        box(0xa0, cert, more),
        box(0x31, who),
      ),
    ),
  );
};

/** `store`: the folder with the certificate and key files, next to settings.env. */
export const wallet = (env: Env, store: string, log: (...a: unknown[]) => void) => {
  const read = (f: string): Buffer => fs.readFileSync(path.join(store, path.basename(f)));
  const all = (...k: string[]) => k.every((x) => env[x]);
  let apple: ((c: Card) => Buffer) | null = null;
  let google: ((c: Card) => string) | null = null;
  try {
    if (all('APPLE_PASS_ID', 'APPLE_TEAM_ID', 'APPLE_PASS_CERT', 'APPLE_PASS_KEY', 'APPLE_WWDR')) {
      const cert = new X509Certificate(read(env.APPLE_PASS_CERT!));
      const more = new X509Certificate(read(env.APPLE_WWDR!));
      const key = crypto.createPrivateKey({
        key: read(env.APPLE_PASS_KEY!),
        passphrase: env.APPLE_PASS_WORD,
      });
      if (!cert.checkPrivateKey(key)) throw Error('the key does not belong to the certificate');
      if (Date.parse(cert.validTo) < Date.now()) throw Error('the certificate ran out on ' + cert.validTo);
      const pics = ['icon.png', 'icon@2x.png', 'icon@3x.png', 'logo.png', 'logo@2x.png'].map(
        (n): [string, Buffer] => [n, fs.readFileSync(path.join(root, 'data/wallet', n))],
      );
      apple = (c) => {
        const field = (key: string, label: string, value: string) => ({ key, label, value });
        const files: [string, Buffer][] = [
          [
            'pass.json',
            Buffer.from(
              JSON.stringify({
                formatVersion: 1,
                passTypeIdentifier: env.APPLE_PASS_ID,
                teamIdentifier: env.APPLE_TEAM_ID,
                serialNumber: c.id,
                organizationName: 'Canopy',
                description: 'The Canopy card of ' + c.name,
                logoText: 'Canopy',
                foregroundColor: 'rgb(255,255,255)',
                labelColor: 'rgb(255,205,220)',
                backgroundColor: 'rgb(122,14,60)',
                generic: {
                  primaryFields: [field('name', '', c.name)],
                  secondaryFields: c.work ? [field('work', 'Work', c.work)] : [],
                  auxiliaryFields: c.town ? [field('town', 'Where', c.town)] : [],
                  backFields: [field('page', 'My page', c.url)],
                },
                barcodes: [
                  {
                    format: 'PKBarcodeFormatQR',
                    message: c.url,
                    messageEncoding: 'iso-8859-1',
                    altText: c.url.replace(/^https?:\/\//, ''),
                  },
                ],
              }),
            ),
          ],
          ...pics,
        ];
        const list = Buffer.from(
          JSON.stringify(
            Object.fromEntries(files.map(([n, b]) => [n, crypto.createHash('sha1').update(b).digest('hex')])),
          ),
        );
        return zip([...files, ['manifest.json', list], ['signature', sign(list, cert.raw, more.raw, key)]]);
      };
    }
  } catch (e) {
    log('cards for Apple Wallet are off:', (e as Error).message);
  }
  try {
    if (all('GOOGLE_WALLET_ISSUER', 'GOOGLE_WALLET_KEY')) {
      const k = JSON.parse(read(env.GOOGLE_WALLET_KEY!).toString('utf8'));
      const key = crypto.createPrivateKey(k.private_key);
      const to = env.GOOGLE_WALLET_ISSUER!;
      const say = (value: string) => ({ defaultValue: { language: 'en', value } });
      const part = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
      google = (c) => {
        const o = {
          iss: k.client_email,
          aud: 'google',
          typ: 'savetowallet',
          iat: Math.floor(Date.now() / 1000),
          origins: [],
          payload: {
            genericClasses: [{ id: to + '.canopy' }],
            genericObjects: [
              {
                id: `${to}.${c.id}`,
                classId: to + '.canopy',
                state: 'ACTIVE',
                cardTitle: say('Canopy'),
                header: say(c.name),
                ...(c.work ? { subheader: say(c.work) } : {}),
                hexBackgroundColor: '#7a0e3c',
                barcode: { type: 'QR_CODE', value: c.url, alternateText: c.url.replace(/^https?:\/\//, '') },
                ...(c.town ? { textModulesData: [{ id: 'town', header: 'Where', body: c.town }] } : {}),
                linksModuleData: { uris: [{ id: 'page', uri: c.url, description: 'My page' }] },
              },
            ],
          },
        };
        const t = `${part({ alg: 'RS256', typ: 'JWT', kid: k.private_key_id })}.${part(o)}`;
        return `https://pay.google.com/gp/v/save/${t}.${crypto.sign('sha256', Buffer.from(t), key).toString('base64url')}`;
      };
    }
  } catch (e) {
    log('cards for Google Wallet are off:', (e as Error).message);
  }
  return { apple, google, list: [...(apple ? ['apple'] : []), ...(google ? ['google'] : [])] };
};
