/* Projects read from somebody's own website: the list of its pages, what robots.txt allows, and the page that shows them. */
import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';
import { owner, start } from './home.ts';

const asked: string[] = [];
let site: http.Server;
let at = '';
const page = (t: string, d: string, more = '') =>
  `<!doctype html><title>${t} | Moor Studio</title><meta property="og:site_name" content="Moor Studio"><meta property="og:title" content="${t} | Moor Studio"><meta content='${d}' name="description">${more}`;
const SITE: Record<string, () => string> = {
  '/moor.example/robots.txt': () =>
    `User-agent: greedy\nDisallow: /\n\nUser-agent: *\nDisallow: /work/secret\nDisallow: /*?draft=\nDisallow: /work/*/print$\nAllow: /work/\nSitemap: https://moor.example/map-index.xml`,
  '/moor.example/map-index.xml': () =>
    `<?xml version="1.0"?><sitemapindex><sitemap><loc>https://moor.example/pages.xml</loc></sitemap><sitemap><loc>https://other.example/pages.xml</loc></sitemap></sitemapindex>`,
  '/moor.example/pages.xml': () =>
    `<urlset>${[
      '/',
      '/about',
      '/work',
      '/work/mill-kitchen',
      '/work/secret-house',
      '/work/mill-kitchen/print',
      '/work/one?draft=1',
      '/projects/garden-room/',
      '/blog/hello',
      '/work/broken',
    ]
      .map((x) => `<url><loc>https://moor.example${x.replace('&', '&amp;')}</loc></url>`)
      .join('')}<url><loc>https://elsewhere.example/work/not-theirs</loc></url></urlset>`,
  '/moor.example/work/mill-kitchen': () =>
    page(
      'Mill &amp; kitchen',
      'Oak and brass in an old mill.',
      '<meta property="og:image" content="/mill.jpg">',
    ),
  '/moor.example/projects/garden-room/': () => page('Garden room', 'A &lt;b&gt;quiet&lt;/b&gt; room.'),
  '/bare.example/robots.txt': () => 'User-agent: *\nDisallow: /',
  '/bare.example/work': () => '<a href="/work/a">A</a>',
  '/list.example/made': () =>
    '<a href="made/chair">Chair</a><a href=\'made/desk#top\'>Desk</a><a href="/x">x</a>',
  '/list.example/made/chair': () => '<title>Chair</title>',
  '/list.example/made/desk': () => '<title>Desk — List</title>',
};
before(async () => {
  site = http.createServer((q, r) => {
    asked.push(q.url!);
    const p = SITE[q.url!]?.();
    r.writeHead(p ? 200 : 404, { 'content-type': 'text/html' });
    r.end(p ? p.replaceAll('https://moor.example', `http://${at}/moor.example`) : '');
  });
  await new Promise<void>((ok) => site.listen(0, '127.0.0.1', ok));
  at = '127.0.0.1:' + (site.address() as AddressInfo).port;
});
after(() => site.close());

test('projects from a website', async () => {
  const c = await start({ CANOPY_IMPORT_TEST: at });
  const ana = c.browser();
  const D = {
    name: 'Ada Moor',
    job: 'Interior designer',
    about: 'person',
    town: 'Leeds',
    look: 'photo',
    services: ['Kitchens'],
    msg: true,
  };
  const { page: mine } = await owner(ana, D, 'ada-moor');
  assert.equal((await c.browser()('POST', '/api/goods', { k: 'story', u: 'moor.example' })).s, 401);

  const o = await ana('POST', '/api/goods', { k: 'story', u: 'moor.example' });
  assert.equal(o.s, 200, JSON.stringify(o.o));
  assert.deepEqual(
    o.o.l.map((x: any) => x.t),
    ['Mill & kitchen', 'Garden room'],
  );
  assert.equal(o.o.l[0].b, 'Oak and brass in an old mill.');
  assert.match(o.o.l[0].pic, /\/mill\.jpg$/);
  assert.equal(o.o.l[1].b, 'A quiet room.');
  /* nothing the website keeps for itself was asked for, and no other website */
  assert.ok(!asked.some((x) => /secret|print|draft|elsewhere|other\.example|blog/.test(x)), asked.join('\n'));

  const no = await ana('POST', '/api/goods', { k: 'story', u: 'bare.example/work' });
  assert.equal(no.s, 400);
  assert.ok(!asked.includes('/bare.example/work'));
  const l = await ana('POST', '/api/goods', { k: 'story', u: 'list.example/made' });
  assert.deepEqual(
    l.o.l.map((x: any) => x.t),
    ['Chair', 'Desk'],
  );
  for (const u of ['', '127.0.0.1/work', 'http://localhost:1/work', 'javascript:alert(1)'])
    assert.equal((await ana('POST', '/api/goods', { k: 'story', u })).s, 400, u);

  /* on the page: a link to the whole story, never one that runs something */
  const s = await ana('PUT', '/api/draft', {
    rev: mine.rev,
    draft: {
      ...D,
      story: [
        { t: 'Mill kitchen', b: 'Oak and brass.', u: 'https://moor.example/work/mill-kitchen' },
        { t: 'Bad one', u: 'javascript:alert(1)' },
        { t: 'Odd one', u: 'https://10.0.0.1/x' },
      ],
    },
  });
  assert.equal(s.s, 200);
  assert.equal((await ana('POST', '/api/publish', { rev: s.o.page.rev, handle: 'ada-moor' })).s, 200);
  const h = String((await c.browser()('GET', '/ada-moor')).bytes);
  assert.match(
    h,
    /<a class="pju" href="https:\/\/moor\.example\/work\/mill-kitchen"[^>]*rel="noopener">Read all of it/,
  );
  assert.equal(h.split('class="pju"').length, 2);
  assert.ok(!h.includes('javascript:alert'));
});
