/* Bringing in music and design work, and pages somebody saved because the website lets no program read them.
   Nobody is asked anything: a small server here plays the other websites. The people are made up. */
import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';
import { artist, band, designer, releases, shots } from '../server/folio.ts';
import { start } from './home.ts';

const album = (id: number, name: string, day: string) => ({
  wrapperType: 'collection',
  artistName: 'Ada Moor',
  collectionName: name,
  collectionViewUrl: `https://music.apple.com/gb/album/x/${id}?uo=4`,
  artworkUrl100: `https://is1-ssl.mzstatic.com/image/thumb/a/${id}.jpg/100x100bb.jpg`,
  releaseDate: day + 'T07:00:00Z',
});
const MUSIC = {
  results: [
    { wrapperType: 'artist', artistName: 'Ada Moor' },
    album(1, 'Kiln Songs', '2021-05-01'),
    album(2, 'Cold Glaze - Single', '2024-02-02'),
    album(3, 'Four Fires - EP', '2023-03-03'),
    { ...album(4, 'Elsewhere', '2024-01-01'), collectionViewUrl: 'javascript:alert(1)' },
  ],
};
const shot = (id: number, t: string) =>
  `<li data-thumbnail-id="${id}"><noscript><img src="https://cdn.dribbble.com/userupload/${id}/a.png?resize=400x0" alt="x"></noscript><a class="shot-thumbnail-link" href="/shots/${id}-Loom"></a><div class="shot-title">\n ${t}\n </div></li>`;
const DRIB = `<title>Ada Moor | Dribbble</title><meta property="og:title" content="Ada Moor" /><meta name="description" content="Ada Moor | Illustrator in Leeds. | Connect with them on Dribbble; the global community" />
  <a href="https://instagram.com/dribbble">Dribbble</a>${shot(11, 'Loom &amp; light')}${shot(12, 'Two cups')}${shot(12, 'Two cups')}`;
const other = http.createServer((q, r) => {
  if (q.url!.startsWith('/itunes.apple.com/lookup?id=123456&country=gb'))
    return void r.end(JSON.stringify(MUSIC));
  if (q.url!.startsWith('/itunes.apple.com/')) return void r.end('{"resultCount":0,"results":[]}');
  r.setHeader('content-type', 'text/html');
  if (q.url === '/dribbble.com/ada-moor') return void r.end(DRIB);
  if (q.url === '/ada.bandcamp.com/music') return void r.end('<title>Client Challenge</title>');
  if (q.url === '/lnk.html') return void r.end(LNK);
  r.statusCode = q.url === '/shut' ? 403 : 404;
  r.end();
});
const LNK = `<title>@ada Ada Moor · link in bio</title><meta property="og:title" content="@ada Ada Moor · link in bio"><meta property="og:description" content="@ada - Profile and social media links for ada">
  <a href="https://shop.example/pots"><div><img alt=""></div><div>Pots</div><div>Made on Tuesdays, sent on Fridays</div></a>
  <a href="https://www.reddit.com/submit?url=x">Reddit</a><a href="https://www.linkedin.com/sharing/share-offsite/?url=x">LinkedIn</a><a href="https://social-plugins.line.me/lineit/share?url=x">Line</a>
  <a href="https://advert.example/" style="display:none">Petrol prices</a><a hidden href="https://advert.example/2">More</a><a href="https://www.instagram.com/adamoor" aria-hidden="true">me</a>`;
let at = '';
before(async () => {
  await new Promise<void>((ok) => other.listen(0, '127.0.0.1', ok));
  at = 'localhost:' + (other.address() as AddressInfo).port;
});
after(() => other.close());

