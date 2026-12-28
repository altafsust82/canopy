/* Locks on an account, safety copies, names, short links, pages for adults and the easier page: on a real server with empty storage. */
import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { base32, codeAt, stepOf } from '../server/codes.ts';
import { owner, start } from './home.ts';

const draft = (o: object = {}) => ({
  job: 'Barber',
  name: 'Tom Reed',
  town: 'Leeds',
  list: true,
  services: ['Cut'],
  ...o,
});
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const from32 = (t: string): Buffer => {
  const bits = [...t]
    .map((c) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c).toString(2).padStart(5, '0'))
    .join('');
  return Buffer.from(bits.match(/.{8}/g)!.map((x) => parseInt(x, 2)));
};

test('signing in: a code after the password, spare codes, and a browser that is trusted', async () => {
  {
    /* the examples in RFC 6238 */
    const k = Buffer.from('12345678901234567890');
    assert.equal(codeAt(k, Math.floor(59 / 30)), '287082');
    assert.equal(codeAt(k, Math.floor(1111111109 / 30)), '081804');
    assert.equal(stepOf(k, '081804', 1111111109e3), 37037036);
    assert.equal(stepOf(k, '081804', 1111111109e3 + 7e4), 0);
    assert.equal(base32(Buffer.from('foobar')), 'MZXW6YTBOI');

    const { browser } = await start({ CANOPY_LIMIT: '3' });
    const me = browser();
    await owner(me, draft(), 'tomreed');
    let r = await me('POST', '/api/steps/begin', { password: 'wrong one here' });
    assert.equal(r.s, 401);
    r = await me('POST', '/api/steps/begin', { password: 'three random words' });
    assert.match(r.o.url, /^otpauth:\/\/totp\/Canopy:/);
    const key = from32(r.o.secret);
    const now = () => Math.floor(Date.now() / 3e4);
    assert.equal((await me('POST', '/api/steps/on', { code: '000000' })).s, 401);
    let n = now();
    r = await me('POST', '/api/steps/on', { code: codeAt(key, n - 1) });
    assert.equal(r.o.spares.length, 8);
    assert.equal(r.o.user.steps, true);
    const spare: string[] = r.o.spares;

    const other = browser();
    const pass = { email: 'tomreed@a.example', password: 'three random words' };
    r = await other('POST', '/api/signin', pass);
    assert.ok(r.o.step && !r.o.user);
    assert.equal((await other('GET', '/api/me')).o.user, null);
    const ticket = r.o.step;
    assert.equal((await other('POST', '/api/step', { ticket: ticket.replace(/.$/, 'x'), code: '1' })).s, 401);
    /* the code that switched it on does not work a second time */
    assert.equal((await other('POST', '/api/step', { ticket, code: codeAt(key, n - 1) })).s, 401);
    n = now();
    r = await other('POST', '/api/step', { ticket, code: codeAt(key, n), trust: true });
    assert.equal(r.s, 200, JSON.stringify(r.o));
    assert.equal(r.h.getSetCookie().length, 2);
    /* trusted: next time the password is enough. Somebody else still needs a code, and a spare one works once. */
    r = await other('POST', '/api/signin', pass);
    assert.ok(r.o.user);
    const third = browser();
    const t3 = (await third('POST', '/api/signin', pass)).o.step;
    r = await third('POST', '/api/step', { ticket: t3, code: spare[0]!.toUpperCase() });
    assert.equal(r.o.spare, 7);
    assert.equal((await browser()('POST', '/api/step', { ticket: t3, code: spare[0] })).s, 401);
    r = await third('POST', '/api/steps/off', { code: spare[1] });
    assert.equal(r.o.user.steps, false);
    assert.ok((await browser()('POST', '/api/signin', pass)).o.user);
  }
});

