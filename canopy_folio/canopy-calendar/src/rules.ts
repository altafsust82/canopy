// Opening hours, kinds of visit and limits: the defaults, and the only shapes that are ever stored.
import { randomBytes } from 'node:crypto';
import { addDays, isDate, mins, zone } from './time.ts';
import type { Extra, Off, Person, Place, Question, Rules, Span, Table, Thing, Visit, Week } from './types.ts';

export const PLACES: Place[] = ['here', 'yours', 'phone', 'online'];
const key = () => randomBytes(6).toString('hex');
const isKey = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{12}$/.test(v);

/** One line of plain text, never longer than n. */
export const text = (v: unknown, n: number): string =>
  typeof v === 'string'
    ? v
        .replace(/\s+/g, ' ')
        .replace(/[\p{Cc}\p{Cf}]/gu, '')
        .trim()
        .slice(0, n)
        .toWellFormed()
        .replace(/\ufffd$/, '')
    : '';
const whole = (v: unknown, a: number, b: number, d: number): number =>
  Number.isInteger(v) && (v as number) >= a && (v as number) <= b ? (v as number) : d;
/** An amount of money, to the cent. */
export const sum = (v: unknown): number => {
  const n = Math.round(Number(v) * 100) / 100;
  return n > 0 && n < 1e7 ? n : 0;
};

const PLAIN: Omit<Visit, 'id' | 'name' | 'mins' | 'place'> = {
  about: '',
  price: 0,
  seats: 1,
  table: false,
  pick: false,
  gap: null,
  hidden: false,
  repeat: false,
  asks: [],
  extras: [],
  staff: [],
  needs: [],
  months: [],
};
const MORE: Omit<
  Rules,
  'on' | 'ask' | 'tz' | 'hours' | 'types' | 'where' | 'video' | 'notice' | 'ahead' | 'gap' | 'off'
> = {
  special: [],
  dayMax: 0,
  weekMax: 0,
  every: 0,
  each: 0,
  late: 0,
  policy: '',
  thanks: '',
  link: '',
  wait: false,
  money: 'USD',
  staff: [],
  things: [],
  tables: [],
  gifts: { on: false, sums: [25, 50, 100] },
  route: { ask: '', l: [] },
};
/** Only answers that lead somewhere. Hidden visits can be reached this way too: that is what they are for. */
const routeOf = (v: unknown, types: { id: string }[], team: { id: string }[]): Rules['route'] => {
  const d = (v && typeof v === 'object' ? v : {}) as Loose;
  return {
    ask: text(d.ask, 120),
    l: list(d.l, 8)
      .map((x) => ({ say: text(x.say, 60), type: text(x.type, 40), staff: text(x.staff, 40) }))
      .filter((x) => types.some((t) => t.id === x.type))
      .map((x) => ({ ...x, staff: team.some((p) => p.id === x.staff) ? x.staff : '' })),
  };
};
const isMoney = (v: unknown): v is string => typeof v === 'string' && /^[A-Z]{3}$/.test(v);

export type Begin = {
  tz?: unknown;
  money?: unknown;
  types?: { name: string; mins?: number; place?: Place }[];
};
/** A new calendar. */
export const start = (o: Begin = {}): Rules => ({
  on: false,
  ask: false,
  tz: zone(o.tz) ? (o.tz as string) : 'UTC',
  hours: {
    0: [],
    1: [['09:00', '17:00']],
    2: [['09:00', '17:00']],
    3: [['09:00', '17:00']],
    4: [['09:00', '17:00']],
    5: [['09:00', '17:00']],
    6: [],
  },
  types: (o.types?.length ? o.types : [{ name: 'Appointment' }]).slice(0, 8).map((t) => ({
    id: key(),
    name: text(t.name, 60) || 'Appointment',
    mins: t.mins || 60,
    place: t.place && PLACES.includes(t.place) ? t.place : 'here',
    ...structuredClone(PLAIN),
  })),
  where: '',
  video: true,
  notice: 12,
  ahead: 60,
  gap: 0,
  off: [],
  ...structuredClone(MORE),
  wait: true,
  money: isMoney(o.money) ? o.money : 'USD',
});

/** Settings from an older version get what is new, switched off. */
export const full = (stored: string): Rules => {
  const r = JSON.parse(stored) as Rules;
  return { ...structuredClone(MORE), ...r, types: r.types.map((t) => ({ ...structuredClone(PLAIN), ...t })) };
};

