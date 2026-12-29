/* The work map, the printed portfolio, the page for a lost address, and an owner's own font and style rules. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cssOf, cssWrong, faceOf } from '../src/rules.ts';
import { cube, fan, layers, sphere, spiral, web } from '../src/map/shapes.ts';
import { owner, start } from './home.ts';

const c = await start();

const DRAFT = {
  name: 'Vera Lind',
  job: 'Potter',
  about: 'person',
  town: 'Leeds',
  look: 'photo',
  list: true,
  map: true,
  services: ['Bowls', 'Repairs'],
  links: { instagram: 'veralind' },
  story: [{ t: 'Moon jar, no. 4', b: 'Shown at the Leeds Craft Fair in 2025. Bought by Ana Reis.' }],
  path: [
    { y: '2012', t: 'First wheel' },
    { y: '2016', t: 'Studio at Mill Yard' },
  ],
  extra: [
    { k: 'say', l: [{ t: 'Ana Reis', d: 'It stops everybody.' }] },
    { k: 'gig', l: [{ t: 'Leeds Craft Fair', at: '2027-05-02T10:00', p: 'Town Hall, Leeds' }] },
    { k: 'price', lock: true, l: [{ t: 'Secret price', p: '£1' }] },
    { k: 'note', lock: true, l: [{ t: 'Secret note', d: 'Not for everybody' }] },
  ],
  pin: 'kiln 22',
};

test('the map finds what belongs together, and keeps locked parts away', async () => {
  const vera = c.browser();
  await owner(vera, DRAFT, 'veramap');
  const any = c.browser();
  const page = (await any('GET', '/veramap')).o as string;
  assert.match(page, /href="\/veramap\/map"/);
  const r = await any('GET', '/veramap/map');
  assert.equal(r.s, 200);
  assert.ok(!/Secret/.test(r.o));
  const w = (await any('GET', '/veramap/map.json')).o;
  const at = (t: string) => w.dots.findIndex((d: { t: string }) => d.t === t);
  const tied = (a: string, b: string) => w.ties.some((x: number[]) => x.includes(at(a)) && x.includes(at(b)));
  assert.ok(tied('Moon jar, no. 4', 'Leeds Craft Fair') && tied('Moon jar, no. 4', 'Ana Reis'));
  assert.ok(tied('First wheel', 'Studio at Mill Yard') && tied('Leeds Craft Fair', 'Town Hall'));
  assert.equal(w.dots[at('Moon jar, no. 4')].y, 2025);
  /* inside another website only when it is asked for that way */
  assert.match(r.h.get('content-security-policy')!, /frame-ancestors 'self'/);
  assert.match(
    (await any('GET', '/veramap/map?in=1')).h.get('content-security-policy')!,
    /frame-ancestors \*/,
  );
  assert.equal((await any('GET', '/build/map.js')).s, 200);
  assert.equal((await any('GET', '/map.css')).s, 200);
});

