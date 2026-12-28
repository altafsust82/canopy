/* What people do together: ideas and votes, weekly picks, badges of an event, and a page as a CV. */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { owner, start } from './home.ts';

const D = {
  name: 'Nora Finch',
  job: 'Hairdresser',
  about: 'person',
  town: 'Leeds',
  services: ['Cut'],
  look: 'photo',
};
const SOON = new Date(Date.now() + 20 * 864e5).toISOString().slice(0, 10);
const tool = path.join(path.dirname(fileURLToPath(import.meta.url)), '../tools/club.mjs');

test('ideas, picks and a page as a CV', async () => {
  const c = await start();
  const nora = c.browser();
  const any = c.browser();
  const form = (o: object) =>
    new TextEncoder().encode(String(new URLSearchParams(o as Record<string, string>)));
  const T = { 'content-type': 'application/x-www-form-urlencoded' };

  let r = await any('GET', '/ideas');
  assert.equal(r.s, 200);
  assert.match(r.o, /href="\/\?in=ideas"/);
  assert.doesNotMatch(r.o, /name="vote"/);
  r = await any('POST', '/ideas', form({ vote: 'map' }), T);
  assert.equal(r.h.get('location'), '/?in=ideas');

  await owner(
    nora,
    {
      ...D,
      list: true,
      line: 'Colour that grows out well.',
      path: [{ y: '2019', t: 'Opened <b>my</b> studio' }],
      story: [{ t: 'A red bob', a: 'Too long', b: 'Cut it', c: 'Happy' }],
      badge: ['City & Guilds'],
      phone: '0113 496 0123',
      cc: 'GB',
      call: true,
      email: 'private@a.example',
      mail: false,
      links: { instagram: 'nora.cuts' },
    },
    'nora',
  );
  const n = async () => /aria-label="[^"]*real map, (\d+) vote/.exec((await any('GET', '/ideas')).o)![1];
  assert.equal(await n(), '0');
  r = await nora('POST', '/ideas', form({ vote: 'map' }), T);
  assert.deepEqual([r.s, r.h.get('location')], [303, '/ideas#i-map']);
  assert.equal(await n(), '1');
  assert.match((await nora('GET', '/ideas')).o, /value="map"[^>]*aria-pressed="true"/);
  await nora('POST', '/ideas', form({ vote: 'map' }), T);
  assert.equal(await n(), '0', 'a second tap takes the vote back');
  await nora('POST', '/ideas', form({ vote: 'letters' }), T);
  await nora('POST', '/ideas', form({ vote: "x' OR 1=1" }), T);
  r = await nora('POST', '/ideas', form({ vote: 'map' }), { ...T, origin: 'https://evil.example' });
  assert.equal(r.s, 403);
  assert.equal(await n(), '0');
  r = await nora('POST', '/ideas', form({ wish: '<script>x</script> a price calculator' }), T);
  assert.equal(r.h.get('location'), '/ideas?sent=1#own');
  assert.match((await nora('GET', '/ideas')).o, /&#?\w+;script/);
  assert.doesNotMatch((await any('GET', '/ideas')).o, /calculator/, 'only its writer sees it');
  assert.equal((await any('POST', '/picks', form({}), T)).s, 405);

  /* picks: only by hand, only pages anybody may find */
  const run = (...a: string[]) => {
    try {
      return execFileSync(process.execPath, [tool, ...a], {
        encoding: 'utf8',
        env: { ...process.env, CANOPY_DATA: c.dir },
      });
    } catch (e) {
      return 'NO ' + (e as { stdout: string }).stdout;
    }
  };
  assert.match((await any('GET', '/picks')).o, /on their way/);
  const tom = c.browser();
  await owner(tom, { ...D, name: 'Tom Hide' }, 'tomhide');
  assert.match(run('pick', 'tomhide', 'nice'), /^NO .*find it/);
  assert.match(run('pick', 'nobody', 'nice'), /^NO/);
  assert.match(run('pick', '@nora', 'The <i>colours</i>'), /is picked/);
  assert.match(run('wishes'), /price calculator/);
  r = await any('GET', '/picks');
  assert.match(r.o, /href="\/nora"/);
  assert.doesNotMatch(r.o, /<i>colours/);
  await nora('POST', '/api/unpublish', {});
  assert.doesNotMatch((await any('GET', '/picks')).o, /href="\/nora"/);
  await nora('POST', '/api/publish', { rev: (await nora('GET', '/api/me')).o.page.rev });

  /* a CV holds what visitors see, and nothing private */
  r = await any('GET', '/nora/cv');
  assert.equal(r.s, 200);
  assert.match(r.h.get('x-robots-tag')!, /noindex/);
  for (const x of ['2019', 'A red bob', 'City &#?\\w+; Guilds', '4960123', 'instagram'])
    assert.match(r.o, new RegExp(x));
  assert.doesNotMatch(r.o, /private@|<b>my/);
  assert.equal((await any('GET', '/@Nora/cv')).h.get('location'), '/nora/cv');
  assert.equal((await any('GET', '/nobody/cv')).s, 404);
  assert.equal((await nora('POST', '/api/shorts', { code: 'cv', url: 'a.example' })).s, 400);
});

