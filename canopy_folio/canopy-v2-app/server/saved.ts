/* Copies of a page that its owner keeps: one for each season or campaign, brought back with one tap. And what each
   service costs, so the numbers can show what is left. Both are private. */
import { clean, str, type Kept } from './clean.ts';
import { id } from './auth.ts';
import { mine, owns, s, sizes, state } from './kept.ts';
import type { PageRow, User } from './store.ts';
import { need, type Call } from './talk.ts';
import { No, slow } from './web.ts';

const MOST = 12;
const own = (u: User): PageRow => {
  const p = mine(u);
  if (!p) throw new No(400, 'Make your page first.');
  return p;
};
type Row = { id: string; name: string; json: string; at: number; auto: number };
const rows = (page: string): Row[] =>
  s.all<Row>('SELECT id,name,json,at,auto FROM editions WHERE page=? ORDER BY at DESC', page);
/** Each published page is kept for a while, so an owner can go back to how it was. */
const PAST = 20;
export const keepLive = (page: string, draft: string): void => {
  const last = s.get<{ json: string }>(
    'SELECT json FROM editions WHERE page=? AND auto=2 ORDER BY at DESC LIMIT 1',
    page,
  );
  if (last?.json === draft) return;
  s.run('INSERT INTO editions VALUES(?,?,?,?,?,2)', id(), page, 'Published', draft, Date.now());
  s.run(
    'DELETE FROM editions WHERE auto=2 AND page=? AND id NOT IN (SELECT id FROM editions WHERE page=? AND auto=2 ORDER BY at DESC LIMIT ?)',
    page,
    page,
    PAST,
  );
};
/* what is different, in words: from one published page to the next */
const WHAT: [string, (d: Kept) => unknown][] = [
  ['look', (d) => [d.look, d.tone, d.shade, d.font, d.skin, d.top, d.pace, d.mood, d.stick, d.face, d.css]],
  ['photo', (d) => [d.photo, d.work]],
  ['name or line', (d) => [d.name, d.line, d.job, d.town]],
  ['services', (d) => [d.services, d.info]],
  ['accounts', (d) => [d.links, d.more]],
  ['parts', (d) => [d.extra, d.order]],
];
const differs = (a: Kept, b: Kept): string[] =>
  WHAT.filter(([, f]) => JSON.stringify(f(a)) !== JSON.stringify(f(b))).map(([t]) => t);
const list = (p: PageRow) => {
  const all = rows(p.id);
  const past = all.filter((x) => x.auto === 2);
  return all.map((x) => {
    const d: Kept = JSON.parse(x.json);
    return {
      ...{ id: x.id, name: x.name, at: x.at, auto: x.auto === 1, same: x.json === p.draft },
      ...{ look: d.look, job: d.job, photo: d.photo || d.work[0] || '', line: d.line },
      ...(x.auto === 2
        ? {
            past: true,
            new: ((y) => (y ? differs(JSON.parse(y.json), d) : ['first']))(past[past.indexOf(x) + 1]),
          }
        : {}),
    };
  });
};
const day = (): string =>
  new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });

export const SAVED: Record<string, Call> = {
  'GET /api/editions'(q, b, u) {
    need(u);
    return { list: list(own(u)) };
  },
  'POST /api/editions'(q, b, u) {
    need(u);
    slow('ed' + u.id, 60, 60);
    const p = own(u);
    const name = str(b.name, 40);
    if (!name) throw new No(400, 'Give this copy a name.', 'name');
    const same = rows(p.id).find((x) => x.auto !== 2 && x.name.toLowerCase() === name.toLowerCase());
    if (!same && rows(p.id).filter((x) => !x.auto).length >= MOST)
      throw new No(400, `You have ${MOST} copies. Remove one first.`);
    /* the same name again keeps the newest page under it */
    if (same) s.run('UPDATE editions SET json=?,at=?,auto=0 WHERE id=?', p.draft, Date.now(), same.id);
    else s.run('INSERT INTO editions VALUES(?,?,?,?,?,0)', id(), p.id, name, p.draft, Date.now());
    return { list: list(p) };
  },
  /* brings a copy back as the draft. Visitors see it after "Publish". What was there is kept first. */
  'POST /api/editions/use'(q, b, u) {
    need(u);
    slow('ed' + u.id, 60, 60);
    const p = own(u);
    const x = rows(p.id).find((y) => y.id === b.id);
    if (!x) throw new No(404, 'That copy is gone.');
    /* checked again like everything that is saved: a photo may be gone, a design may not be offered any more */
    const d = clean(JSON.parse(x.json), owns(u), sizes(u));
    if (!d) throw new No(400, 'That copy could not be read.');
    s.tx(() => {
      if (!rows(p.id).some((y) => y.json === p.draft)) {
        s.run('DELETE FROM editions WHERE page=? AND auto=1', p.id);
        s.run('INSERT INTO editions VALUES(?,?,?,?,?,1)', id(), p.id, 'Before ' + day(), p.draft, Date.now());
      }
      s.run('UPDATE pages SET draft=?,rev=rev+1 WHERE id=?', JSON.stringify(d), p.id);
    });
    return { ...state(u), list: list(mine(u)!) };
  },
  'POST /api/editions/drop'(q, b, u) {
    need(u);
    const p = own(u);
    if (typeof b.id === 'string') s.run('DELETE FROM editions WHERE id=? AND page=?', b.id, p.id);
    return { list: list(p) };
  },
  /* what one job of this kind costs the owner */
  'POST /api/costs'(q, b, u) {
    need(u);
    slow('co' + u.id, 200, 10);
    const p = own(u);
    const what = str(b.what, 60);
    const n = typeof b.cost === 'number' && b.cost > 0 && b.cost < 1e7 ? Math.round(b.cost * 100) / 100 : 0;
    if (!what) throw new No(400, 'Say which service it is.');
    if (!n) s.run('DELETE FROM costs WHERE page=? AND what=?', p.id, what);
    else if (s.count('SELECT count(*) n FROM costs WHERE page=?', p.id) < 80)
      s.run(
        'INSERT INTO costs VALUES(?,?,?) ON CONFLICT(page,what) DO UPDATE SET cost=excluded.cost',
        p.id,
        what,
        n,
      );
    return { ok: 1 };
  },
};
