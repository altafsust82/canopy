/* A practice booking: everything a client would see, and nothing of it is kept. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ana } from './help.ts';

const ME = { name: 'Client Kim', reply: 'kim@a.example' };

test('the owner practises: the same answer as a client gets, and the calendar is untouched', async () => {
  const x = await ana([{ price: 40, repeat: true }]),
    type = x.r.types[0]!.id,
    start = x.at(10),
    all = () =>
      ['bookings', 'people', 'send', 'out', 'sent', 'code'].map(
        (t) => x.db.prepare(`SELECT count(*) n FROM cal_${t}`).get()!.n,
      ),
    was = all();
  const body = { who: 'ana', type, start, ...ME, try: true };
  /* a stranger, and another owner, cannot */
  for (const o of [{}, { owner: 'o2' }])
    assert.equal((await x.call('POST', 'book', { body, ...o })).status, 403);

  const r = await x.own('POST', 'book', body);
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.equal(r.json.key, '');
  assert.equal(r.json.start, start);
  assert.equal(r.json.status, 'ok');
  assert.equal(r.json.price, 40);
  assert.deepEqual(
    [r.json.tried.open, r.json.tried.sum, r.json.tried.by, r.json.tried.own],
    [true, 0, '', null],
  );
  assert.equal(r.json.tried.client.rows[0][1], 'Lesson');
  assert.doesNotMatch(JSON.stringify(r.json.tried), /cal\/b\//, 'no link to a booking that is not there');
  assert.deepEqual(all(), was);

  /* the time is still free for a real client, and practising on a taken time says so */
  const c = await x.call('POST', 'book', { body: { ...body, try: undefined } });
  assert.equal(c.status, 200);
  assert.equal(c.json.key.length, 48);
  assert.equal((await x.own('POST', 'book', body)).status, 409);
  /* a mistake is told like to a client */
  assert.equal((await x.own('POST', 'book', { ...body, start: x.at(12), reply: '' })).status, 400);
});

test('a code is not used up, a series is not kept, and it works before booking is on', async () => {
  const x = await ana([{ price: 40, repeat: true }]),
    type = x.r.types[0]!.id;
  await x.own('POST', 'newcode', { code: 'SPRING', kind: '%', sum: 25, most: 1 });
  await x.save({ ...x.r, on: false });
  const starts = [x.at(10), x.at(10, 7)],
    body = { who: 'ana', type, starts, start: starts[0], ...ME, pass: 'SPRING', try: true };
  assert.equal((await x.call('GET', `open?who=ana`)).status, 404);
  assert.equal((await x.call('GET', `open?who=ana`, { owner: 'o2' })).status, 404);
  assert.equal((await x.call('GET', `open?who=ana`, { owner: 'o1' })).status, 200);
  for (let i = 0; i < 2; i++) {
    const r = await x.own('POST', 'book', body);
    assert.equal(r.status, 200, JSON.stringify(r.json));
    assert.equal(r.json.others.length, 2);
    assert.equal(r.json.tried.open, false);
  }
  assert.equal(x.db.prepare('SELECT count(*) n FROM cal_bookings').get()!.n, 0);
  /* a real booking of its own is still refused while it is off */
  assert.equal((await x.own('POST', 'book', { ...body, try: undefined })).status, 404);

  const page = (q: object, me?: string) =>
    x.cal.page({ owner: 'o1', slug: 'ana', name: 'Ana' }, q as Record<string, string>, me).text!;
  assert.match(page({ try: '1' }, 'o1'), /data-try/);
  assert.doesNotMatch(page({ try: '1' }), /data-try/);
  assert.doesNotMatch(page({ try: '1' }, 'o2'), /data-try/);
  assert.doesNotMatch(page({}, 'o1'), /data-try/);
});
