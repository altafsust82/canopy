/* Everything with one person in the order it happened, however they wrote; how fast an owner answers; and a year in numbers. */
import { cal, kind, s } from './kept.ts';
import type { Public } from './clean.ts';
import type { PageRow } from './store.ts';

/** The same person writes "Ana@…" or "ana@…", and a phone number with or without the country. */
export const keyOf = (reply: string): string =>
  reply.includes('@') ? reply.toLowerCase().trim() : reply.replace(/\D/g, '').slice(-9);

export type Moment = {
  at: number;
  k: 'wrote' | 'answered' | 'won' | 'visit' | 'quote' | 'review' | 'news' | 'joined';
  t: string;
  s?: string;
  /** The message it leads to. */
  id?: string;
};
type Row = {
  id: string;
  name: string;
  reply: string;
  body: string;
  about: string;
  form: string;
  at: number;
  sent: number;
  first: number;
  nudged: number;
  won: number;
};
const pairs = (page: string) =>
  s.all<{ a: string; b: string; yes: number }>('SELECT a,b,yes FROM pairs WHERE page=?', page);
/** All ways to reach somebody that the owner said are one person. */
const circle = (page: string, from: string): Set<string> => {
  const l = pairs(page).filter((x) => x.yes);
  const all = new Set([from]);
  for (let n = 0; n !== all.size;) {
    n = all.size;
    for (const x of l) {
      if (all.has(x.a)) all.add(x.b);
      if (all.has(x.b)) all.add(x.a);
    }
  }
  return all;
};
const plain = (t: string): string =>
  t
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
const cut = (t: string, n = 110): string => {
  const x = t.replace(/\s+/g, ' ').trim();
  return x.length > n ? x.slice(0, n - 1).toWellFormed() + '…' : x;
};
const span = (ms: number): string => {
  const m = Math.max(1, Math.round(ms / 6e4));
  if (m < 90) return m === 1 ? 'After a minute' : `After ${m} minutes`;
  const h = Math.round(m / 60);
  if (h < 36) return `After ${h} hours`;
  return `After ${Math.round(h / 24)} days`;
};
const cash = (n: number): string => n.toLocaleString('en-GB', { maximumFractionDigits: 2 });

export const person = (user: string, page: PageRow, id: string) => {
  const rows = s.all<Row>(
    'SELECT id,name,reply,body,about,form,at,sent,first,nudged,won FROM messages WHERE page=? ORDER BY at',
    page.id,
  );
  const one = rows.find((x) => x.id === id);
  if (!one) return null;
  const all = circle(page.id, keyOf(one.reply));
  const theirs = rows.filter((x) => all.has(keyOf(x.reply)));
  const l: Moment[] = [];
  for (const m of theirs) {
    const what = m.form || m.about;
    l.push({
      at: m.at,
      k: 'wrote',
      t: what ? `Asked about ${cut(what, 50)}` : 'Wrote to you',
      s: `“${cut(m.body)}”`,
      id: m.id,
    });
    const first = m.first || (m.nudged ? 0 : m.sent);
    if (first) l.push({ at: first, k: 'answered', t: 'You answered', s: span(first - m.at), id: m.id });
    if (m.sent && m.sent !== first) l.push({ at: m.sent, k: 'answered', t: 'You wrote again', id: m.id });
    if (m.won)
      l.push({ at: Math.max(m.sent, first, m.at) + 1, k: 'won', t: `Brought in ${cash(m.won)}`, id: m.id });
  }
  const ways = [...new Map(theirs.map((x) => [keyOf(x.reply), x.reply])).values()];
  const seen = new Set<string>();
  for (const w of ways) {
    for (const x of cal?.history?.(user, w) || []) {
      const k = x.k + x.at + x.t;
      if (seen.has(k)) continue;
      seen.add(k);
      l.push({ at: x.at, k: x.k, t: x.t, s: x.s });
    }
  }
  for (const m of theirs) {
    for (const r of s.all<{ at: number; stars: number; body: string }>(
      'SELECT at,stars,body FROM reviews WHERE page=? AND message=? AND at>0',
      page.id,
      m.id,
    )) {
      l.push({
        at: r.at,
        k: 'review',
        t: r.stars ? `Left ${r.stars} stars` : 'Left a review',
        s: `“${cut(r.body)}”`,
      });
    }
  }
  for (const x of s.all<{ at: number; what: string; reply: string }>(
    'SELECT at,what,reply FROM joins WHERE page=?',
    page.id,
  )) {
    if (all.has(keyOf(x.reply)))
      l.push({ at: x.at, k: 'joined', t: 'Put their name down', s: cut(x.what, 60) });
  }
  for (const x of s.all<{ at: number; reply: string; state: string }>(
    'SELECT at,reply,state FROM subs WHERE page=?',
    page.id,
  )) {
    if (all.has(keyOf(x.reply)) && x.state !== 'wait')
      l.push({ at: x.at, k: 'news', t: 'Joined your newsletter' });
  }
  /* the same full name from another address may be the same person: only the owner can say so */
  const no = pairs(page.id).filter((x) => !x.yes);
  const name = plain(one.name);
  const maybe = new Map<string, { name: string; reply: string; n: number }>();
  if (name.includes(' ')) {
    for (const m of rows) {
      const k = keyOf(m.reply);
      if (all.has(k) || plain(m.name) !== name) continue;
      if (no.some((x) => (all.has(x.a) && x.b === k) || (all.has(x.b) && x.a === k))) continue;
      const had = maybe.get(k);
      maybe.set(k, { name: m.name, reply: m.reply, n: (had?.n || 0) + 1 });
    }
  }
  l.sort((a, b) => a.at - b.at);
  return { list: l.slice(-60), since: l[0]?.at || one.at, ways, maybe: [...maybe.values()].slice(0, 3) };
};
/** The owner says that two addresses are one person, or that they are not. */
export const pair = (page: string, a: string, b: string, yes: boolean | null): void => {
  const [x, y] = [keyOf(a), keyOf(b)].sort() as [string, string];
  if (!x || !y || x === y) return;
  if (yes === null) s.run('DELETE FROM pairs WHERE page=? AND a=? AND b=?', page, x, y);
  else s.run('INSERT OR REPLACE INTO pairs VALUES(?,?,?,?)', page, x, y, yes ? 1 : 0);
};