test('passkeys: only the right key, on the right address, for a question we asked', async () => {
  const { base, browser } = await start();
  const me = browser();
  await owner(me, draft(), 'tomreed');
  const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const b64 = (b: Buffer) => b.toString('base64url');
  const id = Buffer.from('a-key-of-tom-0001');
  const auth = (n: number, flags = 5, host = 'localhost') => {
    const c = Buffer.alloc(4);
    c.writeUInt32BE(n);
    return Buffer.concat([createHash('sha256').update(host).digest(), Buffer.from([flags]), c]);
  };
  const client = (type: string, challenge: string, origin = base) =>
    Buffer.from(JSON.stringify({ type, challenge, origin }));
  const ask = async () => (await me('POST', '/api/passkey/ask', {})).o.challenge as string;
  const len = Buffer.alloc(2);
  len.writeUInt16BE(id.length);
  let q = await ask();
  const add = {
    id: b64(id),
    key: b64(publicKey.export({ format: 'der', type: 'spki' })),
    client: b64(client('webauthn.create', q)),
    auth: b64(Buffer.concat([auth(0, 0x45), Buffer.alloc(16), len, id])),
  };
  assert.equal((await me('POST', '/api/passkey/add', add)).s, 401);
  add.client = b64(client('webauthn.create', await ask()));
  let r = await me('POST', '/api/passkey/add', { ...add, password: 'three random words' });
  assert.equal(r.o.user?.keys.length, 1, JSON.stringify(r.o));

  const who = browser();
  const go = async (
    o: { n?: number; flags?: number; origin?: string; host?: string; q?: string; bad?: boolean } = {},
  ) => {
    q = o.q || (await ask());
    const c = client('webauthn.get', q, o.origin);
    const a = auth(o.n ?? 1, o.flags, o.host);
    const sig = sign(
      'sha256',
      Buffer.concat([
        a,
        createHash('sha256')
          .update(o.bad ? 'x' : c)
          .digest(),
      ]),
      privateKey,
    );
    return who('POST', '/api/passkey/in', { id: b64(id), client: b64(c), auth: b64(a), sig: b64(sig) });
  };
  assert.equal((await go({ bad: true })).s, 401);
  assert.equal((await go({ origin: 'https://evil.example' })).s, 401);
  assert.equal((await go({ host: 'evil.example' })).s, 401);
  assert.equal((await go({ flags: 1 })).s, 401);
  assert.equal((await go({ q: 'a'.repeat(43) })).s, 401);
  r = await go({ n: 4 });
  assert.equal(r.o.user?.email, 'tomreed@a.example', JSON.stringify(r.o));
  assert.equal((await go({ n: 5, q })).s, 401);
  assert.equal((await go({ n: 3 })).s, 401);
  r = await me('POST', '/api/passkey/drop', { id: b64(id) });
  assert.equal(r.o.user.keys.length, 0);
  assert.equal((await go({ n: 9 })).s, 401);
});

test('safety copies are locked, go to a second folder, and open with the key', async () => {
  const two = fs.mkdtempSync(path.join(root, '..', 'tmp-copies-'));
  try {
    const { dir } = await start({ CANOPY_COPIES: two });
    const day = new Date().toISOString().slice(0, 10);
    const f = path.join(two, `canopy-${day}.locked`);
    for (let i = 0; i < 80 && !fs.existsSync(f); i++) await new Promise((ok) => setTimeout(ok, 100));
    assert.ok(!fs.readFileSync(f).includes('SQLite format'));
    assert.ok(!fs.readdirSync(path.join(dir, 'backups')).some((x) => x.endsWith('.part')));
    const run = (from: string, to: string) =>
      spawnSync(process.execPath, [path.join(root, 'tools/restore.mjs'), from, to], {
        env: { ...process.env, CANOPY_DATA: dir },
        encoding: 'utf8',
      });
    const to = path.join(two, 'open.db');
    const r = run(f, to);
    assert.equal(r.status, 0, r.stderr);
    const db = new DatabaseSync(to);
    assert.equal(db.prepare('PRAGMA quick_check').get()!.quick_check, 'ok');
    db.close();
    const b = fs.readFileSync(f);
    b[200]! ^= 1;
    fs.writeFileSync(f, b);
    assert.notEqual(run(f, path.join(two, 'no.db')).status, 0);
    assert.ok(!fs.existsSync(path.join(two, 'no.db')));
  } finally {
    fs.rmSync(two, { recursive: true, force: true, maxRetries: 5 });
  }
});

