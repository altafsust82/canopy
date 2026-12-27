/* Classes, team, extras, questions, limits, repeats, passes, waiting list, one-time links, clients and numbers. */
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { calendar } from '../src/calendar.ts';
import { full, start } from '../src/rules.ts';
import { ana, make, type Loose } from './help.ts';

const A = 'a'.repeat(12),
  B = 'b'.repeat(12);
const team = [
  { id: A, name: 'Sam', hours: null, off: [] },
  { id: B, name: 'Lee', hours: null, off: [] },
];
const ok = (r: { status: number; json: Loose }) => {
  assert.equal(r.status, 200, JSON.stringify(r.json));
  return r.json;
};
const no = (r: { status: number; json: Loose }, status: number, at?: string) => {
  assert.equal(r.status, status, JSON.stringify(r.json));
  if (at) assert.equal(r.json.at, at);
};

test('a class shares one time until it is full', async () => {
  const x = await ana([{ seats: 5 }, { name: 'Other' }]),
    [c, o] = x.ids as [string, string];
  ok(await x.book(c, x.at(10), { n: 3 }));
  let t = await x.times(c);
  assert.equal(t.left[x.at(10)], 2);
  assert.ok(!t.times.includes(x.at(10.5)), 'an overlapping class is not offered');
  assert.ok(!(await x.times(c, '&n=3')).times.includes(x.at(10)));
  assert.ok(!(await x.times(o)).times.includes(x.at(10)), 'another visit cannot be on top of it');
  no(await x.book(c, x.at(10), { n: 3, reply: 'b@b.example' }), 409, 'start');
  const many = await Promise.all(
    Array.from({ length: 9 }, (_, i) => x.book(c, x.at(10), { reply: `p${i}@b.example` })),
  );
  assert.equal(many.filter((r) => r.status === 200).length, 2, 'exactly the places that were left');
  t = await x.times(c);
  assert.ok(!t.times.includes(x.at(10)));
});

test('a team: a person or anyone, own hours, own busy times', async () => {
  const x = await ana([{}], { staff: team }),
    [k] = x.ids as [string];
  const first = ok(await x.book(k, x.at(10))),
    second = ok(await x.book(k, x.at(10), { reply: 'b@b.example' }));
  assert.deepEqual([first.staff, second.staff].sort(), ['Lee', 'Sam'], 'shared out');
  no(await x.book(k, x.at(10), { reply: 'c@c.example' }), 409);
  ok(await x.own('POST', 'block', { start: x.at(13), end: x.at(14), staff: A }));
  assert.ok(!(await x.times(k, '&staff=' + A)).times.includes(x.at(13)));
  assert.ok((await x.times(k, '&staff=' + B)).times.includes(x.at(13)));
  assert.equal(ok(await x.book(k, x.at(13), { reply: 'd@d.example' })).staff, 'Lee');
  no(await x.book(k, x.at(13), { reply: 'e@e.example', staff: A }), 409);
  /* somebody with visits ahead cannot simply vanish */
  const gone = await x.own('PUT', 'rules', { rules: { ...x.r, staff: [team[1]] } });
  no(gone, 400);
  assert.match(gone.json.error, /Sam still has 1 visit/);
  const hours = Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((i) => [i, [['15:00', '16:00']]]));
  await x.save({ ...x.r, staff: [{ ...team[0], hours }, team[1]] });
  assert.deepEqual((await x.times(k, '&staff=' + A)).times, [x.at(15)]);
  await x.save({ ...x.r, types: [{ ...x.r.types[0], staff: [B] }] });
  assert.equal(ok(await x.call('GET', 'open?who=ana')).types[0].staff.length, 1);
  assert.equal((await x.times(k, '&staff=zzz')).times.length, 0, 'an unknown person has no times');
});

