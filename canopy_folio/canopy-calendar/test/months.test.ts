/* Visits for part of the year, and money by the kind of visit. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ana } from './help.ts';

test('a visit with months is only offered, and only taken, in those months', async () => {
  const soon = new Date(Date.now() + 3 * 864e5).getUTCMonth() + 1;
  const other = (soon % 12) + 1;
  const x = await ana([
    { name: 'All year' },
    { name: 'In season', months: [soon] },
    { name: 'Out of season', months: [other, other, 0, 13, 2.5, 'x'] as number[] },
  ]);
  assert.deepEqual(
    x.r.types.map((t) => t.months),
    [[], [soon], other === 2 ? [2] : [other]],
  );
  const [all, inn, out] = x.ids as [string, string, string];
  const n = async (id: string) => (await x.times(id)).times.length;
  assert.ok((await n(all)) > 0);
  assert.equal(await n(inn), await n(all));
  assert.equal(await n(out), 0);
  assert.equal((await x.book(inn, x.at(10))).status, 200);
  assert.notEqual((await x.book(out, x.at(12))).status, 200);
  /* the owner may still see which months it is */
  const open = (await x.call('GET', 'open?who=ana')).json;
  assert.deepEqual(open.types[1].months, [soon]);
});

test('every month ticked is the same as all year', async () => {
  const x = await ana([{ months: Array.from({ length: 12 }, (_, i) => i + 1) }]);
  assert.ok((await x.times(x.ids[0]!)).times.length > 0);
});

test('money by the kind of visit', async () => {
  const x = await ana([{ name: 'Cut' }, { name: 'Shave' }]);
  for (const [i, h, sum] of [
    [0, 9, 30],
    [0, 11, 12.5],
    [1, 13, 8],
  ] as const) {
    assert.equal((await x.book(x.ids[i]!, x.at(h))).status, 200);
    x.db.prepare('UPDATE cal_bookings SET paid=? WHERE start=?').run(sum, x.at(h));
  }
  const by = (since: number) => Object.fromEntries(x.cal.paidBy('o1', since).map((v) => [v.t, v.sum]));
  assert.deepEqual(by(0), { Cut: 42.5, Shave: 8 });
  assert.deepEqual(by(x.at(12)), { Shave: 8 });
  assert.deepEqual(x.cal.paidBy('nobody', 0), []);
});
