/* Small signs of life: applause, live now, prices in other money, lists from elsewhere, and one page for different people. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { after, test } from 'node:test';
import { readFeed } from '../server/feeds.ts';
import { readList } from '../src/csv.ts';
import { shutOn } from '../src/reads.ts';
import { owner, start } from './home.ts';

const D = {
  name: 'Nora Finch',
  job: 'Interior designer',
  about: 'person',
  town: 'Toronto',
  look: 'photo',
  list: true,
};
const day = (d: number) => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10);

/* a small web of its own: a bank, a shop, another shop, a ticket page and a newsletter */
const web = async () => {
  const ld = (o: unknown) => `<html><script type="application/ld+json">${JSON.stringify(o)}</script></html>`;
  const s = http.createServer((q, r) => {
    const at = q.url!;
    const say = (t: string, type = 'text/html'): void =>
      void r.writeHead(200, { 'content-type': type }).end(t);
    if (at.includes('eurofxref')) {
      return say(
        `<Cube time='${day(0)}'>${['USD 1.10', 'GBP 0.85', 'CAD 1.50', 'JPY 160', 'CHF 0.95', 'SEK 11'].map((x) => `<Cube currency='${x.slice(0, 3)}' rate='${x.slice(4)}'/>`).join('')}</Cube>`,
        'text/xml',
      );
    }
    if (at.startsWith('/products.json')) return void r.writeHead(404).end();
    if (at === '/shop.example/art')
      return say(
        ld({
          '@graph': [
            {
              '@type': 'Product',
              name: 'Blue <b>door</b>',
              offers: { price: '240.00', priceCurrency: 'GBP', availability: 'https://schema.org/SoldOut' },
              url: 'javascript:alert(1)',
            },
            { '@type': 'VisualArtwork', name: 'Tide', artMedium: 'Oil on linen', url: '/tide' },
          ],
        }),
      );
    if (at === '/tickets.example/dates')
      return say(
        ld([
          {
            '@type': 'MusicEvent',
            name: 'Late show',
            startDate: day(30) + 'T20:30:00+05:30',
            location: { name: 'The Loft', address: { addressLocality: 'York' } },
          },
          { '@type': 'Event', name: 'Long ago', startDate: '2021-01-01' },
        ]),
      );
    r.writeHead(404).end();
  });
  await new Promise<void>((ok) => s.listen(0, '127.0.0.1', ok));
  after(() => s.close());
  return '127.0.0.1:' + (s.address() as { port: number }).port;
};
const LETTERS = `<rss><channel><item><title>On quiet rooms</title><link>https://letters.example/1</link><pubDate>${new Date().toUTCString()}</pubDate><description><![CDATA[<p>The first room I ever painted was grey. Everybody asked why, and I had no good answer for a very long time.</p><script>bad()</script>]]></description></item></channel></rss>`;

test('a list from a file', () => {
  const menu = readList('Item;Preis;Category\nSoup;6,50;Starters\nPie;12;Mains', 'price');
  assert.equal(menu.length, 2, 'a name on top is enough');
  const p = readList(
    'Item,Price,Category\n"Soup, of the day",6.50,Starters\nPie,12.00,Mains\nPie,12.00,Mains',
    'price',
  );
  assert.deepEqual(p, [
    { t: 'Soup, of the day', p: '6.50', g: 'Starters' },
    { t: 'Pie', p: '12', g: 'Mains' },
  ]);
  const s = readList(
    'Handle,Title,Body (HTML),Variant Price,Image Src,Status\nbowl,Bowl,<p>Moss &amp; clay</p>,26.00,https://cdn.example/b.jpg,active\nbowl,,,28.00,,\nold,Old,,9,,draft',
    'shop',
  );
  assert.deepEqual(s, [{ t: 'Bowl', p: '26', d: 'Moss & clay', pic: 'https://cdn.example/b.jpg' }]);
  const g = readList('Event,Date,Time,Venue\nOpen night,25/03/2031,7:30 pm,Mill Lane\nNo day,soon,,', 'gig');
  assert.deepEqual(g, [{ t: 'Open night', at: '2031-03-25T19:30Z', p: 'Mill Lane' }]);
  assert.deepEqual(readList('hello', 'gig'), []);
  assert.equal(shutOn('https://www.instagram.com/x'), 'Instagram');
  assert.equal(shutOn('instagram.com.evil.example/x'), '');
});