test('extras add minutes and money, questions are asked, rules are accepted', async () => {
  const x = await ana(
      [
        {
          price: 40,
          extras: [{ id: A, name: 'Wash', mins: 30, price: 10.5 }],
          asks: [
            { id: A, ask: 'Allergies?', kind: 'text', must: true, options: [] },
            { id: B, ask: 'Which side?', kind: 'choice', must: false, options: ['Left', 'Right'] },
          ],
        },
      ],
      { policy: 'Cancel a day before.', money: 'CAD' },
    ),
    [k] = x.ids as [string];
  assert.ok((await x.times(k)).times.includes(x.at(16)));
  assert.ok(!(await x.times(k, '&extras=' + A)).times.includes(x.at(16)), 'the longer visit no longer fits');
  no(await x.book(k, x.at(10), { agree: true }), 400, 'q-' + A);
  no(await x.book(k, x.at(10), { answers: { [A]: 'Nuts' } }), 400, 'agree');
  const b = ok(
    await x.book(k, x.at(10), {
      agree: true,
      extras: [A, 'zz'],
      answers: { [A]: 'Nuts <b>', [B]: 'Middle' },
    }),
  );
  assert.equal(b.price, 50.5);
  assert.equal(b.mins, 90);
  assert.equal(b.money, 'CAD');
  const d = ok(await x.own('GET', 'desk')).next[0];
  assert.deepEqual(d.answers, [['Allergies?', 'Nuts <b>']], 'a choice that is not on the list is left out');
  assert.deepEqual(d.extras, ['Wash']);
  assert.match(x.cal.list('o1')[0]!.answers, /Allergies\? Nuts/);
});

test('limits: a day, a week, one visitor, start times, other hours', async () => {
  const x = await ana([{}], { dayMax: 2 }),
    [k] = x.ids as [string];
  ok(await x.book(k, x.at(9)));
  ok(await x.book(k, x.at(11), { reply: 'b@b.example' }));
  assert.equal((await x.times(k)).times.length, 0);
  no(await x.book(k, x.at(14), { reply: 'c@c.example' }), 409);
  await x.save({ ...x.r, dayMax: 0, weekMax: 2 });
  assert.equal((await x.times(k)).times.length, 0, 'the week is full too');
  await x.save({ ...x.r, dayMax: 0, each: 1 });
  no(await x.book(k, x.at(14), { reply: 'V@v.example' }), 409, 'reply');
  await x.save({ ...x.r, dayMax: 0, every: 60 });
  assert.deepEqual(
    (await x.times(k)).times,
    [10, 12, 13, 14, 15, 16].map((h) => x.at(h)),
  );
  const r = await x.save({ ...x.r, dayMax: 0, special: [{ date: x.day, spans: [['18:00', '20:00']] }] });
  assert.equal(r.special.length, 1);
  assert.deepEqual(
    (await x.times(k)).times,
    [18, 18.5, 19].map((h) => x.at(h)),
  );
});

test('repeats: reviewed first, booked together, changed one by one', async () => {
  const x = await ana([{ repeat: true }, {}], { ahead: 60 }),
    [k, plain] = x.ids as [string, string];
  ok(await x.book(k, x.at(10, 7), { reply: 'b@b.example' }));
  const d = ok(await x.call('GET', `again?who=ana&type=${k}&start=${x.at(10)}&weeks=1&times=3`)).dates;
  assert.deepEqual(d, [
    { start: x.at(10), free: true },
    { start: x.at(10, 7), free: false },
    { start: x.at(10, 14), free: true },
  ]);
  no(await x.book(k, x.at(10), { starts: d.map((y: Loose) => y.start) }), 409);
  assert.equal(ok(await x.own('GET', 'desk')).next.length, 1, 'one taken date books nothing at all');
  no(await x.book(plain, x.at(12), { starts: [x.at(12), x.at(12, 7)] }), 400);
  const b = ok(await x.book(k, x.at(10), { starts: [x.at(10), x.at(10, 14), x.at(10, 21)] }));
  assert.equal(b.others.length, 3);
  const [, two] = b.others,
    t = b.key;
  assert.equal(
    ok(await x.call('POST', 'move', { body: { t, id: two.id, start: x.at(12, 14) } })).start,
    x.at(12, 14),
  );
  assert.equal(ok(await x.call('POST', 'cancel', { body: { t, id: two.id } })).status, 'off');
  assert.equal(ok(await x.call('GET', 'booking?t=' + t)).status, 'ok');
  const file = await x.cal.handle({ method: 'GET', path: `/cal/b/${t}.ics` });
  assert.equal(file!.text!.match(/BEGIN:VEVENT/g)!.length, 2, 'the file has every date that is left');
  assert.equal(file!.text!.match(/BEGIN:VALARM/g)!.length, 4, 'and reminders');
  ok(await x.call('POST', 'cancel', { body: { t, all: true } }));
  assert.equal(ok(await x.own('GET', 'desk')).next.length, 1);
  /* a key opens its own series and nothing else */
  const other = ok(await x.own('GET', 'desk')).next[0].id;
  no(await x.call('GET', `booking?t=${t}&id=${other}`), 404);
  no(await x.call('POST', 'cancel', { body: { t, id: other } }), 404);
});

