/* Shared rooms, discount codes, meeting polls, the team's own days, and signals to other software. */
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { test } from 'node:test';
import { ana, make, type Got, type Loose } from './help.ts';

const A = 'aaaaaaaaaaaa',
  B = 'bbbbbbbbbbbb',
  R = 'cccccccccccc',
  L = 'dddddddddddd',
  team = [
    { id: A, name: 'Sam', hours: null, off: [] },
    { id: B, name: 'Lee', hours: null, off: [] },
  ];
const ok = (r: Got): Loose => {
  assert.equal(r.status, 200, JSON.stringify(r.json));
  return r.json;
};
const no = (r: Got, status: number, at?: string) => {
  assert.equal(r.status, status, JSON.stringify(r.json));
  if (at) assert.equal(r.json.at, at);
};

test('a room that is shared: two people, one room', async () => {
  const x = await ana([{ needs: [R] }, { name: 'Talk' }, { name: 'Laser', needs: [R, L] }], {
      staff: team,
      things: [
        { id: R, name: 'Room', count: 1 },
        { id: L, name: 'Laser', count: 1 },
      ],
    }),
    [k, talk, laser] = x.ids as [string, string, string];
  const first = ok(await x.book(k, x.at(10), { staff: A }));
  assert.ok(!(await x.times(k, '&staff=' + B)).times.includes(x.at(10)), 'Lee is free, the room is not');
  assert.ok(!(await x.times(laser, '&staff=' + B)).times.includes(x.at(10.5)), 'half over it is taken too');
  no(await x.book(k, x.at(10), { staff: B, reply: 'b@b.example' }), 409, 'start');
  ok(await x.book(talk, x.at(10), { staff: B, reply: 'b@b.example' }));
  const mine = { type: k, start: x.at(10), name: 'T', staff: B };
  await x.own('POST', 'block', { start: x.at(15), end: x.at(16), staff: A });
  no(await x.own('POST', 'add', { ...mine, start: x.at(10, 0) }), 409);
  ok(await x.book(laser, x.at(12), { staff: B, reply: 'c@c.example' }));
  const add = await x.own('POST', 'add', { ...mine, start: x.at(12), staff: A });
  no(add, 409);
  assert.match(add.json.error, /^Room: all in use/);
  ok(await x.call('POST', 'cancel', { body: { t: first.key } }));
  assert.ok((await x.times(k, '&staff=' + A)).times.includes(x.at(10)), 'free again');
  /* a second room lets both work */
  await x.save({
    things: [
      { id: R, name: 'Room', count: 2 },
      { id: L, name: 'Laser', count: 1 },
    ],
  });
  assert.ok((await x.times(k, '&staff=' + A)).times.includes(x.at(12)));
  await x.save({ things: [] });
  const r = ok(await x.own('GET', 'desk')).rules;
  assert.deepEqual(r.types[0].needs, [], 'a room that is gone is not needed any more');
});

test('a class uses its room once, and people can still join it', async () => {
  const x = await ana(
      [
        { seats: 4, needs: [R] },
        { name: 'Other', needs: [R] },
      ],
      {
        staff: team,
        things: [{ id: R, name: 'Hall', count: 1 }],
      },
    ),
    [c, o] = x.ids as [string, string];
  for (const i of [1, 2, 3]) ok(await x.book(c, x.at(10), { staff: A, reply: `p${i}@p.example` }));
  assert.equal((await x.times(c, '&staff=' + A)).left[x.at(10)], 1);
  assert.ok(!(await x.times(o, '&staff=' + B)).times.includes(x.at(10)));
  ok(await x.own('POST', 'add', { type: c, start: x.at(10), name: 'Late', staff: A }));
});

