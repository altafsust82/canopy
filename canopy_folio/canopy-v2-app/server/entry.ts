/* Two more locks on an account: a code from an app on the phone after the password, and passkeys instead of a password. */
import { createHash, createPublicKey, randomBytes, verify } from 'node:crypto';
import type { IncomingMessage as Req } from 'node:http';
import { check, id, sha } from './auth.ts';
import { base32, stepOf } from './codes.ts';
import { s, ses, state } from './kept.ts';
import { lock, sign, signed, unlock } from './locker.ts';
import { secure } from './settings.ts';
import type { User } from './store.ts';
import { need, type Call } from './talk.ts';
import { lim, No, slow } from './web.ts';

type Steps = { user: string; secret: string; live: number; last: number; spare: string };

const of = (user: string) => s.get<Steps>('SELECT * FROM steps WHERE user=?', user);
export const stepsOn = (user: string): boolean => !!of(user)?.live;

const spares = () => Array.from({ length: 8 }, () => base32(randomBytes(5)).toLowerCase());
const tidy = (v: unknown) =>
  typeof v === 'string' ? v.slice(0, 40).toLowerCase().replace(/[\s-]/g, '') : '';
/** Uses up a code: one from the app works once, and so does a spare one. */
const spend = (x: Steps, given: unknown): boolean => {
  const code = tidy(given);
  if (/^\d{6}$/.test(code)) {
    const n = stepOf(Buffer.from(unlock(x.secret), 'base64'), code);
    return !!n && !!s.run('UPDATE steps SET last=? WHERE user=? AND last<?', n, x.user, n).changes;
  }
  const l: string[] = JSON.parse(x.spare);
  const h = sha(x.user + code);
  return (
    l.includes(h) &&
    !!s.run(
      'UPDATE steps SET spare=? WHERE user=? AND spare=?',
      JSON.stringify(l.filter((y) => y !== h)),
      x.user,
      x.spare,
    ).changes
  );
};
const WRONG = 'That code is not right. Codes change every half minute, so try the one you see now.';

const NAME = secure ? '__Host-canopy-known' : 'canopy-known';
const MONTH = 30;
const known = (q: Req, user: string): boolean => {
  const t = (q.headers.cookie || '')
    .split(/;\s*/)
    .find((c) => c.startsWith(NAME + '='))
    ?.slice(NAME.length + 1);
  return (
    !!t && !!s.get('SELECT 1 FROM trusted WHERE hash=? AND user=? AND expires>?', sha(t), user, Date.now())
  );
};
/** After the right password: signed in, or a ticket for the second step that works for five minutes. */
export const enter = (q: Req, u: User) => {
  if (stepsOn(u.id) && !known(q, u.id)) {
    const t = u.id + '.' + (Date.now() + 3e5).toString(36);
    return { step: t + '.' + sign('step', t) };
  }
  return [state(u), { 'set-cookie': ses.start(u.id) }] as [object, { 'set-cookie': string }];
};
/** What a person still needs to know before something about their locks changes. */
const sure = async (u: User, password: unknown) => {
  slow('pw' + u.id, 10, 15);
  if (
    u.pass &&
    !(typeof password === 'string' && password.length <= 200 && (await check(password, u.pass)))
  ) {
    throw new No(401, 'That password is not right.', 'password');
  }
};

/* ---- passkeys: the phone or computer signs a question of ours with a key that never leaves it ---- */
type Key = { id: string; user: string; key: Buffer; n: number; name: string; at: number };
const asked = new Map<string, number>();
const question = (): string => {
  const now = Date.now();
  for (const [k, t] of asked) if (t < now) asked.delete(k);
  if (asked.size > 5000) throw new No(503, 'Canopy is busy. Try again in a moment.');
  const c = randomBytes(32).toString('base64url');
  asked.set(c, now + 3e5);
  return c;
};
const bin = (v: unknown, most = 2000) =>
  Buffer.from(typeof v === 'string' && v.length <= most ? v : '', 'base64url');
const hash = (b: string | Buffer) => createHash('sha256').update(b).digest();
const NOPE = 'That passkey did not work here. Sign in with your password.';
/** Reads what the device sent, and checks that it answers our question, on our address, with the person's own unlock. */
const heard = (q: Req, b: any, type: string) => {
  const client = bin(b.client, 4000);
  const auth = bin(b.auth, 4000);
  let c: { type?: string; challenge?: string; origin?: string } = {};
  try {
    c = JSON.parse(client.toString());
  } catch {}
  const o = q.headers.origin || '';
  const fine =
    c.type === type &&
    c.origin === o &&
    typeof c.challenge === 'string' &&
    asked.delete(c.challenge) &&
    auth.length >= 37 &&
    auth.subarray(0, 32).equals(hash(new URL(o).hostname)) &&
    /* somebody was there, and unlocked it with a finger, a face or a code */
    (auth[32]! & 5) === 5;
  if (!fine) throw new No(401, NOPE);
  return { client, auth };
};
export const keysOf = (user: string) =>
  s.all<Pick<Key, 'id' | 'name' | 'at'>>('SELECT id,name,at FROM passkeys WHERE user=? ORDER BY at', user);