test('the clocks change in the middle of a series', async () => {
  const x = await ana([{ repeat: true }], { tz: 'Europe/London', ahead: 365 }),
    [k] = x.ids as [string],
    from = Date.parse(
      (await x.call('GET', `times?who=ana&type=${k}`)).json && new Date(x.at(0)).toISOString(),
    ),
    first = (await x.call('GET', `times?who=ana&type=${k}&days=2`)).json.first as number,
    d = ok(await x.call('GET', `again?who=ana&type=${k}&start=${first}&weeks=4&times=12`)).dates as {
      start: number;
    }[],
    hour = (t: number) =>
      new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/London',
        hour: '2-digit',
        minute: '2-digit',
      }).format(t);
  assert.ok(from);
  assert.equal(new Set(d.map((y) => hour(y.start))).size, 1, 'always the same time on the wall');
});

test('too late to change', async () => {
  const x = await ana([{}], { late: 100 }),
    b = ok(await x.book(x.ids[0]!, x.at(10)));
  assert.equal(b.fixed, true);
  no(await x.call('POST', 'cancel', { body: { t: b.key } }), 400);
  no(await x.call('POST', 'move', { body: { t: b.key, start: x.at(12) } }), 400);
  await x.save({ ...x.r, late: 24 });
  assert.equal(ok(await x.call('POST', 'cancel', { body: { t: b.key } })).status, 'off');
});

test('hidden visits and links for one booking', async () => {
  const x = await ana([{}, { name: 'Secret', hidden: true }]),
    [, s] = x.ids as [string, string];
  assert.ok(!JSON.stringify(ok(await x.call('GET', 'open?who=ana'))).includes('Secret'));
  assert.ok(!JSON.stringify([x.cal.about('o1'), x.cal.visits('o1')!.types]).includes('Secret'));
  assert.equal(ok(await x.call('GET', 'open?who=ana&v=' + s)).types.length, 2);
  const { made } = ok(await x.own('POST', 'once', { type: s, days: 7, note: 'Tom' }));
  assert.match(made, /^[0-9a-f]{32}$/);
  assert.ok(
    !JSON.stringify(x.db.prepare('SELECT * FROM cal_once').all()).includes(made),
    'only a fingerprint is kept',
  );
  const o = ok(await x.call('GET', 'open?who=ana&o=' + made));
  assert.deepEqual([o.types.length, o.types[0].name, o.once], [1, 'Secret', true]);
  const l = await Promise.all([10, 12, 14].map((h) => x.book(s, x.at(h), { once: made })));
  assert.equal(l.filter((r) => r.status === 200).length, 1, 'works exactly once');
  no(await x.call('GET', 'open?who=ana&o=' + made), 404);
});

test('passes count down, and come back when a visit is cancelled', async () => {
  const x = await ana([{ price: 20, repeat: true }, { name: 'Other' }]),
    [k, o] = x.ids as [string, string],
    p = ok(await x.own('POST', 'pass', { name: 'Vera', total: 3, type: k })).passes[0];
  assert.match(p.code, /^[A-HJKMNP-Z2-9]{10}$/);
  no(await x.book(k, x.at(9), { pass: 'WRONGCODE1' }), 400, 'pass');
  no(await x.book(o, x.at(9), { pass: p.code }), 400, 'pass');
  const b = ok(
    await x.book(k, x.at(9), {
      pass: p.code.toLowerCase().replace(/(.{5})/, '$1 '),
      starts: [x.at(9), x.at(9, 7)],
    }),
  );
  assert.equal(b.price, 0);
  const left = async () => ok(await x.own('GET', 'desk')).passes[0].left;
  assert.equal(await left(), 1);
  no(await x.book(k, x.at(12), { pass: p.code, starts: [x.at(12), x.at(12, 7)] }), 400, 'pass');
  ok(await x.call('POST', 'cancel', { body: { t: b.key } }));
  ok(await x.call('POST', 'cancel', { body: { t: b.key } }));
  assert.equal(await left(), 2, 'given back once, not twice');
  const race = await Promise.all([10, 11, 12, 13, 14].map((h) => x.book(k, x.at(h), { pass: p.code })));
  assert.equal(race.filter((r) => r.status === 200).length, 2);
  assert.equal(await left(), 0);
});