test('discount codes: percent, an amount, limits, given back', async () => {
  const x = await ana([
      { price: 50, repeat: true },
      { name: 'Other', price: 20 },
    ]),
    [k, o] = x.ids as [string, string],
    make1 = (b: object) => x.own('POST', 'newcode', b);
  no(await make1({ code: 'ab', sum: 10 }), 400, 'code');
  no(await make1({ code: 'TOOMUCH', kind: '%', sum: 101 }), 400, 'sum');
  ok(await make1({ code: 'spring 10', kind: '%', sum: 10, most: 1 }));
  no(await make1({ code: 'SPRING10', kind: '%', sum: 5 }), 400, 'code');
  ok(await make1({ code: 'TENOFF', kind: '-', sum: 60, type: k, once: true }));
  ok(await make1({ code: 'OLD99', kind: '%', sum: 5, until: '2020-01-01' }));
  assert.equal(ok(await x.call('GET', 'open?who=ana')).code, true);
  const code = (c: string, type = k, more = {}) =>
    x.call('POST', 'code', { body: { who: 'ana', type, code: c, ...more } });
  assert.deepEqual(ok(await code('spring10')), { kind: '%', sum: 10 });
  no(await code('OLD99'), 400, 'pass');
  no(await code('TENOFF', o), 400, 'pass');
  no(await code('NOTHING'), 400, 'pass');
  const b = ok(await x.book(k, x.at(9), { pass: 'Spring10' }));
  assert.equal(b.price, 45);
  assert.equal(b.code, 'SPRING10, 10% off');
  no(await x.book(k, x.at(11), { pass: 'SPRING10', reply: 'b@b.example' }), 400, 'pass');
  ok(await x.call('POST', 'cancel', { body: { t: b.key } }));
  ok(await x.call('POST', 'cancel', { body: { t: b.key } }));
  assert.equal(ok(await x.own('GET', 'desk')).codes.find((c: Loose) => c.code === 'SPRING10').used, 0);
  /* 60 off three visits of 50: the first is free, the second costs 40 */
  const s = ok(await x.book(k, x.at(9), { pass: 'TENOFF', starts: [0, 7, 14].map((d) => x.at(9, d)) })),
    prices = ok(await x.own('GET', 'desk')).next.map((v: Loose) => v.price);
  assert.deepEqual(prices, [0, 40, 50]);
  no(await x.book(k, x.at(12), { pass: 'TENOFF' }), 400, 'pass');
  const used = async () => ok(await x.own('GET', 'desk')).codes.find((c: Loose) => c.code === 'TENOFF').used;
  ok(await x.call('POST', 'cancel', { body: { t: s.key } }));
  assert.equal(await used(), 1, 'two dates still use it');
  ok(await x.call('POST', 'cancel', { body: { t: s.key, all: true } }));
  assert.equal(await used(), 0);
  const race = await Promise.all(
    [9, 10, 11, 12].map((h, i) => x.book(o, x.at(h), { pass: 'SPRING10', reply: `r${i}@r.example` })),
  );
  assert.equal(race.filter((r) => r.status === 200).length, 1, 'once means once');
});

test('a meeting poll: offered, answered, changed, decided', async () => {
  const x = await ana([{}]),
    times = [x.at(10), x.at(11), x.at(12)];
  no(await x.own('POST', 'newpoll', { title: 'Plan', mins: 45, times: [x.at(10)] }), 400);
  const p = ok(await x.own('POST', 'newpoll', { title: 'Plan', mins: 45, times, note: 'Room 2' })).polls[0],
    vote = (b: object) => x.call('POST', 'vote', { body: { p: p.link, ...b } }),
    see = (key = '') => x.call('GET', `poll?p=${p.link}&key=${key}`);
  no(await vote({ picks: times }), 400, 'name');
  const v = ok(await vote({ name: 'Vera', picks: [times[0], times[1], 12345] }));
  assert.deepEqual(v.mine, times.slice(0, 2), 'only times that were offered');
  ok(await vote({ name: 'Tom', picks: [times[1]] }));
  const seen = ok(await see());
  assert.deepEqual(
    seen.times.map((t: Loose) => t.n),
    [1, 2, 0],
  );
  assert.ok(!JSON.stringify(seen).includes('Vera'), 'visitors see how many, not who');
  assert.equal(ok(await see(v.key)).name, 'Vera');
  ok(await vote({ name: 'Vera', key: v.key, picks: [times[2]] }));
  assert.equal(ok(await see()).people, 2, 'changed, not counted twice');
  no(await x.own('POST', 'endpoll', { id: p.id, start: x.at(15) }), 400);
  ok(await x.book(x.ids[0]!, x.at(11)));
  assert.equal(ok(await x.own('GET', 'desk')).polls[0].times[1].busy, true);
  no(await x.own('POST', 'endpoll', { id: p.id, start: times[1] }), 409);
  const page = async (t: string) => x.cal.handle({ method: 'GET', path: `/cal/poll/${p.link}${t}` });
  assert.equal(await page('.ics'), null, 'no file before it is decided');
  const d = ok(await x.own('POST', 'endpoll', { id: p.id, start: times[2] }));
  assert.equal(d.polls[0].done, times[2]);
  assert.match(d.next.find((b: Loose) => b.kind === 'Meeting').note, /Vera.*Room 2/);
  assert.ok(!(await x.times(x.ids[0]!)).times.includes(times[2]), 'the time is taken now');
  no(await vote({ name: 'Late', picks: times }), 409);
  assert.match((await page('.ics'))!.text!, /SUMMARY:Plan with Ana/);
  assert.equal((await page(''))!.status, 200);
  assert.ok(
    ok(await x.own('GET', 'people')).people.every((c: Loose) => c.name !== 'Plan'),
    'a meeting is not a client',
  );
  /* somebody else cannot touch it */
  const bo = (m: string, path: string, body: object) => x.call(m, path, { owner: 'o2', body });
  await bo('POST', 'begin', {});
  no(await bo('POST', 'unpoll', { id: p.id }), 404);
  ok(await x.own('POST', 'unpoll', { id: p.id }));
  no(await see(), 404);
});

