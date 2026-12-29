/* Accounts somebody connects: Instagram, TikTok, YouTube, Spotify, ORCID and Google Business.
   A small server here plays all of them. The people are made up. */
import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { after, before, test } from 'node:test';
import { owner, start } from './home.ts';

let at = '';
/** Every question asked, with its key. */
const asked: { p: string; q: URLSearchParams; b: URLSearchParams; key: string }[] = [];
let turn = 0;
let shutIg = false;
let song: object | null = null;
/* a small real picture, so that it can be kept */
const DOT = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);
const answer = (p: string, q: URLSearchParams, b: URLSearchParams, key: string): object | number => {
  /* the code says whose account it is */
  const who = (b.get('code') || '').replace(/#_$/, '');
  switch (p) {
    case 'api.instagram.com/oauth/access_token':
      return b.get('client_secret') === 'ig-secret'
        ? { data: [{ access_token: 'short-' + who, user_id: 17 }] }
        : 400;
    case 'graph.instagram.com/access_token':
      return { access_token: q.get('access_token')!.replace('short', 'long'), expires_in: 5184000 };
    case 'graph.instagram.com/v27.0/me':
      return shutIg ? 401 : { user_id: '17841', username: 'Ada.Moor', followers_count: 12480 };
    case 'graph.instagram.com/v27.0/me/media':
      return {
        data: [
          {
            caption: 'First kiln of the year\n#clay',
            media_type: 'IMAGE',
            media_url: `http://${at}/cdn/a.png`,
            permalink: 'https://www.instagram.com/p/AAA/',
            timestamp: '2026-11-02T10:00:00+0000',
            like_count: 600,
            comments_count: 24,
          },
          { media_type: 'VIDEO', permalink: 'javascript:alert(1)', timestamp: 'x' },
        ],
      };
    case 'open.tiktokapis.com/v2/oauth/token/':
      turn++;
      return { access_token: 'tt-' + turn, refresh_token: 'ttr-' + turn, expires_in: 86400 };
    case 'open.tiktokapis.com/v2/user/info/':
      return {
        data: { user: { open_id: 'o1', username: 'adamoor', follower_count: 1000 } },
        error: { code: 'ok' },
      };
    case 'open.tiktokapis.com/v2/video/list/':
      return {
        data: {
          videos: [
            {
              title: '',
              video_description: 'Trimming a bowl',
              share_url: 'https://www.tiktok.com/@adamoor/video/1',
              cover_image_url: '',
              create_time: 1761990000,
              like_count: 90,
              comment_count: 10,
              view_count: 5000,
            },
          ],
        },
        error: { code: 'ok' },
      };
    case 'accounts.spotify.com/api/token':
      return { access_token: 'sp', refresh_token: 'spr', expires_in: 3600 };
    case 'api.spotify.com/v1/me':
      return {
        id: 'ada',
        display_name: 'Ada',
        external_urls: { spotify: 'https://open.spotify.com/user/ada' },
      };
    case 'api.spotify.com/v1/me/player/currently-playing':
      return song || 204;
    case 'orcid.org/oauth/token':
      return { orcid: '0000-0002-1825-0097', name: 'Ada Moor', access_token: 'x' };
    case 'oauth2.googleapis.com/token':
      return { access_token: 'go', refresh_token: 'gor', expires_in: 3600 };
    case 'youtube.googleapis.com/youtube/v3/channels':
      return {
        items: [
          {
            id: 'UCada00000000000000000',
            snippet: { title: 'Ada throws', customUrl: '@adathrows' },
            statistics: { subscriberCount: '2500' },
            contentDetails: { relatedPlaylists: { uploads: 'UUada' } },
          },
        ],
      };
    case 'youtube.googleapis.com/youtube/v3/playlistItems':
      return {
        items: [
          {
            snippet: {
              title: 'A tall vase',
              publishedAt: '2026-10-01T10:00:00Z',
              resourceId: { videoId: 'abcdefghijk' },
            },
          },
        ],
      };
    case 'youtube.googleapis.com/youtube/v3/videos':
      return { items: [{ statistics: { viewCount: '800', likeCount: '70', commentCount: '10' } }] };
    case 'mybusinessaccountmanagement.googleapis.com/v1/accounts':
      return { accounts: [{ name: 'accounts/1', accountName: 'Moor Pots' }] };
    case 'mybusinessbusinessinformation.googleapis.com/v1/accounts/1/locations':
      return {
        locations: [
          {
            name: 'locations/9',
            title: 'Moor Pots',
            storefrontAddress: { addressLines: ['1 Mill Lane'], locality: 'Leeds' },
          },
          { name: 'locations/../../x', title: 'Not a place' },
        ],
      };
    case 'mybusinessbusinessinformation.googleapis.com/v1/locations/9':
      return {
        name: 'locations/9',
        title: 'Moor Pots',
        phoneNumbers: { primaryPhone: '+441130000000' },
        categories: { primaryCategory: { displayName: 'Pottery' } },
        storefrontAddress: { addressLines: ['1 Mill Lane'], locality: 'Leeds' },
        regularHours: {
          periods: [
            { openDay: 'MONDAY', openTime: { hours: 9 }, closeDay: 'MONDAY', closeTime: { hours: 17 } },
          ],
        },
        metadata: { mapsUri: 'https://maps.google.com/?cid=1' },
      };
    case 'mybusiness.googleapis.com/v4/accounts/1/locations/9/media':
      return {
        mediaItems: [
          {
            mediaFormat: 'PHOTO',
            googleUrl: `http://${at}/cdn/logo.png`,
            locationAssociation: { category: 'LOGO' },
          },
          {
            mediaFormat: 'PHOTO',
            googleUrl: `http://${at}/cdn/b.png`,
            locationAssociation: { category: 'COVER' },
          },
        ],
      };
    case 'mybusiness.googleapis.com/v4/accounts/1/locations/9/reviews':
      return {
        averageRating: 4.84,
        totalReviewCount: 31,
        reviews: [
          {
            comment: 'Lovely mugs, and a kind shop.',
            starRating: 'FIVE',
            reviewer: { displayName: 'Bo Lind' },
          },
          { comment: 'It was shut when I came by.', starRating: 'TWO', reviewer: { displayName: 'Cy' } },
        ],
      };
  }
  return 404;
};
const web = http.createServer(async (q, r) => {
  let s = '';
  for await (const d of q) s += d;
  const u = new URL('http://x' + q.url);
  const p = u.pathname.slice(1);
  if (p.startsWith('cdn/')) return void r.writeHead(200, { 'content-type': 'image/png' }).end(DOT);
  const key = q.headers.authorization || u.searchParams.get('access_token') || '';
  const b = new URLSearchParams(s);
  asked.push({ p, q: u.searchParams, b, key });
  const o = answer(p, u.searchParams, b, key);
  if (typeof o === 'number') r.writeHead(o).end();
  else r.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(o));
});
before(async () => {
  await new Promise<void>((ok) => web.listen(0, '127.0.0.1', ok));
  at = '127.0.0.1:' + (web.address() as AddressInfo).port;
});
after(() => web.close());