test('addresses at Apple Music, Dribbble and Bandcamp', () => {
  assert.deepEqual(artist('https://music.apple.com/gb/artist/ada-moor/123456'), { at: 'gb', id: '123456' });
  assert.deepEqual(artist('https://music.apple.com/artist/123456/'), { at: 'us', id: '123456' });
  for (const u of [
    'https://music.apple.com/gb/album/x/123456',
    'https://music.apple.com.evil.example/gb/artist/a/123456',
    'x',
  ])
    assert.equal(artist(u), null, u);
  assert.equal(designer('https://dribbble.com/ada-moor'), 'ada-moor');
  for (const u of ['https://dribbble.com/shots', 'https://dribbble.com/shots/1-a', 'https://x.example/ada'])
    assert.equal(designer(u), '', u);
  assert.equal(band('https://Ada.bandcamp.com/album/kiln'), 'ada');
  for (const u of [
    'https://daily.bandcamp.com/',
    'https://bandcamp.com/ada',
    'https://ada.bandcamp.com/api/x',
  ])
    assert.equal(band(u), '', u);
});

test('releases and shots: newest first, nothing twice, only their own addresses', () => {
  assert.deepEqual(
    releases(MUSIC.results).map((x) => [x.t, x.s]),
    [
      ['Cold Glaze', 'Single, 2024'],
      ['Four Fires', 'EP, 2023'],
      ['Kiln Songs', 'Album, 2021'],
    ],
  );
  assert.match(releases(MUSIC.results)[0]!.pic, /600x600bb\.jpg$/);
  assert.deepEqual(
    shots(DRIB).map((x) => x.t),
    ['Loom & light', 'Two cups'],
  );
  const t = performance.now();
  shots('data-thumbnail-id="'.repeat(20000) + '<a href="/shots/'.repeat(20000));
  assert.ok(performance.now() - t < 500);
});

const BAND = `<html><head><meta property="og:url" content="https://ada.bandcamp.com"><meta property="og:site_name" content="Ada Moor"></head><img src="https://f4.bcbits.com/img/1_21.jpg" class="band-photo">
  <p id="band-name-location"><span class="title">Ada Moor</span> <span class="location secondaryText">Leeds, UK</span></p><p id="bio-text">Songs from a cold kiln.</p>
  <ol id="band-links"><li><a href="https://www.instagram.com/adamoor">Instagram</a></li><li><a href="https://ada.example">Ada’s shop</a></li></ol>
  <ol><li data-item-id="1" class="music-grid-item square"><a href="/album/kiln-songs"><div class="art"><img src="https://f4.bcbits.com/img/a11_2.jpg"></div><p class="title">\n Kiln Songs\n </p></a></li></ol>
  <script type="application/ld+json">{"@type":"MusicAlbum","@id":"https://ada.bandcamp.com/album/kiln-songs","name":"Kiln Songs","image":"https://f4.bcbits.com/img/a11_10.jpg","albumRelease":[{"musicReleaseFormat":"DigitalFormat","offers":{"price":7,"priceCurrency":"GBP"}},{"musicReleaseFormat":"VinylFormat","offers":{"price":21.5,"priceCurrency":"GBP"}},{"musicReleaseFormat":"CDFormat","offers":{"price":"x","priceCurrency":"<b>"}}]}</script></html>`;
const BE = `<html><head><link rel="canonical" href="https://www.behance.net/adamoor"><meta property="og:title" content="Ada Moor on Behance"><meta property="og:description" content="Graphic designer in Leeds"></head>
  <a href="https://www.behance.net/gallery/12345/Tea-boxes?tracking=x"></a><img src="https://mir-s3-cdn-cf.behance.net/projects/404/a.jpg"><a href="https://www.behance.net/gallery/12345/Tea-boxes">Tea boxes</a>
  <script type="application/json">{"url":"https:\\/\\/www.behance.net\\/gallery\\/777123\\/A-caf%C3%A9","c":"https:\\/\\/mir-s3-cdn-cf.behance.net\\/projects\\/404\\/b.png"}</script></html>`;