export const ENTRY: Record<string, Call> = {
  /* the second step */
  'POST /api/step'(q, b) {
    const [user = '', till = '', sig = ''] = String(b.ticket || '').split('.');
    if (!signed('step', user + '.' + till, sig) || !(parseInt(till, 36) > Date.now())) {
      throw new No(401, 'That took too long. Sign in again.', 'again');
    }
    slow('st' + user, 10, 15);
    const x = of(user);
    const u = s.get<User>('SELECT * FROM users WHERE id=?', user);
    if (!x?.live || !u) throw new No(401, 'Sign in again.', 'again');
    if (!spend(x, b.code)) throw new No(401, WRONG, 'code');
    lim.clear('st' + user);
    const l = [ses.start(user)];
    if (b.trust === true) {
      const t = id(32);
      s.run('INSERT INTO trusted VALUES(?,?,?)', sha(t), user, Date.now() + MONTH * 864e5);
      l.push(
        `${NAME}=${t}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${MONTH * 86400}${secure ? '; Secure' : ''}`,
      );
    }
    return [{ ...state(u), spare: JSON.parse(of(user)!.spare).length }, { 'set-cookie': l }];
  },
  async 'POST /api/steps/begin'(q, b, u) {
    need(u);
    await sure(u, b.password);
    if (stepsOn(u.id)) throw new No(400, 'This is on already.');
    const k = randomBytes(20);
    s.run(
      "INSERT INTO steps(user,secret) VALUES(?,?) ON CONFLICT(user) DO UPDATE SET secret=excluded.secret,live=0,last=0,spare='[]'",
      u.id,
      lock(k.toString('base64')),
    );
    const secret = base32(k);
    return {
      secret,
      url: `otpauth://totp/Canopy:${encodeURIComponent((u.email || 'me').slice(0, 30))}?secret=${secret}&issuer=Canopy`,
    };
  },
  'POST /api/steps/on'(q, b, u) {
    need(u);
    slow('st' + u.id, 10, 15);
    const x = of(u.id);
    if (!x || x.live) throw new No(400, 'Start again.');
    if (!spend(x, b.code)) throw new No(401, WRONG, 'code');
    return on(q, u);
  },
  /* new spare codes: the old ones stop working */
  'POST /api/steps/spare'(q, b, u) {
    need(u);
    slow('st' + u.id, 10, 15);
    const x = of(u.id);
    if (!x?.live) throw new No(400, 'This is not on.');
    if (!spend(x, b.code)) throw new No(401, WRONG, 'code');
    return on(q, u);
  },
  'POST /api/steps/off'(q, b, u) {
    need(u);
    slow('st' + u.id, 10, 15);
    const x = of(u.id);
    if (x?.live && !spend(x, b.code)) throw new No(401, WRONG, 'code');
    s.run('DELETE FROM steps WHERE user=?', u.id);
    s.run('DELETE FROM trusted WHERE user=?', u.id);
    return state(u);
  },
  'POST /api/passkey/ask'(q) {
    slow('pk', 3000, 10);
    return { challenge: question() };
  },
  async 'POST /api/passkey/add'(q, b, u) {
    need(u);
    await sure(u, b.password);
    const { auth } = heard(q, b, 'webauthn.create');
    const k = bin(b.key);
    const n = auth.length > 55 ? auth.readUInt16BE(53) : 0;
    const name = auth.subarray(55, 55 + n).toString('base64url');
    let kind = '';
    try {
      kind = createPublicKey({ key: k, format: 'der', type: 'spki' }).asymmetricKeyType || '';
    } catch {}
    if (!n || name !== b.id || !['ec', 'rsa', 'ed25519'].includes(kind)) {
      throw new No(400, 'This device made a key that Canopy cannot use.');
    }
    if (keysOf(u.id).length >= 10) throw new No(400, 'You have 10 passkeys. Remove one first.');
    s.run(
      'INSERT OR IGNORE INTO passkeys VALUES(?,?,?,?,?,?)',
      name,
      u.id,
      k,
      auth.readUInt32BE(33),
      /iPhone|iPad|Android|Mac|Windows/.exec(q.headers['user-agent'] || '')?.[0] || 'A device',
      Date.now(),
    );
    return state(u);
  },
  'POST /api/passkey/in'(q, b) {
    slow('pk', 3000, 10);
    const { client, auth } = heard(q, b, 'webauthn.get');
    const k = s.get<Key>('SELECT * FROM passkeys WHERE id=?', String(b.id || '').slice(0, 1400));
    const u = k && s.get<User>('SELECT * FROM users WHERE id=?', k.user);
    if (!k || !u) throw new No(401, 'Canopy does not know this passkey. Sign in with your password.');
    const key = createPublicKey({ key: Buffer.from(k.key), format: 'der', type: 'spki' });
    let good = false;
    try {
      good = verify(
        key.asymmetricKeyType === 'ed25519' ? null : 'sha256',
        Buffer.concat([auth, hash(client)]),
        key,
        bin(b.sig),
      );
    } catch {}
    const n = auth.readUInt32BE(33);
    /* a count that goes back means that somebody copied the key */
    if (!good || (n && n <= k.n)) throw new No(401, NOPE);
    s.run('UPDATE passkeys SET n=? WHERE id=?', n, k.id);
    return [state(u), { 'set-cookie': ses.start(u.id) }];
  },
  'POST /api/passkey/drop'(q, b, u) {
    need(u);
    s.run('DELETE FROM passkeys WHERE id=? AND user=?', String(b.id || '').slice(0, 1400), u.id);
    return state(u);
  },
};
/** Switches it on and gives eight new spare codes. They are shown once and kept only as marks. */
const on = (q: Req, u: User) => {
  const l = spares();
  s.run('UPDATE steps SET live=1,spare=? WHERE user=?', JSON.stringify(l.map((c) => sha(u.id + c))), u.id);
  s.run('DELETE FROM trusted WHERE user=?', u.id);
  ses.others(q, u.id);
  return { ...state(u), spares: l };
};