const KEYS = {
  ...{ INSTAGRAM_CLIENT_ID: 'ig', INSTAGRAM_CLIENT_SECRET: 'ig-secret' },
  ...{ TIKTOK_CLIENT_ID: 'tt', TIKTOK_CLIENT_SECRET: 'tt-secret' },
  ...{ SPOTIFY_CLIENT_ID: 'sp', SPOTIFY_CLIENT_SECRET: 'sp-secret' },
  ...{ ORCID_CLIENT_ID: 'or', ORCID_CLIENT_SECRET: 'or-secret' },
  ...{ GOOGLE_CLIENT_ID: 'go', GOOGLE_CLIENT_SECRET: 'go-secret', GOOGLE_YOUTUBE: '1', GOOGLE_BUSINESS: '1' },
};
type Home = Awaited<ReturnType<typeof start>>;
/** A browser that keeps every cookie, and goes to the network and back. */
const person = (home: Home) => {
  const ask = home.browser();
  const jar = new Map<string, string>();
  const go = async (m: string, u: string, b?: unknown) => {
    const cookie = [...jar].map(([k, v]) => k + '=' + v).join('; ');
    const r = await ask(m, u, b, { cookie });
    for (const c of r.h.getSetCookie()) {
      const [, k, v] = /^([^=]+)=([^;]*)/.exec(c)!;
      if (v) jar.set(k!, v);
      else jar.delete(k!);
    }
    return r;
  };
  const connect = async (k: string, code = 'c', change: (u: URLSearchParams) => void = () => {}) => {
    const a = await go('GET', '/auth/' + k);
    const to = new URL(a.h.get('location')!);
    const q = new URLSearchParams({ state: to.searchParams.get('state')!, code });
    change(q);
    return {
      to,
      back: (await go('GET', `/auth/${k}/callback?${q}`)).h.get('location'),
    };
  };
  return { go, connect };
};
const DRAFT = {
  name: 'Ada Moor',
  job: 'Potter',
  about: 'person',
  town: 'Leeds',
  look: 'photo',
  list: true,
  cc: 'GB',
  links: {
    instagram: 'https://www.instagram.com/ada.moor/',
    tiktok: 'https://www.tiktok.com/@adamoor',
    youtube: 'https://www.youtube.com/@adathrows',
  },
  email: 'ada@a.example',
};

