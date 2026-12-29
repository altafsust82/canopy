/* Numbers that came from an open list are looked up again once a week: published work, citations and h-index at OpenAlex. */
import type { Block, OwnLink } from '../src/types.ts';
import { isCount } from '../src/reads.ts';
import { cited } from './sources.ts';
import type { Store } from './store.ts';

const WEEK = 7 * 864e5;
type Page1 = { extra?: Block[]; links?: Record<string, string>; more?: OwnLink[] };
/** The ORCID number on a page that also shows such numbers. Nothing for every other page. */
const idOn = (l: Page1): string => {
  if (!l.extra?.some((b) => b.k === 'num' && b.l.some((x) => isCount(x.t)))) return '';
  const all = [
    ...Object.values(l.links || {}),
    ...(l.more || []).map((x) => x.u),
    ...(l.extra.find((b) => b.k === 'feed')?.l || []).map((x) => x.u!),
  ];
  for (const u of all) {
    const m = /orcid\.org\/(\d{4}-\d{4}-\d{4}-\d{3}[\dX])\b/i.exec(u || '');
    if (m) return m[1]!.toUpperCase();
  }
  return '';
};
export type Nums = { v: string; t: string }[];
export const weekly = (s: Store, log: (...a: unknown[]) => void) => {
  const row = (id: string) =>
    s.get<{ nums: string; tried: number }>('SELECT nums,tried FROM weekly WHERE id=?', id);
  let busy = false;
  return {
    /** The newest numbers for a page, when there are any. */
    of: (l: Page1): Nums => {
      const id = idOn(l);
      return id ? JSON.parse(row(id)?.nums || '[]') : [];
    },
    /** One at a time: the page that waited longest. A list that does not answer is asked again a day later, and the old numbers stay. */
    next: async (now = Date.now()): Promise<boolean> => {
      if (busy) return false;
      busy = true;
      try {
        const seen = new Set<string>();
        for (const p of s.all<{ live: string }>(
          "SELECT live FROM pages WHERE live LIKE '%orcid.org/%' AND live LIKE '%\"num\"%'",
        )) {
          const id = idOn(JSON.parse(p.live));
          if (!id || seen.has(id)) continue;
          seen.add(id);
          const had = row(id);
          if (had && now - had.tried < WEEK) continue;
          const c = await cited(id);
          const nums = c?.nums.length ? JSON.stringify(c.nums) : had?.nums || '[]';
          s.run(
            'INSERT INTO weekly(id,nums,tried) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET nums=excluded.nums,tried=excluded.tried',
            ...[id, nums, c ? now : now - WEEK + 864e5],
          );
          return true;
        }
        for (const x of s.all<{ id: string }>('SELECT id FROM weekly'))
          if (!seen.has(x.id)) s.run('DELETE FROM weekly WHERE id=?', x.id);
        return false;
      } catch (e) {
        log('weekly numbers:', (e as Error).message);
        return false;
      } finally {
        busy = false;
      }
    },
  };
};
