/* Page tools: what shows of a photo, how cards look, orders, donations, ratings, a media kit, copies and costs. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readReviews } from '../src/lists.ts';
import { crowd, spot, stars, tipTo } from '../src/rules.ts';
import { tones } from '../src/app/tone.ts';
import { owner, start } from './home.ts';

/* what Canopy takes for a photo */
const JPG = Buffer.concat([Buffer.from([255, 216, 255, 224]), Buffer.alloc(400, 7)]);

test('numbers somebody types are read, and nonsense is nothing', () => {
  assert.deepEqual(
    ['12.5k', '1.2M', '12,500', '12 500', '103.000', '980+'].map(crowd),
    [12500, 1.2e6, 12500, 12500, 103000, 980],
  );
  assert.deepEqual(['', 'many', '-4', '1e9', '<b>'].map(crowd), [0, 0, 0, 0, 0]);
  assert.deepEqual(['4.8', '4,8', '5', '0', '6', 'x'].map(stars), [4.8, 4.8, 5, 0, 0, 0]);
  assert.deepEqual(['20 80', '020 5', '101 0', '5', '5 5;color:red', null].map(spot), [
    '20 80',
    '20 5',
    '',
    '',
    '',
    '',
  ]);
  for (const u of [
    'gofundme.com/f/roof',
    'justgiving.com/page/roof',
    'donorbox.org/roof',
    'opencollective.com/roof',
    'paypal.me/roof',
  ])
    assert.ok(tipTo(u), u);
  for (const u of [
    'gofundme.com.evil.example/f/x',
    'http://127.0.0.1/',
    'javascript:alert(1)',
    'evil.example/paypal.me',
  ])
    assert.equal(tipTo(u), null, u);
});

test('reviews copied from another site: the name, the words, and nothing about stars or dates', () => {
  const l = readReviews(
    'Ann Lee\nLocal Guide · 12 reviews\n★★★★★\n2 weeks ago\nThe best cut I ever had.\nWill come back.\n\n“Lovely place, kind people.”\nTom R.\n\nNice',
    'Google',
  );
  assert.deepEqual(l, [
    { t: 'Ann Lee', s: 'Google', d: 'The best cut I ever had. Will come back.' },
    { t: 'Tom R.', s: 'Google', d: 'Lovely place, kind people.' },
  ]);
  assert.deepEqual(readReviews(''), []);
});

test('three ways to say one line use only what the owner wrote', () => {
  const f = {
    line: 'We are passionate about colour that grows out really well.',
    job: 'Hairdresser',
    town: 'Leeds',
    name: 'Nora Finch',
    services: ['Cut', 'Colour'],
    us: false,
  };
  const l = Object.fromEntries(tones(f));
  assert.equal(l.Short, 'Colour that grows out well.');
  assert.match(l.Warm!, /^Hi, I’m Nora in Leeds\. Colour that grows out well\.$/);
  assert.equal(l.Bold, 'Cut. Colour. Leeds.');
  for (const x of tones({ ...f, line: '', services: [], town: '' }))
    assert.ok(x[1].length > 3 && x[1].length <= 140);
});