test('somebody in the team sees and changes only their own day', async () => {
  const x = await ana([{}], { staff: team, where: 'Lane 1' }),
    [k] = x.ids as [string],
    crew = (what: string, body: object) => x.call('POST', what, { body });
  const url = ok(await x.own('POST', 'invite', { staff: A })).made as string,
    old = url.split('#')[1],
    invite = (ok(await x.own('POST', 'invite', { staff: A })).made as string).split('#')[1];
  assert.ok(url.startsWith('http://x/cal/team#'));
  no(await crew('crewin', { invite: old }), 404);
  const { key } = ok(await crew('crewin', { invite }));
  no(await crew('crewin', { invite }), 404);
  no(await crew('crew', { key: invite }), 401);
  no(await crew('crew', {}), 401);
  ok(await x.book(k, x.at(10), { staff: A }));
  ok(await x.book(k, x.at(10), { staff: B, name: 'Not for Sam', reply: 'n@n.example' }));
  await x.own('POST', 'paid', { id: 'x', sum: 5 });
  const d = ok(await crew('crew', { key }));
  assert.equal(d.name, 'Sam');
  assert.equal(d.visits.length, 1);
  assert.ok(!JSON.stringify(d).includes('Not for Sam'));
  no(await crew('crewblock', { key, start: x.at(10.5), end: x.at(12) }), 409);
  const b = ok(await crew('crewblock', { key, start: x.at(13), end: x.at(14), note: 'Dentist' }));
  assert.ok(!(await x.times(k, '&staff=' + A)).times.includes(x.at(13)));
  assert.ok((await x.times(k, '&staff=' + B)).times.includes(x.at(13)), 'Lee keeps working');
  /* only their own blocks, never a visit and never somebody else's */
  const all = ok(await x.own('GET', 'desk')).next as Loose[],
    other = all.find((v) => v.name === 'Not for Sam');
  for (const id of [d.visits[0].id, other.id]) ok(await crew('crewfree', { key, id }));
  assert.equal(ok(await x.own('GET', 'desk')).next.length, 3, 'nothing was cancelled');
  ok(await crew('crewfree', { key, id: b.visits.find((v: Loose) => !v.kind).id }));
  assert.ok((await x.times(k, '&staff=' + A)).times.includes(x.at(13)));
  x.db.prepare('UPDATE cal_bookings SET start=start-864000000,end=end-864000000').run();
  ok(await crew('crewmark', { key, id: other.id, mark: 'missed' }));
  ok(await crew('crewmark', { key, id: d.visits[0].id, mark: 'came' }));
  const marks = x.db.prepare("SELECT staff,mark FROM cal_bookings WHERE kind<>'' ORDER BY staff").all();
  assert.deepEqual(
    marks.map((m) => m.mark),
    ['came', ''],
  );
  ok(await x.own('POST', 'signout', { staff: A }));
  no(await crew('crew', { key }), 401);
  const again = (ok(await x.own('POST', 'invite', { staff: A })).made as string).split('#')[1],
    k2 = ok(await crew('crewin', { invite: again })).key;
  await x.save({ staff: [team[1]!] });
  no(await crew('crew', { key: k2 }), 401);
});

