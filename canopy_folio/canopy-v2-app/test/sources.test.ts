/* Bringing in a GitHub or ORCID page, several pages of one person at once, and where every item came from.
   Nobody is asked anything: a small server here plays all the other websites. The people are made up. */
import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';
import { coder, opening, pins, scholar, together, works } from '../server/sources.ts';
import type { Found } from '../server/import.ts';
import { owner, start } from './home.ts';

const pin = (at: string, about: string, lang: string, stars: string) =>
  `<li><div class="pinned-item-list-item-content"><a data-x="1" href="/${at}" id="1"><span>${at}</span></a>
  <p class="pinned-item-desc color-fg-muted">\n ${about}\n </p><p>${lang ? `<span itemprop="programmingLanguage">${lang}</span>` : ''}
  <svg aria-label="stars" role="img"><path d="M8 .25"/></svg>\n   ${stars}\n </p></div></li>`;
let stars = '1.2k';
const HUB = () =>
  `<title>ada</title><span class="p-name" itemprop="name">\n Ada Moor </span><div data-bio-text="Web developer in Leeds"></div>
  <li itemprop="social"><a href="https://www.instagram.com/adamoor">x</a></li>
  ${pin('ada/loom', 'Weaves &amp; tests <b>pages</b>', 'TypeScript', stars)}${pin('ada/bare', '', 'Rust', '7')}${pin('guild/kiln', 'x'.repeat(300), '', '1')}`;
const day = (y: string, m?: string) => ({ year: { value: y }, month: m ? { value: m } : null, day: null });
const paper = (t: string, y: string, ids: object[], url = '', journal = '') => ({
  'work-summary': [
    {
      title: { title: { value: t } },
      'journal-title': journal ? { value: journal } : null,
      'publication-date': day(y),
      'external-ids': { 'external-id': ids },
      url: url ? { value: url } : null,
    },
  ],
});
const id = (type: string, value: string, of = 'self') => ({
  'external-id-type': type,
  'external-id-value': value,
  'external-id-relationship': of,
});
const stay = (k: string, role: string, org: string, from: string, to = '') => ({
  summaries: [
    {
      [k]: {
        'role-title': role,
        organization: { name: org, address: { city: 'Leeds' } },
        'start-date': from ? day(from) : null,
        'end-date': to ? day(to) : null,
      },
    },
  ],
});
const RECORD = {
  person: {
    name: { 'given-names': { value: 'Ada' }, 'family-name': { value: 'Moor' }, 'credit-name': null },
    biography: { content: 'Ada studies how glazes crack. She has a kiln at home.' },
    'researcher-urls': {
      'researcher-url': [
        { 'url-name': 'Lab', url: { value: 'https://lab.example/ada' } },
        { 'url-name': 'x', url: { value: 'javascript:alert(1)' } },
      ],
    },
  },
  'activities-summary': {
    employments: {
      'affiliation-group': [stay('employment-summary', 'Lecturer', 'Leeds School of Clay', '2019')],
    },
    educations: { 'affiliation-group': [stay('education-summary', 'PhD', 'York', '2012', '2016')] },
    distinctions: { 'affiliation-group': [stay('distinction-summary', 'Kiln Medal', 'Guild', '2021')] },
    fundings: {
      group: [
        {
          'funding-summary': [
            {
              title: { title: { value: 'Cold glazes' } },
              'start-date': day('2020'),
              organization: { name: 'Clay Fund' },
            },
          ],
        },
      ],
    },
    works: {
      group: [
        paper('Old cracks', '2014', [id('doi', '10.5555/old')]),
        paper(
          'New cracks',
          '2024',
          [id('issn', '1', 'part-of'), id('doi', 'https://doi.org/10.5555/new')],
          '',
          'Clay Letters',
        ),
        paper('A talk', '2023', [], 'https://talks.example/1'),
        paper('A note', '2022', [], 'javascript:alert(1)'),
      ],
    },
  },
};
let hits: string[] = [];
let api = true;
const other = http.createServer((q, r) => {
  hits.push(q.url!);
  const html = (t: string) => void r.setHeader('content-type', 'text/html').end(t);
  if (q.url === '/github.com/ada') return html(HUB());
  if (q.url === '/api.github.com/users/ada' && api)
    return void r.end(
      JSON.stringify({
        login: 'ada',
        name: 'Ada Moor',
        bio: 'Web developer',
        location: 'Leeds',
        blog: 'ada.example',
        type: 'User',
      }),
    );
  if (q.url === '/raw.githubusercontent.com/ada/bare/HEAD/README.md')
    return void r.end(
      '# bare\n\n[![x](y)](z)\n\nA very small server for people who like quiet things.\n\n- a list',
    );
  if (q.url === '/pub.orcid.org/v3.0/0000-0002-1825-0097/record') return void r.end(JSON.stringify(RECORD));
  if (q.url!.startsWith('/api.openalex.org/authors/orcid:0000-0002-1825-0097'))
    return void r.end(
      JSON.stringify({
        id: 'https://openalex.org/A5000',
        orcid: 'https://orcid.org/0000-0002-1825-0097',
        works_count: 41,
        cited_by_count: 1204,
        summary_stats: { h_index: 14 },
      }),
    );
  if (q.url!.startsWith('/api.openalex.org/works?filter=author.id:A5000&')) {
    const by = (...l: string[]) =>
      ['A5000', ...l].map((x) => ({ author: { id: 'https://openalex.org/' + x, display_name: x } }));
    return void r.end(
      JSON.stringify({
        results: [
          { doi: 'https://doi.org/10.5555/NEW', cited_by_count: 12, authorships: by('Bo', 'Cy') },
          { doi: 'https://doi.org/10.5555/old', cited_by_count: 1, authorships: by('Bo') },
          { doi: null, cited_by_count: 3, authorships: by(...Array(30).fill('Di')) },
        ],
      }),
    );
  }
  if (q.url === '/ada.html')
    return html(
      '<title>Ada at home</title><meta property="og:site_name" content="Ada M"><meta name="description" content="Pots and pages."><a href="https://shop.example/pots">My pots</a><a href="https://lab.example/ada/">The lab</a><a href="https://www.instagram.com/adamoor/">me</a><a href="tel:+44 113 496 0000">Call</a>',
    );
  r.statusCode = q.url!.includes('linkedin') ? 999 : 404;
  r.end();
});
let at = '';
before(async () => {
  await new Promise<void>((ok) => other.listen(0, '127.0.0.1', ok));
  at = 'localhost:' + (other.address() as AddressInfo).port;
});
after(() => other.close());

