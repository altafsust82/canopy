/* Times, clock changes, settings, bookings, privacy. No network and no real data. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Loose } from './help.ts';
import { DatabaseSync } from 'node:sqlite';
import { free, isFree } from '../src/slots.ts';
import { moment, local, addDays, mins, isDate } from '../src/time.ts';
import { start, clean as cleaned } from '../src/rules.ts';
import { calendar } from '../src/calendar.ts';
/* each line is one promise, with its name */
const ok = (name: string, c: unknown, x?: unknown): void =>
  assert.ok(c, name + (x === undefined ? '' : ': ' + JSON.stringify(x)?.slice(0, 300)));
const clean: Loose = cleaned;
test('Times, clock changes, settings, bookings, privacy', async () => {
  const U = (s: Loose) => Date.parse(s);
  // time zones and clock changes
  ok('London winter', moment('Europe/London', '2026-01-10', 540) === U('2026-01-10T09:00Z'));
  ok('London summer', moment('Europe/London', '2026-07-10', 540) === U('2026-07-10T08:00Z'));
  ok('half hour zone', moment('Asia/Kolkata', '2026-07-10', 540) === U('2026-07-10T03:30Z'));
  ok('far east', moment('Pacific/Kiritimati', '2026-07-10', 60) === U('2026-07-09T11:00Z'));
  ok(
    'missing hour moves on',
    moment('Europe/London', '2026-03-29', 90) === U('2026-03-29T01:30Z'),
    new Date(moment('Europe/London', '2026-03-29', 90)),
  );
  ok('double hour takes the first', moment('Europe/London', '2026-10-25', 90) === U('2026-10-25T00:30Z'));
  ok('New York jump', moment('America/New_York', '2026-03-08', 540) === U('2026-03-08T13:00Z'));
  for (const tz of [
    'Europe/London',
    'America/New_York',
    'Australia/Lord_Howe',
    'Asia/Kathmandu',
    'America/St_Johns',
    'Africa/Cairo',
  ])
    for (let i = 0; i < 366; i++) {
      const d = addDays('2026-01-01', i),
        l = local(tz, moment(tz, d, 720));
      if (l.date !== d || l.min !== 720) {
        ok('noon ' + tz + d, false, l);
        break;
      }
    }
  ok('noon every day in six zones', true);
  ok(
    'dates',
    isDate('2024-02-29') &&
      !isDate('2026-02-29') &&
      !isDate('x') &&
      mins('24:00') === 1440 &&
      mins('9:00') === -1 &&
      mins('10:75') === -1,
  );
  // free times
  const R = (o: Loose) => ({ ...start({ tz: 'Europe/London' }), on: true, notice: 0, ...o }),
    T = { mins: 60 },
    now = U('2026-06-01T06:00Z'),
    F = (o: Loose) =>
      free({
        rules: R(o.r),
        type: o.t || T,
        busy: o.busy,
        from: o.from || '2026-06-01',
        days: o.days || 1,
        now: o.now || now,
      }),
    h = (l: Loose) => l.map((t: Loose) => local('Europe/London', t).min / 60);
  ok('plain day', h(F({})).join() === '9,9.5,10,10.5,11,11.5,12,12.5,13,13.5,14,14.5,15,15.5,16', h(F({})));
  ok('weekend closed', !F({ from: '2026-06-06', days: 2 }).length);
  ok('notice', h(F({ r: { notice: 5 } }))[0] === 12, h(F({ r: { notice: 5 } })));
  ok(
    'ahead',
    !F({ from: '2026-06-10', r: { ahead: 7 } }).length && F({ from: '2026-06-08', r: { ahead: 7 } }).length,
  );
  ok('day off', !F({ r: { off: [{ from: '2026-05-30', to: '2026-06-01' }] } }).length);
  const B = (a: Loose, b: Loose) => [{ start: U('2026-06-01T' + a + 'Z'), end: U('2026-06-01T' + b + 'Z') }];
  ok(
    'busy',
    h(F({ busy: B('09:00', '10:00') }))
      .slice(0, 3)
      .join() === '9,11,11.5',
    h(F({ busy: B('09:00', '10:00') })),
  );
  ok(
    'gap',
    h(F({ busy: B('09:00', '10:00'), r: { gap: 30 } }))
      .slice(0, 2)
      .join() === '11.5,12',
    h(F({ busy: B('09:00', '10:00'), r: { gap: 30 } })),
  );
  ok(
    'two parts',
    h(
      F({
        r: {
          hours: {
            1: [
              ['09:00', '10:00'],
              ['14:00', '15:30'],
            ],
          },
        },
      }),
    ).join() === '9,14,14.5',
  );
  ok('too long', !F({ t: { mins: 600 } }).length);
  ok('until midnight', h(F({ r: { hours: { 1: [['22:00', '24:00']] } } })).join() === '22,22.5,23');
  ok(
    'spring day is an hour shorter',
    free({
      rules: R({ hours: { 0: [['00:00', '04:00']] } }),
      type: T,
      busy: [],
      from: '2026-03-29',
      days: 1,
      now: U('2026-03-20T00:00Z'),
    }).length === 5,
  );
  ok(
    'autumn day is an hour longer',
    free({
      rules: R({ hours: { 0: [['00:00', '04:00']] } }),
      type: T,
      busy: [],
      from: '2026-10-25',
      days: 1,
      now: U('2026-10-20T00:00Z'),
    }).length === 9,
  );
  {
    let bad = 0;
    for (let i = 0; i < 300; i++) {
      const busy = Array.from({ length: 6 }, () => {
          const a = now + Math.floor(Math.random() * 40) * 18e5;
          return { start: a, end: a + (1 + Math.floor(Math.random() * 5)) * 18e5 };
        }),
        gap = [0, 15, 30][i % 3]!,
        t = { mins: [20, 30, 45, 90][i % 4]! };
      for (const x of free({ rules: R({ gap }), type: t, busy, from: '2026-06-01', days: 3, now })) {
        if (
          busy.some((b) => x < b.end + gap * 6e4 && x + t.mins * 6e4 + gap * 6e4 > b.start) ||
          !isFree({ rules: R({ gap }), type: t, busy, start: x, now })
        )
          bad++;
      }
    }
    ok('never overlaps, 300 random days', !bad, bad);
  }
  // settings
  const s0 = start({ tz: 'Europe/London' });
  ok('clean keeps', JSON.stringify(clean(s0, s0).rules) === JSON.stringify(s0), clean(s0, s0));
  ok(
    'bad hours',
    clean({ ...s0, hours: { 1: [['17:00', '09:00']] } }, s0).error &&
      clean(
        {
          ...s0,
          hours: {
            1: [
              ['09:00', '12:00'],
              ['11:00', '13:00'],
            ],
          },
        },
        s0,
      ).error &&
      clean({ ...s0, types: [] }, s0).error &&
      clean({ ...s0, types: [{ name: '', mins: 5 }] }, s0).error,
  );
  ok(
    'junk',
    clean(
      {
        ...s0,
        tz: 'Moon/Base',
        notice: -4,
        gap: 'x',
        types: [{ name: '<b>', mins: 30, place: 'z', id: '../' }],
        extra: 1,
      },
      s0,
    ).rules.tz === 'Europe/London' && !('extra' in clean({ ...s0, extra: 1 }, s0).rules),
  );
  // bookings
  const db = new DatabaseSync(':memory:');
  const P: Record<string, Loose> = {
      ana: { owner: 'o1', slug: 'ana', name: 'Ana', about: 'Yoga', back: '/ana' },
      bo: { owner: 'o2', slug: 'bo', name: 'Bo' },
    },
    cal: Loose = calendar({
      db,
      find: (n, o) => (n ? P[n] : Object.values(P).find((x) => x.owner === o)),
      limit: 1000,
    }),
    call = async (m: Loose, p: Loose, o = {}) =>
      cal.handle({
        method: m,
        path: '/api/cal/' + p.split('?')[0],
        query: Object.fromEntries(new URLSearchParams(p.split('?')[1] || '')),
        ip: '1',
        base: 'http://x',
        ...o,
      });
  ok('closed before start', (await call('GET', 'open?who=ana')).status === 404);
  let r: Loose = await call('POST', 'begin', {
    owner: 'o1',
    body: { tz: 'Europe/London', types: ['Lesson', 'Class'] },
    name: 'Ana',
  });
  ok('begin', r.json.ready && !r.json.rules.on && r.json.rules.types.length === 2, r);
  ok('still closed', (await call('GET', 'open?who=ana')).status === 404);
  let ru = { ...r.json.rules, on: true, notice: 0, where: '12 Mill Lane' };
  r = await call('PUT', 'rules', { owner: 'o1', body: { rules: ru } });
  ru = r.json.rules;
  ok('on', r.status === 200 && cal.about('o1').on);
  r = await call('GET', 'open?who=ana');
  ok('open', r.json.types.length === 2 && !JSON.stringify(r.json).includes('Mill Lane'), r.json);
  const ty = r.json.types[0].id;
  ok(
    'desk needs owner',
    (await call('GET', 'desk')).status === 401 &&
      (await call('PUT', 'rules', { body: { rules: ru } })).status === 401,
  );
  r = await call('GET', `times?who=ana&type=${ty}&days=31`);
  const ts = r.json.times;
  ok('times', ts.length > 50 && r.json.first === ts[0], ts.length);
  const bk = (o: Loose, x?: Loose) =>
    call('POST', 'book', {
      body: { who: 'ana', type: ty, start: ts[4], name: 'Vera', reply: 'v@v.example', note: 'Hi <b>', ...o },
      ...x,
    });
  for (const [k, o] of Object.entries({
    name: { name: '' },
    reply: { reply: 'x' },
    type: { type: 'zz' },
    time: { start: ts[4] + 6e4 },
    past: { start: Date.now() - 864e5 },
    junk: { start: 'NaN' },
  }))
    ok('refuses ' + k, [400, 409].includes((await bk(o)).status), k);
  r = await bk({});
  const k1 = r.json.key;
  ok(
    'booked',
    r.status === 200 && k1.length === 48 && r.json.where === '12 Mill Lane' && r.json.status === 'ok',
    r,
  );
  ok('not twice', (await bk({ name: 'Tom' })).status === 409 && (await bk({ start: ts[5] })).status === 409);
  {
    const n = (await Promise.all(Array.from({ length: 20 }, () => bk({ start: ts[10] })))).filter(
      (x) => x.status === 200,
    ).length;
    ok('20 at once, one wins', n === 1, n);
  }
  ok(
    'gone from the list',
    !(await call('GET', `times?who=ana&type=${ty}&days=31`)).json.times.includes(ts[4]),
  );
  r = await call('GET', 'booking?t=' + k1);
  ok(
    'own booking',
    r.json.kind === 'Lesson' && r.json.with === 'Ana' && !JSON.stringify(r.json).includes('v@v'),
  );
  ok('wrong key', (await call('GET', 'booking?t=' + '0'.repeat(48))).status === 404);
  r = await call('POST', 'move', { body: { t: k1, start: ts[5] } });
  ok('move over itself', r.status === 200 && r.json.start === ts[5], r);
  ok('move onto another', (await call('POST', 'move', { body: { t: k1, start: ts[10] } })).status === 409);
  r = await call('GET', 'desk', { owner: 'o1' });
  ok(
    'desk',
    r.json.next.length === 2 && r.json.next[0].reply === 'v@v.example' && cal.about('o1').news === 2,
    r.json.next?.length,
  );
  await call('POST', 'seen', { owner: 'o1' });
  ok('seen', cal.about('o1').news === 0);
  let g = await cal.handle({ method: 'GET', path: '/cal/b/' + k1 + '.ics', base: 'http://x' });
  ok(
    'calendar file',
    /BEGIN:VEVENT/.test(g.text) &&
      g.text.includes('SUMMARY:Lesson with Ana') &&
      g.text.split('\r\n').every((l: string) => Buffer.byteLength(l) <= 75),
    g.text,
  );
  g = await cal.handle({ method: 'GET', path: '/cal/feed/' + r.json.feed + '.ics', base: 'http://x' });
  ok('feed', (g.text.match(/BEGIN:VEVENT/g) || []).length === 2 && g.text.includes('Lesson: Vera'));
  const old = r.json.feed;
  await call('POST', 'feed', { owner: 'o1' });
  ok('old feed stops', (await cal.handle({ method: 'GET', path: '/cal/feed/' + old + '.ics' })) === null);
  await call('POST', 'begin', { owner: 'o2', body: {} });
  const id1 = (await call('GET', 'desk', { owner: 'o1' })).json.next[0].id;
  await call('POST', 'answer', { owner: 'o2', body: { id: id1, yes: false } });
  ok('others cannot cancel', (await call('GET', 'desk', { owner: 'o1' })).json.next.length === 2);
  r = await call('POST', 'cancel', { body: { t: k1 } });
  ok(
    'cancel',
    r.json.status === 'off' &&
      (await call('GET', `times?who=ana&type=${ty}&days=31`)).json.times.includes(ts[5]),
  );
  ok('cancel is news', cal.about('o1').news === 1);
  ok('no move after cancel', (await call('POST', 'move', { body: { t: k1, start: ts[6] } })).status === 400);
  r = await call('POST', 'block', {
    owner: 'o1',
    body: { start: ts[14], end: ts[14] + 36e5, note: 'Lunch' },
  });
  ok(
    'block',
    r.json.next.some((b: Loose) => b.name === 'Lunch') && (await bk({ start: ts[14] })).status === 409,
  );
  ok(
    'block over a booking',
    (await call('POST', 'block', { owner: 'o1', body: { start: ts[10], end: ts[10] + 36e5 } })).status ===
      409,
  );
  await call('PUT', 'rules', {
    owner: 'o1',
    body: {
      rules: {
        ...ru,
        ask: true,
        types: [
          { ...ru.types[0], place: 'yours' },
          { ...ru.types[1], place: 'phone' },
        ],
      },
    },
  });
  ok('needs address', (await bk({ start: ts[20] })).json.at === 'addr');
  ok('needs phone', (await bk({ start: ts[20], type: ru.types[1].id })).json.at === 'reply');
  r = await bk({ start: ts[20], addr: '3 High St' });
  ok('ask first', r.json.status === 'ask' && r.json.where === '3 High St');
  const id2 = (await call('GET', 'desk', { owner: 'o1' })).json.next.find(
    (b: Loose) => b.status === 'ask',
  ).id;
  await call('POST', 'answer', { owner: 'o1', body: { id: id2, yes: true } });
  ok('said yes', (await call('GET', 'booking?t=' + r.json.key)).json.status === 'ok');
  g = cal.page({ ...P.ana, name: 'A <script>', colour: 'red;x' });
  ok('page escaped', !g.text.includes('A <script>') && !g.text.includes('red;x'));
  ok(
    'files',
    (await cal.handle({ method: 'GET', path: '/cal/web/book.js' })).file &&
      (await cal.handle({ method: 'GET', path: '/cal/web/../server.mjs' })) === null &&
      (await cal.handle({ method: 'GET', path: '/other' })) === null,
  );
  const strict: Loose = calendar({ db, find: (n) => P[n!] });
  let c429 = 0;
  for (let i = 0; i < 13; i++)
    if (
      (
        await strict.handle({
          method: 'POST',
          path: '/api/cal/book',
          ip: '9',
          body: { who: 'ana', type: ru.types[0].id, start: 1, name: 'x', reply: 'x@x.example', addr: 'y' },
        })
      ).status === 429
    )
      c429++;
  ok('spam limit', c429 === 3, c429);
  cal.remove('o1');
  ok('removed', !cal.about('o1').on && (await call('GET', 'booking?t=' + k1)).status === 404);
});