test('signals: signed, tried again, and nothing about somebody who was forgotten', async () => {
  const got: { url: string; body: Loose; raw: string; head: Record<string, string> }[] = [];
  let down = false;
  const x = make({
    post: async (url, raw, head) => {
      if (down) throw new Error('down');
      got.push({ url, raw, head, body: JSON.parse(raw) });
    },
  });
  const wait = () => new Promise((r) => setTimeout(r, 30)),
    hours = Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((i) => [i, [['00:00', '24:00']]]));
  await x.own('POST', 'begin', { tz: 'UTC' });
  const k = ok(
    await x.own('PUT', 'rules', {
      rules: { on: true, notice: 0, hours, wait: true, types: [{ name: 'Cut', mins: 30 }] },
    }),
  ).rules.types[0].id;
  for (const url of ['', 'ftp://a.example/x', 'http://a.example/x', 'https://u:p@a.example/'])
    no(await x.own('POST', 'hook', { url }), 400, 'url');
  const h = ok(await x.own('POST', 'hook', { url: 'https://a.example/in' })).hooks[0];
  const day = new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10),
    at = (n: number) => Date.parse(day + 'T00:00:00Z') + n * 36e5,
    book = (start: number, reply = 'v@v.example') =>
      x.call('POST', 'book', { body: { who: 'ana', type: k, start, name: 'Vera', reply } });
  const b = ok(await book(at(9)));
  await wait();
  assert.equal(got[0]!.body.event, 'booking.new');
  assert.equal(got[0]!.body.booking.contact, 'v@v.example');
  assert.equal(
    got[0]!.head['x-canopy-signature'],
    'sha256=' +
      createHmac('sha256', h.secret).update(`${got[0]!.head['x-canopy-time']}.${got[0]!.raw}`).digest('hex'),
  );
  ok(await x.call('POST', 'move', { body: { t: b.key, start: at(12) } }));
  /* near enough for a reminder, booked long enough ago, and told only once */
  x.db.prepare('UPDATE cal_bookings SET start=?,end=?,at=?').run(Date.now() + 72e6, Date.now() + 74e6, 1);
  await x.cal.tick();
  await x.cal.tick();
  ok(await x.call('POST', 'cancel', { body: { t: b.key } }));
  await x.call('POST', 'queue', { body: { who: 'ana', type: k, name: 'Tom', reply: 't@t.example' } });
  await wait();
  assert.deepEqual(
    got.map((g) => g.body.event),
    ['booking.new', 'booking.moved', 'booking.soon', 'booking.cancelled', 'waiting.new'],
  );
  /* it does not answer: kept, tried again later, then sent without the person who was forgotten */
  down = true;
  got.length = 0;
  ok(await book(at(14), 'z@z.example'));
  await wait();
  assert.equal(ok(await x.own('GET', 'desk')).hooks[0].err, 'It did not answer.');
  x.db.prepare("UPDATE cal_bookings SET start=1,end=2 WHERE reply='z@z.example'").run();
  ok(await x.own('POST', 'forget', { p: 'z@z.example' }));
  down = false;
  await x.cal.tick();
  assert.equal(got.length, 0, 'not before its time');
  x.db.prepare('UPDATE cal_send SET next=0').run();
  await x.cal.tick();
  assert.equal(got.length, 1);
  assert.ok(!got[0]!.raw.includes('z@z') && !got[0]!.raw.includes('Vera'));
  assert.equal(ok(await x.own('GET', 'desk')).hooks[0].err, '');
  ok(await x.own('POST', 'tryhook', { id: h.id }));
  assert.equal(got[1]!.body.event, 'test');
  ok(await x.own('POST', 'unhook', { id: h.id }));
  ok(await book(at(16)));
  await wait();
  assert.equal(got.length, 2);
});

