/* What the visitor is doing, and how days and times are written. */
import type { Place, Question } from '../../src/types.ts';
import { DF, E, cash, dateIn, lang } from '../shared/html.ts';

export type Extra = { id: string; name: string; mins: number; price: number };
export type Kind = {
  id: string;
  name: string;
  mins: number;
  place: Place;
  about: string;
  price: number;
  seats: number;
  repeat: boolean;
  asks: Question[];
  extras: Extra[];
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
  once: boolean;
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

export type Cut = { kind: '%' | '-' | 'pass'; sum: number };
export const S = {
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
  answers: {} as Record<string, string | boolean>,
  agree: false,
  staff: '',
  n: 1,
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
    ? m + ' minutes'
    : m % 60
      ? Math.floor(m / 60) + ' h ' + (m % 60) + ' min'
      : m / 60 + (m === 60 ? ' hour' : ' hours');
/** Said only when the clock on the page is not the one on the visitor's wall. */
export const zoneNote = (): string => {
  const at = (tz: string) =>
      DF(lang, { timeZone: tz, hour: 'numeric', minute: '2-digit' }).format(Date.now()),
    theirs = S.info?.tz || HERE;
  if (at(theirs) === at(HERE)) return '';
  const z = E(zone().replace(/_/g, ' '));
  return `<p class="cc-note">Times are in ${zone() === HERE ? `your time zone (${z})` : `local time there (${z})`}.</p>`;
};

export const picked = (): Extra[] => (S.type?.extras || []).filter((x) => S.extras.includes(x.id));
/** How long the visit is with everything chosen. In a class everybody stops together. */
export const mins = (): number =>
  (S.type?.mins || 0) + ((S.type?.seats || 1) > 1 || moving() ? 0 : picked().reduce((a, x) => a + x.mins, 0));
const cents = (n: number) => Math.round(n * 100) / 100;
/** What it costs, before a code and after it. */
export const costs = (): { full: number; total: number } => {
  const visit = (S.type?.price || 0) * S.n,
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
export const price = (n: number): string => cash(n, S.info?.money || S.was?.money || 'USD');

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
  here: 'At their place',
  yours: 'They come to you',
  phone: 'By phone',
  online: 'Online',
};