test('an event: every badge leads to the page of the one who has the private link', async () => {
  const c = await start();
  const [host, maya, bad, any] = [c.browser(), c.browser(), c.browser(), c.browser()];
  await host('POST', '/api/signup', { email: 'h@a.example', password: 'three random words' });
  const E = { name: 'Leeds “Makers” Fair & Friends', day: SOON, place: 'Town Hall' };
  const guests =
    'Name\tEmail\tJob title\tCompany\nMaya Chen\tmaya@a.example\tFlorist\tWild Stem\nTom Reed\tt@a.example\tBaker\t=SUM(1)\nmaya chen\t\t\tWild Stem\n';
  assert.equal((await host('POST', '/api/events', { ...E, guests })).s, 400, 'only with a page');
  const pg = await host('PUT', '/api/draft', { draft: { ...D, name: 'Hal Host' } });
  await host('POST', '/api/publish', { rev: pg.o.page.rev, handle: 'hal' });

  for (const [x, at] of [
    [{ name: '' }, 'name'],
    [{ day: '2020-01-01' }, 'day'],
    [{ day: 'soon' }, 'day'],
    [{ guests: ' \n' }, 'guests'],
  ] as const)
    assert.equal((await host('POST', '/api/events', { ...E, guests, ...x })).o.at, at);
  let r = await host('POST', '/api/events', { ...E, guests });
  assert.equal(r.s, 200, JSON.stringify(r.o));
  const { event, seats } = r.o;
  assert.deepEqual(
    seats.map((x: any) => [x.name, x.job, x.firm]),
    [
      ['Maya Chen', 'Florist', 'Wild Stem'],
      ['Tom Reed', 'Baker', '=SUM(1)'],
    ],
    'the email is not kept, and nobody is there twice',
  );
  assert.doesNotMatch(JSON.stringify(r.o), /@a\.example/);
  const [m, t] = seats;
  const at = (u: string) => u.replace(c.base, '');
  const key = (x: any) => x.code + '.' + new URL(x.own).searchParams.get('k');

  /* nobody claimed it: a name, the event, and no way to take it without the private link */
  r = await any('GET', at(m.badge));
  assert.equal(r.s, 200);
  assert.match(r.o, /Maya Chen/);
  assert.match(r.h.get('x-robots-tag')!, /noindex/);
  assert.doesNotMatch(r.o, /seat=/);
  assert.match((await any('GET', at(m.own))).o, /seat=/);
  assert.equal((await any('GET', '/e/aaaaaaaaaa')).s, 404);
  assert.deepEqual((await any('GET', '/api/seat?s=' + key(m))).o, {
    name: 'Maya Chen',
    job: 'Florist',
    event: E.name,
  });
  assert.equal((await any('GET', '/api/seat?s=' + m.code + '.' + key(t).split('.')[1])).s, 404);

  /* somebody else signs in and guesses */
  await owner(bad, { ...D, name: 'Bad Bob' }, 'badbob');
  assert.equal((await bad('POST', '/api/seat', { seat: m.code + '.x' })).s, 404);
  for (const [w, u, b] of [
    ['GET', '/api/events/one?id=' + event.id, undefined],
    ['GET', '/api/events/csv?id=' + event.id, undefined],
    ['POST', '/api/events/add', { id: event.id, guests: 'X' }],
    ['POST', '/api/events/seat', { id: event.id, code: m.code, do: 'drop' }],
    ['POST', '/api/events/drop', { id: event.id }],
  ] as const)
    assert.equal((await bad(w, u, b)).s, 404, u);

  /* Maya makes a page with the private link: the badge follows when it goes online */
  await maya('POST', '/api/signup', { email: 'maya@a.example', password: 'three random words' });
  const d = await maya('PUT', '/api/draft', { draft: { ...D, name: 'Maya Chen', job: 'Florist' } });
  await maya('POST', '/api/publish', { rev: d.o.page.rev, handle: 'maya', seat: key(m) });
  r = await any('GET', at(m.badge));
  assert.equal(r.h.get('location'), '/maya?meet=Leeds+Makers+Fair+Friend');
  assert.equal((await any('GET', r.h.get('location')!)).s, 200);
  assert.equal((await bad('POST', '/api/seat', { seat: key(m) })).s, 404, 'it was used');
  r = await host('GET', '/api/events');
  assert.deepEqual([r.o.events[0].n, r.o.events[0].claimed], [2, 1]);

  /* freed again: the old private link stays dead, the new one works */
  r = await host('POST', '/api/events/seat', { id: event.id, code: m.code, do: 'free' });
  const m2 = r.o.seats[0];
  assert.notEqual(m2.own, m.own);
  assert.equal((await any('GET', '/api/seat?s=' + key(m))).s, 404);
  assert.equal((await maya('POST', '/api/seat', { seat: key(m2) })).s, 200);
  /* her page goes offline: the badge says who she is again */
  await maya('POST', '/api/unpublish', {});
  assert.match((await any('GET', at(m.badge))).o, /Maya Chen/);

  assert.equal(
    (
      await host('POST', '/api/events/add', {
        id: event.id,
        guests: 'Tom Reed, Baker, =SUM(1)\n"Lee, Ann",Potter',
      })
    ).o.added,
    1,
  );
  assert.match((await host('GET', '/api/events/csv?id=' + event.id)).o.csv, /'=SUM/);
  assert.equal(
    (
      await host('POST', '/api/events/add', {
        id: event.id,
        guests: Array.from({ length: 501 }, (_, i) => 'Guest ' + i).join('\n'),
      })
    ).s,
    400,
  );
  assert.equal((await host('GET', '/api/events/one?id=' + event.id)).o.seats.length, 3, 'all or nothing');
  await host('POST', '/api/events/drop', { id: event.id });
  assert.equal((await any('GET', at(t.badge))).s, 404);
});