test('deleting somebody takes the new things with them, and strangers get none of them', async () => {
  const x = await ana([{ price: 5 }], { staff: team });
  ok(await x.own('POST', 'newcode', { code: 'ABCD', sum: 5 }));
  const p = ok(await x.own('POST', 'newpoll', { title: 'P', mins: 30, times: [x.at(9), x.at(10)] })).polls[0];
  ok(await x.call('POST', 'vote', { body: { p: p.link, name: 'V', picks: [] } }));
  ok(await x.own('POST', 'invite', { staff: A }));
  ok(await x.own('POST', 'hook', { url: 'https://a.example/in' }));
  for (const k of 'newcode uncode newpoll endpoll unpoll invite signout hook tryhook unhook'.split(' '))
    no(await x.call('POST', k, { body: {} }), 401);
  x.db
    .prepare("INSERT INTO cal_send(hook,event,ref,at,tries,next) SELECT id,'test','',1,0,9e15 FROM cal_hook")
    .run();
  x.cal.remove('o1');
  for (const t of ['code', 'poll', 'vote', 'crew', 'hook', 'send'])
    assert.equal(x.db.prepare(`SELECT count(*) n FROM cal_${t}`).get()!.n, 0, t);
});

test('a question first: answers open visits, also hidden ones, and nothing that is gone', async () => {
  const x = await ana(
    [
      { id: A, name: 'First talk' },
      { id: B, name: 'Long job', hidden: true },
    ],
    {},
  );
  const R = ok(await x.own('GET', 'desk')).rules;
  const open = async (query: Record<string, string> = {}) =>
    ok(await x.call('GET', 'open', { query: { who: 'ana', ...query } }));
  assert.equal((await open()).route, undefined);
  const put = async (route: object) => ok(await x.own('PUT', 'rules', { rules: { ...R, route } })).rules;
  const l = [
    { say: 'I am new', type: A },
    { say: 'A big job', type: B, staff: 'nobody' },
    { say: 'Gone', type: 'zzz' },
  ];
  const r = await put({ ask: 'What do you need?', l });
  assert.deepEqual(
    r.route.l.map((y: { type: string; staff: string }) => [y.type, y.staff]),
    [
      [A, ''],
      [B, ''],
    ],
  );
  const o = await open();
  assert.equal(o.route.ask, 'What do you need?');
  assert.deepEqual(
    o.types.map((t: { id: string; hidden?: boolean }) => [t.id, !!t.hidden]),
    [
      [A, false],
      [B, true],
    ],
  );
  assert.equal((await open({ v: B })).route, undefined, 'a direct link asks nothing');
  await put({ ask: '', l });
  assert.equal((await open()).route, undefined, 'no question, no detour');
});

test('Slack, Discord and Teams get a line of text, everybody else the facts', async () => {
  const got: { url: string; body: Loose }[] = [];
  const x = make({
    post: async (url, body) => void got.push({ url, body: JSON.parse(body) }),
    outside: (owner, event, ref) =>
      owner === 'o1' && ref === 'm1'
        ? { data: { message: { id: ref } }, line: `New message from <b>Tom</b>: ${event}` }
        : null,
  });
  await x.own('POST', 'begin', { tz: 'UTC' });
  for (const url of [
    'https://hooks.slack.com/services/a',
    'https://discord.com/api/webhooks/1/b',
    'https://x.webhook.office.com/c',
    'https://hooks.slack.com.a.example/d',
  ])
    ok(await x.own('POST', 'hook', { url }));
  x.cal.tell('o1', 'message.new', 'm1');
  x.cal.tell('o1', 'message.new', 'gone');
  x.cal.tell('o2', 'message.new', 'm1');
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(got.length, 4);
  const of = (h: string) => got.find((g) => new URL(g.url).host === h)!.body;
  assert.deepEqual(of('hooks.slack.com'), { text: 'New message from &lt;b&gt;Tom&lt;/b&gt;: message.new' });
  assert.deepEqual(of('discord.com').allowed_mentions, { parse: [] });
  assert.match(of('x.webhook.office.com').attachments[0].content.body[0].text, /Tom/);
  assert.equal(of('hooks.slack.com.a.example').message.id, 'm1');
  assert.match(of('hooks.slack.com.a.example').text, /New message/);
});
