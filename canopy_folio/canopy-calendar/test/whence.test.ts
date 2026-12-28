/* Which post, advert or website led to a booking. */
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { ana, make, type Loose } from './help.ts';

test('a booking remembers what led to it, and only what is safe to keep', async () => {
  const x = await ana([{}]),
    k = x.ids[0]!;
  const book = async (h: number, more: object) => {
    const r = await x.book(k, x.at(h), { reply: `p${h}@v.example`, ...more });
    assert.equal(r.status, 200, JSON.stringify(r.json));
  };
  await book(9, { camp: 'instagram / spring', via: 'l.instagram.com' });
  await book(10, { via: 'WWW.Blog.example' });
  await book(11, { via: 'javascript:alert(1)', camp: '<b>=cmd</b>' });
  await book(12, { via: 5, camp: { a: 1 } });
  await book(13, {});
  const l = (await x.own('GET', 'desk')).json.next as Loose[];
  const of = (h: number) => l.find((b) => b.start === x.at(h));
  assert.deepEqual([of(9).camp, of(9).via], ['instagram / spring', 'instagram.com']);
  assert.equal(of(10).via, 'blog.example');
  assert.deepEqual([of(11).camp, of(11).via], ['bcmd/b', '']);
  assert.deepEqual([of(12).camp, of(12).via, of(13).camp, of(13).via], ['', '', '', '']);

  /* the money of a visit belongs to what led to it */
  x.db.exec('UPDATE cal_bookings SET start=start-864e6,end=end-864e6');
  assert.equal((await x.own('POST', 'paid', { id: of(9).id, sum: 40 })).status, 200);
  const s = x.cal.sources('o1', 0).map((y) => ({ ...y }));
  assert.deepEqual(
    s.find((y) => y.t === 'instagram / spring'),
    { t: 'instagram / spring', n: 1, sum: 40 },
  );
  assert.equal(s.find((y) => !y.t)?.n, 2, 'unknown ones are counted as unknown');
  const n = (await x.own('GET', 'numbers?days=30')).json;
  assert.deepEqual(n.from.map((y: [string, number]) => y[0]).sort(), [
    'bcmd/b',
    'blog.example',
    'instagram / spring',
  ]);
  const sheet = (await x.own('GET', 'sheet')).json.text as string;
  assert.match(sheet, /Came from,Post or advert/);
  assert.match(sheet, /instagram\.com,instagram \/ spring/);
  assert.equal(x.cal.list('o1')[0]!.camp, 'instagram / spring');
});

test('nothing is kept for somebody who asks not to be followed', async () => {
  const x = await ana([{}]);
  const r = await x.call('POST', 'book', {
    quiet: true,
    body: {
      ...{ who: 'ana', type: x.ids[0], start: x.at(9), name: 'Vera', reply: 'v@v.example' },
      ...{ camp: 'spring', via: 'blog.example' },
    },
  });
  assert.equal(r.status, 200);
  assert.deepEqual(
    x.cal.sources('o1', 0).map((y) => ({ ...y })),
    [{ t: '', n: 1, sum: 0 }],
  );
});

test('the product around it may name the websites, and an older file gets the new columns', async () => {
  const x = await ana([{}], {}, { named: (h) => (h.endsWith('instagram.com') ? 'Instagram' : 'Other') });
  await x.book(x.ids[0]!, x.at(9), { via: 'l.instagram.com' });
  assert.equal(x.cal.sources('o1', 0)[0]!.t, 'Instagram');
  const db = new DatabaseSync(':memory:');
  make({ db });
  db.exec('ALTER TABLE cal_bookings DROP COLUMN camp;ALTER TABLE cal_bookings DROP COLUMN via');
  make({ db });
  const cols = db
    .prepare('PRAGMA table_info(cal_bookings)')
    .all()
    .map((c) => c.name);
  assert.ok(cols.includes('camp') && cols.includes('via'));
});
