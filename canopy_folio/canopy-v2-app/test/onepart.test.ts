/* One part of a page with an address and a picture of its own. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { owner, start } from './home.ts';

const jpg = (n = 900) => new Uint8Array(n).fill(7).fill(255, 0, 1).fill(216, 1, 2).fill(255, 2, 3);
const og = (h: string, k: string) => h.match(new RegExp(`property="og:${k}" content="([^"]*)"`))?.[1];

test('a link to one service shows that service, and falls back when it changed', async () => {
  const { browser, base } = await start();
  const [me, other] = [browser(), browser()];
  const draft = {
    ...{ job: 'Photographer', name: 'Nora Finch', services: ['Bridal & Co', 'Café'], list: true },
    info: { 'Bridal & Co': { p: 'from £90', d: 'Two hours "outside".' } },
    extra: [
      { k: 'pack', l: [{ t: 'Album', p: '£50' }] },
      { k: 'note', lock: '1234', l: [{ t: 'Hidden words', d: 'secret' }] },
    ],
  };
  const o = await owner(me, draft, 'nora-f');
  const list = async () => (await me('GET', '/api/parts')).o.parts as Record<string, string>[];
  const all = await list();
  assert.deepEqual(
    all.slice(0, 2).map((x) => x.key),
    ['bridal-co', 'cafe'],
  );
  assert.ok(all.every((x) => !x.had && !x.card));
  assert.ok(!JSON.stringify(all).includes('Hidden'));
  const [a] = all as [Record<string, string>];
  const put = (b: Uint8Array, key = a.key, sign = a.sign, who = me) =>
    who('POST', `/api/partcard?key=${key}&sign=${sign}`, b, { 'content-type': 'image/jpeg' });

  /* only the owner, only a real part, only a picture */
  assert.equal((await put(jpg(), a.key, a.sign, other)).s, 401);
  assert.equal((await put(jpg(), 'nothing')).s, 409);
  assert.equal((await put(jpg(), a.key, '0'.repeat(16))).s, 409);
  assert.equal((await put(new Uint8Array(900).fill(60))).s, 400);
  assert.ok((await put(jpg(6e5))).s >= 400);
  assert.equal((await put(jpg())).s, 200);

  const page = async (q: string) => (await other('GET', '/nora-f' + q)).o as string;
  let h = await page('?for=bridal-co');
  assert.equal(og(h, 'title'), 'Bridal &#38; Co, Nora Finch');
  assert.match(og(h, 'image')!, /\/c\/[0-9a-f]{32}\.jpg$/);
  assert.match(og(h, 'url')!, /\?for=bridal-co$/);
  assert.match(h, /rel="canonical" href="[^"?]*nora-f"/);
  assert.ok(!h.includes('hours "outside"'));
  const pic = await other('GET', new URL(og(h, 'image')!).pathname);
  assert.equal(pic.s, 200);
  assert.equal(pic.h.get('content-type'), 'image/jpeg');
  assert.equal(pic.bytes.length, 900);
  assert.equal((await list())[0]!.card, new URL(og(h, 'image')!, base).pathname);

  /* a part without a picture, a part that does not exist, a locked one, and nonsense */
  assert.doesNotMatch(og(await page('?for=cafe'), 'image') || '', /\/c\//);
  const plain = og(await page(''), 'title');
  for (const q of ['nothing', 'x'.repeat(300), '%22%3E%3Cscript%3E', '__proto__', all.at(-1)!.key + 'x'])
    assert.equal(og(await page('?for=' + q), 'title'), plain);
  assert.equal(og(await page('?for=words'), 'title'), plain);

  /* a new price: the old picture is not shown any more */
  const d = { ...draft, info: { 'Bridal & Co': { p: 'from £120' } } };
  let r = await me('PUT', '/api/draft', { draft: d, rev: o.page.rev, force: true });
  r = await me('POST', '/api/publish', { rev: r.o.page.rev });
  assert.equal(r.s, 200, JSON.stringify(r.o));
  h = await page('?for=bridal-co');
  assert.doesNotMatch(og(h, 'image') || '', /\/c\//);
  assert.equal((await list())[0]!.had, false);
});