test('connected accounts, from the first tap to the page', async () => {
  const home = await start({ CANOPY_IMPORT_TEST: at, ...KEYS });
  const { go, connect } = person(home);
  const page = async () => (await home.browser()('GET', '/ada')).o as string;
  assert.equal((await go('GET', '/auth/instagram')).h.get('location'), '/', 'nobody is signed in');
  assert.equal((await go('POST', '/api/tie', { k: 'instagram', drop: true })).s, 401);
  await owner(go as never, DRAFT, 'ada');
  let me = (await go('GET', '/api/me')).o;
  assert.deepEqual(me.ties.map((x: any) => x.id).sort(), [
    'business',
    'instagram',
    'orcid',
    'spotify',
    'tiktok',
    'youtube',
  ]);
  assert.ok(!(await page()).includes('verified'));

  /* somebody else's answer, no answer, or the same answer twice */
  let r = await connect('instagram', 'c', (q) => q.set('state', 'x'.repeat(32)));
  assert.equal(r.back, '/?tie=failed&at=instagram');
  r = await connect('instagram', 'c', (q) => (q.delete('code'), q.set('error', 'access_denied')));
  assert.equal(r.back, '/?tie=no&at=instagram');

  r = await connect('instagram');
  assert.equal(r.back, '/?tie=ok&at=instagram');
  assert.ok(r.to.pathname.endsWith('/oauth/authorize'));
  assert.deepEqual(
    [r.to.searchParams.get('scope'), r.to.searchParams.get('redirect_uri')],
    ['instagram_business_basic', home.base + '/auth/instagram/callback'],
  );
  me = (await go('GET', '/api/me')).o;
  assert.deepEqual(
    me.user.ties.map((x: any) => [x.k, x.who, x.n, x.show, x.again]),
    [['instagram', '@Ada.Moor', 12480, false, false]],
  );
  assert.ok(!JSON.stringify(me).includes('long-c'), 'a key never leaves the server');
  /* and in the database it is locked */
  const db = new DatabaseSync(path.join(home.dir, 'canopy.db'));
  const keys = () => db.prepare("SELECT keys FROM ties WHERE k='instagram'").get() as { keys: string };
  assert.ok(keys().keys && !keys().keys.includes('long'));

  /* the tick appears, the number only when the owner wants it */
  assert.match(await page(), /Instagram @Ada\.Moor, verified<\/li>/);
  await go('POST', '/api/tie', { k: 'instagram', show: true });
  assert.match(await page(), /Instagram @Ada\.Moor, 12\.5K followers<\/li>/);
  const told = (await home.browser()('GET', '/ada.json')).o;
  assert.deepEqual([told.verified_accounts[0].on, told.verified_accounts[0].followers], ['Instagram', 12480]);

  /* the same account cannot give two people a tick */
  const bo = person(home);
  await owner(bo.go as never, { ...DRAFT, name: 'Bo' }, 'bolind');
  assert.equal((await bo.connect('instagram')).back, '/?tie=used&at=instagram');
  assert.ok(!((await home.browser()('GET', '/bolind')).o as string).includes(', verified'));

  /* newest posts of a network that shows them to nobody else */
  const u = 'https://www.instagram.com/ada.moor';
  assert.ok((await bo.go('POST', '/api/feed', { u })).o.shut);
  const f = (await go('POST', '/api/feed', { u })).o;
  assert.equal(f.shut, undefined);
  assert.deepEqual(
    f.posts.map((x: any) => [x.t, x.u]),
    [['First kiln of the year #clay', 'https://www.instagram.com/p/AAA/']],
  );

  /* TikTok, YouTube and ORCID */
  assert.equal((await connect('tiktok')).back, '/?tie=ok&at=tiktok');
  assert.equal((await connect('youtube')).back, '/?tie=ok&at=youtube');
  assert.equal((await connect('orcid')).back, '/?tie=ok&at=orcid');
  let h = await page();
  assert.match(h, /TikTok @adamoor, verified/);
  assert.match(h, /YouTube Ada throws, verified/);
  assert.ok(!h.includes('ORCID,'), 'its address is not on the page');
  me = (await go('GET', '/api/me')).o;
  const yt = me.user.ties.find((x: any) => x.k === 'youtube');
  assert.deepEqual([yt.n, yt.views, yt.rate], [2500, 800, 10]);

  /* a key of TikTok changes with every use, and is asked for before it runs out */
  db.prepare("UPDATE ties SET tried=0 WHERE k='tiktok'").run();
  await page();
  for (let i = 0; i < 40 && !(db.prepare("SELECT tried FROM ties WHERE k='tiktok'").get() as any).tried; i++)
    await new Promise((ok) => setTimeout(ok, 50));

  /* the song: off until the owner wants it, and a visitor never asks Spotify */
  assert.equal((await connect('spotify')).back, '/?tie=ok&at=spotify');
  song = {
    is_playing: true,
    currently_playing_type: 'track',
    item: {
      name: 'Clay',
      artists: [{ name: 'The Kilns' }],
      external_urls: { spotify: 'https://open.spotify.com/track/1' },
    },
  };
  const see = home.browser();
  assert.deepEqual((await see('GET', '/api/playing?of=ada')).o, {});
  assert.ok(!(await page()).includes('data-npl hidden'));
  await go('POST', '/api/tie', { k: 'spotify', show: true });
  assert.ok((await page()).includes('data-npl hidden'));
  for (let i = 0; i < 5; i++)
    assert.deepEqual((await see('GET', '/api/playing?of=ada')).o, {
      t: 'Clay',
      by: 'The Kilns',
      u: 'https://open.spotify.com/track/1',
    });
  assert.equal(asked.filter((x) => x.p.endsWith('currently-playing')).length, 1);
  assert.deepEqual((await see('GET', '/api/playing?of=bolind')).o, {});

  /* they took our access away there: said once, and it can be connected again */
  shutIg = true;
  db.prepare("UPDATE ties SET tried=0 WHERE k='instagram'").run();
  await page();
  let again = false;
  for (let i = 0; i < 60 && !again; i++) {
    await new Promise((ok) => setTimeout(ok, 50));
    again = (await go('GET', '/api/me')).o.user.ties.find((x: any) => x.k === 'instagram').again;
  }
  assert.ok(again);
  assert.ok(!(await page()).includes('Instagram @Ada.Moor'), 'no tick without proof');
  shutIg = false;
  assert.equal((await connect('instagram')).back, '/?tie=ok&at=instagram');
  assert.match(await page(), /Instagram @Ada\.Moor, 12\.5K/);

  /* disconnecting takes everything away that was read with it */
  assert.ok(db.prepare("SELECT 1 FROM feeds WHERE url LIKE '%instagram%'").get());
  await go('POST', '/api/tie', { k: 'instagram', drop: true });
  assert.ok(!db.prepare("SELECT 1 FROM feeds WHERE url LIKE '%instagram%'").get());
  h = await page();
  assert.ok(!h.includes('Instagram @'));
  db.close();
});

