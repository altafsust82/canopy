/* One person who writes from two addresses, how fast an owner answers, and a year in numbers. */
import assert from 'node:assert/strict';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { owner, start } from './home.ts';

const c = await start();
const DRAFT = {
  name: 'Vera Lind',
  job: 'Potter',
  about: 'person',
  town: 'Leeds',
  look: 'photo',
  msg: true,
  fast: true,
};
const db = () => new DatabaseSync(path.join(c.dir, 'canopy.db'));

test('messages from two addresses become one person only when the owner says so', async () => {
  const vera = c.browser();
  await owner(vera, DRAFT, 'veraone');
  const say = (name: string, reply: string, body: string) =>
    c.browser()('POST', '/api/message', { to: 'veraone', name, reply, body });
  await say('Ana Reis', 'ana@one.example', 'A jar for our hall');
  await say('Ana  Réis', '+44 7700 900123', 'It is me again');
  await say('Ana Reis', '07700 900123', 'And once more');
  await say('Tom Hill', 'tom@two.example', 'Something else');
  const l = (await vera('GET', '/api/messages')).o.messages as { id: string; body: string }[];
  const id = (t: string) => l.find((m) => m.body.includes(t))!.id;
  let o = (await vera('GET', '/api/person?m=' + id('hall'))).o;
  assert.deepEqual([o.list.length, o.ways.length, o.maybe.length], [1, 1, 1]);
  assert.equal(o.maybe[0].n, 2);
  await vera('POST', '/api/messages/sent', { id: id('hall') });
  o = (await vera('POST', '/api/person', { m: id('hall'), with: o.maybe[0].reply, yes: true })).o;
  assert.deepEqual([o.ways.length, o.maybe.length], [2, 0]);
  assert.deepEqual(o.list.map((x: { k: string }) => x.k).sort(), ['answered', 'wrote', 'wrote', 'wrote']);
  /* the same list from the other side */
  assert.equal((await vera('GET', '/api/person?m=' + id('again'))).o.list.length, 4);
  /* taking it back, then saying no: it does not ask again */
  o = (await vera('POST', '/api/person', { m: id('hall'), with: '07700900123', yes: null })).o;
  assert.equal(o.maybe.length, 1);
  o = (await vera('POST', '/api/person', { m: id('hall'), with: '07700900123', yes: false })).o;
  assert.equal(o.maybe.length, 0);
  /* nobody else can look */
  const tom = c.browser();
  await owner(tom, DRAFT, 'tomother');
  assert.equal((await tom('GET', '/api/person?m=' + id('hall'))).s, 404);
  assert.equal((await c.browser()('GET', '/api/person?m=' + id('hall'))).s, 401);
});

test('the answer speed is measured, and silent until it is true', async () => {
  const vera = c.browser();
  await owner(vera, DRAFT, 'verafast');
  for (let i = 0; i < 6; i++)
    await c.browser()('POST', '/api/message', {
      to: 'verafast',
      name: 'N' + i,
      reply: `n${i}@x.example`,
      body: 'Hello there',
    });
  const page = async () => String((await c.browser()('GET', '/verafast')).o);
  assert.ok(!/Usually answers/.test(await page()));
  const x = db();
  const p = (x.prepare("SELECT id FROM pages WHERE slug='verafast'").get() as { id: string }).id;
  const at = Date.now() - 5 * 864e5;
  x.prepare('UPDATE messages SET at=?,first=?,sent=? WHERE page=?').run(at, at + 5e6, at + 5e6, p);
  assert.match(await page(), /Usually answers within 2 hours/);
  assert.equal((await c.browser()('GET', '/verafast.json')).o.usually_answers_within, '2 hours');
  /* two of six without an answer: nothing is promised any more */
  x.prepare('UPDATE messages SET first=0,sent=0 WHERE page=? AND name IN(?,?)').run(p, 'N1', 'N2');
  x.close();
  assert.ok(!/Usually answers/.test(await page()));
});

test('a year holds only what was counted here', async () => {
  const vera = c.browser();
  await owner(vera, DRAFT, 'verayear');
  const x = db();
  const p = (x.prepare("SELECT id FROM pages WHERE slug='verayear'").get() as { id: string }).id;
  const y = new Date().getUTCFullYear();
  const put = x.prepare('INSERT INTO hits(page,day,kind,label,n) VALUES(?,?,?,?,?)');
  put.run(p, `${y}-01-03`, 'view', '', 40);
  put.run(p, `${y}-01-04`, 'tap', 'Instagram', 9);
  put.run(p, `${y - 1}-11-04`, 'view', '', 7);
  x.close();
  let o = (await vera('GET', '/api/year')).o;
  assert.deepEqual(
    [o.views, o.taps, o.top, o.best, o.months[0], o.first],
    [40, 9, 'Instagram', 1, 40, String(y - 1)],
  );
  o = (await vera('GET', '/api/year?y=' + (y - 1))).o;
  assert.deepEqual([o.views, o.best], [7, 11]);
  assert.equal((await vera('GET', '/api/year?y=999999')).o.year, y);
});