test('only addresses of a person count, and an ORCID number has to add up', () => {
  assert.equal(coder('https://github.com/ada-moor/'), 'ada-moor');
  for (const u of [
    'https://github.com/pricing',
    'https://github.com/ada/loom',
    'https://github.com/-x',
    'https://github.com.evil.example/ada',
    'nonsense',
    'https://evil.example/github.com/ada',
  ])
    assert.equal(coder(u), '', u);
  assert.equal(scholar('https://orcid.org/0000-0002-1825-0097'), '0000-0002-1825-0097');
  assert.equal(scholar('https://www.orcid.org/0000-0002-9079-593x'), '0000-0002-9079-593X');
  for (const u of [
    'https://orcid.org/0000-0002-1825-0098',
    'https://orcid.org/signin',
    'https://orcid.org/0000-0002-1825-00977',
  ])
    assert.equal(scholar(u), '', u);
});

test('pinned projects, READMEs and published work, also when they are broken', () => {
  const l = pins(HUB());
  assert.deepEqual(l[0], {
    at: 'ada/loom',
    name: 'loom',
    about: 'Weaves & tests pages',
    lang: 'TypeScript',
    stars: '1.2k',
  });
  assert.equal(l.length, 3);
  assert.deepEqual(pins('pinned-item-list-item-content'.repeat(5000)), []);
  assert.equal(
    opening(
      '# T\n\n<p align="center"><img src="x"></p>\n\n```\ncode here for you all\n```\n\nReal words about **this** [thing](https://x.example) here.',
    ),
    'Real words about this thing here.',
  );
  assert.equal(opening('# only\n\n- a\n- b'), '');
  const t0 = Date.now();
  opening('[!['.repeat(9000));
  opening('<'.repeat(20000));
  pins('pinned-item-list-item-content class="pinned-item-desc">'.repeat(20000));
  assert.ok(Date.now() - t0 < 1500, 'took too long');
  const w = works(RECORD, '0000-0002-1825-0097');
  assert.deepEqual(
    w.map((x) => [x.t, x.u, x.s]),
    [
      ['New cracks', 'https://doi.org/10.5555/new', 'Clay Letters, 2024'],
      ['A talk', 'https://talks.example/1', '2023'],
      ['A note', 'https://orcid.org/0000-0002-1825-0097', '2022'],
      ['Old cracks', 'https://doi.org/10.5555/old', '2014'],
    ],
  );
  for (const bad of [
    {},
    {
      'activities-summary': {
        works: { group: [null, {}, { 'work-summary': [] }, { 'work-summary': [{ title: 5 }] }] },
      },
    },
  ])
    assert.deepEqual(works(bad as object, 'x'), []);
});

