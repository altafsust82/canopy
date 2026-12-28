/* From a post to a booking: what the owner sees about it. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { owner, start } from './home.ts';

test('messages and bookings are counted for the post or website that led to them', async () => {
  const { browser } = await start();
  const me = browser();
  await owner(me, { job: 'Barber', name: 'Tom Reed', services: ['Cut'], msg: true }, 'tomreed');
  assert.equal((await me('POST', '/api/cal/begin', { tz: 'UTC' })).s, 200);
  const hours = Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((i) => [i, [['09:00', '17:00']]]));
  const r = await me('PUT', '/api/cal/rules', {
    rules: { on: true, notice: 0, hours, types: [{ name: 'Cut', mins: 30, place: 'here' }] },
  });
  assert.equal(r.s, 200, JSON.stringify(r.o));
  const day = Date.parse(new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10) + 'T00:00:00Z');
  const book = async (h: number, more: object, head = {}) => {
    const x = await browser()(
      'POST',
      '/api/cal/book',
      {
        ...{ who: 'tomreed', type: r.o.rules.types[0].id, start: day + h * 36e5 },
        ...{ name: 'Ana', reply: `a${h}@b.example`, ...more },
      },
      head,
    );
    assert.equal(x.s, 200, JSON.stringify(x.o));
  };
  await book(9, { camp: 'instagram / spring', via: 'l.instagram.com' });
  await book(10, { camp: 'instagram / spring' });
  await book(11, { via: 'l.instagram.com' });
  await book(12, { via: 'some-blog.example' });
  await book(13, { camp: 'secret' }, { dnt: '1' });
  await browser()('POST', '/api/message', {
    ...{ to: 'tomreed', name: 'Bea', reply: 'b@b.example', body: 'Hello there.' },
    camp: 'instagram / spring',
  });
  for (let i = 0; i < 4; i++)
    await browser()('POST', '/api/hit', { name: 'tomreed', kind: 'view', camp: 'instagram / spring' });
  const m = (await me('GET', '/api/messages')).o.messages[0];
  assert.equal((await me('POST', '/api/messages/won', { id: m.id, sum: '80' })).s, 200);
  const st = (await me('GET', '/api/stats?days=7')).o;
  assert.deepEqual(st.led[0], { t: 'instagram / spring', views: 4, msgs: 1, books: 2, sum: 80 });
  assert.deepEqual(st.led.map((x: { t: string }) => x.t).sort(), [
    'Instagram',
    'Other websites',
    'instagram / spring',
  ]);
  assert.ok(!JSON.stringify(st).includes('secret'));
});
