/* Every booking as rows: for the owner's own copy, and as a file a spreadsheet opens. */
import { moreOf, type Core } from './core.ts';
import { local } from './time.ts';
import type { Booking, CalendarRow } from './types.ts';

export const bookings = (C: Core, c: CalendarRow) => {
  const r = C.rules(c);
  return C.all<Booking & { client: string }>(
    `SELECT b.*,coalesce(p.note,'') client FROM cal_bookings b LEFT JOIN cal_people p ON p.cal=b.cal AND p.person=b.person
     WHERE b.cal=? ORDER BY b.start`,
    c.id,
  ).map((b) => {
    const m = moreOf(b);
    return {
      ...{ start: b.start, end: b.end, kind: b.kind, place: b.place, name: b.name, reply: b.reply },
      ...{ addr: b.addr, note: b.note, status: b.status, paid: b.paid, people: b.n, price: b.price },
      ...{ camp: b.camp, via: b.via },
      ...{ came: b.mark, staff: C.personIn(r, b.staff)?.name || '', client: b.client },
      extras: m.extras.join(', '),
      answers: m.answers.map(([q, a]) => q + ' ' + a).join('; '),
    };
  });
};

/* a cell that starts like a formula is quoted, so a spreadsheet never runs what a stranger typed */
const cell = (x: unknown): string => {
  let v = String(x ?? '');
  if (/^[=+\-@\t\r]/.test(v) && !/^\+?[\d\s().-]+$/.test(v)) v = "'" + v;
  return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
};
const HEAD = [
  ...['Date', 'Start', 'End', 'Visit', 'Extras', 'With', 'People', 'Name', 'Contact', 'Address'],
  ...['Answers', 'Note', 'Your note', 'Status', 'Came', 'Price', 'Brought in', 'Came from', 'Post or advert'],
];
/** All bookings in the time zone of the calendar. Blocked time is left out. */
export const sheet = (C: Core, c: CalendarRow): string => {
  const tz = C.rules(c).tz,
    clock = (t: number) => {
      const m = local(tz, t).min;
      return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
    };
  const rows = bookings(C, c)
    .filter((b) => b.kind)
    .map((b) => [
      ...[local(tz, b.start).date, clock(b.start), clock(b.end), b.kind, b.extras, b.staff, b.people],
      ...[b.name, b.reply, b.addr, b.answers, b.note, b.client],
      { ok: 'Confirmed', ask: 'Waiting for your answer', off: 'Cancelled' }[b.status],
      { came: 'Yes', missed: 'No' }[b.came as string] || '',
      ...[b.price || '', b.paid || '', b.via, b.camp],
    ]);
  return '\ufeff' + [HEAD, ...rows].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
};
