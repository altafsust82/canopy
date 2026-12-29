// Tables: which one a party gets. The smallest that fits, so big tables stay free for big parties.
import type { Rules, Table, Taken, Visit } from './types.ts';

/** The tables of one visit. [] when it has none. */
export const tablesOf = (r: Pick<Rules, 'tables'>, type: Partial<Visit>, area = ''): Table[] =>
  type.table ? r.tables.filter((x) => !area || x.area === area) : [];

/** How many places of a table are in use between two moments, at the busiest one. */
const used = (id: string, l: Taken[], a: number, b: number, gap: number): number => {
  const mine = l.filter((x) => x.tab === id && x.start < b + gap && x.end + gap > a);
  return Math.max(
    0,
    ...mine.map((x) => mine.filter((y) => y.start <= x.start && y.end + gap > x.start).length),
  );
};
/** A free table for a party, or null. gap: milliseconds to clean up in between. */
export const tableAt = (
  tables: Table[],
  l: Taken[],
  n: number,
  a: number,
  b: number,
  gap = 0,
): Table | null => {
  let best: Table | null = null;
  for (const t of tables)
    if (t.seats >= n && (!best || t.seats < best.seats) && used(t.id, l, a, b, gap) < t.count) best = t;
  return best;
};
