// The free times. Pure: give it the rules, what is taken and the time now, and it says when somebody can book.
import { addDays, local, mins, moment, weekday } from './time.ts';
import { tableAt } from './tables.ts';
import type { Off, Person, Rules, Table, Taken, Visit } from './types.ts';

const MIN = 6e4,
  HOUR = 36e5;

/** Start times are offered every half hour, or closer together for short visits. */
export const step = (m: number): number => (m >= 30 ? 30 : m >= 15 ? 15 : 10);

/** The parts of a visit that decide when it fits. */
export type Fit = { mins: number } & Partial<Pick<Visit, 'id' | 'seats' | 'gap' | 'months'>>;
type Limits = Pick<Rules, 'tz' | 'hours' | 'off' | 'notice' | 'ahead' | 'gap'> &
  Partial<Pick<Rules, 'special' | 'dayMax' | 'weekMax' | 'every'>>;
export type Look = {
  rules: Limits;
  type: Fit;
  busy?: Taken[];
  from: string;
  days?: number;
  now?: number;
  /** How many places are needed. */
  n?: number;
  /** Rooms and things this visit needs: how many there are, and when they are in use. */
  need?: Need[];
  /** The tables somebody can get. Then only tables are counted, and visits at other tables do not matter. */
  tables?: Table[] | undefined;
};
export type Need = { name: string; count: number; used: [from: number, to: number][] };
/** The most that are in use at one moment between a and b. */
export const peak = (used: Need['used'], a: number, b: number): number => {
  const l = used.filter(([p, q]) => p < b && q > a);
  return Math.max(0, ...l.map(([p]) => l.filter(([x, y]) => x <= p && y > p).length));
};
/** left: places still free. joined: somebody is already in this class. */
export type Slot = { t: number; left: number; joined: boolean; tab?: string };

const monday = (date: string) => addDays(date, -((weekday(date) + 6) % 7));

export const slots = ({
  rules,
  type,
  busy = [],
  from,
  days = 31,
  now = Date.now(),
  n = 1,
  need = [],
  tables,
}: Look): Slot[] => {
  const out: Slot[] = [],
    { tz } = rules,
    today = local(tz, now).date,
    last = addDays(today, rules.ahead),
    end = addDays(from, days),
    len = type.mins * MIN,
    seats = type.seats ?? 1,
    gap = (type.gap ?? rules.gap) * MIN,
    first = now + rules.notice * HOUR,
    pace = (rules.every || step(type.mins)) * MIN,
    dayMax = rules.dayMax || 0,
    weekMax = rules.weekMax || 0,
    shut = tables ? busy.filter((x) => !x.type && !x.staff) : [],
    dining = tables ? busy.filter((x) => x.tab) : [],
    other = new Map((rules.special || []).map((s) => [s.date, s.spans]));

  /* a class counts once, however many people are in it */
  const byDay = new Map<string, number>(),
    byWeek = new Map<string, number>();
  if (dayMax || weekMax) {
    const seen = new Set<string>();
    for (const b of busy) {
      const k = b.type + '@' + b.start;
      if (!b.type || b.tab || seen.has(k)) continue;
      seen.add(k);
      const d = local(tz, b.start).date,
        w = monday(d);
      byDay.set(d, (byDay.get(d) || 0) + 1);
      byWeek.set(w, (byWeek.get(w) || 0) + 1);
    }
  }

  for (
    let i = 0, date = from < today ? today : from;
    date < end && date <= last && i < 400;
    i++, date = addDays(date, 1)
  ) {
    if (type.months?.length && !type.months.includes(+date.slice(5, 7))) continue;
    if (rules.off.some((o) => date >= o.from && date <= o.to)) continue;
    const full =
      (!!dayMax && (byDay.get(date) || 0) >= dayMax) ||
      (!!weekMax && (byWeek.get(monday(date)) || 0) >= weekMax);
    if (full && seats === 1 && !tables) continue;
    for (const [a, b] of other.get(date) || rules.hours[weekday(date)] || []) {
      const close = moment(tz, date, mins(b));
      for (let t = moment(tz, date, mins(a)); t + len <= close; t += pace) {
        if (t < first) continue;
        if (tables) {
          const x = shut.some((y) => t < y.end && t + len > y.start)
            ? null
            : tableAt(tables, dining, n, t, t + len, gap);
          if (x) out.push({ t, left: 1, joined: false, tab: x.id });
          continue;
        }
        let used = 0,
          clash = false;
        for (const x of busy) {
          if (x.tab) continue;
          if (seats > 1 && x.type && x.type === type.id && x.start === t && x.end === t + len) {
            used += x.n ?? 1;
            continue;
          }
          const g = Math.max(gap, (x.gap ?? 0) * MIN);
          if (t < x.end + g && t + len + g > x.start) {
            clash = true;
            break;
          }
        }
        /* somebody who joins a class uses the room that class is already in */
        if (!clash && !used && need.some((x) => peak(x.used, t, t + len) >= x.count)) clash = true;
        if (!clash && seats - used >= n && (used || !full))
          out.push({ t, left: seats - used, joined: used > 0 });
      }
    }
  }
  return out;
};

export const free = (o: Look): number[] => slots(o).map((s) => s.t);

/** Is this one start time still free? The same rules, so what is shown and what is accepted never differ. */
export const slotAt = (o: Omit<Look, 'from' | 'days'> & { start: number }): Slot | undefined =>
  slots({ ...o, from: local(o.rules.tz, o.start).date, days: 1 }).find((s) => s.t === o.start);
export const isFree = (o: Omit<Look, 'from' | 'days'> & { start: number }): boolean => !!slotAt(o);

/** The rules as they are for one person in the team. */
export const rulesOf = (r: Rules, p: Person | null): Rules => {
  if (!p) return r;
  const off: Off[] = [...r.off, ...p.off];
  return { ...r, hours: p.hours ?? r.hours, off };
};
/** What keeps one person busy: their own visits, and what belongs to everybody. */
export const busyOf = (l: Taken[], p: Person | null): Taken[] =>
  p ? l.filter((x) => !x.staff || x.staff === p.id) : l;
/** Who could do this visit. [null] when there is no team. */
export const teamOf = (r: Rules, type: Pick<Visit, 'staff'> | undefined, want = ''): (Person | null)[] =>
  r.staff.length
    ? r.staff.filter((p) => (want ? p.id === want : !type?.staff.length || type.staff.includes(p.id)))
    : [null];
