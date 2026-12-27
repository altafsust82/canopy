// Dates and time zones without a library. Everything is stored as UTC milliseconds; hours are written in the owner's own zone.
const made = new Map<string, Intl.DateTimeFormat>(),
  fmt = (tz: string) => {
    let f = made.get(tz);
    if (!f)
      made.set(
        tz,
        (f = new Intl.DateTimeFormat('en-US', {
          timeZone: tz,
          hourCycle: 'h23',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          weekday: 'short',
        })),
      );
    return f;
  };
export const zone = (tz: unknown): boolean => {
  if (typeof tz !== 'string' || !tz) return false;
  try {
    new Intl.DateTimeFormat('en', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
};
/* the wall clock in a zone at one moment */
export const local = (tz: string, t: number): { date: string; min: number; day: number } => {
  const p: Partial<Record<Intl.DateTimeFormatPartTypes, string>> = {};
  for (const x of fmt(tz).formatToParts(t)) p[x.type] = x.value;
  return {
    date: `${p.year}-${p.month}-${p.day}`,
    min: Number(p.hour) * 60 + Number(p.minute),
    day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday!),
  };
};
const offset = (tz: string, t: number): number => {
  const p: Record<string, number> = {};
  for (const x of fmt(tz).formatToParts(t)) p[x.type] = +x.value;
  return Date.UTC(p.year!, p.month! - 1, p.day, p.hour, p.minute, p.second) - Math.floor(t / 1000) * 1000;
};
const ymd = (date: string) => date.split('-').map(Number) as [number, number, number];
/* a wall clock time in a zone, as a moment. When clocks go back a time happens twice: the first one counts.
   When clocks go forward some times do not exist: the first moment after the jump is used. */
export const moment = (tz: string, date: string, min: number): number => {
  const [y, m, d] = ymd(date),
    g = Date.UTC(y, m - 1, d, 0, min),
    o = [...new Set([offset(tz, g - 864e5), offset(tz, g + 864e5)])],
    c = o.map((x) => g - x).filter((t) => offset(tz, t) === g - t);
  return c.length ? Math.min(...c) : g - Math.min(...o);
};
export const addDays = (date: string, n: number): string => {
  const [y, m, d] = ymd(date);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};
export const weekday = (date: string): number => new Date(date + 'T00:00:00Z').getUTCDay();
export const isDate = (v: unknown): v is string =>
  typeof v === 'string' &&
  /^\d{4}-\d\d-\d\d$/.test(v) &&
  !isNaN(Date.parse(v + 'T00:00:00Z')) &&
  new Date(v + 'T00:00:00Z').toISOString().slice(0, 10) === v;
export const mins = (v: unknown): number => {
  const m = typeof v === 'string' ? v.match(/^(\d\d):(\d\d)$/) : null;
  if (!m) return -1;
  const n = Number(m[1]) * 60 + Number(m[2]);
  return Number(m[2]) < 60 && n <= 1440 ? n : -1;
};
