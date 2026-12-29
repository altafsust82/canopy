/* Which parts of a page people look at, and parts kept to use again. */
import assert from 'node:assert/strict';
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
  extra: [
    {
      k: 'price',
      l: [
        { t: 'Mug', v: '£20' },
        { t: 'Bowl', v: '£35' },
      ],
      lock: true,
    },
    { k: 'ask', l: [{ t: 'Do you post?', d: 'Yes, everywhere.' }] },
  ],
  pin: 'lemon 42',
};

test('what people look at is counted, and only for parts that are there', async () => {
  const vera = c.browser();
  await owner(vera, DRAFT, 'verabits');
  const hit = (o: object) => c.browser()('POST', '/api/hit', { name: 'verabits', ...o });
  for (let n = 0; n < 6; n++) {
    await hit({ kind: 'read', parts: n < 3 ? ['in', 'price', 'price', 'nothing', 7] : ['in'] });
  }
  await hit({ kind: 'read', parts: 'price' });
  await hit({ kind: 'tap', label: 'Message', part: 'msg' });
  const o = (await vera('GET', '/api/stats?days=7')).o;
  assert.equal(o.read.n, 6);
  assert.deepEqual(
    o.read.l.find((x: { k: string }) => x.k === 'price'),
    { k: 'price', seen: 3, taps: 0 },
  );
  assert.ok(!o.read.l.some((x: { k: string }) => x.k === 'nothing' || x.k === '7'));
  /* the editor hears of it once five people came */
  assert.equal((await vera('GET', '/api/me')).o.page.read.n, 6);
  /* the owner does not count */
  await vera('POST', '/api/hit', { name: 'verabits', kind: 'read', parts: ['in'] });
  assert.equal((await vera('GET', '/api/stats?days=7')).o.read.n, 6);
});

test('a part is kept without its code, used again, and belongs to one person', async () => {
  const vera = c.browser();
  await owner(vera, { ...DRAFT, name: 'Vera Two' }, 'verakeep');
  assert.equal((await vera('POST', '/api/bits', { k: 'price', name: ' ' })).s, 400);
  assert.equal((await vera('POST', '/api/bits', { k: 'video', name: 'Films' })).s, 400);
  const l = (await vera('POST', '/api/bits', { k: 'price', name: 'Summer prices' })).o.list;
  assert.deepEqual([l.length, l[0].name, l[0].k, l[0].n], [1, 'Summer prices', 'price', 2]);
  const b = (await vera('POST', '/api/bits/use', { id: l[0].id })).o.block;
  assert.deepEqual([b.k, b.l.length, b.lock], ['price', 2, undefined]);
  const tom = c.browser();
  await owner(tom, { ...DRAFT, name: 'Tom Hill' }, 'tomkeep');
  assert.equal((await tom('POST', '/api/bits/use', { id: l[0].id })).s, 404);
  await tom('POST', '/api/bits/drop', { id: l[0].id });
  assert.equal((await vera('GET', '/api/bits')).o.list.length, 1);
  assert.equal((await vera('POST', '/api/bits/drop', { id: l[0].id })).o.list.length, 0);
  assert.equal((await c.browser()('GET', '/api/bits')).s, 401);
});
