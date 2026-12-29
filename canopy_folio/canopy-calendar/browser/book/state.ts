/* What the visitor is doing, and how days and times are written. */
import type { Place, Question } from '../../src/types.ts';
import { DF, E, cash, dateIn, lang } from '../shared/html.ts';
import { many, t as word, w } from '../shared/say.ts';

export type Extra = { id: string; name: string; mins: number; price: number };
export type Kind = {
  id: string;
  /** Not in the list: only an answer leads to it. */
  hidden?: boolean;
  name: string;
  mins: number;
  place: Place;
  about: string;
  price: number;
  seats: number;
  repeat: boolean;
  asks: Question[];
  extras: Extra[];
  months?: number[];
  /** The visitor says what to pay, from the price up. */
  pick?: boolean;
  /** Everybody gets a table. areas: where they can sit, when there is a choice. */
  table?: boolean;
  areas?: string[];
  staff: { id: string; name: string }[];
};
export type Info = {
  name: string;
  about: string;
  photo: string;
  tz: string;
  ask: boolean;
  ahead: number;
  today: string;
  types: Kind[];
  money: string;
  late: number;
  policy: string;
  wait: boolean;
  pass: boolean;
  code: boolean;
  gift: boolean;
  /** The amounts of gift cards that are sold here. */
  gifts: number[];
  /** must: paid by card before the visit counts. can: by card or at the visit. */
  card: '' | 'can' | 'must';
  /** How many percent the card is asked for. The rest is for the visit. */
  part?: number;
  /** Can one reminder leave for somebody who does not finish? */
  nudge?: boolean;
  once: boolean;
  /** One question first; each answer opens a visit. */
  route?: { ask: string; l: { say: string; type: string; staff: string }[] };
};
export type Ticket = {
  id: string;
  room?: string;
  start: number;
  end: number;
  mins: number;
  kind: string;
  type: string;
  place: Place;
  where: string;
  status: 'ok' | 'ask' | 'off';
  with: string;
  who: string;
  back: string;
  tz: string;
  past: boolean;
  on: boolean;
  staff: string;
  n: number;
  price: number;
  money: string;
  pass: boolean;
  /** Paid with a gift card. */
  gift: number;
  /** What the card is asked for, with tax. */
  total: number;
  /** Only this part by card, and what is left for the visit. */
  dep: number;
  rest: number;
  /** What was given back. */
  given: number;
  receipt: string;
  table: string;
  card: '' | 'open' | 'paid';
  pay: string;
  /** Until when the time is kept for somebody who pays first. */
  due: number;
  book: string;
  extras: string[];
  code: string;
  late: number;
  fixed: boolean;
  thanks: string;
  link: string;
  policy: string;
  others: { id: string; start: number; status: string }[];
};
export type Month = { days: Record<string, number[]>; first: number | null; left: Record<string, number> };

/* this script is only loaded on pages that have the box */
export const root = document.getElementById('cc-book') as HTMLElement;
export const find = <T extends HTMLElement = HTMLElement>(s: string): T | null => root.querySelector<T>(s);
export const url = new URLSearchParams(location.search);
export const inside = document.body.classList.contains('cc-in');

export type Cut = { kind: '%' | '-' | 'pass' | 'gift'; sum: number };
export const S = {
  /** The currency of a gift card that is shown by itself. */
  gift: '',
  giftKey: '',
  /** The name of the page in the browser's tab, in the language of now. */
  name: null as (() => string) | null,
  /** Draws what is on the page once more, in another language. */
  draw: (() => {}) as () => unknown,
  who: root?.dataset.who || '',
  key: root?.dataset.key || '',
  one: '',
  info: null as Info | null,
  type: null as Kind | null,
  month: '',
  day: '',
  time: 0,
  wide: false,
  months: new Map<string, Month>(),
  was: null as Ticket | null,
  form: {} as Record<string, string>,
  /** The link an assistant prepared, sent along so the owner can see it. */
  made: '',
  answers: {} as Record<string, string | boolean>,
  agree: false,
  nudge: false,
  staff: '',
  n: 1,
  /** Where they want to sit. */
  area: '',
  /** What a practice booking showed. */
  tried: null as unknown,
  /** The time that is kept for them, and until when. */
  hold: { key: '', until: 0 },
  extras: [] as string[],
  weeks: 0,
  times: 4,
  dates: [] as { start: number; free: boolean }[],
  /** What the typed code takes off. */
  cut: null as Cut | null,
};
export const moving = (): boolean => !!S.key;