/** One to six amounts, the smallest first. */
const money = (v: unknown, old: number[]): number[] => {
  const l = Array.isArray(v)
    ? [...new Set((v as unknown[]).slice(0, 6).map(sum))].filter((n) => n >= 1 && n <= 1e5)
    : [];
  return l.length ? l.sort((a, b) => a - b) : old;
};

type Bad = { error: string; day?: string | number };
type Loose = Record<string, unknown>;
const list = (v: unknown, n: number): Loose[] =>
  Array.isArray(v)
    ? (v as unknown[]).slice(0, n).map((x) => (x && typeof x === 'object' ? (x as Loose) : {}))
    : [];
const clock = (n: number) =>
  String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');

/** Times of one day, in order and apart. */
const spans = (v: unknown, day: string | number): Span[] | Bad => {
  const r: [number, number][] = [];
  for (const x of Array.isArray(v) ? (v as unknown[]).slice(0, 4) : []) {
    const [p, q] = Array.isArray(x) ? (x as unknown[]) : [],
      a = mins(p),
      b = mins(q === '00:00' ? '24:00' : q);
    if (a < 0 || b < 0) return { error: 'Fill in both times.', day };
    if (b <= a) return { error: 'The end time must be after the start time.', day };
    r.push([a, b]);
  }
  r.sort((a, b) => a[0] - b[0]);
  if (r.some((x, i) => i > 0 && x[0] < r[i - 1]![1]))
    return { error: 'Two times on the same day overlap.', day };
  return r.map(([a, b]) => [clock(a), clock(b)]);
};
const week = (v: unknown, who = ''): Week | Bad => {
  const w: Week = {};
  for (let i = 0; i < 7; i++) {
    const d = spans((v as Loose | undefined)?.[i], who + i);
    if (!Array.isArray(d)) return who ? d : { ...d, day: i };
    w[i] = d;
  }
  return w;
};
const isBad = (x: object): x is Bad => 'error' in x;
/* what is over is forgotten after two days */
const recent = (d: string) => d >= addDays(new Date().toISOString().slice(0, 10), -2);
const offs = (v: unknown): Off[] =>
  list(v, 60)
    .flatMap((o) =>
      isDate(o.from) && isDate(o.to)
        ? [
            {
              ...(o.from <= o.to ? { from: o.from, to: o.to } : { from: o.to, to: o.from }),
              ...(text(o.why, 60) ? { why: text(o.why, 60) } : {}),
            },
          ]
        : [],
    )
    .filter((o) => recent(o.to))
    .sort((a, b) => (a.from < b.from ? -1 : 1));
const once = <T extends { id: string }>(l: T[]) =>
  l.filter((t, i) => l.findIndex((x) => x.id === t.id) === i);

const questions = (v: unknown): Question[] =>
  once(
    list(v, 8)
      .map((q): Question => {
        const kind = q.kind === 'choice' || q.kind === 'tick' ? q.kind : 'text';
        return {
          id: isKey(q.id) ? q.id : key(),
          ask: text(q.ask, 160),
          kind,
          must: q.must === true,
          options:
            kind === 'choice' && Array.isArray(q.options)
              ? [...new Set((q.options as unknown[]).slice(0, 12).map((o) => text(o, 60)))].filter(Boolean)
              : [],
        };
      })
      .filter((q) => q.ask),
  );
const extras = (v: unknown): Extra[] =>
  once(
    list(v, 10)
      .map((x) => ({
        id: isKey(x.id) ? x.id : key(),
        name: text(x.name, 60),
        mins: whole(x.mins, 0, 240, 0),
        price: sum(x.price),
      }))
      .filter((x) => x.name),
  );

