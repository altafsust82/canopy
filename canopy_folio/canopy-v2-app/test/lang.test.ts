/* The fixed words of a page in the language of its visitor, and the owner's words left alone. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { loadLibrary } from '../server/library.ts';
import { books, inTongue } from '../server/lang.ts';
import { teller } from '../src/words.ts';
import type { Public } from '../server/clean.ts';
import { owner, start } from './home.ts';

loadLibrary(new URL('..', import.meta.url).pathname.replace(/^\/(?=[A-Z]:)/i, ''));
const X = 'Zq';
const soon = new Date(Date.now() + 40 * 864e5).toISOString().slice(0, 10);
/* a page with every part that needs nothing from elsewhere; everything the owner writes starts with Zq */
const D = {
  name: `${X} Moor`,
  job: 'Potter',
  about: 'person',
  town: `${X} Town`,
  look: 'photo',
  list: true,
  msg: true,
  line: `${X} Bowls from *`,
  services: [`${X} Bowls`],
  links: { web: 'zq.example', instagram: 'zqmoor', whatsapp: '447700900123' },
  clap: true,
  fx: 'GBP',
  extra: [
    { k: 'price', l: [{ t: `${X} Cup`, p: '£12' }] },
    {
      k: 'pack',
      l: [
        { t: `${X} One`, p: '£90', d: `${X} a`, b: '1' },
        { t: `${X} Two`, p: '£190', d: `${X} b`, s: '1' },
      ],
    },
    { k: 'ask', l: [{ t: `${X} why?`, d: `${X} so` }] },
    { k: 'video', l: [{ u: 'https://youtu.be/dQw4w9WgXcQ', t: `${X} film` }] },
    { k: 'say', l: [{ d: `${X} lovely`, t: `${X} Ana`, r: '5' }] },
    { k: 'seen', l: [{ t: `${X} Paper` }] },
    { k: 'count', l: [{ t: `${X} opening`, at: soon + 'T10:00', b: '1' }] },
    { k: 'place', l: [{ t: `${X} shop`, d: `${X} Road 1`, h: `${X} hours` }] },
    { k: 'form', l: [{ t: `${X} order`, q: `l! ${X} size?\nc ${X} colour? | ${X} a / ${X} b`, b: '1' }] },
    { k: 'wall', l: [{ t: 'Guest book' }] },
    { k: 'num', l: [{ v: '12', t: `${X} years` }] },
    { k: 'note', l: [{ t: `${X} note`, d: `${X} text` }] },
    { k: 'news', l: [{ t: `${X} letter` }] },
    {
      k: 'give',
      l: [
        {
          t: `${X} kiln`,
          u: 'https://ko-fi.com/zq',
          y: 'https://ko-fi.com/zqm',
          g: '1000',
          r: '250',
          m: 'GBP',
        },
      ],
    },
    { k: 'tip', l: [{ u: 'https://ko-fi.com/zq', a: '3, 5' }] },
    { k: 'rate', l: [{ s: 'Google', v: '4.8', n: '120', u: 'https://g.page/zq' }] },
    { k: 'kit', l: [{ s: 'Instagram', f: '12000', v: '900', e: '3' }] },
    {
      k: 'home',
      l: [
        { t: `${X} house`, p: '£300,000', s: 'sold' },
        { t: `${X} flat`, p: '£1', s: 'offer' },
      ],
    },
    { k: 'cred', l: [{ t: `${X} card`, i: `${X} board`, n: 'Q12', e: soon, u: 'https://zq.example/c' }] },
    { k: 'week', l: [{ t: `${X} wheel`, m: `${X} Week`, d: `${X} do` }] },
    { k: 'calc', l: [{ t: `${X} size`, o: `${X} small = 10\n${X} big = 20`, m: 'GBP' }] },
    { k: 'area', l: [{ d: 'LS1, LS2', y: '', n: '' }] },
    { k: 'demo', l: [{ t: `${X} toy`, h: '<b>hi</b>' }] },
    {
      k: 'gig',
      l: [
        { t: `${X} fair`, at: soon + 'T18:00', p: `${X} hall`, b: '1', n: '20', u: 'https://zq.example/t' },
      ],
    },
    {
      k: 'shop',
      l: [
        { t: `${X} mug`, p: '£9', u: 'https://zq.example/m', f: '1' },
        { t: `${X} pot`, s: '1' },
      ],
    },
    { k: 'cash', l: [{ k: 'upi', v: 'zq@bank', n: `${X} Moor` }] },
  ],
};
const texts = (h: string) =>
  [
    ...h
      .slice(h.indexOf('<body'))
      .replace(/<(script|style|pre)\b[\s\S]*?<\/\1>/g, '')
      .replace(/<nav aria-label="[^"]*">(?:<a href="\/[^"]*\?lang=[\s\S]*?)<\/nav>/, '')
      .matchAll(/>([^<]+)<|(?:aria-label|placeholder)="([^"]+)"/g),
  ]
    .map((g) => (g[1] || g[2])!.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).trim())
    .filter((t) => /[a-z]{2}/i.test(t));