test('waiting list: joined, matched, booked in', async () => {
  const x = await ana([{}], { dayMax: 1 }),
    [k] = x.ids as [string],
    b = ok(await x.book(k, x.at(10))),
    join = (body: object) =>
      x.call('POST', 'queue', {
        body: { who: 'ana', type: k, name: 'Tom', reply: '+44 7700 900123', ...body },
      });
  no(await join({ reply: 'x' }), 400, 'reply');
  ok(await join({ a: x.day, b: x.day }));
  ok(await join({ a: x.day, b: x.day }));
  let d = ok(await x.own('GET', 'desk'));
  assert.equal(d.wait.length, 1, 'the same person waits once');
  assert.equal(d.wait[0].free, 0);
  assert.equal(x.cal.about('o1').news, 2);
  ok(await x.call('POST', 'cancel', { body: { t: b.key } }));
  d = ok(await x.own('GET', 'desk'));
  assert.equal(d.wait[0].free, x.at(9), 'the first time that suits them');
  d = ok(
    await x.own('POST', 'add', {
      type: k,
      start: d.wait[0].free,
      name: 'Tom',
      reply: '+447700900123',
      wait: d.wait[0].id,
    }),
  );
  assert.equal(d.wait.length, 0);
  await x.save({ ...x.r, wait: false });
  no(await join({}), 404);
});

test('written in by the owner, moved, marked, reminded', async () => {
  const x = await ana([{}, { name: 'Class', seats: 2 }]),
    [k, c] = x.ids as [string, string];
  let d = ok(await x.own('POST', 'add', { type: k, start: x.at(20), name: 'Walk in' }));
  assert.match(d.made, /^http:\/\/x\/cal\/b\/[0-9a-f]{48}$/, 'outside opening hours is fine');
  no(await x.own('POST', 'add', { type: k, start: x.at(20.5), name: 'Too' }), 409, 'start');
  no(await x.own('POST', 'add', { type: k, start: x.at(11), name: 'S', weeks: 1, times: 3.5 }), 400);
  d = ok(await x.own('POST', 'add', { type: k, start: x.at(11), name: 'S', weeks: 2, times: 3 }));
  assert.equal(d.next.filter((b: Loose) => b.series).length, 3);
  ok(await x.own('POST', 'add', { type: c, start: x.at(14), name: 'One' }));
  ok(await x.own('POST', 'add', { type: c, start: x.at(14), name: 'Two' }));
  no(await x.own('POST', 'add', { type: c, start: x.at(14), name: 'Three' }), 409);
  const w = d.next.find((b: Loose) => b.name === 'Walk in');
  no(await x.own('POST', 'shift', { id: w.id, start: x.at(11) }), 409, 'start');
  ok(await x.own('POST', 'shift', { id: w.id, start: x.at(18) }));
  no(await x.call('POST', 'shift', { body: { id: w.id, start: x.at(19) } }), 401);
  no(await x.call('POST', 'shift', { owner: 'o2', body: { id: w.id, start: x.at(19) } }), 400);
  await x.call('POST', 'begin', { owner: 'o2', body: {} });
  for (const what of ['shift', 'mark', 'told'])
    no(await x.call('POST', what, { owner: 'o2', body: { id: w.id, start: x.at(19), mark: 'came' } }), 404);
  await x.own('POST', 'mark', { id: w.id, mark: 'came' });
  assert.equal(
    ok(await x.own('GET', 'desk')).next.find((b: Loose) => b.id === w.id).mark,
    '',
    'not before it has begun',
  );
  assert.ok(ok(await x.own('POST', 'told', { id: w.id })).next.find((b: Loose) => b.id === w.id).told > 0);
});

