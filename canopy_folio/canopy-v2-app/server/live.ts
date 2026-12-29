/* Two small signs of life on a page: "I am live now", and applause for a project or a note. */
import { risky } from '../src/rules.ts';
import type { Public } from './clean.ts';
import { bySlug, mine, s, safe, state } from './kept.ts';
import { accounts } from './render.ts';
import { need, type Call } from './talk.ts';
import { LIM } from './settings.ts';
import { ip, lim, No, slow } from './web.ts';

export const KINDS = ['clap', 'love', 'spark'] as const;
/** What can be applauded on this page: only things that are really on it. */
const things = (l: Public): Set<string> =>
  new Set([
    ...(l.story || []).map((x) => 'project:' + x.t),
    ...(l.extra || [])
      .filter((b) => b.k === 'note' && !b.lock)
      .flatMap((b) => b.l.map((x) => 'note:' + (x.t || ''))),
  ]);
export const LIVE: Record<string, Call> = {
  /* a visitor applauds, or takes it back. Only the number is kept. */
  'POST /api/clap'(q, b) {
    slow('cl' + ip(q), 60, 10);
    const p = bySlug(b.to);
    const l: Public | null = p?.live ? JSON.parse(p.live) : null;
    if (!p || !l?.clap || !KINDS.includes(b.kind) || typeof b.what !== 'string' || !things(l).has(b.what)) {
      throw new No(404, 'This is not on the page any more.');
    }
    if (b.off === true) {
      s.run('UPDATE claps SET n=max(0,n-1) WHERE page=? AND what=? AND kind=?', p.id, b.what, b.kind);
    } else if (!lim.over('cw' + ip(q) + p.id + b.what + b.kind, 2 * LIM, 1440 * 6e4)) {
      s.run(
        'INSERT INTO claps VALUES(?,?,?,1) ON CONFLICT(page,what,kind) DO UPDATE SET n=min(n+1,9999999)',
        ...[p.id, b.what, b.kind],
      );
    }
    return {
      n:
        s.get<{ n: number }>('SELECT n FROM claps WHERE page=? AND what=? AND kind=?', p.id, b.what, b.kind)
          ?.n || 0,
    };
  },
  /* "I am live now" on one of their own accounts, for a few hours at most. Nobody can forget to switch it off. */
  'POST /api/air'(q, b, u) {
    need(u);
    slow('ai' + u.id, 30, 10);
    const p = mine(u);
    if (!p?.live) throw new No(400, 'Publish your page first.');
    if (b.off === true) {
      s.run('DELETE FROM air WHERE page=?', p.id);
      return state(u);
    }
    const l: Public = JSON.parse(p.live);
    const a = accounts(l).find((x) => x.url === b.url);
    if (!a || risky(a.url) || safe.bad(a.url)) {
      throw new No(400, 'Choose one of the accounts on your page.', 'url');
    }
    const h = [1, 2, 3, 6].includes(b.hours) ? b.hours : 2;
    s.run(
      'INSERT INTO air VALUES(?,?,?,?) ON CONFLICT(page) DO UPDATE SET url=excluded.url,name=excluded.name,until=excluded.until',
      ...[p.id, a.url, a.name, Date.now() + h * 36e5],
    );
    return state(u);
  },
};