test('over a real server: music, design, saved pages and link pages', async () => {
  const { browser } = await start({ CANOPY_IMPORT_TEST: at });
  const me = browser();
  const bring = async (b: object) => (await me('POST', '/api/import', b)).o;

  let r = await bring({ url: 'music.apple.com/gb/artist/ada-moor/123456' });
  assert.deepEqual(
    [r.name, r.job, r.feeds[0].t, r.feeds[0].posts.length],
    ['Ada Moor', 'Musician', 'New music', 3],
  );
  assert.equal(r.more[0].t, 'Apple Music');
  assert.ok(!JSON.stringify(r).includes('javascript:'));
  assert.match(
    (await bring({ url: 'music.apple.com/gb/artist/x/999999' })).error,
    /does not know that artist/,
  );

  r = await bring({ url: 'https://dribbble.com/ada-moor' });
  assert.deepEqual([r.name, r.line, r.job], ['Ada Moor', 'Illustrator in Leeds.', 'Illustrator']);
  assert.deepEqual(r.nets, { dribbble: 'https://dribbble.com/ada-moor' });
  assert.equal(r.feeds[0].posts[0].u, 'https://dribbble.com/shots/11-Loom');
  /* the list keeps itself up to date */
  assert.equal((await me('POST', '/api/feed', { u: 'https://dribbble.com/ada-moor' })).s, 401);

  /* a website that says no: what to do instead */
  assert.match((await bring({ url: 'ada.bandcamp.com' })).error, /save it as a file/);
  assert.match((await bring({ url: `http://${at}/shut` })).error, /save it as a file/);

  r = await bring({ file: BAND });
  assert.deepEqual([r.name, r.town, r.line], ['Ada Moor', 'Leeds, UK', 'Songs from a cold kiln.']);
  assert.deepEqual(r.own, [
    { t: 'Kiln Songs, download', p: '£7' },
    { t: 'Kiln Songs, vinyl', p: '£21.50' },
  ]);
  assert.deepEqual(
    r.more.map((x: { t: string; u: string }) => x.t + ' ' + x.u),
    [
      'Bandcamp https://ada.bandcamp.com',
      'Ada’s shop https://ada.example',
      'Kiln Songs https://ada.bandcamp.com/album/kiln-songs',
    ],
  );
  assert.equal(r.nets.instagram, 'https://www.instagram.com/adamoor');

  r = await bring({ file: BE });
  assert.deepEqual(
    [r.name, r.job, r.nets.behance],
    ['Ada Moor', 'Graphic designer', 'https://www.behance.net/adamoor'],
  );

  /* a link page: no share buttons, no hidden adverts, and a title without the sentence under it */
  r = await bring({ url: `http://${at}/lnk.html` });
  assert.equal(r.name, 'Ada Moor');
  assert.equal(r.line, '');
  assert.deepEqual(r.more, [{ t: 'Pots', u: 'https://shop.example/pots' }]);
  assert.deepEqual(
    Object.keys(r.nets).filter((k) => k !== 'web'),
    ['instagram'],
  );
  /* saved from a browser: the page itself says where it was, and that service is not the owner's website */
  r = await bring({
    file: '<!-- saved from url=(0024)https://heylink.me/ada/ -->' + LNK + '<a href="/privacy">Rules</a>',
  });
  assert.equal(r.nets.web, undefined);
  assert.equal(r.more.length, 1);
});

test('pictures from a saved page keep their names', async () => {
  const { fromBehance, fromBandcamp } = await import('../server/folio.ts');
  const h = { jobs: () => ['Graphic designer'], netOf: () => '', risky: () => false } as never;
  assert.deepEqual(fromBehance(BE, h)!.names, ['Tea boxes', 'A café']);
  assert.equal(fromBehance(BE, h)!.pics![1], 'https://mir-s3-cdn-cf.behance.net/projects/404/b.png');
  assert.deepEqual(fromBandcamp(BAND, h)!.pics, ['https://f4.bcbits.com/img/a11_10.jpg']);
  assert.equal(fromBehance('<html>' + 'behance.net/gallery/'.repeat(9999), h), null);
});
