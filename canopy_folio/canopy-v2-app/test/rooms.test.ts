/* A draft shown to somebody by a secret link, and the pages that were published before. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { owner, start } from './home.ts';

const D = {
  name: 'Vera Lind',
  job: 'Potter',
  about: 'person',
  town: 'Leeds',
  look: 'photo',
  list: true,
  msg: true,
  services: ['Bowls'],
  extra: [{ k: 'price', l: [{ t: 'Cup', p: '£12' }] }],
};

test('a shared draft: only with the link, never public, notes reach the owner', async () => {
  const c = await start();
  const vera = c.browser();
  await vera('POST', '/api/signup', { email: 'v@a.example', password: 'three random words' });
  let r = await vera('PUT', '/api/draft', { draft: D });
  let rev = r.o.page.rev;
  assert.equal((await vera('POST', '/api/rooms', { name: '' })).s, 400);
  r = await vera('POST', '/api/rooms', { name: 'Tom' });
  const code = r.o.rooms[0].code as string;
  assert.match(code, /^[\w-]{22}$/);
  const tom = c.browser();
  r = await tom('GET', '/draft/' + code);
  assert.equal(r.s, 200);
  assert.match(r.h.get('x-robots-tag')!, /noindex/);
  assert.equal(r.h.get('cache-control'), 'no-store');
  assert.equal(r.h.get('referrer-policy'), 'no-referrer');
  assert.ok(r.o.includes('Vera Lind') && r.o.includes('Draft, not public') && r.o.includes('Cup'));
  assert.ok(!/data-follow|data-report|ld\+json|og:title|canonical/.test(r.o));
  assert.equal((await tom('GET', '/draft/' + 'a'.repeat(22))).s, 404);
  assert.equal((await tom('GET', '/draft')).s, 404);
  assert.equal((await tom('POST', '/api/pin', { code, at: 'Prices', body: '', name: 'Tom' })).o.at, 'body');
  assert.equal((await tom('POST', '/api/pin', { code, at: 'Prices', body: 'x', name: '' })).o.at, 'name');
  assert.equal((await tom('POST', '/api/pin', { code: 'x', at: 'Prices', body: 'x', name: 'T' })).s, 404);
  r = await tom('POST', '/api/pin', {
    code,
    at: 'Prices',
    body: 'Show the </script><b>set</b> too',
    name: 'Tom',
  });
  assert.equal(r.o.pins.length, 1);
  assert.ok(!(await tom('GET', '/draft/' + code)).o.includes('</script><b>set'));
  assert.equal((await vera('GET', '/api/me')).o.page.talked, 1);
  await tom('POST', '/api/pin/okay', { code, name: 'Tom' });
  assert.equal((await vera('GET', '/api/me')).o.page.talked, 2);
  r = await vera('GET', '/api/rooms');
  let x = r.o.rooms[0];
  assert.deepEqual([x.opened, x.okay, x.changed, x.pins[0].at], [2, 'Tom', false, 'Prices']);
  assert.equal((await vera('GET', '/api/me')).o.page.talked, 0);
  await new Promise((ok) => setTimeout(ok, 5));
  await vera('PUT', '/api/draft', { draft: { ...D, line: 'New words' }, rev });
  x = (await vera('POST', '/api/rooms/done', { id: x.pins[0].id })).o.rooms[0];
  assert.deepEqual([x.changed, x.pins[0].done], [true, true]);
  assert.ok((await tom('GET', '/draft/' + code)).o.includes('New words'), 'always the newest draft');
  /* somebody else cannot read, close or mark it */
  const eve = c.browser();
  await owner(eve, { ...D, name: 'Eve' }, 'evelyn');
  assert.deepEqual((await eve('GET', '/api/rooms')).o.rooms, []);
  await eve('POST', '/api/rooms/done', { id: x.pins[0].id, done: false });
  await eve('POST', '/api/rooms/close', { code });
  assert.equal((await vera('GET', '/api/rooms')).o.rooms[0].pins[0].done, true);
  await vera('POST', '/api/rooms/close', { code });
  assert.equal((await tom('GET', '/draft/' + code)).s, 404);
  assert.equal((await tom('POST', '/api/pin', { code, at: '', body: 'x', name: 'T' })).s, 404);
  void rev;
});

test('every published page is kept, with what was new, and can come back', async () => {
  const c = await start();
  const v = c.browser();
  let o = await owner(v, D, 'veralind');
  const put = async (d: object) => {
    const a = await v('PUT', '/api/draft', { draft: { ...D, ...d }, rev: o.page.rev });
    o = (await v('POST', '/api/publish', { rev: a.o.page.rev })).o;
  };
  await put({});
  let l = (await v('GET', '/api/editions')).o.list;
  assert.equal(l.length, 1, 'the same page is kept once');
  assert.deepEqual(l[0].new, ['first']);
  await put({ look: 'trade', services: ['Bowls', 'Repairs'] });
  l = (await v('GET', '/api/editions')).o.list;
  assert.deepEqual(l[0].new, ['look', 'services']);
  assert.ok(l[0].past && l[0].same && !l[1].same);
  const back = (await v('POST', '/api/editions/use', { id: l[1].id })).o;
  assert.equal(back.page.draft.look, 'photo');
  assert.equal(back.page.changed, true, 'visitors see it only after publishing');
  o = back;
  for (let i = 0; i < 23; i++) await put({ line: 'Words ' + i });
  l = (await v('GET', '/api/editions')).o.list.filter((x: { past?: boolean }) => x.past);
  assert.equal(l.length, 20);
  /* a copy may have the same name as Canopy uses */
  assert.equal(
    (await v('POST', '/api/editions', { name: 'Published' })).o.list.filter(
      (x: { past?: boolean }) => !x.past,
    ).length,
    1,
  );
});
