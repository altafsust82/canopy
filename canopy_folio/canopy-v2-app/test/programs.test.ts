/* Programmes about money: nothing shows until they are switched on, and the count of what is owed is right. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { owner, start } from './home.ts';

const D = { name: 'Nora Finch', job: 'Potter', about: 'person', look: 'photo', msg: true, list: true };
const MONTH = 30.44 * 864e5;
const form = { 'content-type': 'application/x-www-form-urlencoded' };

test('switched off: no page, no link, no cookie', async () => {
  const c = await start();
  const any = c.browser();
  for (const p of ['/programs', '/looks', '/partners']) assert.equal((await any('GET', p)).s, 404, p);
  assert.equal((await any('GET', '/?by=abcdef1234')).h.get('set-cookie'), null);
});

test('switched on: who brought whom, what is owed, looks and free Pro', async () => {
  const c = await start({ CANOPY_PROGRAMS: 'all' });
  const [ann, ben, cy] = [c.browser(), c.browser(), c.browser()];
  await owner(ann, { ...D, name: 'Ann Lee' }, 'ann');
  const send = (b: typeof ann, o: Record<string, string>) =>
    b('POST', '/programs', new Uint8Array(Buffer.from(new URLSearchParams(o).toString())), form);
  let h = (await ann('GET', '/programs')).o as string;
  const code = /\?by=([a-z0-9]+)/.exec(h)![1]!;
  assert.equal((await ann('GET', '/programs')).o.includes(code), true, 'the link stays the same');

  /* ben comes through her link and publishes: counted once. Her own link does nothing for herself. */
  const cook = (await ben('GET', '/?by=' + code)).h.get('set-cookie')!;
  assert.match(cook, /canopy-by=.*HttpOnly/);
  const up = await ben('POST', '/api/signup', { email: 'ben@a.example', password: 'three random words' });
  const cookie = up.h.getSetCookie()[0]!.split(';')[0] + '; canopy-by=' + code;
  const r = await ben('PUT', '/api/draft', { draft: { ...D, name: 'Ben' } });
  await ben('POST', '/api/publish', { rev: r.o.page.rev, handle: 'ben' }, { cookie });

  const db = new DatabaseSync(
    path.join(
      c.dir,
      fs.readdirSync(c.dir).find((f) => /\.db$/.test(f))!,
    ),
  );
  const uid = (slug: string) =>
    (db.prepare('SELECT user FROM pages WHERE slug=?').get(slug) as { user: string }).user;
  assert.equal((db.prepare('SELECT count(*) n FROM brought').get() as { n: number }).n, 1);

  /* the counting itself */
  process.env.CANOPY_DATA = c.dir;
  process.env.CANOPY_PROGRAMS = 'all';
  const P = await import('../server/programs.ts');
  const t = (db.prepare('SELECT at FROM brought').get() as { at: number }).at;
  assert.equal(P.paid(uid('ben'), 1500, 'USD', t + MONTH), 300);
  assert.equal(P.paid(uid('ben'), 1500, 'USD', t + 23.9 * MONTH), 300);
  assert.equal(P.paid(uid('ben'), 1500, 'USD', t + 24.1 * MONTH), 0, 'after 24 months it ends');
  assert.equal(P.paid(uid('ann'), 1500, 'USD'), 0, 'nobody brought her');
  assert.equal(P.paid(uid('ben'), -5, 'USD', t), 0);
  assert.match((await ann('GET', '/programs')).o, /\$6\.00/);

  /* a look with a price goes on the list only after somebody looked at it */
  await send(ann, { kind: 'look', name: 'Quiet <b>clay</b>', price: '12' });
  await send(ann, { kind: 'look', name: 'Free clay', price: '0' });
  assert.doesNotMatch((await ben('GET', '/looks')).o, /clay/);
  const tool = (...a: string[]) =>
    execFileSync(
      process.execPath,
      [path.join(path.dirname(fileURLToPath(import.meta.url)), '../tools/programs.mjs'), ...a],
      {
        env: { ...process.env, CANOPY_DATA: c.dir },
      },
    ).toString();
  assert.match(tool(), /look {2}ann/);
  tool('yes', '1');
  tool('yes', '1');
  h = (await ben('GET', '/looks')).o;
  assert.match(h, /Free clay/);
  assert.doesNotMatch(h, /<b>clay/);
  const ids = db.prepare('SELECT id,cents FROM looks ORDER BY cents').all() as {
    id: string;
    cents: number;
  }[];
  assert.equal(
    (await send(ben, { kind: 'wear', look: ids[1]!.id })).h.get('location')?.endsWith('/looks'),
    true,
    'not free, so not given',
  );
  await send(ben, { kind: 'wear', look: ids[0]!.id });
  assert.equal((await ben('GET', '/api/me')).o.page.draft.name, 'Ben', 'only the design changes');
  assert.equal(P.sold(ids[1]!.id, uid('ben'), 1200, 'USD'), 1200, 'all of it');
  assert.equal(P.sold(ids[1]!.id, uid('ann'), 1200, 'USD'), 0, 'not from herself');

  /* free Pro for a year, asked in words and answered by a person */
  await owner(cy, { ...D, name: 'Cy' }, 'cyn');
  assert.equal((await cy('GET', '/api/me')).o.user.pro, false);
  await send(cy, { kind: 'students', note: 'York University, example.edu/cy' });
  assert.match((await cy('GET', '/programs')).o, /We read it/);
  tool('yes', '1');
  assert.equal((await cy('GET', '/api/me')).o.user.pro, true);
  db.prepare('UPDATE progs SET until=1').run();
  assert.equal((await cy('GET', '/api/me')).o.user.pro, false);

  /* partners */
  await send(ann, { kind: 'partners', note: 'Lee Studio, lee.example, nine clients' });
  assert.doesNotMatch((await cy('GET', '/partners')).o, /Ann Lee/);
  tool('yes', '1');
  assert.match((await cy('GET', '/partners')).o, /Ann Lee/);
  assert.match(tool('owed'), /ann {2}18\.00 USD/);
  assert.match(tool('out', 'ann'), /lines marked/);
  assert.match(tool('owed'), /Nothing is owed/);

  /* prices by country, and nobody else can post the form */
  assert.equal(P.priceIn('CA'), 15);
  assert.equal(P.priceIn('IN'), 5);
  assert.equal(P.priceIn('BR'), 8);
  assert.equal(
    (
      await ann('POST', '/programs', new Uint8Array(Buffer.from('kind=look')), {
        ...form,
        origin: 'https://evil.example',
      })
    ).s,
    403,
  );
  db.close();
  (await import('../server/kept.ts')).s.db.close();
});