test('clients and numbers come from the bookings', async () => {
  const x = await ana([{}]),
    [k] = x.ids as [string];
  ok(await x.book(k, x.at(9), { reply: '+44 7700 900 123' }));
  ok(await x.book(k, x.at(11), { reply: '0044 7700900123', name: 'Vera Lind' }));
  ok(await x.book(k, x.at(13), { reply: 'tom@t.example', name: 'Tom' }));
  let l = ok(await x.own('GET', 'people')).people;
  assert.equal(l.length, 2, 'one number written two ways is one person');
  const v = l.find((c: Loose) => c.n === 2);
  assert.equal(v.name, 'Vera Lind');
  ok(await x.own('POST', 'person', { p: v.person, note: 'Window seat' }));
  no(await x.own('POST', 'person', { p: 'nobody', note: 'x' }), 404);
  no(await x.own('POST', 'forget', { p: v.person }), 400);
  assert.equal(x.cal.list('o1')[0]!.client, 'Window seat');
  x.db.exec('UPDATE cal_bookings SET start=start-864e6,end=end-864e6');
  const id = ok(await x.own('GET', 'person?p=' + encodeURIComponent(v.person))).bookings[0].id;
  ok(await x.own('POST', 'mark', { id, mark: 'missed' }));
  ok(await x.own('POST', 'paid', { id, sum: 25 }));
  const n = ok(await x.own('GET', 'numbers?days=30'));
  assert.deepEqual([n.now.visits, n.now.missed, n.now.hours, n.now.money, n.now.people], [2, 1, 2, 25, 2]);
  assert.equal(
    n.line.reduce((a: number, y: [string, number]) => a + y[1], 0),
    2,
  );
  assert.equal(
    n.week.reduce((a: number, y: number) => a + y, 0),
    2,
  );
  ok(await x.own('POST', 'forget', { p: v.person }));
  l = ok(await x.own('GET', 'people')).people;
  assert.equal(l.length, 1);
  const kept = JSON.stringify([
    x.db.prepare('SELECT * FROM cal_bookings').all(),
    x.db.prepare('SELECT * FROM cal_people').all(),
  ]);
  assert.ok(!/Vera|7700|Window/.test(kept), 'nothing about them is left');
  assert.equal(ok(await x.own('GET', 'numbers?days=30')).now.visits, 2, 'the visits still count');
});

test('every owner address refuses a stranger', async () => {
  const x = await ana([{}]);
  for (const [m, p] of [
    ...['desk', 'people', 'person', 'numbers'].map((y) => ['GET', y]),
    ...'begin seen answer add shift mark told block paid unwait person forget once unonce pass unpass link unlink relink feed'
      .split(' ')
      .map((y) => ['POST', y]),
    ['PUT', 'rules'],
  ] as [string, string][])
    no(await x.call(m, p, { body: {} }), 401);
});

test('inside another website: only the booking page, and only when asked', async () => {
  const x = await ana([{}]),
    w = { slug: 'ana', name: 'Ana', back: '/ana' },
    p = x.cal.page(w, { embed: '' });
  assert.equal(p.frame, true);
  assert.ok(p.text!.includes('cc-in') && !p.text!.includes('cc-back'));
  assert.equal(x.cal.page(w).frame, undefined);
  const b = ok(await x.book(x.ids[0]!, x.at(10)));
  assert.equal(
    (await x.cal.handle({ method: 'GET', path: '/cal/b/' + b.key, query: { embed: '' } }))!.frame,
    undefined,
  );
});

