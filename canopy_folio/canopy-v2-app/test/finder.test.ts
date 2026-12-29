/* The directory: a sentence, other words, typing mistakes and filters; and a review after a visit that took place. */
import assert from 'node:assert/strict';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { asked, root } from '../server/meaning.ts';
import { owner, start } from './home.ts';

test('a sentence: town, price and day are taken out of it', () => {
  const t = new Set(['toronto', 'new york', 'leeds']);
  const now = Date.parse('2026-12-28T10:00Z'); /* a Monday */
  assert.deepEqual(asked('Jazz guitarist in Toronto under $1,200 on Saturday', t, now), {
    ...{ words: ['jazz', 'guitarist'], town: 'toronto', max: 1200, on: '2027-01-02' },
  });
  assert.deepEqual(asked('somebody who can fix my boiler tomorrow', t, now), {
    ...{ words: ['fix', 'boiler'], town: '', max: 0, on: '2026-12-29' },
  });
  assert.equal(asked('dentist New York', t, now).town, 'new york');
  assert.equal(asked('up to 90 euros', t, now).max, 90);
  assert.equal(root('photographers'), root('photography'));
  assert.equal(root('plumbing'), root('plumber'));
  assert.equal(root('bakery'), root('bakers'));
});

test('the directory', async () => {
  const c = await start();
  const people: [string, Record<string, unknown>][] = [
    [
      'mila',
      {
        name: 'Mila Stone',
        job: 'Guitar teacher',
        town: 'Toronto',
        services: ['Jazz guitar'],
        extra: [{ k: 'price', l: [{ t: 'One hour', p: '$60' }] }],
      },
    ],
    [
      'jonas',
      {
        name: 'Jonas Reed',
        job: 'Photographer',
        town: 'Leeds',
        services: ['Weddings'],
        extra: [{ k: 'price', l: [{ t: 'A day', p: '£900' }] }],
      },
    ],
    ['ivy', { name: 'Ivy Marsh', job: 'Photographer', town: 'York', services: ['Portraits'] }],
    ['hidden1', { name: 'Not Here', job: 'Photographer', town: 'Leeds', list: false }],
  ];
  let jonas!: ReturnType<typeof c.browser>;
  for (const [h, d] of people) {
    const b = c.browser();
    if (h === 'jonas') jonas = b;
    await owner(b, { list: true, msg: true, ...d }, h);
  }
  const g = c.browser();
  let r0: any;
  const names = async (q: string) =>
    (
      ((r0 = (await g('GET', '/directory.json?' + q)).o), r0.results ? r0 : assert.fail(JSON.stringify(r0)))
        .results as { username?: string; url: string }[]
    )
      .map((x) => x.url.split('/').pop())
      .sort();
  assert.deepEqual(await names('q=jazz guitarist in toronto'), ['mila']);
  assert.deepEqual(await names('q=wedding photography'), ['jonas']);
  assert.deepEqual(await names('q=photograper'), ['ivy', 'jonas'], 'a letter missing');
  assert.deepEqual(await names('q=ukulele'), ['mila'], 'another word for the same work');
  assert.deepEqual(await names('q=photographer&town=Leeds'), ['jonas']);
  assert.deepEqual(await names('q=photographer under 500'), []);
  assert.deepEqual(await names('q=astronaut'), []);
  assert.deepEqual(await names('book=1'), []);
  let r = await g('GET', '/directory?q=' + encodeURIComponent('"><img src=x> guitar in Toronto'));
  assert.ok(!r.o.includes('<img src=x'));
  r = await g('GET', '/directory?q=guitar%20in%20Toronto');
  assert.match(r.o, /Looking in Toronto/);
  assert.match(r.o, /From \$60/);
  assert.ok(!(await g('GET', '/directory')).o.includes('Not Here'));

  /* a review after a visit: only one that took place, only by its owner, and it says so */
  await jonas('POST', '/api/cal/begin', { tz: 'Europe/London' });
  const db = new DatabaseSync(path.join(c.dir, 'canopy.db'));
  const cal = db.prepare('SELECT id FROM cal_calendars').get()!.id as string;
  const put = (id: string, end: number, mark: string) =>
    db
      .prepare(
        "INSERT INTO cal_bookings(id,cal,secret,start,end,type,kind,place,name,reply,status,at,mark) VALUES(?,?,?,?,?,'t','Portrait','here','Ana Reis','ana@a.example','ok',1,?)",
      )
      .run(id, cal, 's' + id, end - 36e5, end, mark);
  put('been', Date.now() - 36e5, 'came');
  put('soon', Date.now() + 864e5, '');
  put('gone', Date.now() - 36e5, 'missed');
  for (const x of ['soon', 'gone', 'none'])
    assert.equal((await jonas('POST', '/api/reviews/ask', { booking: x })).s, 400, x);
  assert.equal((await g('POST', '/api/reviews/ask', { booking: 'been' })).s, 401);
  const link = (await jonas('POST', '/api/reviews/ask', { booking: 'been' })).o.link as string;
  assert.equal(
    (await jonas('POST', '/api/reviews/ask', { booking: 'been' })).o.link,
    link,
    'the same link again',
  );
  if (!link) assert.fail(JSON.stringify((await jonas('POST', '/api/reviews/ask', { booking: 'been' })).o));
  const code = link.split('/').pop()!;
  assert.equal(
    (
      await g('POST', '/api/review', {
        code,
        stars: 5,
        text: 'Kind and quick.',
        name: 'Ana Reis',
        body: 'Kind and quick.',
      })
    ).s,
    200,
  );
  const id =
    (await jonas('GET', '/api/me')).o.page.reviews?.[0]?.id ||
    (db.prepare('SELECT id FROM reviews').get()!.id as string);
  await jonas('POST', '/api/reviews', { id, show: true });
  assert.match((await g('GET', '/jonas')).o, /After a booking, checked/);
  assert.deepEqual(await names('said=1'), ['jonas']);
  r = await g('GET', '/directory?said=1');
  assert.match(r.o, /1 checked review/);
  db.close();
});
