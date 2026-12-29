/* A share of the work Canopy brings: off unless it is named, only for visits that took place and were paid, and only a count. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { owner, start } from './home.ts';

const D = { name: 'Nora Finch', job: 'Potter', about: 'person', look: 'photo', msg: true, list: true };
test('what a share would be', async () => {
  const all = await start({ CANOPY_PROGRAMS: 'all' });
  const eve = all.browser();
  await owner(eve, D, 'eve');
  assert.doesNotMatch(
    (await eve('GET', '/programs')).o,
    /Work that Canopy brought/,
    '"all" does not switch it on',
  );

  const c = await start({ CANOPY_PROGRAMS: 'fees', CANOPY_FEE: '1.5' });
  const ann = c.browser();
  await owner(ann, D, 'nora');
  assert.match((await c.browser()('GET', '/directory')).o, /href="\/nora\?utm_source=canopy\+directory"/);
  await ann('POST', '/api/cal/begin', { tz: 'UTC' });
  const hours = Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((i) => [i, [['08:00', '20:00']]]));
  const r = await ann('PUT', '/api/cal/rules', {
    rules: { on: true, notice: 0, money: 'GBP', hours, types: [{ name: 'Lesson', mins: 30, place: 'here' }] },
  });
  const day = Date.parse(new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10) + 'T08:00:00Z');
  for (let i = 0; i < 7; i++) {
    const o = await c.browser()('POST', '/api/cal/book', {
      ...{
        who: 'nora',
        type: r.o.rules.types[0].id,
        start: day + i * 18e5,
        name: 'Bo',
        reply: `b${i}@b.example`,
      },
      camp: i === 1 ? 'canopy directory' : i === 2 ? 'instagram' : '',
    });
    assert.equal(o.s, 200, JSON.stringify(o.o));
  }
  const db = new DatabaseSync(
    path.join(
      c.dir,
      fs.readdirSync(c.dir).find((f) => /\.db$/.test(f))!,
    ),
  );
  db.exec('PRAGMA busy_timeout=4000');
  const ids = (db.prepare('SELECT id FROM cal_bookings ORDER BY start').all() as { id: string }[]).map(
    (x) => x.id,
  );
  const was = Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth() - 1, 15, 9);
  const put = (i: number, o: Record<string, string | number>) => {
    for (const [k, v] of Object.entries(o))
      db.prepare(`UPDATE cal_bookings SET ${k}=? WHERE id=?`).run(v, ids[i]!);
  };
  const past = { start: was, end: was + 18e5, paid: 33.33 };
  const by = '{"by":"Claude"}';
  put(0, { ...past, more: by });
  put(1, past);
  /* none of these count: another source, did not come, cancelled, not paid, still to come */
  put(2, past);
  put(3, { ...past, more: by, mark: 'missed' });
  put(4, { ...past, more: by, status: 'off' });
  put(5, { ...past, more: by, paid: 0 });
  put(6, { more: by, paid: 50 });
  db.close();
  const h = (await ann('GET', '/programs')).o as string;
  assert.match(h, /Work that Canopy brought you/);
  assert.match(h, /1\.5% of visits/);
  assert.match(h, /2 visits, £66\.66\. The share is £0\.98\./, 'rounded down for each visit');
  assert.match(h, /nothing is taken from here/);
  assert.doesNotMatch((await c.browser()('GET', '/programs')).o as string, /Work that Canopy/);
});
