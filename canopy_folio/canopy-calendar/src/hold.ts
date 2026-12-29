// A time is kept for a few minutes while somebody fills in the form. Only in memory: after a restart nothing is kept, and that is fine.
import { randomBytes } from 'node:crypto';
import type { Taken } from './types.ts';

/** Minutes a time is kept. */
export const KEPT = 8;
const MOST = 12;
type Hold = Taken & { key: string; ip: string; until: number };

export const holding = () => {
  const all = new Map<string, Hold[]>(),
    seen = new Map<string, number[]>();
  const of = (cal: string): Hold[] => {
    const now = Date.now(),
      l = (all.get(cal) || []).filter((x) => x.until > now);
    if (l.length) all.set(cal, l);
    else all.delete(cal);
    return l;
  };
  const drop = (cal: string, key: string): void => {
    if (key)
      all.set(
        cal,
        of(cal).filter((x) => x.key !== key),
      );
  };
  /** What is kept for others between two moments. */
  const kept = (cal: string, a: number, b: number, own = ''): Taken[] =>
    of(cal).filter((x) => x.key !== own && x.end > a && x.start < b);
  /** Keeps a time and gives its key, or '' when this visitor or this calendar has enough. Booking works without one. */
  const keep = (cal: string, x: Taken, ip: string, old = ''): { key: string; until: number } => {
    drop(cal, old);
    const l = of(cal),
      now = Date.now(),
      k = [cal, x.start, ip].join(),
      had = (seen.get(k) || []).filter((t) => now - t < 36e5);
    if (l.length >= MOST || l.filter((y) => y.ip === ip).length >= 2 || had.length >= 3)
      return { key: '', until: 0 };
    if (seen.size > 5000) seen.clear();
    seen.set(k, [...had, now]);
    const h: Hold = { ...x, ip, key: randomBytes(16).toString('hex'), until: now + KEPT * 6e4 };
    all.set(cal, [...l, h]);
    return { key: h.key, until: h.until };
  };
  return { kept, keep, drop };
};