test('one page for different people, and its signs of life', async () => {
  const at = await web();
  const c = await start({ CANOPY_IMPORT_TEST: at });
  const nora = c.browser();
  const any = c.browser();
  const o = await owner(
    nora,
    {
      ...D,
      msg: true,
      order: true,
      clap: true,
      fx: 'CAD',
      links: { twitch: 'norafinch' },
      bye: { t: 'Thank you', u: 'https://example.com/thanks', g: '1' },
      story: [{ t: 'The mill house', d: 'Two years of work' }],
      extra: [
        { k: 'price', l: [{ t: 'First visit', p: '$90' }], say: 'Prices are without tax' },
        { k: 'gig', own: true, l: [{ t: 'Open studio', at: day(20) + 'T10:00Z' }] },
        { k: 'note', l: [{ t: 'On grey', d: 'Grey is not one colour.' }] },
        { k: 'week', l: [{ t: 'Own studio', d: '2019' }], when: { q: 'work' } },
        { k: 'say', l: [{ d: 'Lovely.', t: 'Only Canada' }], when: { l: 'ca' } },
        { k: 'num', l: [{ t: 'Not yet', v: '12' }], when: { a: day(9) } },
        { k: 'news', l: [{ t: 'My letter', u: 'https://letters.example/' }] },
        { k: 'pack', l: [{ t: 'Members', p: '$9', u: 'patreon.com/nora' }] },
      ],
    },
    'nora',
  );
  const D1 = o.page.draft;
  assert.equal(D1.fx, 'CAD');
  assert.equal(D1.bye.g, '1');

  /* who sees what */
  const see = async (u: string, lang = 'en-GB') =>
    (await any('GET', u, undefined, { 'accept-language': lang })).o as string;
  let h = await see('/nora');
  assert.match(h, /data-fx="CAD"/);
  assert.match(h, /href="\/nora\/[a-z-]+"/, 'a part of its own is one line that opens it');
  assert.doesNotMatch(h, /Own studio|Only Canada|Not yet|without tax/);
  assert.match(await see('/nora?to=work'), /Own studio/);
  assert.doesNotMatch(await see('/nora?to=other'), /Own studio/);
  assert.match(await see('/nora', 'fr-CA,fr;q=0.8'), /Only Canada/);
  h = await see('/nora?lens=client');
  assert.ok(h.indexOf('bx-price') > 0 && h.indexOf('bx-price') < h.indexOf('bx-note'));
  assert.equal((await any('GET', '/nora?lens=%3Cscript%3E')).s, 200);

  /* its own address, and the menu of one table */
  const own = /href="(\/nora\/[a-z-]+)"/.exec(await see('/nora'))![1]!;
  h = await see(own);
  assert.match(h, /Open studio/);
  assert.doesNotMatch(h, /On grey/);
  assert.match(h, new RegExp(`rel="canonical" href="[^"]*${own}"`));
  h = await see('/nora/table/7');
  assert.match(h, /data-table="7"/);
  assert.match(h, /First visit/);
  assert.match(h, /name="robots" content="noindex/);
  assert.equal((await any('GET', '/nora/table/%22%3E')).s, 404);
  h = await see('/nora/tables?n=999');
  assert.equal(h.match(/<figure>/g)?.length, 60);

  /* assistants get the words for them, and nothing that shows only to some */
  const j = (await any('GET', '/nora.json')).o;
  assert.match(JSON.stringify(j.owner_notes), /without tax/);
  assert.doesNotMatch(JSON.stringify(j), /Only Canada|Own studio|Not yet/);

  /* applause: only for what is there, and back again */
  const clap = (what: string, more = {}) =>
    any('POST', '/api/clap', { to: 'nora', what, kind: 'clap', ...more });
  assert.equal((await clap('project:The mill house')).o.n, 1);
  assert.equal((await clap('project:The mill house')).o.n, 2);
  assert.equal((await clap('project:The mill house', { off: true })).o.n, 1);
  assert.equal((await clap('project:Something else')).s, 404);
  assert.equal((await clap('note:On grey', { kind: 'boo' })).s, 404);
  assert.match(await see('/nora'), /data-clap="note:On grey"/);

  /* live now: only on an account of the page, and only for a while */
  assert.equal((await any('POST', '/api/air', { url: 'https://www.twitch.tv/norafinch' })).s, 401);
  assert.equal((await nora('POST', '/api/air', { url: 'https://evil.example' })).s, 400);
  const air = await nora('POST', '/api/air', { url: 'https://www.twitch.tv/norafinch', hours: 900 });
  assert.equal(air.s, 200, JSON.stringify(air.o));
  assert.ok(air.o.page.alive.air.until < Date.now() + 2.1 * 36e5);
  assert.match(await see('/nora'), /class="airb"/);
  await nora('POST', '/api/air', { off: true });
  assert.doesNotMatch(await see('/nora'), /class="airb"/);

  /* money: the page asks Canopy, never a bank */
  const m = (await any('GET', '/api/rates')).o;
  assert.equal(m.r.CAD, 1.5);
  assert.equal(m.r.EUR, 1);

  /* lists from elsewhere */
  assert.equal((await any('POST', '/api/goods', { u: at + '/art', k: 'shop' })).s, 401);
  let g = await nora('POST', '/api/goods', { u: 'shop.example/art', k: 'shop' });
  assert.equal(g.s, 200, JSON.stringify(g.o));
  assert.equal(g.o.l[0].p, '£240');
  assert.equal(g.o.l[0].s, '1');
  assert.equal(g.o.l[0].u, undefined);
  assert.doesNotMatch(g.o.l[0].t, /</);
  assert.equal(g.o.l[1].d, 'Oil on linen');
  g = await nora('POST', '/api/goods', { u: 'https://tickets.example/dates', k: 'gig' });
  assert.deepEqual(g.o.l, [{ t: 'Late show', at: day(30) + 'T20:30Z', p: 'The Loft, York' }]);
  assert.equal((await nora('POST', '/api/goods', { u: 'shop.example/none', k: 'shop' })).s, 400);
  for (const u of ['http://127.0.0.1:1/x', 'http://169.254.169.254/latest', 'file:///c:/x'])
    assert.equal((await nora('POST', '/api/goods', { u, k: 'shop' })).s, 400, u);

  /* networks that show their posts only themselves */
  g = await nora('POST', '/api/feed', { u: 'instagram.com/nora' });
  assert.equal(g.o.shut, 'Instagram');

  /* the newest letter, once it has been read */
  const db = new DatabaseSync(
    path.join(
      c.dir,
      fs.readdirSync(c.dir).find((f) => /\.db$|\.sqlite$/.test(f))!,
    ),
  );
  db.prepare('INSERT OR REPLACE INTO feeds(url,feed,items,tried,good,fails,used) VALUES(?,?,?,?,?,0,?)').run(
    ...[
      'https://letters.example/',
      'https://letters.example/feed',
      JSON.stringify(readFeed(LETTERS, 'https://letters.example/feed')),
    ],
    ...[Date.now(), Date.now(), Date.now()],
  );
  db.close();
  h = await see('/nora');
  assert.match(h, /The first room I ever painted was grey/);
  assert.doesNotMatch(h, /bad\(\)/);
});
