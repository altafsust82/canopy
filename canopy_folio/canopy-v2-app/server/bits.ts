/* Which parts of a page people look at, and parts an owner keeps to use again. */
import type { Block, BlockKind } from '../src/types.ts';
import { id } from './auth.ts';
import { str, type Public } from './clean.ts';
import { along, openPage } from './care.ts';
import { day, s } from './kept.ts';
import { need, type Call } from './talk.ts';
import { No, slow } from './web.ts';

/** The parts every page can have, next to the ones an owner adds. "in" is the visit itself. */
const FIXED = ['in', 'svc', 'pj', 'tml', 'msg'];
export const partOk = (l: Public, k: unknown): k is string =>
  typeof k === 'string' && (FIXED.includes(k) || !!l.extra?.some((b) => b.k === k));

/** Of the visits that stayed a moment: how many saw each part, and how often something in it was tapped. */
export const readOf = (
  page: string,
  from: string,
): { n: number; l: { k: string; seen: number; taps: number }[] } => {
  const m = new Map<string, { seen: number; taps: number }>();
  for (const x of s.all<{ kind: string; label: string; n: number }>(
    "SELECT kind,label,sum(n) n FROM hits WHERE page=? AND kind IN('part','act') AND day>=? GROUP BY kind,label",
    page,
    from,
  )) {
    const o = m.get(x.label) || { seen: 0, taps: 0 };
    o[x.kind === 'part' ? 'seen' : 'taps'] = x.n;
    m.set(x.label, o);
  }
  const n = m.get('in')?.seen || 0;
  m.delete('in');
  return { n, l: [...m].map(([k, o]) => ({ k, seen: Math.min(n, o.seen), taps: o.taps })) };
};
/** For the editor: only once enough people came to say something. */
export const readNow = (page: string) => {
  const o = readOf(page, day(Date.now() - 29 * 864e5));
  return o.n >= 5 ? o : undefined;
};

const MOST = 60;
const list = (user: string) =>
  s
    .all<{ id: string; name: string; json: string; at: number }>(
      'SELECT id,name,json,at FROM bits WHERE user=? ORDER BY at DESC',
      user,
    )
    .map((x) => {
      const b = JSON.parse(x.json) as Block;
      return { id: x.id, name: x.name, k: b.k, n: b.l.length, at: x.at };
    });

export const BITS: Record<string, Call> = {
  'GET /api/bits'(q, b, u) {
    need(u);
    return { list: list(u.id) };
  },
  /* what is kept is the part as it was saved a moment ago, so it was checked already */
  'POST /api/bits'(q, b, u) {
    need(u);
    slow('bi' + u.id, 60, 60);
    const p = openPage(q, u);
    const had = ((p ? JSON.parse(p.draft) : {}).extra as Block[] | undefined)?.find(
      (x) => x.k === (b.k as BlockKind),
    );
    if (!had?.l.length) throw new No(400, 'There is nothing in this part yet.');
    const name = str(b.name, 40);
    if (!name) throw new No(400, 'Give it a name, so you find it again.', 'name');
    if (list(u.id).length >= MOST) throw new No(400, `You can keep ${MOST}. Remove one first.`);
    /* a code, days and countries belong to one page, not to the part */
    s.run(
      'INSERT INTO bits VALUES(?,?,?,?,?)',
      ...[
        id(),
        u.id,
        name,
        JSON.stringify(along({ k: had.k, l: had.l } satisfies Block, p!.user, u.id)),
        Date.now(),
      ],
    );
    return { list: list(u.id) };
  },
  'POST /api/bits/use'(q, b, u) {
    need(u);
    const x = s.get<{ json: string }>('SELECT json FROM bits WHERE id=? AND user=?', str(b.id, 40), u.id);
    if (!x) throw new No(404, 'That one is not here any more.');
    /* pictures belong to one account: the page it goes to gets copies */
    const to = openPage(q, u);
    return { block: along(JSON.parse(x.json) as Block, u.id, to?.user || u.id) };
  },
  'POST /api/bits/drop'(q, b, u) {
    need(u);
    s.run('DELETE FROM bits WHERE id=? AND user=?', str(b.id, 40), u.id);
    return { list: list(u.id) };
  },
};
