/* Small helpers both sides use. */
import { heard, lang, t } from './say.ts';

export { lang };
export const E = (s: unknown): string => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const svg = (d: string): string =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
export const icon = {
  go: svg('M5 12h14M13 6l6 6-6 6'),
  prev: svg('M15 5l-7 7 7 7'),
  next: svg('M9 5l7 7-7 7'),
  ok: svg('M5 12.5l4.5 4.5L19 7.5'),
  x: svg('M7 7l10 10M17 7L7 17'),
  plus: svg('M12 5v14M5 12h14'),
  minus: svg('M5 12h14'),
  clock: svg('M12 7v5l3 2M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17z'),
  person: svg(
    'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4.5 20c.6-3.6 3.700-5.500 7.500-5.500s6.900 1.900 7.500 5.500',
  ),
  people: svg(
    'M9 5a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7zM2.500 19c.5-3.200 3.200-4.800 6.500-4.800s6 1.600 6.500 4.800M16 5.300a3.500 3.500 0 0 1 0 6.400M18 14.700c1.900.7 3.200 2.100 3.500 4.300',
  ),
  find: svg('M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zM15.500 15.500L20 20'),
  shield: svg(
    'M12 3.500l7 2.500v5.500c0 4.300-2.900 7.300-7 9-4.100-1.700-7-4.700-7-9V6zM9 12l2.200 2.200L15 10.300',
  ),
  words: svg('M5 5h14v10.500H11L7 19v-3.500H5zM8.500 8.700h7M8.500 11.800h4.500'),
  pass: svg('M4 7h16v3.200a2 2 0 0 0 0 3.600V17H4v-3.200a2 2 0 0 0 0-3.600zM14 7v10'),
  door: svg('M6 20V4.500h9.500V20M3.500 20h17M15.500 7.500H18V20M12.300 12.500v.1'),
  cut: svg('M12.500 4H20v7.500L11.500 20 4 12.500zM15.800 8.200v.1'),
  poll: svg('M5 19v-6M10 19V5M15 19v-9M20 19v-4'),
  bolt: svg('M13 3.500L5.500 13.500H12l-1 7 7.500-10H12z'),
  site: svg('M4 5h16v14H4zM4 9.500h16M10 12.500l-2 2 2 2M14 12.500l2 2-2 2'),
  sync: svg(
    'M19.500 11a7.500 7.500 0 0 0-13.800-3.200L4.500 9.500M4.500 5v4.500H9M4.500 13a7.500 7.500 0 0 0 13.800 3.200l1.200-1.700M19.500 19v-4.500H15',
  ),
  film: svg(
    'M4.5 6.5h8A2.5 2.5 0 0 1 15 9v6a2.5 2.5 0 0 1-2.5 2.5h-8A1.5 1.5 0 0 1 3 16V8a1.5 1.5 0 0 1 1.5-1.5zM15 10.5l6-3.5v10l-6-3.5',
  ),
  date: svg(
    'M5.5 6h13A1.5 1.5 0 0 1 20 7.5v11a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6zM4 10.5h16M8.5 3.5v4M15.5 3.5v4',
  ),
  gift: svg(
    'M4.500 11h15v9h-15zM3.500 7.500h17V11h-17zM12 7.500V20M12 7.500c-1.500-4-6-4.500-6-2s3.500 2 6 2zM12 7.500c1.500-4 6-4.500 6-2s-3.500 2-6 2z',
  ),
  card: svg(
    'M4.500 5.500h15A1.500 1.500 0 0 1 21 7v10a1.500 1.500 0 0 1-1.500 1.500h-15A1.500 1.500 0 0 1 3 17V7a1.500 1.500 0 0 1 1.500-1.500zM3 10h18M6.500 15h3',
  ),
  lock: svg('M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6zM12 14.500v2.200'),
  chair: svg('M7 4v9h10M17 13v7M7 13v7M7 9.500h6.500a3.500 3.500 0 0 1 3.500 3.500'),
  table: svg('M3.500 9h17M6 9v11M18 9v11M8 5.500h8'),
  receipt: svg('M6 3.500h12V20l-2-1.300-2 1.300-2-1.300-2 1.300-2-1.300L6 20zM9 8h6M9 11.500h6M9 15h3.500'),
  sign: svg('M4 19.500h16M5 15.500l1-3.500 9-9 2.500 2.500-9 9zM13 5l2.500 2.500'),
  bell: svg('M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15zM10 20.500h4'),
  link: svg(
    'M10 13.5a3.5 3.5 0 0 0 5 0l3-3a3.5 3.5 0 0 0-5-5l-1 1M14 10.5a3.5 3.5 0 0 0-5 0l-3 3a3.5 3.5 0 0 0 5 5l1-1',
  ),
};

/** Making one of these is slow, so each is made once. */
const made = new Map<string, Intl.DateTimeFormat>();
export const DF = (l: string, o: Intl.DateTimeFormatOptions): Intl.DateTimeFormat => {
  const k = l + JSON.stringify(o);
  let x = made.get(k);
  if (!x) made.set(k, (x = new Intl.DateTimeFormat(l, o)));
  return x;
};
/** The date in a zone, "2026-12-27". */
export const dateIn = (tz: string, t: number): string => {
  const p: Record<string, string> = {};
  for (const x of DF('en-US', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(t))
    p[x.type] = x.value;
  return `${p.year}-${p.month}-${p.day}`;
};
export const addDays = (d: string, n: number): string => {
  const [y = 0, m = 1, k = 1] = d.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, k + n)).toISOString().slice(0, 10);
};
export const cash = (n: number, money: string): string => {
  try {
    return new Intl.NumberFormat(lang, {
      style: 'currency',
      currency: money,
      ...(Number.isInteger(n) ? { maximumFractionDigits: 0 } : {}),
    }).format(n);
  } catch {
    return n + ' ' + money;
  }
};

export class Fault extends Error {
  at: string | number | undefined;
  code: number;
  constructor(say: string, code: number, at?: string | number) {
    super(say);
    this.code = code;
    this.at = at;
  }
}
/** Asks the calendar. Always answers with data or a Fault that can be shown. */
export const ask = async <T>(
  method: 'GET' | 'POST' | 'PUT',
  path: string,
  body?: object,
  head: Record<string, string> = {},
): Promise<T> => {
  let r: Response,
    o: { error?: string; at?: string | number } = {};
  try {
    r = await fetch('/api/cal/' + path, {
      method,
      headers: { ...head, ...(body ? { 'content-type': 'application/json' } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new Fault(t('The calendar cannot be reached. Check your connection.'), 0);
  }
  try {
    o = (await r.json()) as typeof o;
  } catch {
    /* no answer in words: the status says enough */
  }
  if (!r.ok) throw new Fault(heard(o.error || 'Something went wrong. Try again.'), r.status, o.at);
  return o as T;
};
