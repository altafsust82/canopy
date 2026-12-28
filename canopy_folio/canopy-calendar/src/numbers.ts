// How it is going: visits, missed ones, hours, money written down. Only counted, never sent anywhere.
import { DAY, type Core } from './core.ts';
import { addDays, local, weekday } from './time.ts';
import type { Booking, CalendarRow } from './types.ts';

type Row = Pick<
  Booking,
  'start' | 'end' | 'kind' | 'status' | 'mark' | 'paid' | 'person' | 'staff' | 'camp' | 'via'
>;

export const numbers = (C: Core, c: CalendarRow, days: number) => {
  const r = C.rules(c),
    now = Date.now(),
    all = C.all<Row>(
      "SELECT start,end,kind,status,mark,paid,person,staff,camp,via FROM cal_bookings WHERE cal=? AND kind<>'' AND start>? AND start<=? ORDER BY start",
      c.id,
      now - 2 * days * DAY,
      now,
    ),
    firsts = new Map(
      C.all<{ person: string; a: number }>(
        "SELECT person,min(start) a FROM cal_bookings WHERE cal=? AND kind<>'' AND person<>'' AND status<>'off' GROUP BY person",
        c.id,
      ).map((x) => [x.person, x.a]),
    );
  const add = (l: Row[], a: number, b: number) => {
    const p = l.filter((x) => x.start > a && x.start <= b),
      real = p.filter((x) => x.status === 'ok'),
      came = real.filter((x) => x.mark !== 'missed'),
      who = new Set(came.map((x) => x.person).filter(Boolean));
    return {
      visits: came.length,
      missed: real.length - came.length,
      cancelled: p.filter((x) => x.status === 'off').length,
      hours: Math.round(came.reduce((s, x) => s + (x.end - x.start) / 36e5, 0) * 10) / 10,
      money: Math.round(real.reduce((s, x) => s + x.paid, 0) * 100) / 100,
      people: who.size,
      fresh: [...who].filter((x) => (firsts.get(x) ?? 0) > a).length,
    };
  };
  const from = now - days * DAY,
    came = all.filter((x) => x.start > from && x.status === 'ok' && x.mark !== 'missed'),
    tally = (f: (x: Row) => string) => {
      const m = new Map<string, number>();
      for (const x of came) m.set(f(x), (m.get(f(x)) || 0) + 1);
      return [...m].sort((a, b) => b[1] - a[1]);
    };
  /* weeks from Monday, or months when it is a year */
  const today = local(r.tz, now).date,
    slot = (d: string) => (days > 100 ? d.slice(0, 7) + '-01' : addDays(d, -((weekday(d) + 6) % 7))),
    line = new Map<string, number>();
  for (let d = addDays(today, -days + 1); d <= today; d = addDays(d, 1)) line.set(slot(d), 0);
  const week = [0, 0, 0, 0, 0, 0, 0];
  for (const x of came) {
    const d = local(r.tz, x.start).date,
      k = slot(d);
    week[weekday(d)]!++;
    if (line.has(k)) line.set(k, line.get(k)! + 1);
  }
  return {
    days,
    now: add(all, from, now),
    before: add(all, now - 2 * days * DAY, from),
    line: [...line],
    week,
    kinds: tally((x) => x.kind).slice(0, 12),
    staff: r.staff.length ? tally((x) => C.personIn(r, x.staff)?.name || '').filter((x) => x[0]) : [],
    /* only what is known: people may ask not to be followed, or type the address themselves */
    from: tally((x) => x.camp || x.via)
      .filter((x) => x[0])
      .slice(0, 12),
    ahead: C.count(
      "SELECT count(*) n FROM cal_bookings WHERE cal=? AND kind<>'' AND status<>'off' AND start>?",
      c.id,
      now,
    ),
  };
};
