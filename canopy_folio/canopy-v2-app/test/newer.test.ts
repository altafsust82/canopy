/* The second round of parts on a page: what is kept, what is refused, and what stays behind a code. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { owner, start } from './home.ts';

const D = { name: 'Nora Finch', job: 'Interior designer', about: 'person', town: 'Toronto', look: 'photo' };
const at = (d: number, h = '10:00') =>
  new Date(Date.now() + d * 864e5).toISOString().slice(0, 10) + 'T' + h + 'Z';
const DEMO = '<!doctype html><button onclick="parent.location=\'https://evil.example\'">On</button>';

test('the newer parts of a page', async () => {
  const c = await start();
  const nora = c.browser();
  const mira = c.browser();
  const any = c.browser();
  await owner(mira, { ...D, name: 'Mira Stone', job: 'Potter' }, 'mira');
  const day = at(40);
  const o = await owner(
    nora,
    {
      ...D,
      services: ['Kitchens'],
      msg: true,
      list: true,
      extra: [
        {
          k: 'home',
          l: [
            { t: '18 Alder Row', p: '$745,000', g: 'https://www.google.com/maps/@43.6532,-79.3832,15z' },
            { p: 'No name' },
            { t: '<b>Mill</b>', p: '$10', s: 'gone', g: '95,300', w: '/p/' + 'a'.repeat(32) + '.jpg' },
          ],
        },
        {
          k: 'cred',
          l: [
            { t: 'Researcher', n: '0000-0002-1825-0097' },
            { t: 'Old', e: '2024-02-31' },
          ],
        },
        { k: 'calc', l: [{ t: 'What?', o: 'One = 900\nTwo = 1,400 to 2,000', m: 'cad' }] },
        {
          k: 'demo',
          l: [
            { t: 'Lamp', h: DEMO },
            { t: 'Bad', u: 'https://evil.example/x' },
          ],
        },
        {
          k: 'club',
          l: [
            { u: 't.me/norafinch', t: 'Club' },
            { u: 'https://evil.example/t.me/x', t: 'Not one' },
          ],
        },
        { k: 'pals', l: [{ h: 'https://canopy.example/mira' }, { h: 'nobody-here' }] },
        {
          k: 'gig',
          l: [
            { t: 'Colour evening', at: day, b: '1', n: '2' },
            { t: 'No date', at: 'soon' },
          ],
        },
        {
          k: 'shop',
          l: [
            { t: 'Bowl', p: '$26', u: 'javascript:alert(1)' },
            { t: 'Vase', p: '$40', u: 'example.com/v', f: '1' },
          ],
        },
        {
          k: 'cash',
          l: [
            { k: 'iban', v: 'DE89370400440532013000' },
            { k: 'iban', v: 'DE89370400440532013001' },
            { k: 'coins', v: 'x' },
          ],
        },
      ],
    },
    'nora',
  );
  const kept = Object.fromEntries(o.page.draft.extra.map((b: any) => [b.k, b.l]));
  assert.equal(kept.home.length, 2, 'a home needs a name');
  assert.equal(kept.home[0].g, '43.6532,-79.3832');
  assert.deepEqual(Object.keys(kept.home[1]).sort(), ['p', 't'], 'no false place, mark or photo of others');
  assert.equal(kept.cred[1].e, undefined, '31 February is no day');
  assert.equal(kept.calc[0].m, undefined);
  assert.deepEqual(
    kept.demo.map((x: any) => x.t),
    ['Lamp'],
  );
  assert.equal(kept.club.length, 1);
  assert.equal(kept.gig.length, 1);
  assert.equal(kept.shop[0].u, undefined);
  assert.equal(kept.cash.length, 1, 'an account number with a wrong check digit is refused');

  let r = await any('GET', '/nora');
  assert.equal(r.s, 200);
  assert.match(r.o, /Mira Stone/);
  assert.doesNotMatch(r.o, /nobody-here|evil\.example|javascript:alert/);
  assert.match(r.o, /rel="noopener sponsored nofollow"/);
  assert.match(r.o, /DE89 3704 0044 0532 0130 00/);
  assert.match(r.o, /"@type":"Event"/);
  assert.doesNotMatch(r.o, /<b>Mill<\/b>/);
  assert.match(r.o, /b(&gt;|&#62;)Mill/);

  /* a demo runs only inside the page, in a box that cannot reach anything */
  r = await any('GET', '/nora/demo/0', undefined, { 'sec-fetch-dest': 'iframe' });
  assert.equal(r.s, 200);
  const rule = r.h.get('content-security-policy')!;
  assert.match(rule, /sandbox allow-scripts/);
  assert.doesNotMatch(rule, /allow-same-origin|allow-top-navigation|allow-popups/);
  assert.match(rule, /default-src 'none'/);
  r = await any('GET', '/nora/demo/0', undefined, { 'sec-fetch-dest': 'document' });
  assert.equal(r.h.get('location')?.endsWith('/nora#try'), true);
  assert.equal((await any('GET', '/nora/demo/5')).s, 404);

  /* two places, and not one more */
  const come = (n: string, what = 'Colour evening') =>
    any('POST', '/api/join', { to: 'nora', what, name: n, reply: n + '@a.example' });
  assert.equal((await come('ann')).s, 200);
  assert.equal((await come('bo')).s, 200);
  assert.ok((await come('cy')).s >= 400, 'it is full');
  assert.ok((await come('dee', 'Another evening')).s >= 400);
  r = await any('GET', '/nora');
  assert.match(r.o, /2 are coming/);
  assert.match(r.o, /Full now/);
  assert.doesNotMatch(r.o, /ann@a\.example/, 'never who');

  /* what assistants and the plain page get */
  const j = (await any('GET', '/nora.json')).o;
  assert.ok(j.homes && j.dates && j.licences, Object.keys(j).join());
  assert.match((await c.browser()('GET', '/nora', undefined, { cookie: 'canopy-easy=1' })).o, /18 Alder Row/);

  /* only somebody signed in may look things up */
  assert.equal((await any('POST', '/api/look', { h: 'mira' })).s, 401);
  r = await nora('POST', '/api/look', { h: '@mira' });
  assert.equal(r.o.pal.n, 'Mira Stone');
  assert.equal((await nora('POST', '/api/look', { h: 'nobody-here' })).s, 404);

  /* behind a code: nothing of it anywhere until the code is given */
  const draft = structuredClone(o.page.draft);
  for (const b of draft.extra) if (b.k === 'demo' || b.k === 'home') b.lock = true;
  draft.pin = 'lemon42';
  r = await nora('PUT', '/api/draft', { draft, rev: o.page.rev });
  assert.equal(r.s, 200, JSON.stringify(r.o).slice(0, 200));
  assert.equal((await nora('POST', '/api/publish', { rev: r.o.page.rev })).s, 200);
  for (const [u, cookie] of [
    ['/nora', ''],
    ['/nora.json', ''],
    ['/nora.md', ''],
    ['/nora', 'canopy-easy=1'],
  ] as const) {
    assert.doesNotMatch(
      JSON.stringify((await c.browser()('GET', u, undefined, { cookie })).o),
      /Alder Row|lemon42/,
      u,
    );
  }
  assert.equal((await any('GET', '/nora/demo/0', undefined, { 'sec-fetch-dest': 'iframe' })).s, 404);
  assert.equal((await any('POST', '/api/open', { name: 'nora', pin: 'lemon43' })).s, 401);
  r = await any('POST', '/api/open', { name: 'nora', pin: 'Lemon 42' });
  assert.match(r.o.parts.home, /18 Alder Row/);
  const key = /data-try="([^"]+)"/.exec(r.o.parts.demo)![1]!.replace(/&amp;/g, '&');
  assert.match(key, /\?k=/);
  assert.equal((await any('GET', key, undefined, { 'sec-fetch-dest': 'iframe' })).s, 200);
  assert.equal(
    (await any('GET', key.slice(0, -3) + 'abc', undefined, { 'sec-fetch-dest': 'iframe' })).s,
    404,
  );
});