/** Returns {rules}, or {error} with a sentence for a person. What is not sent stays as it was. */
export const clean = (
  sent: unknown,
  old: Rules,
): { rules: Rules; error?: undefined } | (Bad & { rules?: undefined }) => {
  if (!sent || typeof sent !== 'object') return { error: 'Those settings could not be read.' };
  const raw = sent as Loose,
    d: Loose = { ...old, ...raw };
  const hours = week(d.hours);
  if (isBad(hours)) return hours;

  const staff: Person[] = [];
  for (const p of list(d.staff, 12)) {
    const id = isKey(p.id) ? p.id : key(),
      own = p.hours ? week(p.hours, id + ',') : null;
    if (own && isBad(own)) return own;
    if (!text(p.name, 40)) return { error: 'Give everybody in the team a name.', day: 'staff' };
    staff.push({ id, name: text(p.name, 40), hours: own, off: offs(p.off) });
  }
  const team = once(staff),
    known = new Set(team.map((p) => p.id));
  const things: Thing[] = once(
      list(d.things, 20)
        .map((x) => ({
          id: isKey(x.id) ? x.id : key(),
          name: text(x.name, 40),
          count: whole(x.count, 1, 99, 1),
        }))
        .filter((x) => x.name),
    ),
    have = new Set(things.map((x) => x.id)),
    tables: Table[] = once(
      list(d.tables, 40)
        .map((x) => ({
          id: isKey(x.id) ? x.id : key(),
          name: text(x.name, 40),
          area: text(x.area, 30),
          seats: whole(x.seats, 1, 40, 2),
          count: whole(x.count, 1, 99, 1),
        }))
        .filter((x) => x.name),
    ),
    /* a party can be as big as the biggest table */
    most = Math.max(0, ...tables.map((x) => x.seats)),
    only = (v: unknown, l: Set<string>) =>
      Array.isArray(v)
        ? [...new Set(v as unknown[])].filter((x): x is string => typeof x === 'string' && l.has(x))
        : [];

  const types = list(d.types, 12).map((s): Visit => {
    const t: Loose = { ...PLAIN, ...old.types.find((x) => x.id === s.id), ...s };
    return {
      id: isKey(t.id) ? t.id : key(),
      name: text(t.name, 60),
      mins: whole(t.mins, 5, 720, 0),
      place: PLACES.includes(t.place as Place) ? (t.place as Place) : 'here',
      about: text(t.about, 240),
      price: sum(t.price),
      seats: t.table === true && most ? most : whole(t.seats, 1, 200, 1),
      table: t.table === true && most > 0,
      pick: t.pick === true,
      gap: t.gap === null ? null : whole(t.gap, 0, 240, 0),
      hidden: t.hidden === true,
      repeat: t.repeat === true,
      asks: questions(t.asks),
      extras: extras(t.extras),
      staff: only(t.staff, known),
      needs: only(t.needs, have),
      months: Array.isArray(t.months)
        ? ((l) => (l.length === 12 ? [] : l))(
            [...new Set(t.months as unknown[])]
              .filter((m): m is number => Number.isInteger(m) && (m as number) >= 1 && (m as number) <= 12)
              .sort((a, b) => a - b),
          )
        : [],
    };
  });
  if (types.some((t) => !t.name)) return { error: 'Give every visit a name.' };
  if (types.some((t) => !t.mins)) return { error: 'A visit can last from 5 minutes to 12 hours.' };
  if (!types.length) return { error: 'Add at least one kind of visit.' };
  if (types.some((t) => t.asks.some((q) => q.kind === 'choice' && q.options.length < 2)))
    return { error: 'Give each question with choices at least two of them.' };

  const special: Rules['special'] = [];
  for (const s of list(d.special, 60)) {
    if (!isDate(s.date) || !recent(s.date) || special.some((x) => x.date === s.date)) continue;
    const l = spans(s.spans, 'special');
    if (!Array.isArray(l)) return l;
    if (l.length) special.push({ date: s.date, spans: l });
  }
  special.sort((a, b) => (a.date < b.date ? -1 : 1));

  const link = text(d.link, 400);
  if (link && !/^https:\/\/[^\s"'<>]+\.[^\s"'<>]+$/i.test(link))
    return { error: 'The link after booking must start with https.', day: 'link' };

  return {
    rules: {
      on: d.on === true,
      ask: d.ask === true,
      tz: zone(d.tz) ? (d.tz as string) : old.tz,
      hours,
      types: once(types),
      where: text(d.where, 160),
      video: raw.video === undefined ? !text(d.where, 160) && old.video !== false : raw.video === true,
      notice: whole(d.notice, 0, 336, old.notice),
      ahead: whole(d.ahead, 1, 365, old.ahead),
      gap: whole(d.gap, 0, 240, old.gap),
      off: offs(d.off),
      special,
      dayMax: whole(d.dayMax, 0, 100, 0),
      weekMax: whole(d.weekMax, 0, 500, 0),
      every: whole(d.every, 0, 240, 0) >= 5 ? (d.every as number) : 0,
      each: whole(d.each, 0, 50, 0),
      late: whole(d.late, 0, 336, 0),
      policy: text(d.policy, 600),
      thanks: text(d.thanks, 300),
      link,
      wait: d.wait === true,
      money: isMoney(d.money) ? d.money : old.money,
      staff: team,
      things,
      tables,
      gifts: {
        on: (d.gifts as Loose | undefined)?.on === true,
        sums: money((d.gifts as Loose | undefined)?.sums, old.gifts.sums),
      },
      route: routeOf(d.route, once(types), team),
    },
  };
};