test('without the switch, or with too little, there is no map', async () => {
  const a = c.browser();
  await owner(a, { ...DRAFT, map: false }, 'nomap1');
  const r = await a('GET', '/nomap1/map');
  assert.ok(r.s === 302 || r.s === 303 || r.s === 200);
  assert.ok(!/id="wmd"/.test(String(r.o)));
  assert.ok(!/\/map"/.test(String((await a('GET', '/nomap1')).o)));
});

test('the printed portfolio has a cover and only what everybody may see', async () => {
  const r = await c.browser()('GET', '/veramap/print');
  assert.equal(r.s, 200);
  assert.match(r.o, /<h1>Vera Lind<\/h1>/);
  assert.match(r.o, /Moon jar, no\. 4/);
  assert.match(r.o, /QR code for/);
  assert.ok(!/Secret/.test(r.o));
  assert.match(r.h.get('x-robots-tag')!, /noindex/);
});

test('a lost address shows the way, and stays a 404', async () => {
  const r = await c.browser()('GET', '/veramap/datez');
  assert.equal(r.s, 404);
  assert.match(r.o, /That is not here any more/);
  assert.match(r.o, /#dates"|\/dates"/);
  assert.ok(!/datez/.test(r.o));
  assert.equal((await c.browser()('GET', '/nobody-here/thing')).s, 404);
});

test('style rules of an owner stay inside the page', async () => {
  for (const bad of [
    'a{background:url(//x.example/a.png)}',
    '} body{display:none',
    '@import "x";',
    '@scope (body){a{color:red}}',
    'body:has(&) footer{display:none}',
    '</style><script>1</script>',
    '\\40 import "x"',
    'a{color:red',
    'a{content:"x}',
    '/* open',
    '@font-face{font-family:x;src:local(x)}',
  ])
    assert.ok(cssWrong(bad), bad);
  assert.equal(cssWrong('h1{letter-spacing:-.06em}@media(min-width:600px){.xs h2{color:red}}'), '');
  assert.equal(cssOf('/* a */ h1{color:red}'), 'h1{color:red}');
  const a = c.browser();
  const css = 'h1{text-transform:uppercase}';
  await owner(a, { ...DRAFT, css, pace: 'lively', mood: 'grain' }, 'ownstyle');
  const h = String((await a('GET', '/ownstyle')).o);
  assert.ok(h.includes('.fnt{contain:paint}.fnt{' + css + '}'));
  assert.match(h, /class="mdg"/);
  assert.match(h, /data-calm/);
  await owner(c.browser(), { ...DRAFT, css: '} footer{display:none} .x{' }, 'badstyle');
  assert.ok(!String((await a('GET', '/badstyle')).o).includes('footer{display:none}'));
});

test('a font of the owner: only WOFF2, only their own, and open to visitors', async () => {
  const a = c.browser();
  await owner(a, DRAFT, 'ownfont');
  const font = Buffer.concat([Buffer.from('wOF2'), Buffer.alloc(400, 1)]);
  const up = async (b: Buffer) => a('POST', '/api/file', b as never, { 'content-type': 'font/woff2' });
  assert.equal((await up(Buffer.alloc(400, 2))).s, 400);
  const f = (await up(font)).o.file as string;
  assert.match(f, /\.woff2$/);
  let me = (await a('GET', '/api/me')).o;
  me = (
    await a('PUT', '/api/draft', { draft: { ...me.page.draft, face: f + ' Kiln Sans' }, rev: me.page.rev })
  ).o;
  assert.equal(me.page.draft.face, f + ' Kiln Sans');
  await a('POST', '/api/publish', { rev: me.page.rev });
  const any = c.browser();
  assert.ok(String((await any('GET', '/ownfont')).o).includes(`url(${f})`));
  assert.equal((await any('GET', f)).s, 200);
  /* somebody else cannot put it on their page */
  const b = c.browser();
  const o = await owner(b, { ...DRAFT, face: f + ' Mine' }, 'notmine');
  assert.ok(!o.page.draft.face);
  assert.equal(faceOf('/f/' + 'a'.repeat(32) + '.woff2 x"}'), null);
});

test('every shape gives each thing its own place', () => {
  const l = Array.from({ length: 40 }, (_, i) => ({ g: ['work', 'people', 'time'][i % 3]!, y: 1990 + i }));
  const net = web(l, [[0, 1, 2]]);
  for (let i = 0; i < 400; i++) net.step();
  for (const p of [
    sphere(l),
    cube(l),
    spiral(l),
    fan(l),
    layers(l, ['work', 'people', 'time'], 0.8),
    net.at,
  ]) {
    assert.equal(p.length, 40);
    assert.ok(p.every((q) => q.length === 3 && q.every((n) => Number.isFinite(n) && Math.abs(n) < 1.4)));
    assert.equal(new Set(p.map((q) => q.map((n) => n.toFixed(3)).join())).size, 40);
  }
  /* the oldest is at the bottom of the spiral */
  const s = spiral(l);
  assert.ok(s[0]![1] > s[39]![1]);
});