test('names of companies, names that were left, short links, adults only, the easier page, status', async () => {
  const { browser, dir, base } = await start();
  const me = browser();
  const o = await owner(me, draft({ extra: [{ k: 'price', l: [{ t: 'Cut', p: '£18' }] }] }), 'tomreed');
  let r = await me('POST', '/api/publish', { rev: o.page.rev, handle: 'coca-cola' });
  assert.equal(r.s, 403, JSON.stringify(r.o));
  assert.match(r.o.error, /coca-cola\.com/);

  /* short links */
  assert.equal((await me('POST', '/api/shorts', { code: 'book', url: 'a.example' })).s, 400);
  assert.equal((await me('POST', '/api/shorts', { code: 'sale', url: 'javascript:alert(1)//a.b' })).s, 400);
  r = await me('POST', '/api/shorts', { code: 'Summer Sale', url: 'shop.example/sale?x=1' });
  assert.deepEqual(r.o.shorts, [{ code: 'summer-sale', url: 'https://shop.example/sale?x=1', n: 0 }]);
  const her = browser();
  r = await her('GET', '/tomreed/Summer-Sale');
  assert.equal(r.h.get('location'), 'https://shop.example/sale?x=1');
  assert.equal((await me('GET', '/api/shorts')).o.shorts[0].n, 1);
  assert.equal((await her('GET', '/tomreed/nothing')).s, 404);
  assert.equal((await me('POST', '/api/shorts/drop', { code: 'summer-sale' })).o.shorts.length, 0);

  /* the easier page, kept until they go back */
  r = await her('GET', '/tomreed?easy=1');
  assert.match(r.h.get('set-cookie')!, /canopy-easy=1/);
  r = await her('GET', '/tomreed', undefined, { cookie: 'canopy-easy=1' });
  assert.match(r.o, /class="ezy"/);
  assert.match(r.o, /£18/);
  assert.match((await her('GET', '/tomreed/icon.svg')).o, />T<\/text>/);

  /* adults only: asked first, not in the directory, no pictures for other apps */
  const p = (await me('GET', '/api/me')).o.page;
  r = await me('PUT', '/api/draft', { rev: p.rev, draft: { ...p.draft, adult: true } });
  r = await me('POST', '/api/publish', { rev: r.o.page.rev });
  assert.equal(r.o.page.changed, false);
  const fresh = browser();
  r = await fresh('GET', '/tomreed');
  assert.match(r.o, /Are you 18 or older/);
  assert.ok(!r.o.includes('£18'));
  r = await fresh('GET', '/tomreed', undefined, { cookie: 'canopy-18=1' });
  assert.match(r.o, /£18/);
  assert.equal((await fresh('GET', '/directory.json?q=barber')).o.results.length, 0);
  assert.equal((await fresh('GET', '/tomreed.json')).o.adults_only, true);

  /* status */
  r = await fresh('GET', '/status.json');
  assert.equal(r.o.working && r.o.parts.saving, true);
  /* nobody wrote down at what hour the first day began, so it is not counted */
  assert.deepEqual(r.o.days, []);
  assert.match((await fresh('GET', '/status')).o, /Counting began today/);
  const past = new DatabaseSync(path.join(dir, 'canopy.db'));
  for (const [ago, n] of [
    [2, 5],
    [1, 720],
  ] as const)
    past
      .prepare('INSERT INTO beats VALUES(?,?)')
      .run(new Date(Date.now() - ago * 864e5).toISOString().slice(0, 10), n);
  past.close();
  r = await fresh('GET', '/status.json');
  assert.equal(r.o.days.length, 2);
  assert.equal(r.o.days[0].up, 50);
  assert.match((await fresh('GET', '/names')).o, /has not signed in for a year/);
  assert.match((await fresh('GET', '/status')).o, /Canopy is working/);

  /* a name whose owner has been away for a year goes to the next person, but not while the page is online */
  const ann = browser();
  const a = await owner(ann, draft({ name: 'Ann' }), 'annbarber');
  const db = new DatabaseSync(path.join(dir, 'canopy.db'));
  db.exec("UPDATE users SET seen=1 WHERE email='tomreed@a.example'");
  r = await ann('POST', '/api/publish', { rev: a.page.rev, handle: 'tomreed' });
  assert.equal(r.s, 409);
  db.exec("UPDATE pages SET live=NULL WHERE slug='tomreed'");
  db.close();
  r = await ann('POST', '/api/publish', { rev: a.page.rev, handle: 'tomreed' });
  assert.equal(r.o.page?.slug, 'tomreed', JSON.stringify(r.o));
  assert.equal((await me('GET', '/api/me')).o.page.slug, null);
  assert.ok(base);
});
