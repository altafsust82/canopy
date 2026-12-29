/* Pictures a team shares: logos, portraits and press photos that everybody who looks after the same pages can use.
   A page gets its own copy, so taking a picture off the shelf never empties a page. And a count, for each month, of what every page used. */
import { randomUUID } from 'node:crypto';
import { edit, run } from './roles.ts';
import { did, may } from './care.ts';
import { str, type Kept } from './clean.ts';
import { csv } from './export.ts';
import { cal, s, type Used } from './kept.ts';
import type { PageRow, User } from './store.ts';
import { need, type Call } from './talk.ts';
import { No, slow } from './web.ts';

const MOST = 80;
type Row = { id: string; user: string; name: string; at: number };
/** Theirs, and those of whoever runs a page together with them. */
const SEEN = `(user=?1 OR user IN(
  SELECT p.user FROM care c JOIN pages p ON p.id=c.page WHERE c.user=?1
  UNION SELECT o.user FROM care c JOIN care o ON o.page=c.page AND o.role IN('owner','admin') WHERE c.user=?1
  UNION SELECT o.user FROM pages p JOIN care o ON o.page=p.id AND o.role IN('owner','admin') WHERE p.user=?1))`;
const list = (me: User) =>
  s
    .all<Row>(`SELECT id,user,name,at FROM stock WHERE ${SEEN} ORDER BY at DESC LIMIT 300`, me.id)
    .map((x) => ({ id: x.id, name: x.name, at: x.at, mine: x.user === me.id }));
export const stockPic = (id: string, me: User): Uint8Array | undefined =>
  s.get<{ bytes: Uint8Array }>(`SELECT bytes FROM stock WHERE id=?2 AND ${SEEN}`, me.id, id)?.bytes;

export const STOCK: Record<string, Call> = {
  'GET /api/stock'(q, b, u) {
    need(u);
    return { stock: list(u) };
  },
  /* the photo was sent like every other photo; here it gets its place on the shelf */
  'POST /api/stock'(q, b, u) {
    need(u);
    slow('st' + u.id, 60, 60);
    const f = s.get<{ bytes: Uint8Array }>(
      'SELECT bytes FROM photos WHERE id=? AND user=?',
      ...[/^\/p\/([0-9a-f]{32})\.jpg$/.exec(str(b.photo, 60))?.[1] || '', u.id],
    );
    if (!f) throw new No(400, 'Choose a picture first.');
    if (s.count('SELECT count(*) n FROM stock WHERE user=?', u.id) >= MOST)
      throw new No(400, `The shelf holds ${MOST} pictures. Take one off first.`);
    s.run(
      'INSERT INTO stock(id,user,name,bytes,at) VALUES(?,?,?,?,?)',
      ...[randomUUID().replaceAll('-', ''), u.id, str(b.name, 60) || 'Picture', f.bytes, Date.now()],
    );
    return { stock: list(u) };
  },
  'POST /api/stock/name'(q, b, u) {
    need(u);
    s.run('UPDATE stock SET name=? WHERE id=? AND user=?', str(b.name, 60) || 'Picture', str(b.id, 40), u.id);
    return { stock: list(u) };
  },
  'POST /api/stock/drop'(q, b, u) {
    need(u);
    s.run('DELETE FROM stock WHERE id=? AND user=?', str(b.id, 40), u.id);
    return { stock: list(u) };
  },
  /* on a page: as its photo or logo, or with the other pictures */
  'POST /api/stock/use'(q, b, u) {
    need(u);
    slow('su' + u.id, 200, 60);
    const { p } = may(b.page, u, edit);
    const bytes = stockPic(str(b.id, 40), u);
    if (!bytes) throw new No(404, 'That picture is not on the shelf any more.');
    const d: Kept = JSON.parse(p.draft);
    const main = b.as === 'photo';
    if (!main && d.work.length >= 6)
      throw new No(400, 'This page has six pictures, which is the most. Remove one there first.');
    const k = randomUUID().replaceAll('-', '');
    s.run('INSERT INTO photos VALUES(?,?,?,?)', k, p.user, bytes, Date.now());
    if (main) d.photo = `/p/${k}.jpg`;
    else d.work.push(`/p/${k}.jpg`);
    s.run('UPDATE pages SET draft=?,rev=rev+1 WHERE id=?', JSON.stringify(d), p.id);
    did(p.id, u.id, 'added a shared picture');
    return { ok: 1, live: !!p.live };
  },
};

/* ---- what every page used ---- */
/** One line for each page and month, for whoever bills clients: the last twelve months. */
export const usage = (me: User): string => {
  const pages = s.all<PageRow & { folder: string }>(
    `SELECT p.*,coalesce(c.folder,'') folder FROM pages p LEFT JOIN care c ON c.page=p.id AND c.user=?1
     WHERE p.user=?1 OR c.role IN(${run.map((r) => `'${r}'`).join()}) ORDER BY folder,p.slug LIMIT 500`,
    me.id,
  );
  const now = new Date();
  const months = Array.from({ length: 12 }, (_, i) => {
    const from = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1);
    const to = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i + 1, 1);
    return { m: new Date(from).toISOString().slice(0, 7), from, to };
  });
  const rows: unknown[][] = [];
  for (const p of pages) {
    const name = (JSON.parse(p.draft) as Kept).name || 'No name yet';
    const people = s.count('SELECT count(*) n FROM care WHERE page=?', p.id);
    const mb =
      s.count('SELECT coalesce(sum(length(bytes)),0) n FROM photos WHERE user=?', p.user) +
      s.count('SELECT coalesce(sum(size),0) n FROM files WHERE user=?', p.user);
    for (const { m, from, to } of months) {
      const n = Object.fromEntries(
        s
          .all<{ what: Used; n: number }>('SELECT what,n FROM used WHERE page=? AND month=?', p.id, m)
          .map((x) => [x.what, x.n]),
      );
      const views = s.count(
        "SELECT coalesce(sum(n),0) n FROM hits WHERE page=? AND kind='view' AND substr(day,1,7)=?",
        ...[p.id, m],
      );
      const msgs = s.count('SELECT count(*) n FROM messages WHERE page=? AND at>=? AND at<?', p.id, from, to);
      const books = Math.max(
        0,
        (cal?.count(p.user, from) || 0) - (to < Date.now() ? cal?.count(p.user, to) || 0 : 0),
      );
      const line = [views, msgs, books, n.mail || 0, n.text || 0, n.ask || 0, n.mind || 0];
      /* a month in which nothing happened says nothing */
      if (m !== months[0]!.m && !line.some(Boolean)) continue;
      rows.push([
        ...[m, p.folder, name, p.slug ? '/' + p.slug : '', ...line, people],
        m === months[0]!.m ? (mb / 1e6).toFixed(1) : '',
      ]);
    }
  }
  return csv(
    [
      ...[
        'Month',
        'Folder',
        'Page',
        'Address',
        'Visits',
        'Messages',
        'Bookings',
        'Emails sent',
        'Texts sent',
      ],
      ...['Questions from assistants', 'Suggestions from Claude', 'Helpers', 'Pictures and files, MB'],
    ],
    rows,
  );
};