test('settings refuse what cannot work, and forget nothing that was not sent', async () => {
  const x = await ana([{ price: 12.345, seats: 999, about: 'Hi' }], { policy: 'Be on time' });
  assert.equal(x.r.types[0]!.price, 12.35);
  assert.equal(x.r.types[0]!.seats, 1, 'an impossible number falls back');
  const bad = async (rules: object, day?: string) => {
    const r = await x.own('PUT', 'rules', { rules: { ...x.r, ...rules } });
    no(r, 400, day);
  };
  await bad({ link: 'javascript:alert(1)' }, 'link');
  await bad({ link: 'http://plain.example' }, 'link');
  await bad({ staff: [{ name: '' }] }, 'staff');
  await bad({ types: [{ ...x.r.types[0], asks: [{ ask: 'Which?', kind: 'choice', options: ['One'] }] }] });
  await bad({ special: [{ date: x.day, spans: [['12:00', '10:00']] }] }, 'special');
  /* a desk left open since before the update does not know the new settings */
  const { policy: _, ...old } = x.r,
    { about: __, ...type } = x.r.types[0]!,
    r = await x.save({ ...old, types: [type] });
  assert.equal(r.policy, 'Be on time');
  assert.equal(r.types[0]!.about, 'Hi');
});

test('a calendar from before all this still works', async () => {
  const db = new DatabaseSync(':memory:'),
    x = make({ db }),
    old = start({ tz: 'UTC' });
  await x.own('POST', 'begin', { tz: 'UTC' });
  const { on, ask, tz, hours, where, video, notice, ahead, gap, off, types } = {
      ...old,
      on: true,
      notice: 0,
    },
    text = JSON.stringify({
      ...{ on, ask, tz, hours, where, video, notice, ahead, gap, off },
      types: types.map((t) => ({ id: t.id, name: t.name, mins: t.mins, place: t.place })),
    });
  db.prepare('UPDATE cal_calendars SET rules=?').run(text);
  assert.equal(full(text).wait, false, 'nothing new is switched on by itself');
  const y = make({ db }),
    t = ok(await y.call('GET', 'open?who=ana')).types[0],
    times = ok(await y.call('GET', `times?who=ana&type=${t.id}`)).times;
  ok(
    await y.call('POST', 'book', {
      body: { who: 'ana', type: t.id, start: times[3], name: 'V', reply: 'v@v.example' },
    }),
  );
  assert.equal(ok(await y.own('GET', 'desk')).next.length, 1);
});

test('older files get the new columns, and their clients', () => {
  const db = new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE cal_calendars(id TEXT PRIMARY KEY,owner TEXT NOT NULL UNIQUE,name TEXT NOT NULL,rules TEXT NOT NULL,feed TEXT NOT NULL UNIQUE,created INTEGER NOT NULL);
    CREATE TABLE cal_bookings(id TEXT PRIMARY KEY,cal TEXT NOT NULL,secret TEXT NOT NULL UNIQUE,start INTEGER NOT NULL,end INTEGER NOT NULL,type TEXT NOT NULL,kind TEXT NOT NULL,place TEXT NOT NULL,name TEXT NOT NULL,reply TEXT NOT NULL,addr TEXT NOT NULL DEFAULT '',note TEXT NOT NULL DEFAULT '',status TEXT NOT NULL,at INTEGER NOT NULL,seen INTEGER NOT NULL DEFAULT 0);
    INSERT INTO cal_calendars VALUES('c','o1','Ana','{}','f',1);
    INSERT INTO cal_bookings VALUES('b','c','s',1,2,'t','Lesson','here','Vera','V@V.example','','','ok',1,0)`);
  calendar({ db, find: () => null });
  calendar({ db, find: () => null });
  const b = db.prepare('SELECT * FROM cal_bookings').get()!;
  assert.deepEqual([b.person, b.n, b.staff, b.price], ['v@v.example', 1, '', 0]);
});

test('deleting somebody leaves nothing behind', async () => {
  const x = await ana([{}]),
    [k] = x.ids as [string];
  ok(await x.book(k, x.at(10)));
  await x.own('POST', 'pass', { name: 'V', total: 2 });
  await x.own('POST', 'once', { type: k });
  await x.own('POST', 'person', { p: 'v@v.example', note: 'n' });
  await x.call('POST', 'queue', { body: { who: 'ana', type: k, name: 'T', reply: 't@t.example' } });
  x.cal.remove('o1');
  for (const t of ['calendars', 'bookings', 'links', 'away', 'people', 'wait', 'once', 'pass'])
    assert.equal(x.db.prepare(`SELECT count(*) n FROM cal_${t}`).get()!.n, 0, t);
});
