/* Other calendars and the video room. No network and no real data. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Loose } from './help.ts';
import { DatabaseSync } from 'node:sqlite';
import { read, address as addressOf, repeats, zoneOf } from '../src/away.ts';
import { calendar } from '../src/calendar.ts';
import { get } from '../src/get.ts';
/* each line is one promise, with its name */
const ok = (name: string, c: unknown, x?: unknown): void =>
  assert.ok(c, name + (x === undefined ? '' : ': ' + JSON.stringify(x)?.slice(0, 300)));
const address: Loose = addressOf;
test('Other calendars and the video room', async () => {
  const U = (s: Loose) => Date.parse(s),
    iso = (l: Loose) =>
      l.map(
        ([a, b]: Loose) =>
          new Date(a).toISOString().slice(0, 16) + '/' + new Date(b).toISOString().slice(0, 16),
      );
  const file = (ev: Loose, head = '') =>
      'BEGIN:VCALENDAR\r\nVERSION:2.0\r\n' +
      head +
      ev.map((e: Loose) => 'BEGIN:VEVENT\r\n' + e + '\r\nEND:VEVENT\r\n').join('') +
      'END:VCALENDAR\r\n',
    W = { home: 'Europe/London', from: U('2026-06-01T00:00Z'), to: U('2026-12-31T00:00Z') },
    R = (e: Loose, o?: Loose) => iso(read(file([].concat(e)), { ...W, ...o })!.busy);
  ok(
    'utc',
    R('DTSTART:20260610T090000Z\r\nDTEND:20260610T100000Z').join() === '2026-06-10T09:00/2026-06-10T10:00',
  );
  ok(
    'zone',
    R(
      'DTSTART;TZID=America/New_York:20260610T090000\r\nDTEND;TZID=America/New_York:20260610T093000',
    ).join() === '2026-06-10T13:00/2026-06-10T13:30',
  );
  ok(
    'windows zone',
    R('DTSTART;TZID=Eastern Standard Time:20260610T090000\r\nDURATION:PT45M').join() ===
      '2026-06-10T13:00/2026-06-10T13:45',
  );
  ok(
    'long zone name',
    zoneOf('/mozilla.org/20050126_1/Europe/Paris', 'UTC') === 'Europe/Paris' &&
      zoneOf('Nonsense', 'Asia/Tokyo') === 'Asia/Tokyo',
  );
  ok(
    'no zone uses home',
    R('DTSTART:20260610T090000\r\nDTEND:20260610T100000').join() === '2026-06-10T08:00/2026-06-10T09:00',
  );
  ok(
    'all day',
    R('DTSTART;VALUE=DATE:20260610\r\nDTEND;VALUE=DATE:20260612').join() ===
      '2026-06-09T23:00/2026-06-11T23:00',
  );
  ok('one day', R('DTSTART;VALUE=DATE:20260610').join() === '2026-06-09T23:00/2026-06-10T23:00');
  ok(
    'free, cancelled and our own are skipped',
    !R([
      'DTSTART:20260610T090000Z\r\nDTEND:20260610T100000Z\r\nTRANSP:TRANSPARENT',
      'DTSTART:20260611T090000Z\r\nDTEND:20260611T100000Z\r\nSTATUS:CANCELLED',
      'DTSTART:20260612T090000Z\r\nDTEND:20260612T100000Z\r\nUID:x@canopy-calendar',
      'DTSTART:20260613T090000Z\r\nDTEND:20260613T100000Z\r\nX-MICROSOFT-CDO-BUSYSTATUS:FREE',
    ]).length,
  );
  const rep = (rule: Loose, extra = '') =>
    R(
      'UID:a\r\nDTSTART;TZID=Europe/London:20260601T090000\r\nDTEND;TZID=Europe/London:20260601T100000\r\nRRULE:' +
        rule +
        extra,
    ).map((x: Loose) => x.slice(0, 16));
  ok(
    'daily count',
    rep('FREQ=DAILY;COUNT=3').join() === '2026-06-01T08:00,2026-06-02T08:00,2026-06-03T08:00',
  );
  ok(
    'weekly days',
    rep('FREQ=WEEKLY;BYDAY=MO,WE;COUNT=4').join() ===
      '2026-06-01T08:00,2026-06-03T08:00,2026-06-08T08:00,2026-06-10T08:00',
  );
  ok(
    'every second week',
    rep('FREQ=WEEKLY;INTERVAL=2;COUNT=3').join() === '2026-06-01T08:00,2026-06-15T08:00,2026-06-29T08:00',
  );
  ok(
    'until',
    rep('FREQ=DAILY;UNTIL=20260603T080000Z').length === 3 && rep('FREQ=DAILY;UNTIL=20260603').length === 3,
  );
  ok(
    'first Monday',
    rep('FREQ=MONTHLY;BYDAY=1MO;COUNT=3').join() === '2026-06-01T08:00,2026-07-06T08:00,2026-08-03T08:00',
  );
  ok('last Friday', rep('FREQ=MONTHLY;BYDAY=-1FR;COUNT=2').join() === '2026-06-26T08:00,2026-07-31T08:00');
  ok(
    'last weekday of a month',
    rep('FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=-1;COUNT=3').join() ===
      '2026-06-30T08:00,2026-07-31T08:00,2026-08-31T08:00',
  );
  ok(
    'clock change keeps nine o’clock',
    rep('FREQ=WEEKLY').at(-1) === '2026-12-28T09:00',
    rep('FREQ=WEEKLY').at(-1),
  );
  ok(
    '31st skips short months',
    [...repeats('FREQ=MONTHLY;COUNT=4', U('2026-01-31') / 864e5, 1e6)]
      .map((n) => new Date(n * 864e5).toISOString().slice(5, 10))
      .join() === '01-31,03-31,05-31,07-31',
  );
  ok(
    'yearly',
    [...repeats('FREQ=YEARLY;COUNT=2', U('2024-02-29') / 864e5, 1e6)]
      .map((n) => new Date(n * 864e5).toISOString().slice(0, 10))
      .join() === '2024-02-29,2028-02-29',
  );
  ok(
    'taken out',
    rep('FREQ=DAILY;COUNT=3', '\r\nEXDATE;TZID=Europe/London:20260602T090000').join() ===
      '2026-06-01T08:00,2026-06-03T08:00',
  );
  ok(
    'one moved',
    R([
      'UID:a\r\nDTSTART:20260601T090000Z\r\nDTEND:20260601T100000Z\r\nRRULE:FREQ=DAILY;COUNT=3',
      'UID:a\r\nRECURRENCE-ID:20260602T090000Z\r\nDTSTART:20260602T150000Z\r\nDTEND:20260602T160000Z',
    ]).join() ===
      '2026-06-01T09:00/2026-06-01T10:00,2026-06-02T15:00/2026-06-02T16:00,2026-06-03T09:00/2026-06-03T10:00',
  );
  ok(
    'old series still counts',
    R('DTSTART:20050103T090000Z\r\nDTEND:20050103T100000Z\r\nRRULE:FREQ=WEEKLY').length > 28,
  );
  ok(
    'joined when they touch',
    R([
      'DTSTART:20260610T090000Z\r\nDTEND:20260610T100000Z',
      'DTSTART:20260610T093000Z\r\nDTEND:20260610T110000Z',
    ]).join() === '2026-06-10T09:00/2026-06-10T11:00',
  );
  ok(
    'folded lines and alarms',
    R(
      'DTSTART:2026061\r\n 0T090000Z\r\nDTEND:20260610T100000Z\r\nBEGIN:VALARM\r\nDTSTART:20200101T000000Z\r\nDURATION:PT5M\r\nEND:VALARM',
    ).join() === '2026-06-10T09:00/2026-06-10T10:00',
  );
  ok(
    'junk',
    read('<html>') === null &&
      !R('DTSTART:banana\r\nDTEND:x').length &&
      !R('SUMMARY:nothing').length &&
      !R('DTSTART:20260610T090000Z\r\nDTEND:20260610T080000Z').length,
  );
  {
    const big = file(
      Array.from(
        { length: 12000 },
        (_, i) =>
          `UID:${i}\r\nDTSTART;TZID=America/New_York:2026${String(1 + (i % 12)).padStart(2, '0')}${String(1 + (i % 28)).padStart(2, '0')}T${String(i % 24).padStart(2, '0')}0000\r\nDURATION:PT30M\r\nSUMMARY:Something private ${i}` +
          (i % 40 ? '' : '\r\nRRULE:FREQ=DAILY'),
      ),
    );
    /* processor time, the best of three, so a busy computer does not fail it */
    let took = Infinity;
    let x = read(big, W)!;
    for (let n = 0; n < 3; n++) {
      const cpu = process.cpuUsage();
      x = read(big, W)!;
      took = Math.min(took, process.cpuUsage(cpu).user / 1000);
    }
    ok('12,000 events in about a second of work', took < 1500 && x.busy.length > 100, took);
    console.log('   big calendar read in', Math.round(took), 'ms');
  }
  ok(
    'addresses',
    address('webcal://p01-caldav.icloud.com/published/2/x').brand === 'Apple' &&
      address('https://calendar.google.com/calendar/ical/a%40b/private-1/basic.ics').brand === 'Google' &&
      address('https://outlook.live.com/owa/calendar/x/calendar.ics').brand === 'Outlook',
  );
  ok(
    'wrong Google link explained',
    /Secret address/.test(address('https://calendar.google.com/calendar/u/0?cid=abc').error) &&
      /ICS/.test(address('https://outlook.live.com/owa/calendar/x/calendar.html').error) &&
      address('hello').error,
  );
  for (const u of [
    'http://example.com/a.ics',
    'https://127.0.0.1/a.ics',
    'https://localhost/a.ics',
    'https://user:pass@example.com/a',
    'https://example.com:8443/a.ics',
    'https://[::1]/x',
  ])
    ok(
      'never opens ' + u,
      await get(u).then(
        () => false,
        () => true,
      ),
    );
  // linking and booking
  const db = new DatabaseSync(':memory:'),
    P: Record<string, Loose> = {
      ana: { owner: 'o1', slug: 'ana', name: 'Ana Lind', back: '/ana' },
      bo: { owner: 'o2', slug: 'bo', name: 'Bo' },
    };
  let feeds: Record<string, string> = {},
    calls = 0;
  const cal: Loose = calendar({
      db,
      find: (n, o) => (n ? P[n] : Object.values(P).find((x) => x.owner === o)),
      limit: 1000,
      ice: [{ urls: 'stun:x:1' }],
      fetch: async (u) => {
        calls++;
        if (!(u in feeds)) throw Error('down');
        return feeds[u]!;
      },
    }),
    call = async (m: Loose, p: Loose, o = {}) =>
      cal.handle({
        method: m,
        path: '/api/cal/' + p.split('?')[0],
        query: Object.fromEntries(new URLSearchParams(p.split('?')[1] || '')),
        ip: '1',
        base: 'http://x',
        ...o,
      }),
    own = { owner: 'o1' };
  let r: Loose = await call('POST', 'begin', { ...own, body: { tz: 'UTC', types: ['Lesson'] }, name: 'Ana' }),
    ru = { ...r.json.rules, on: true, notice: 0, types: [{ ...r.json.rules.types[0], place: 'online' }] };
  ok('video room is on for a new calendar', ru.video === true);
  r = await call('PUT', 'rules', { ...own, body: { rules: ru } });
  const ty = r.json.rules.types[0].id,
    times = async () => (await call('GET', `times?who=ana&type=${ty}&days=14`)).json.times;
  const T = await times(),
    t0 = T[6],
    st = (t: Loose) => new Date(t).toISOString().replace(/[-:]|\.\d{3}/g, '');
  const F = 'https://calendar.google.com/calendar/ical/x/private-1/basic.ics',
    ev = (t: Loose) =>
      `DTSTART:${st(t)}\r\nDTEND:${st(t + 36e5)}\r\nSUMMARY:Doctor at the clinic\r\nLOCATION:Secret place`;
  feeds[F] = file([ev(t0)], 'X-WR-CALNAME:Family\r\n');
  ok('linking needs the owner', (await call('POST', 'link', { body: { url: F } })).status === 401);
  r = await call('POST', 'link', { ...own, body: { url: F } });
  ok(
    'linked',
    r.status === 200 && r.json.links[0].name === 'Google, Family' && r.json.away.length === 1,
    r.json.links,
  );
  ok('address is not sent back', !JSON.stringify(r.json).includes('private-1'));
  ok(
    'nothing private is kept',
    !JSON.stringify([
      db.prepare('SELECT * FROM cal_away').all(),
      db.prepare('SELECT name FROM cal_links').all(),
    ]).match(/Doctor|Secret/),
  );
  ok('busy time is gone', !(await times()).includes(t0) && (await times()).includes(T[2]));
  const book = (t: Loose, o = {}) =>
    call('POST', 'book', {
      body: { who: 'ana', type: ty, start: t, name: 'Vera', reply: 'v@v.example', ...o },
    });
  ok('and cannot be booked', (await book(t0)).status === 409);
  ok(
    'own block over it is fine',
    (await call('POST', 'block', { ...own, body: { start: t0, end: t0 + 36e5 } })).status === 200,
  );
  ok('same one twice', (await call('POST', 'link', { ...own, body: { url: F } })).status === 400);
  ok(
    'not a calendar',
    ((feeds['https://a.example/x'] = '<html>'),
    await call('POST', 'link', { ...own, body: { url: 'https://a.example/x' } })).status === 400,
  );
  /* a change in the other calendar just before somebody books */
  const t1 = T[20];
  feeds[F] = file([ev(t0), ev(t1)]);
  db.exec('UPDATE cal_links SET tried=0');
  ok('checked again before booking', (await book(t1)).status === 409);
  delete feeds[F];
  db.exec('UPDATE cal_links SET tried=0');
  ok('a silent calendar keeps its last times', !(await times()).includes(t1));
  r = await call('GET', 'desk', own);
  ok('and the owner is told', !!r.json.links[0].err);
  calls = 0;
  await times();
  await times();
  ok('not asked again for every visitor', calls === 0, calls);
  ok(
    'others cannot remove it',
    (await call('POST', 'begin', { owner: 'o2', body: {} }),
    await call('POST', 'unlink', { owner: 'o2', body: { id: r.json.links[0].id } }),
    (await call('GET', 'desk', own)).json.links.length === 1),
  );
  r = await call('POST', 'unlink', { ...own, body: { id: r.json.links[0].id } });
  ok(
    'removed',
    !r.json.links.length &&
      !db.prepare('SELECT count(*) n FROM cal_away').get()!.n &&
      (await times()).includes(t1),
  );
  // the video room
  r = await book(T[30]);
  const room = r.json.room?.split('/').pop();
  ok('each online visit gets a room', /^[0-9a-f]{32}$/.test(room) && !r.json.where, r.json);
  const d = (await call('GET', 'desk', own)).json.next.find((b: Loose) => b.room),
    h = d.room.split('#')[1];
  ok('owner has another key', h?.length === 32 && d.room.includes(room));
  ok(
    'room in the calendar file',
    (await cal.handle({ method: 'GET', path: '/cal/b/' + r.json.key + '.ics', base: 'http://x' })).text
      .replace(/\r\n /g, '')
      .includes('/cal/room/' + room),
  );
  const G = (q: Loose) => call('GET', 'room?r=' + room + q),
    X = (id: Loose, o: Loose, key = '') => call('POST', 'room', { body: { r: room, h: key, id, ...o } });
  let g = (await G('')).json;
  ok(
    'early: closed, and says when',
    !g.open &&
      g.role === 'guest' &&
      g.with === 'Ana Lind' &&
      !g.ice.length &&
      (await X('guest-0001', { do: 'join' })).status === 403,
  );
  ok('owner sees the guest', (g = (await G('&h=' + h)).json).role === 'host' && g.with === 'Vera');
  ok(
    'a wrong key is only a guest',
    (await G('&h=abc')).json.role === 'guest' &&
      (await call('GET', 'room?r=' + '0'.repeat(32))).status === 404,
  );
  db.prepare('UPDATE cal_bookings SET start=?,end=? WHERE room=?').run(
    Date.now() + 6e4,
    Date.now() + 36e5,
    room,
  );
  ok('open now', (g = (await G('')).json).open && g.ice.length === 1);
  ok('guest goes in first', (await X('guest-0001', { do: 'join' })).json.there === false);
  const w = call('GET', `wait?r=${room}&id=guest-0001`);
  ok('owner finds the guest', (await X('owner-0001', { do: 'join' }, h)).json.there === true);
  ok('guest hears it at once', (await w).json.l[0].hi === 1);
  await X('owner-0001', { do: 'pass', m: { sdp: 'hello' } }, h);
  ok('notes pass', (await call('GET', `wait?r=${room}&id=guest-0001`)).json.l[0].m.sdp === 'hello');
  ok(
    'a stranger cannot listen',
    (await call('GET', `wait?r=${room}&id=other-9999`)).json.gone === 1 &&
      (await X('other-9999', { do: 'pass', m: 1 })).json.gone === 1,
  );
  await X('guest-0002', { do: 'join' });
  ok('a second screen takes over', (await call('GET', `wait?r=${room}&id=guest-0001`)).json.gone === 1);
  await call('GET', `wait?r=${room}&h=${h}&id=owner-0001`);
  await X('guest-0002', { do: 'leave' });
  ok(
    'leaving is told',
    (await call('GET', `wait?r=${room}&h=${h}&id=owner-0001`)).json.l.some((x: Loose) => x.bye),
  );
  await call('POST', 'cancel', { body: { t: r.json.key } });
  ok('cancelled closes it', !(await G('')).json.open);
  g = await cal.handle({ method: 'GET', path: '/cal/room/' + room });
  ok(
    'only the room page may use the camera',
    g.head['permissions-policy'].startsWith('camera=(self)') &&
      !(await cal.handle({ method: 'GET', path: '/cal/b/' + r.json.key })).head['permissions-policy'],
  );
  await call('PUT', 'rules', {
    ...own,
    body: { rules: { ...ru, video: false, where: 'https://meet.example/a' } },
  });
  r = await book(T[40]);
  ok('own link instead', r.json.where === 'https://meet.example/a' && !r.json.room);
  /* a file from before these columns existed */
  {
    const o = new DatabaseSync(':memory:');
    o.exec(
      "CREATE TABLE cal_calendars(id TEXT PRIMARY KEY,owner TEXT NOT NULL UNIQUE,name TEXT NOT NULL,rules TEXT NOT NULL,feed TEXT NOT NULL UNIQUE,created INTEGER NOT NULL);CREATE TABLE cal_bookings(id TEXT PRIMARY KEY,cal TEXT NOT NULL,secret TEXT NOT NULL UNIQUE,start INTEGER NOT NULL,end INTEGER NOT NULL,type TEXT NOT NULL,kind TEXT NOT NULL,place TEXT NOT NULL,name TEXT NOT NULL,reply TEXT NOT NULL,addr TEXT NOT NULL DEFAULT '',note TEXT NOT NULL DEFAULT '',status TEXT NOT NULL,at INTEGER NOT NULL,seen INTEGER NOT NULL DEFAULT 0)",
    );
    calendar({ db: o, find: () => null });
    calendar({ db: o, find: () => null });
    ok(
      'older files are brought up to date',
      ['paid', 'room'].every((k) =>
        o
          .prepare('PRAGMA table_info(cal_bookings)')
          .all()
          .some((c) => c.name === k),
      ),
    );
  }
});