test('a business on Google, with its hours, photos and reviews', async () => {
  const home = await start({ CANOPY_IMPORT_TEST: at, ...KEYS });
  const { go, connect } = person(home);
  await owner(go as never, DRAFT, 'pots');
  assert.equal((await go('GET', '/api/tie/places')).s, 400);
  assert.equal((await connect('business')).back, '/?tie=ok&at=business');
  assert.ok(!((await home.browser()('GET', '/pots')).o as string).includes('verified'));
  const { places } = (await go('GET', '/api/tie/places')).o;
  assert.deepEqual(places, [{ id: 'accounts/1/locations/9', t: 'Moor Pots', a: '1 Mill Lane, Leeds' }]);
  assert.equal((await go('POST', '/api/import', { tie: 'accounts/1/../x' })).s, 400);
  const o = (await go('POST', '/api/import', { tie: places[0]!.id })).o;
  assert.equal(o.name, 'Moor Pots');
  assert.deepEqual(
    o.said.map((x: any) => [x.t, x.r, x.s]),
    [['Bo Lind', 5, 'Google']],
  );
  assert.deepEqual([o.score.v, o.score.n], ['4.8', '31']);
  assert.ok(JSON.stringify(o).includes('Mon'));
  assert.ok(!JSON.stringify(o).includes('logo.png'));
});

test('without keys nothing is offered', async () => {
  const home = await start({ CANOPY_IMPORT_TEST: at });
  const { go } = person(home);
  await owner(go as never, DRAFT, 'ada');
  assert.deepEqual((await go('GET', '/api/me')).o.ties, []);
  assert.equal((await go('GET', '/auth/instagram')).h.get('location'), '/?auth=off');
});
