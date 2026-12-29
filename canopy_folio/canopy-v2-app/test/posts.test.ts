/* Newest posts: ten of them, tags to filter by, the most watched on top, and a link to each one. */
import assert from 'node:assert/strict';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { readFeed } from '../server/feeds.ts';
import { owner, start } from './home.ts';

const day = (n: number) => new Date(Date.now() - n * 864e5).toISOString();
const entry = (n: number, v: number, t: string) =>
  `<entry><title>Film ${n} ${t}</title><link rel="alternate" href="https://films.example/w/${n}"/><published>${day(n)}</published><category term="Weddings"/><media:group><media:description>Words</media:description><media:community><media:statistics views="${v}"/></media:community></media:group></entry>`;
const FILMS = `<feed xmlns="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">${Array.from({ length: 14 }, (_, i) => entry(i + 1, i === 6 ? 90210 : i === 12 ? 9e9 : 150 + i, i % 2 ? '#behindthescenes' : '')).join('')}</feed>`;
const NOTES = `<rss><channel>${[1, 2, 3, 4, 5].map((n) => `<item><title>Note ${n} &lt;script&gt;</title><link>https://notes.example/${n}</link><pubDate>${new Date(Date.now() - n * 36e5).toUTCString()}</pubDate><category>"><img onerror=1></category><category>press</category></item>`).join('')}</channel></rss>`;

test('two accounts, tags, the most watched first, and a link to each post', async () => {
  const c = await start();
  const me = c.browser();
  const [films, notes] = ['https://films.example/', 'https://notes.example/'];
  await owner(
    me,
    {
      job: 'Wedding photographer',
      name: 'Ada Moor',
      extra: [
        {
          k: 'feed',
          l: [
            { u: films, t: 'My films', b: '1' },
            { u: notes, t: 'My notes' },
          ],
        },
      ],
    },
    'adafilms',
  );
  const db = new DatabaseSync(path.join(c.dir, 'canopy.db'));
  db.exec('PRAGMA busy_timeout=8000');
  for (const [u, xml] of [
    [films, FILMS],
    [notes, NOTES],
  ])
    db.prepare(
      'INSERT OR REPLACE INTO feeds(url,feed,items,tried,good,fails,used) VALUES(?,?,?,?,?,0,?)',
    ).run(
      ...[u!, u! + 'feed', JSON.stringify(readFeed(xml!, u! + 'feed')), Date.now(), Date.now(), Date.now()],
    );
  db.close();
  const page = (await c.browser()('GET', '/adafilms')).o as string;
  const part = page.slice(page.indexOf('class="pfs"'));
  assert.equal(part.match(/<div class="npw"/g)?.length, 15, 'ten films and five notes');
  /* film 13 was watched more, but it is not among the ten newest */
  assert.ok(part.indexOf('Film 7') < part.indexOf('Film 1<'), 'most watched first');
  assert.match(part, /Most watched<\/em><b>Film 7/);
  assert.match(part, /90,210 views/);
  assert.match(part, /data-pf="n:0">My films</);
  assert.match(part, /data-pf="g:weddings">#weddings</);
  assert.match(part, /data-pf="g:behindthescenes"/);
  assert.match(part, /data-pf="g:press"/);
  assert.ok(!/<img onerror/.test(part) && !/Note 1 <script/.test(part));
  const ids = [...part.matchAll(/id="post-([a-z0-9]+)"/g)].map((x) => x[1]);
  assert.equal(new Set(ids).size, 15);
  assert.ok(part.includes(`data-pl="${ids[0]}"`));
  assert.match(part, /<summary>More posts</);
  /* the same page for programs */
  assert.equal((await c.browser()('GET', '/adafilms.json')).o.latest.length, 15);
});

test('a Pinterest board is a wall of pictures on the page', async () => {
  const c = await start();
  const me = c.browser();
  const board = 'https://www.pinterest.com/adamoor/jars/';
  await owner(me, { job: 'Potter', name: 'Ada Moor', extra: [{ k: 'feed', l: [{ u: board }] }] }, 'adajars');
  const db = new DatabaseSync(path.join(c.dir, 'canopy.db'));
  db.exec('PRAGMA busy_timeout=8000');
  const pins = Array.from({ length: 12 }, (_, i) => ({
    t: `Jar ${i} "<i>`,
    u: `https://www.pinterest.com/pin/${i + 1}/`,
    p: `/t/${String(i).padStart(32, '0')}`,
  }));
  const now = Date.now();
  db.prepare('INSERT OR REPLACE INTO feeds(url,feed,items,tried,good,fails,used) VALUES(?,?,?,?,?,0,?)').run(
    board,
    board,
    JSON.stringify(pins),
    now,
    now,
    now,
  );
  db.close();
  const page = String((await c.browser()('GET', '/adajars')).o);
  assert.equal(page.match(/class="pb1"/g)?.length, 9);
  assert.match(page, /The whole board/);
  assert.ok(!page.includes('<i>"') && !page.includes('only on Pinterest'));
  /* and the owner can add one: nothing says that it cannot be shown */
  assert.equal((await me('POST', '/api/feed', { u: board, look: true })).o.shut, undefined);
});