/** "Within 2 hours", measured from real messages. '' until there is enough to say it honestly. */
export const quick = (page: string): string => {
  const now = Date.now();
  const l = s.all<{ at: number; first: number }>(
    `SELECT at,CASE WHEN first>0 THEN first WHEN nudged=0 THEN sent ELSE 0 END first FROM messages
     WHERE page=? AND at>? AND at<? ORDER BY at DESC LIMIT 100`,
    page,
    now - 90 * 864e5,
    now - 864e5,
  );
  const got = l.filter((x) => x.first >= x.at).map((x) => x.first - x.at);
  if (got.length < 5 || got.length < l.length * 0.8) return '';
  got.sort((a, b) => a - b);
  /* three of four answers have to be at least this fast */
  const h = got[Math.floor((got.length - 1) * 0.75)]! / 36e5;
  return h <= 1 ? 'an hour' : h <= 2 ? '2 hours' : h <= 5 ? '5 hours' : h <= 24 ? 'a day' : '';
};

/** One year of a page, for a picture to share. Only numbers, and only from what happened here. */
export const year = (user: string, page: PageRow, y: number) => {
  const [a, b] = [`${y}-01-01`, `${y + 1}-01-01`];
  const [t0, t1] = [Date.parse(a), Date.parse(b)];
  const sum = (k: string) =>
    s.count(
      'SELECT coalesce(sum(n),0) n FROM hits WHERE page=? AND kind=? AND day>=? AND day<?',
      page.id,
      k,
      a,
      b,
    );
  const l: Public | null = page.live ? kind<Public>(JSON.parse(page.live)) : null;
  const top = s.get<{ label: string; n: number }>(
    "SELECT label,sum(n) n FROM hits WHERE page=? AND kind='tap' AND day>=? AND day<? GROUP BY label ORDER BY n DESC LIMIT 1",
    page.id,
    a,
    b,
  );
  const month = s.get<{ m: string; n: number }>(
    "SELECT substr(day,6,2) m,sum(n) n FROM hits WHERE page=? AND kind='view' AND day>=? AND day<? GROUP BY m ORDER BY n DESC LIMIT 1",
    page.id,
    a,
    b,
  );
  const months = new Map(
    s
      .all<{ m: string; n: number }>(
        "SELECT substr(day,6,2) m,sum(n) n FROM hits WHERE page=? AND kind='view' AND day>=? AND day<? GROUP BY m",
        page.id,
        a,
        b,
      )
      .map((x) => [Number(x.m), x.n]),
  );
  return {
    year: y,
    name: l?.name || '',
    views: sum('view'),
    taps: sum('tap'),
    asked: s.count('SELECT count(*) n FROM messages WHERE page=? AND at>=? AND at<?', page.id, t0, t1),
    booked: Math.max(0, (cal?.count(user, t0) || 0) - (t1 < Date.now() ? cal?.count(user, t1) || 0 : 0)),
    fans: s.count(
      'SELECT count(*) n FROM follows WHERE page=? AND blocked=0 AND at>=? AND at<?',
      page.id,
      t0,
      t1,
    ),
    claps: s.count('SELECT coalesce(sum(n),0) n FROM claps WHERE page=?', page.id),
    top: top && top.n > 1 ? top.label : '',
    best: month?.n ? Number(month.m) : 0,
    months: Array.from({ length: 12 }, (_, i) => months.get(i + 1) || 0),
    first: s
      .get<{ d: string }>("SELECT min(day) d FROM hits WHERE page=? AND kind='view'", page.id)
      ?.d?.slice(0, 4),
  };
};