/** A visit at a place happens in the time of that place. Phone and video use the visitor's own clock. */
const HERE = Intl.DateTimeFormat().resolvedOptions().timeZone;
export const zone = (): string => {
  const x = S.type || S.was;
  return x && (x.place === 'here' || x.place === 'yours') ? S.info?.tz || S.was?.tz || HERE : HERE;
};
export const f = (o: Intl.DateTimeFormatOptions): Intl.DateTimeFormat => DF(lang, { timeZone: zone(), ...o });
export const dayOf = (t: number): string => dateIn(zone(), t);
export const day = (d: string, o: Intl.DateTimeFormatOptions): string =>
  DF(lang, { timeZone: 'UTC', ...o }).format(Date.parse(d + 'T12:00:00Z'));
export const clock = (t: number): string => f({ hour: 'numeric', minute: '2-digit' }).format(t);
export const long = (t: number): string => f({ weekday: 'long', day: 'numeric', month: 'long' }).format(t);
export const lasts = (m: number): string =>
  m < 60
    ? word('{n} minutes', { n: m })
    : m % 60
      ? Math.floor(m / 60) + ' h ' + (m % 60) + ' min'
      : many(m / 60, '{n} hour', '{n} hours');
/** Said only when the clock on the page is not the one on the visitor's wall. */
export const zoneNote = (): string => {
  const at = (tz: string) =>
      DF(lang, { timeZone: tz, hour: 'numeric', minute: '2-digit' }).format(Date.now()),
    theirs = S.info?.tz || HERE;
  if (at(theirs) === at(HERE)) return '';
  const z = E(zone().replace(/_/g, ' '));
  return `<p class="cc-note">${zone() === HERE ? word('Times are in your time zone ({z}).', { z }) : word('Times are in local time there ({z}).', { z })}</p>`;
};

export const picked = (): Extra[] => (S.type?.extras || []).filter((x) => S.extras.includes(x.id));
/** How long the visit is with everything chosen. In a class everybody stops together. */
export const mins = (): number =>
  (S.type?.mins || 0) + ((S.type?.seats || 1) > 1 || moving() ? 0 : picked().reduce((a, x) => a + x.mins, 0));
const cents = (n: number) => Math.round(n * 100) / 100;
/** What one person pays: the price, or what they wrote when that is more. */
export const own = (): number => {
  const t = S.type,
    v = t?.pick ? Number((S.form.pay || '').replace(',', '.')) : 0;
  return t ? Math.max(t.price, v > 0 && v <= 1e5 ? cents(v) : 0) : 0;
};
/** What the card is asked for now, when it is only a part. */
export const partOf = (n: number): number => {
  const p = S.info?.part ?? 100;
  return p >= 100 ? n : Math.min(n, Math.max(1, cents((n * p) / 100)));
};
/** What it costs, before a code and after it. */
export const costs = (): { full: number; total: number } => {
  const visit = own() * S.n,
    more = picked().reduce((a, x) => a + x.price, 0),
    times = Math.max(1, S.dates.filter((d) => d.free).length),
    one = cents(visit + more),
    { kind, sum = 0 } = S.cut || {},
    after =
      kind === '%'
        ? cents(one - cents((one * sum) / 100)) * times
        : kind === 'pass'
          ? more * times
          : Math.max(0, one * times - sum);
  return { full: cents(one * times), total: cents(after) };
};
export const price = (n: number): string => cash(n, S.info?.money || S.was?.money || S.gift || 'USD');

export const say = (t: string, at?: string | number): void => {
  const e = find('.cc-err');
  if (e) e.textContent = t;
  if (at) root.querySelector<HTMLElement>(`[name="${at}"]`)?.focus();
};
export const top = (): void => {
  scrollTo(0, 0);
  find('h1')?.focus({ preventScroll: true });
};
export const PLACE: Record<Place, string> = {
  here: w('At their place'),
  yours: w('They come to you'),
  phone: w('By phone'),
  online: w('Online'),
};
export const title = (f: () => string): void => {
  S.name = f;
  document.title = f();
};