test('a page with every new tool: cleaned, shown, told to assistants, and safe', async () => {
  const { browser } = await start();
  const me = browser();
  await owner(me, { name: 'Nora Finch', job: 'Baker' }, 'nora');
  const up = (await me('POST', '/api/photo', JPG, { 'content-type': 'image/jpeg' })).o.photo as string;
  assert.ok(up, 'photo');
  const had = (await me('GET', '/api/me')).o.page;
  const draft = {
    ...had.draft,
    phone: '0113 496 0123',
    cc: 'GB',
    call: true,
    wa: true,
    msg: true,
    work: [up],
    skin: 'glass',
    top: 'poster"><script>',
    pics: { [up]: { at: '20 80', d: 'A "loaf" <b>' }, '/u/not-mine.jpg': { at: '1 1' }, __proto__x: 4 },
    order: true,
    hand: 'yes',
    extra: [
      { k: 'price', l: [{ t: 'Loaf <i>', p: '£6.50' }] },
      {
        k: 'give',
        l: [
          {
            t: 'A roof',
            u: 'paypal.me/roof',
            g: '1000',
            r: '320',
            a: '10, 25',
            y: 'javascript:alert(1)',
            m: 'GBP',
          },
        ],
      },
      {
        k: 'rate',
        l: [
          { s: 'Google', v: '4.8', n: '132', u: 'g.page/nora' },
          { s: 'Bad', v: '9', u: 'g.page/x' },
        ],
      },
      { k: 'kit', l: [{ s: 'Instagram', f: '12.5k', m: '2026-12' }] },
    ],
  };
  const put = await me('PUT', '/api/draft', { draft, rev: had.rev });
  assert.equal(put.s, 200, JSON.stringify(put.o));
  const d = put.o.page.draft;
  assert.equal(d.skin, 'glass');
  assert.ok(!d.top, 'a top that is not offered');
  assert.deepEqual(d.pics, { [up]: { at: '20 80', d: 'A "loaf" <b>' } });
  assert.equal(d.order, true);
  assert.ok(!JSON.stringify(d).includes('javascript:'));
  assert.equal((await me('POST', '/api/publish', { rev: put.o.page.rev, handle: 'nora' })).s, 200);

  const page = (await browser()('GET', '/nora')).o as string;
  assert.ok(page.includes('object-position:20% 80%'));
  assert.ok(/alt="A &(#34|quot);loaf&(#34|quot); &(#60|lt);b&(#62|gt);"/.test(page), 'the words on a photo');
  assert.ok(/data-order="https:\/\/wa\.me\/441134960123"/.test(page), 'order');
  assert.ok(/data-od="Loaf &(#60|lt);i&(#62|gt);"/.test(page) && !page.includes('Loaf <i>'));
  assert.ok(!page.includes('<script>"') && !/javascript:/.test(page));
  const j = (await browser()('GET', '/nora.json')).o;
  assert.equal(j.ratings.length, 1);
  assert.deepEqual(
    [j.ratings[0].stars, j.ratings[0].reviews, j.ratings[0].said_by],
    [4.8, 132, 'the page owner'],
  );
  assert.deepEqual([j.donations[0].goal, j.donations[0].collected], [1000, 320]);
  assert.equal(j.media_kit[0].followers, 12500);
  assert.match(j.orders, /Nothing is sold/);
  assert.ok(
    (await browser()('GET', '/nora', undefined, { cookie: 'canopy-easy=1' })).o.includes('Ratings elsewhere'),
  );
});

test('copies of a page: kept, brought back as a draft, private, and only so many', async () => {
  const { browser } = await start();
  const [me, other] = [browser(), browser()];
  await owner(me, { name: 'Nora Finch', job: 'Barber' }, 'nora');
  await owner(other, { name: 'Eve Stone', job: 'Barber' }, 'eve');
  const line = async (t: string) => {
    const p = (await me('GET', '/api/me')).o.page;
    const r = await me('PUT', '/api/draft', { draft: { ...p.draft, line: t }, rev: p.rev });
    assert.equal(r.s, 200);
  };
  await line('Summer');
  let r = await me('POST', '/api/editions', { name: 'Summer' });
  /* the copy, and what was put online */
  assert.equal(r.o.list.length, 2);
  assert.equal(r.o.list[0].same, true);
  const id = r.o.list[0].id;
  await line('Winter');
  assert.equal((await other('POST', '/api/editions/use', { id })).s, 404);
  await other('POST', '/api/editions/drop', { id });
  r = await me('POST', '/api/editions/use', { id });
  assert.equal(r.s, 200);
  assert.equal(r.o.page.draft.line, 'Summer');
  /* what was there before is kept by itself */
  const kept = r.o.list.find((x: { auto: boolean }) => x.auto);
  assert.equal(kept.line, 'Winter');
  /* visitors see nothing new yet */
  assert.ok(!(await browser()('GET', '/nora')).o.includes('Summer'));
  assert.equal((await me('POST', '/api/editions', { name: ' ' })).s, 400);
  for (let i = 1; i < 12; i++)
    assert.equal((await me('POST', '/api/editions', { name: 'Copy ' + i })).s, 200);
  assert.equal((await me('POST', '/api/editions', { name: 'One more' })).s, 400);
  assert.equal((await me('POST', '/api/editions', { name: 'summer' })).s, 200, 'the same name again');
  assert.equal((await browser()('GET', '/api/editions')).s, 401);
  assert.equal((await browser()('POST', '/api/costs', { what: 'Cut', cost: 4 })).s, 401);
});
