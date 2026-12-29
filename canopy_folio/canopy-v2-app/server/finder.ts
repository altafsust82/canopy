/* Finding somebody in the directory: for people at /directory and for assistants. Only pages whose owners want to be found. */
import type { Block } from '../src/types.ts';
import type { Public } from './clean.ts';
import type { Told } from './agent.ts';
import { forAgent, kind, s } from './kept.ts';
import { asked, fits, plain, reach, shelf, split, type Asked, type Shelf } from './meaning.ts';
import type { LiveRow } from './store.ts';

/** The lowest price somebody shows, in their own words. */
export const lowest = (j: Told): { n: number; say: string } | null => {
  const l = [
    ...Object.values(j.details || {}).map((x) => x.price),
    ...(j.prices || []).map((x) => x.price),
    ...(j.packages || []).map((x) => x.price),
  ].flatMap((p) => {
    const m = p?.replace(/(\d)[ ,](?=\d{3}\b)/g, '$1').match(/\d+(?:\.\d+)?/);
    return p && m ? [{ n: Number(m[0]), say: p }] : [];
  });
  return l.sort((a, b) => a.n - b.n)[0] || null;
};

type One = { id: string; slug: string; at: number; town: string; s: Shelf; ai: boolean };
let kept: One[] = [];
let roots = new Set<string>();
let towns = new Map<string, string>();
let sign = '';
/** Read again only when somebody published or left. */
const pages = (): One[] => {
  const c = s.get<{ n: number; m: number; k: number }>(
    'SELECT count(*) n,coalesce(max(live_at),0) m,coalesce(sum(live_at%1000003),0) k FROM pages WHERE listed=1 AND live IS NOT NULL',
  )!;
  const now = [c.n, c.m, c.k].join();
  if (now === sign) return kept;
  sign = now;
  kept = s
    .all<LiveRow>(
      'SELECT id,user,slug,live,live_at FROM pages WHERE listed=1 AND live IS NOT NULL ORDER BY live_at DESC,id LIMIT 20000',
    )
    .map((x) => {
      const l = kind<Public>(JSON.parse(x.live));
      const town = plain((l.town || '').split(',')[0]!.trim());
      const parts = ((l.extra || []) as Block[]).flatMap((b) => b.l.map((r) => r.t || ''));
      return {
        ...{ id: x.id, slug: x.slug, at: x.live_at, town, ai: l.ai !== false },
        s: shelf([
          [l.job || '', 5],
          [l.name, 5],
          [x.slug, 5],
          [(l.services || []).join(' '), 4],
          [
            Object.values(l.info || {})
              .map((i) => i.d || '')
              .join(' '),
            2,
          ],
          [l.line || '', 2],
          [l.town || '', 2],
          [parts.join(' '), 1.5],
        ]),
      };
    });
  roots = new Set(kept.flatMap((x) => [...x.s.keys()]));
  towns = new Map();
  for (const x of s.all<{ live: string }>(
    "SELECT json_object('t',json_extract(live,'$.town')) live FROM pages WHERE listed=1 AND live IS NOT NULL LIMIT 20000",
  )) {
    const t = String((JSON.parse(x.live) as { t: string }).t || '')
      .split(',')[0]!
      .trim();
    if (t) towns.set(split(t).join(' '), t);
  }
  return kept;
};

export type Want = {
  q?: string;
  town?: string;
  max?: number;
  on?: string;
  /** Only with a checked website, with online booking, or with reviews that Canopy checked. */
  web?: boolean;
  book?: boolean;
  said?: boolean;
  /** Only pages that allow assistants. */
  ai?: boolean;
};
export type Found = {
  row: LiveRow;
  live: Public;
  p: ReturnType<typeof forAgent>;
  low?: string;
  times?: number[];
  said: number;
};
/** Looks through at most this many good answers for one question about prices, days and bookings. */
const LOOK = 200;
export const seek = (w: Want, from = 0, most = 24) => {
  const all = pages();
  const a: Asked = asked(w.q || '', new Set(towns.keys()));
  const town = w.town ? split(w.town.split(',')[0]!).join(' ') : a.town;
  const max = w.max || a.max;
  const on = w.on || a.on;
  const words = a.words.map((x) => reach(x, roots, (r) => roots.has(r)));
  let l = all.filter(
    (x) => (!town || ` ${split(x.town).join(' ')} `.includes(` ${town} `)) && (!w.ai || x.ai),
  );
  if (words.length) {
    const g = l.map((x) => ({ x, ...fits(x.s, words) })).filter((x) => x.n > 0);
    const full = g.filter((x) => x.all);
    /* everything they asked for, or at least most of it when nobody has everything */
    l = (full.length ? full : g.filter((x) => x.n >= words.length))
      .sort((x, y) => y.n - x.n || y.x.at - x.x.at)
      .map((x) => x.x);
  }
  const total = l.length;
  const got: Found[] = [];
  let i = from;
  for (; i < l.length && i < from + LOOK && got.length < most; i++) {
    const row = s.get<LiveRow>(
      'SELECT id,user,slug,live,live_at FROM pages WHERE id=? AND listed=1 AND live IS NOT NULL',
      l[i]!.id,
    );
    if (!row) continue;
    const said = s.count('SELECT count(*) n FROM reviews WHERE page=? AND shown=1', row.id);
    if (w.said && !said) continue;
    const p = forAgent(row);
    if (w.web && !p.json.website_verified) continue;
    if (w.book && !p.book) continue;
    const low = lowest(p.json);
    if (max && (!low || low.n > max)) continue;
    let times: number[] | undefined;
    if (on) {
      if (!p.times) continue;
      times = p.types.flatMap((t) => p.times!(t.id, on, 1).times[0] || []);
      if (!times.length) continue;
    }
    got.push({ row, p, said, live: kind<Public>(JSON.parse(row.live)), low: low?.say, times });
  }
  return {
    ...{ got, next: i < l.length ? i : 0, total },
    /* what Canopy understood, so nobody has to guess why somebody is missing */
    ...{ words: a.words, town: town ? towns.get(town) || w.town || town : '', max, on },
    exact: !(max || on || w.book || w.said || w.web),
  };
};
/** The towns with somebody in them, for suggestions. */
export const townsNow = (): string[] => {
  pages();
  return [...new Set(towns.values())].sort().slice(0, 300);
};