test('every phrase is there in six languages, with the same gaps', () => {
  const rows = fs
    .readFileSync(new URL('../data/words.txt', import.meta.url), 'utf8')
    .split(/\r?\n/)
    .filter((r) => r && r[0] !== '#');
  for (const r of rows) {
    const c = r.split('|');
    assert.equal(c.length, 7, r);
    for (const x of c) {
      assert.ok(x && x === x.trim(), r);
      assert.equal(x.split('*').length, c[0]!.split('*').length, r);
    }
  }
  assert.equal(new Set(rows.map((r) => r.split('|')[0])).size, rows.length, 'no phrase twice');
});

test('patterns, dates and what the owner wrote', () => {
  const es = teller('es', books().es!, new Set(['From nothing to something', 'Prices']));
  assert.equal(es('Only Ana sees this.'), 'Solo Ana ve esto.');
  assert.equal(es('28 Dec'), '28 dic');
  assert.equal(es('November 2026'), 'noviembre de 2026');
  assert.equal(es('Monday'), 'lunes');
  assert.equal(es('From nothing to something'), '');
  assert.equal(es('Prices'), '');
  assert.equal(es('Pottery that lasts'), '');
  assert.equal(teller('de', books().de!, new Set())('$& of 5'), '$& von 5');
});

test('a page follows the browser, then the choice, and stays English for others', async () => {
  const c = await start();
  await owner(c.browser(), D, 'zqmoor');
  const who = c.browser();
  const get = async (h: Record<string, string>, u = '/zqmoor') => who('GET', u, undefined, h);
  const en = (await get({})).o as string;
  assert.ok(!/data-lang/.test(en));
  assert.ok(/<html lang="en">/.test(en));
  let r = await get({ 'accept-language': 'es-MX,es;q=0.9,en;q=0.5' });
  const es = r.o as string;
  assert.match(r.h.get('vary')!, /Accept-Language/);
  assert.match(es, /data-lang="es"/);
  assert.match(es, /lang="es">Denunciar esta página</);
  assert.ok(es.includes(`Escribe a ${X} Moor`));
  assert.ok(es.includes('>Libro de visitas<'), 'a title nobody changed');
  assert.ok(es.includes('Bowls from *'), 'the words of the owner');
  /* nothing of Canopy stays in English: every text is changed, the owner's, or the same in both */
  const same =
    /^(bank$|Feb$|Leave this empty|Instagram|WhatsApp|YouTube|Google|Ko-fi|UPI|Canopy|GBP|No|Potter|zq)|Zq|zq|LS1|\.example/;
  for (const tongue of ['es', 'pt', 'hi', 'id', 'fr', 'de']) {
    const all = texts((await get({ 'accept-language': tongue })).o as string);
    const was = new Set(texts(en));
    const book = new Set(Object.values(books()[tongue]!));
    const left = [...new Set(all)].filter((t) => was.has(t) && !same.test(t) && !book.has(t));
    if (process.env.SHOW) console.log(tongue, left);
    else assert.deepEqual(left, [], tongue);
  }
  assert.ok(!/data-lang/.test((await get({ 'accept-language': 'en-GB,es;q=0.8' })).o));
  assert.ok(!/data-lang/.test((await get({ 'accept-language': 'ja' })).o));
  r = await get({}, '/zqmoor?lang=fr');
  assert.equal(r.s, 303);
  const ck = /canopy-lang=fr/.exec(r.h.get('set-cookie')!)![0];
  assert.match((await get({ cookie: ck, 'accept-language': 'es' })).o, /data-lang="fr"/);
  assert.equal((await get({}, '/zqmoor?lang=xx')).s, 200);
  r = await get({}, '/api/words/de');
  assert.equal(r.s, 200);
  assert.equal(
    JSON.parse(typeof r.o === 'string' ? r.o : JSON.stringify(r.o))['Message sent'],
    'Nachricht gesendet',
  );
  assert.equal((await get({}, '/api/words/xx')).s, 404);
  /* the easier page too */
  const easy = (await get({ cookie: 'canopy-easy=1', 'accept-language': 'de' })).o as string;
  const plain = texts((await get({ cookie: 'canopy-easy=1' })).o as string);
  const book = new Set(Object.values(books().de!));
  assert.deepEqual(
    [...new Set(texts(easy))].filter((t) => plain.includes(t) && !same.test(t) && !book.has(t)),
    [],
  );
});

test('a page that looks odd comes out whole', () => {
  const l = { name: 'Prices', line: '', services: [], info: {}, facts: [] } as unknown as Public;
  const h =
    '<html><head><title>Prices</title></head><body class="a"><h1>Prices</h1><p title="a > b">1 < 2</p><svg><path d="M0"/></svg><script>if (a<b) "Prices"</script><footer></footer></body></html>';
  const o = inTongue(h, 'de', l, 'x');
  assert.ok(o.includes('<h1>Prices</h1>') && o.includes('if (a<b) "Prices"') && o.includes('title="a > b"'));
  assert.ok(o.includes('?lang=en') && o.endsWith('</body></html>'));
});