test('the first page wins, nothing shows twice, and each item points to its page', () => {
  const one = (o: Partial<Found>): Found => ({
    feel: '',
    name: '',
    line: '',
    job: '',
    nets: {},
    more: [],
    mail: '',
    tel: '',
    ...o,
  });
  const r = together([
    {
      u: 'https://a.example',
      r: one({ name: 'Ada', nets: { x: 'https://x.com/ada' }, own: [{ t: 'Pots' }] }),
    },
    {
      u: 'https://b.example',
      r: one({
        name: 'A. Moor',
        line: 'Hello',
        nets: { x: 'https://x.com/ada/' },
        more: [
          { t: 'Me', u: 'http://www.x.com/ada' },
          { t: 'Shop', u: 'https://s.example' },
        ],
        own: [{ t: 'pots' }, { t: 'Cups' }],
      }),
    },
  ]);
  assert.equal(r.name, 'Ada');
  assert.deepEqual(r.more, [{ t: 'Shop', u: 'https://s.example' }]);
  assert.deepEqual(r.own, [{ t: 'Pots' }, { t: 'Cups' }]);
  assert.deepEqual(r.from, { name: 0, 'n:x': 0, 's:0': 0, line: 1, 'm:0': 1, 's:1': 1 });
});

test('over a real server: GitHub, ORCID and a website at once, and the list stays up to date', async () => {
  const { browser, dir } = await start({ CANOPY_IMPORT_TEST: at });
  const me = browser();
  let r = await me('POST', '/api/import', { url: 'github.com/ada' });
  assert.equal(r.s, 200, JSON.stringify(r.o));
  assert.deepEqual(
    [r.o.name, r.o.town, r.o.job, r.o.nets.web],
    ['Ada Moor', 'Leeds', 'Web developer', 'https://ada.example'],
  );
  assert.deepEqual(r.o.src, ['https://github.com/ada']);
  const [loom, bare, kiln] = r.o.feeds[0].posts;
  assert.deepEqual(
    [loom.t, loom.s, loom.u],
    ['loom: Weaves & tests pages', '1.2k stars, TypeScript', 'https://github.com/ada/loom'],
  );
  assert.equal(bare.t, 'bare: A very small server for people who like quiet things.');
  assert.ok(kiln.t.length <= 140 && kiln.s === '1 star');

  /* GitHub answers only so many questions an hour. Its page is enough. */
  api = false;
  r = await me('POST', '/api/import', { url: 'https://github.com/ada' });
  assert.deepEqual(
    [r.o.name, r.o.line, r.o.nets.instagram],
    ['Ada Moor', 'Web developer in Leeds', 'https://www.instagram.com/adamoor'],
  );
  api = true;

  r = await me('POST', '/api/import', {
    urls: [
      `http://${at}/ada.html`,
      'https://orcid.org/0000-0002-1825-0097',
      'github.com/ada',
      'https://www.linkedin.com:9/in/adamoor',
    ],
  });
  const o = r.o;
  assert.equal(r.s, 200, JSON.stringify(o));
  assert.equal(o.name, 'Ada M');
  assert.equal(o.src.length, 4);
  assert.equal(o.src[o.from.name], `http://${at}/ada.html`);
  assert.equal(o.src[o.from.town], 'https://orcid.org/0000-0002-1825-0097');
  assert.match(o.src[o.from['n:github']], /github/);
  assert.deepEqual(o.path[0], { y: '2020', t: 'Cold glazes, Clay Fund' });
  assert.deepEqual(o.path[1], { y: '2019–now', t: 'Lecturer, Leeds School of Clay' });
  assert.deepEqual(o.badge, ['Kiln Medal']);
  assert.equal(o.feeds.length, 2);
  /* how often the work is cited, and with whom */
  assert.deepEqual(
    o.nums.map((x: { v: string; t: string }) => [x.v, x.t.split(',')[0]]),
    [
      ['41', 'Published works'],
      ['1,204', 'Citations'],
      ['14', 'h-index'],
    ],
  );
  assert.equal(o.mates, 'Bo (2)');
  const papers = o.feeds.find((x: { t: string }) => x.t === 'Published work').posts;
  assert.equal(papers[0].s, 'Clay Letters, 2024, cited 12 times');
  assert.equal(papers[3].s, '2014, cited once');
  /* the lab is named by two pages and shows once; a link that runs code never does */
  assert.equal(o.more.filter((m: { u: string }) => /lab\.example/.test(m.u)).length, 1);
  assert.ok(!JSON.stringify(o).includes('javascript:'));
  assert.deepEqual(o.missed, [{ u: 'https://www.linkedin.com:9/in/adamoor', link: true }]);
  /* every item that shows knows its page */
  for (const k of [
    ...Object.keys(o.nets).map((x) => 'n:' + x),
    ...o.more.map((_: unknown, i: number) => 'm:' + i),
    'name',
    'line',
    'tel',
    'f:0',
    'f:1',
    'p:0',
    'b:0',
  ])
    assert.ok(o.src[o.from[k]], k + ' has no page');

  assert.equal(
    (
      await me('POST', '/api/import', {
        urls: ['a.example', 'b.example', 'c.example', 'd.example', 'e.example'],
      })
    ).s,
    400,
  );
  assert.equal((await me('POST', '/api/import', { urls: [] })).s, 400);
  assert.equal((await me('POST', '/api/import', { urls: [{}, 5] })).s, 400);
  assert.equal((await me('POST', '/api/import', { url: 'https://orcid.org/0000-0002-1825-0098' })).s, 400);

  /* on the page: what is there now, and later what is newer */
  await owner(
    me,
    {
      job: 'Web developer',
      name: 'Ada Moor',
      extra: [{ k: 'feed', l: [{ u: 'https://github.com/ada', t: 'On GitHub' }] }],
    },
    'adamoor',
  );
  assert.equal((await me('POST', '/api/feed', { u: 'https://github.com/ada' })).s, 200);
  const page = (await browser()('GET', '/adamoor')).o as string;
  assert.match(page, /1\.2k stars, TypeScript/);
  assert.match(page, />On GitHub</);
  stars = '1.3k';
  const { DatabaseSync } = await import('node:sqlite');
  const db = new DatabaseSync(dir + '/canopy.db');
  db.exec('PRAGMA busy_timeout=3000;UPDATE feeds SET tried=tried-7200000');
  db.close();
  hits = [];
  for (let i = 0; i < 40; i++) {
    if (/1\.3k stars/.test((await browser()('GET', '/adamoor')).o)) break;
    await new Promise((ok) => setTimeout(ok, 100));
  }
  assert.match((await browser()('GET', '/adamoor')).o, /1\.3k stars/);
  /* the other website is gone: visitors keep the last list, and only the owner hears about it */
  assert.deepEqual((await me('GET', '/api/me')).o.page.alive.stuck, []);
  const again = new DatabaseSync(dir + '/canopy.db');
  again.exec('PRAGMA busy_timeout=3000;UPDATE feeds SET fails=3');
  again.close();
  const stuck = (await me('GET', '/api/me')).o.page.alive.stuck;
  assert.equal(stuck[0].u, 'https://github.com/ada');
  assert.ok(stuck[0].good > 0);
  assert.match((await browser()('GET', '/adamoor')).o, /1\.3k stars/);
  assert.ok(!(await browser()('GET', '/adamoor.json')).o.stuck);
  /* one question for everybody who looks */
  assert.equal(hits.filter((x) => x === '/github.com/ada').length, 1);
  assert.equal((await browser()('GET', '/adamoor.json')).o.latest[0].about, '1.3k stars, TypeScript');
});
