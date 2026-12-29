/* What changes by itself in the newer parts: how many are in a group, who is recommended, and who is coming.
   Discord is the only place that tells how many people a public invitation leads to. It is asked at most every six hours,
   by the server: a visitor's phone never talks to it. */
import { inviteOf } from '../src/reads.ts';
import type { Block } from '../src/types.ts';
import { get } from './import.ts';
import { env } from './settings.ts';
import type { Store } from './store.ts';

type Count = { n: number; on: number; at: number };
const HOLD = 6 * 36e5;
const had = new Map<string, Count>();
const now = new Set<string>();
const from = env.CANOPY_DISCORD || 'https://discord.com/api/v10/invites/';

const ask = async (code: string): Promise<void> => {
  if (now.has(code) || now.size > 3) return;
  now.add(code);
  const was = had.get(code);
  try {
    const { body } = await get(`${from}${code}?with_counts=true`, {
      accept: 'application/json',
      max: 2e5,
      ms: 6000,
    });
    const o = JSON.parse(body.toString('utf8'));
    const num = (v: unknown) =>
      Number.isInteger(v) && (v as number) >= 0 && (v as number) < 1e9 ? (v as number) : 0;
    had.set(code, {
      n: num(o?.approximate_member_count),
      on: num(o?.approximate_presence_count),
      at: Date.now(),
    });
  } catch {
    /* asked again later. An old number shows for a day at most. */
    had.set(code, was && Date.now() - was.at < 864e5 ? was : { n: 0, on: 0, at: Date.now() - HOLD + 6e5 });
  } finally {
    now.delete(code);
    if (had.size > 5000) had.delete(had.keys().next().value!);
  }
};
export const clubs = (l: Block['l']): Record<string, { n: number; on: number }> =>
  Object.fromEntries(
    l.flatMap((x) => {
      const code = inviteOf(x.u);
      if (!code) return [];
      const c = had.get(code);
      if (!c || Date.now() - c.at > HOLD) void ask(code);
      return c?.n ? [[x.u!, { n: c.n, on: c.on }]] : [];
    }),
  );
/** Waits for the first answer, so the owner sees the number at once. */
export const club = async (u: string) => {
  const code = inviteOf(u);
  if (code && !had.get(code)?.n) await ask(code);
  return clubs([{ u }])[u] || null;
};

/** Only pages that are online, and never one that is only for adults. */
export const pal = (s: Store, h: string) => {
  const x = s.get<{ live: string }>(
    'SELECT p.live FROM slugs a JOIN pages p ON p.id=a.page WHERE a.slug=? AND p.live IS NOT NULL',
    h.toLowerCase(),
  );
  if (!x) return null;
  const l = JSON.parse(x.live);
  return l.adult ? null : { n: String(l.name || '@' + h), j: String(l.job || ''), p: String(l.photo || '') };
};
export const pals = (s: Store, l: Block['l']) =>
  Object.fromEntries(
    l.flatMap((x) => {
      const p = pal(s, x.h!);
      return p ? [[x.h!, p]] : [];
    }),
  );

/** How many put their name down for each date. Never who. */
export const going = (s: Store, page: string, l: Block['l']): Record<string, number> => {
  const t = new Set(l.filter((x) => x.b).map((x) => x.t!));
  return t.size
    ? Object.fromEntries(
        s
          .all<{ what: string; n: number }>(
            'SELECT what,count(*) n FROM joins WHERE page=? GROUP BY what',
            page,
          )
          .filter((x) => t.has(x.what))
          .map((x) => [x.what, x.n]),
      )
    : {};
};
