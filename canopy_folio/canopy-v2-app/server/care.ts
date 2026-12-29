/* Pages somebody looks after for others: who may do what, a page made for a client and handed over later, changes that wait
   for a yes, one style for many pages, what everybody did, and a report for the client.

   Every page has an account of its own. A page that is made for a client gets one that nobody can sign in to, until the
   client opens the link and it becomes theirs. So bookings, payments, files and messages never mix between clients. */
import { randomBytes } from 'node:crypto';
import type { Block } from '../src/types.ts';
import * as R from '../src/rules.ts';
import { id } from './auth.ts';
import { all, edit, OPEN, PAGE, ROLES, run, SELF, yes, type Role } from './roles.ts';
import { clean, pub, str, type Kept } from './clean.ts';
import { cal, day, mine, owns, s, same, sizes, state, sweep } from './kept.ts';
import { keepLive } from './saved.ts';
import type { PageRow, User } from './store.ts';
import { need, type Call } from './talk.ts';
import { at, No, slow } from './web.ts';

const MOST = 500;
const DEMO = 30 * 864e5;
const INVITE = 14 * 864e5;

type Care = { page: string; user: string; role: Role; folder: string; shelf: number; at: number };
type More = {
  page: string;
  made: string;
  ask: string;
  ask_at: number;
  until: number;
  was: string;
  code: string;
  mail: string;
  sent: string;
};
const rowOf = (page: string, user: string): Care | undefined =>
  s.get<Care>('SELECT * FROM care WHERE page=? AND user=?', page, user);
const moreOf = (page: string): More | undefined => s.get<More>('SELECT * FROM cared WHERE page=?', page);
const pageOf = (k: string) => s.get<PageRow>('SELECT * FROM pages WHERE id=?', k);
const userOf = (k: string) => s.get<User>('SELECT * FROM users WHERE id=?', k);
/** An account that only holds a page for a client. */
export const held = (u: { email?: string | null } | undefined): boolean =>
  !!u?.email?.endsWith('@pages.invalid');

/** The role of somebody on a page. Whose page it is, is the owner without a line in the list. */
const roleOn = (p: PageRow, u: User): Role | undefined =>
  p.user === u.id ? 'owner' : rowOf(p.id, u.id)?.role;
export const may = (page: unknown, u: User, who: Role[]): { p: PageRow; role: Role } => {
  const p = typeof page === 'string' ? pageOf(page) : undefined;
  const role = p && roleOn(p, u);
  if (!p || !role) throw new No(404, 'You do not look after this page any more.', 'gone');
  if (!who.includes(role))
    throw new No(403, `As ${ROLES[role].toLowerCase()} you cannot do this here.`, 'role');
  return { p, role };
};

/** The page that is open in the app: their own, or the one they look after now. */
export const openPage = (q: { headers: Record<string, unknown> }, u: User): PageRow | undefined => {
  const k = q.headers['x-canopy-for'];
  return typeof k === 'string' && k ? may(k, u, edit).p : mine(u);
};

export type Acting = { me: User; as: User; page: string; role: Role };
/** Somebody works on a page of somebody else. Everything not on a list is refused, so nothing lands on the wrong page. */
export const acting = (page: string, me: User, what: string): Acting | null => {
  if (SELF.test(what) || OPEN.test(what)) return null;
  const calendar = / \/api\/cal\//.test(what);
  const who = calendar ? run : PAGE.get(what);
  if (!who) throw new No(403, 'That is only for your own page.', 'role');
  const { p, role } = may(page, me, who);
  if (moreOf(p.id)?.was) {
    if (what !== 'GET /api/me') throw new No(409, 'This page is put away. Bring it back first.');
  }
  if (moreOf(p.id)?.until && what === 'POST /api/publish')
    throw new No(400, 'This is a page to try things. Keep it first, then it can go online.');
  return { me, as: userOf(p.user)!, page: p.id, role };
};

const DID: Record<string, string> = {
  'PUT /api/draft': 'changed the page',
  'POST /api/publish': 'put the page online',
  'POST /api/unpublish': 'took the page offline',
  'POST /api/slug': 'changed the address',
  'POST /api/messages/sent': 'answered a message',
  'POST /api/messages/delete': 'deleted a message',
  'POST /api/messages/won': 'wrote down what a job brought in',
  'POST /api/editions/use': 'went back to an earlier version',
  'POST /api/rooms': 'shared the draft',
  'POST /api/mail/send': 'sent news',
  'POST /api/assist': 'changed the rules for assistants',
  'POST /api/reviews/ask': 'asked for a review',
  'GET /api/export': 'downloaded everything',
};
/** One line in the list of what happened. The same thing twice within the hour is one line. */
export const did = (page: string, who: string, what: string): void => {
  const x = s.get<{ id: number; at: number }>(
    'SELECT id,at FROM trail WHERE page=? AND who=? AND what=? ORDER BY id DESC LIMIT 1',
    ...[page, who, what],
  );
  const last = s.get<{ id: number }>('SELECT id FROM trail WHERE page=? ORDER BY id DESC LIMIT 1', page);
  if (x && x.id === last?.id && x.at > Date.now() - 36e5)
    s.run('UPDATE trail SET at=? WHERE id=?', Date.now(), x.id);
  else s.run('INSERT INTO trail(page,who,what,at) VALUES(?,?,?,?)', page, who, what, Date.now());
  s.run('DELETE FROM trail WHERE page=? AND at<?', page, Date.now() - 400 * 864e5);
};
/** Before: an editor cannot change the words every page of this group carries. */
export const before = (a: Acting, what: string, b: any): void => {
  if (what === 'PUT /api/draft' && !run.includes(a.role) && b?.draft) {
    const d: Kept = JSON.parse(pageOf(a.page)!.draft);
    b.draft.foot = d.foot;
    b.draft.css = d.css;
  }
};
/** After: the answer is about that page, and the account in it is that of whoever is signed in. */
export const after = (a: Acting, what: string, o: any): any => {
  if (DID[what]) did(a.page, a.me.id, DID[what]!);
  if (what === 'POST /api/publish') s.run("UPDATE cared SET ask='',ask_at=0 WHERE page=?", a.page);
  s.run('UPDATE users SET seen=? WHERE id=?', Date.now(), a.as.id);
  return o && typeof o === 'object' && 'user' in o && 'page' in o ? asMe(o, a) : o;
};
const asMe = (o: any, a: Acting) => {
  const x = moreOf(a.page);
  const my = state(a.me) as any;
  return {
    ...o,
    user: my.user,
    follows: my.follows,
    cares: my.cares,
    ties: [],
    care: {
      id: a.page,
      role: a.role,
      ...(x?.ask_at ? { ask: x.ask === a.me.id ? 'You' : nameOf(x.ask), askAt: x.ask_at } : {}),
      ...(x?.until ? { until: x.until } : {}),
      ...(x?.was ? { away: true } : {}),
      held: held(a.as),
    },
  };
};
/** The owner of a page did something themselves: it belongs in the same list, once others help. */
export const noted = (u: User, what: string): void => {
  if (!DID[what]) return;
  const p = mine(u);
  if (!p) return;
  if (s.get('SELECT 1 FROM care WHERE page=?', p.id)) did(p.id, u.id, DID[what]!);
  if (what === 'POST /api/publish') s.run("UPDATE cared SET ask='',ask_at=0 WHERE page=?", p.id);
};

/** How somebody is called here: the name on their own page, or else their email. */
const nameOf = (user: string): string => {
  const u = userOf(user);
  if (!u) return 'Somebody who left';
  const p = mine(u);
  const n = p ? (JSON.parse(p.draft) as Kept).name : '';
  return held(u) ? n || 'The client' : n || u.email || 'Somebody';
};

/* ---- making, copying and giving away ---- */

/** Photos and files belong to one account. What moves to another page is copied for it. */
export const along = <T>(o: T, from: string, to: string): T => {
  if (from === to) return o;
  const got = new Map<string, string>();
  return JSON.parse(
    JSON.stringify(o).replace(/\/(p|f)\/([0-9a-f]{32})\.(\w+)/g, (all, k: string, f: string, end: string) => {
      const had = got.get(all);
      if (had) return had;
      const n = id();
      const r =
        k === 'p'
          ? s.run(
              'INSERT INTO photos SELECT ?,?,bytes,? FROM photos WHERE id=? AND user=?',
              n,
              to,
              Date.now(),
              f,
              from,
            )
          : s.run(
              'INSERT INTO files SELECT ?,?,kind,size,bytes,? FROM files WHERE id=? AND user=?',
              ...[n, to, Date.now(), f, from],
            );
      const is = r.changes ? `/${k}/${n}.${end}` : all;
      got.set(all, is);
      return is;
    }),
  );
};
const blank = (name: string, job: string) => ({ name, job, about: 'business', look: 'photo', msg: true });
/** A page with an account that nobody can sign in to yet. */
const make = (me: User, draft: (to: User) => unknown, folder: string, demo: boolean): PageRow => {
  const n = s.count('SELECT count(*) n FROM care WHERE user=?', me.id);
  if (n >= MOST) throw new No(400, `You can look after ${MOST} pages.`);
  const u: User = { id: id(), email: '', pass: null, created: Date.now() } as User;
  const k = id();
  return s.tx(() => {
    s.run(
      'INSERT INTO users(id,email,pass,created,seen) VALUES(?,?,NULL,?,?)',
      ...[u.id, `${u.id}@pages.invalid`, Date.now(), Date.now()],
    );
    const d = clean(draft(u), owns(u), sizes(u));
    if (!d) throw new No(400, 'That page could not be made.');
    s.run('INSERT INTO pages(id,user,draft) VALUES(?,?,?)', k, u.id, JSON.stringify(d));
    s.run('INSERT INTO care VALUES(?,?,?,?,0,?)', k, me.id, 'owner', folder, Date.now());
    s.run('INSERT INTO cared(page,made,until) VALUES(?,?,?)', k, me.id, demo ? Date.now() + DEMO : 0);
    did(k, me.id, demo ? 'made a page to try things' : 'made the page');
    return pageOf(k)!;
  });
};
/** Pages to try things go away by themselves. */
export const swept = (): void => {
  for (const x of s.all<{ user: string }>(
    'SELECT p.user FROM cared c JOIN pages p ON p.id=c.page WHERE c.until>0 AND c.until<?',
    Date.now(),
  ))
    gone(x.user);
  s.run('DELETE FROM keys WHERE until<?', Date.now());
};
const gone = (user: string): void => {
  const u = userOf(user);
  /* only an account that nobody signs in to: a real one is deleted by its owner */
  if (!held(u)) throw new No(403, 'Only the owner can delete this page.');
  cal?.remove(user);
  s.run('DELETE FROM users WHERE id=?', user);
};

/* ---- the list ---- */

const list = (me: User) => {
  swept();
  const w = 7 * 864e5;
  const from = day(Date.now() - 6 * 864e5);
  const old = day(Date.now() - 13 * 864e5);
  const own = mine(me);
  const l = s.all<Care & PageRow & Partial<More>>(
    'SELECT p.*,c.role,c.folder,c.shelf,c.at,m.ask,m.ask_at,m.until,m.was,m.code,m.mail FROM care c JOIN pages p ON p.id=c.page LEFT JOIN cared m ON m.page=p.id WHERE c.user=?',
    me.id,
  );
  const rows: (PageRow & Partial<Care> & Partial<More>)[] = [...(own ? [own] : []), ...l];
  const by = <T extends { page: string }>(sql: string, ...a: (string | number)[]) =>
    new Map(s.all<T>(sql, ...a).map((x) => [x.page, x]));
  const mineIn = 'page IN(SELECT page FROM care WHERE user=? UNION SELECT id FROM pages WHERE user=?)';
  const hits = by<{ page: string; v: number; b: number; t: number }>(
    `SELECT page,sum(CASE WHEN kind='view' AND day>=? THEN n ELSE 0 END) v,sum(CASE WHEN kind='view' AND day<? THEN n ELSE 0 END) b,sum(CASE WHEN kind='tap' AND day>=? THEN n ELSE 0 END) t FROM hits WHERE ${mineIn} AND day>=? GROUP BY page`,
    ...[from, from, from, me.id, me.id, old],
  );
  const msgs = by<{ page: string; n: number; w: number; open: number }>(
    `SELECT page,sum(read=0) n,sum(at>=?) w,sum(done=0 AND sent=0 AND stage='') open FROM messages WHERE ${mineIn} GROUP BY page`,
    ...[Date.now() - w, me.id, me.id],
  );
  const calls = by<{ page: string; n: number }>(
    `SELECT page,count(*) n FROM calls WHERE ${mineIn} AND at>? GROUP BY page`,
    ...[me.id, me.id, Date.now() - w],
  );
  const won = by<{ page: string; n: number }>(
    `SELECT page,coalesce(sum(won),0) n FROM messages WHERE ${mineIn} AND won>0 AND at>=? GROUP BY page`,
    ...[me.id, me.id, Date.now() - 30 * 864e5],
  );
  const pages = rows.map((p) => {
    const d: Kept = JSON.parse(p.draft);
    const role: Role = p.user === me.id ? 'owner' : p.role!;
    const h = hits.get(p.id);
    const m = msgs.get(p.id);
    const inner = run.includes(role);
    return {
      id: p.id,
      name: d.name || 'No name yet',
      job: d.job,
      town: d.town,
      photo: d.photo || d.work[0] || '',
      slug: p.live ? p.slug || '' : '',
      live: !!p.live,
      changed: !!p.live && !same(d, p.live),
      mine: p.user === me.id,
      role,
      folder: p.folder || '',
      away: !!p.was,
      ...(p.ask_at ? { ask: p.ask === me.id ? 'You' : nameOf(p.ask!), askAt: p.ask_at } : {}),
      ...(p.until ? { until: p.until } : {}),
      views: h?.v || 0,
      before: h?.b || 0,
      taps: h?.t || 0,
      msgs: inner ? m?.w || 0 : 0,
      unread: inner ? m?.n || 0 : 0,
      calls: calls.get(p.id)?.n || 0,
      books: inner ? cal?.count(p.user, Date.now() - w) || 0 : 0,
      won: inner ? (won.get(p.id)?.n || 0) + (cal?.paid(p.user, Date.now() - 30 * 864e5).sum || 0) : 0,
      cc: d.cc,
      held:
        p.user !== me.id &&
        !!s.get("SELECT 1 FROM users WHERE id=? AND email LIKE '%@pages.invalid'", p.user),
      mail: inner ? p.mail || '' : '',
      foot: !!d.foot,
    };
  });
  return {
    pages: pages.sort((a, b) => +b.mine - +a.mine || +a.away - +b.away || a.name.localeCompare(b.name)),
    feed: s
      .all<{ id: number; page: string; who: string; what: string; at: number }>(
        `SELECT * FROM trail WHERE ${mineIn} ORDER BY at DESC LIMIT 40`,
        me.id,
        me.id,
      )
      .map((x) => ({ ...x, who: x.who === me.id ? 'You' : nameOf(x.who) })),
  };
};
/** Everybody on one page, and invitations that nobody opened yet. */
const people = (p: PageRow, me: User) => ({
  id: p.id,
  role: roleOn(p, me)!,
  held: held(userOf(p.user)),
  people: [
    ...(held(userOf(p.user))
      ? []
      : [{ id: p.user, name: nameOf(p.user), role: 'owner' as Role, me: p.user === me.id }]),
    ...s
      .all<Care>('SELECT * FROM care WHERE page=? ORDER BY at', p.id)
      .map((x) => ({ id: x.user, name: nameOf(x.user), role: x.role, me: x.user === me.id })),
  ],
  keys: s
    .all<{ code: string; role: string; until: number; pages: string }>(
      "SELECT code,role,until,pages FROM keys WHERE pages LIKE '%'||?||'%' AND until>? ORDER BY until",
      ...[p.id, Date.now()],
    )
    .map((x) => ({ ...x, url: `${at()}/join/${x.code}`, pages: (JSON.parse(x.pages) as string[]).length })),
  report: moreOf(p.id)?.code ? `${at()}/report/${moreOf(p.id)!.code}` : '',
  mail: moreOf(p.id)?.mail || '',
  foot: (JSON.parse(p.draft) as Kept).foot,
  feed: s
    .all<{ who: string; what: string; at: number }>(
      'SELECT who,what,at FROM trail WHERE page=? ORDER BY at DESC LIMIT 60',
      p.id,
    )
    .map((x) => ({ ...x, who: x.who === me.id ? 'You' : nameOf(x.who) })),
});
const many = (b: { ids?: unknown }): string[] => {
  const l = Array.isArray(b.ids) ? [...new Set(b.ids.filter((x): x is string => typeof x === 'string'))] : [];
  if (!l.length) throw new No(400, 'Choose at least one page.');
  return l.slice(0, MOST);
};
const secret = (): string => randomBytes(16).toString('base64url');
/** The things that make pages of one group look and speak alike. */
const STYLE = [
  ...['look', 'tone', 'font', 'face', 'shade', 'round', 'edge', 'room', 'skin', 'top', 'pace', 'mood'],
] as const;

export const CARE: Record<string, Call> = {
  'GET /api/care'(q, b, u) {
    need(u);
    return list(u);
  },
  'GET /api/care/one'(q, b, u) {
    need(u);
    return people(may(new URL('http://x' + q.url).searchParams.get('id'), u, all).p, u);
  },
  /* a page for somebody else: empty, like one that is there already, or only to try things */
  'POST /api/care/new'(q, b, u) {
    need(u);
    slow('cn' + u.id, 120, 60);
    const name = str(b.name, 40);
    if (!name) throw new No(400, 'What is the page called?', 'name');
    const from = b.from ? may(b.from, u, edit).p : null;
    const p = make(
      u,
      (to) =>
        from
          ? {
              ...along(JSON.parse(from.draft) as Kept, from.user, to.id),
              /* how to reach the one client never goes to the next */
              ...{
                name,
                phone: '',
                email: '',
                links: {},
                call: false,
                wa: false,
                mail: false,
                pin: '',
                hours: '',
              },
              ...(str(b.job, 60) ? { job: str(b.job, 60) } : {}),
            }
          : blank(name, str(b.job, 60) || 'Business'),
      str(b.folder, 40),
      b.demo === true,
    );
    return { ...list(u), made: p.id };
  },
  'POST /api/care/folder'(q, b, u) {
    need(u);
    for (const k of many(b))
      s.run('UPDATE care SET folder=? WHERE page=? AND user=?', str(b.folder, 40), may(k, u, all).p.id, u.id);
    return list(u);
  },
  /* an editor is done and asks for a yes. Taking it back uses the same button. */
  'POST /api/care/ask'(q, b, u) {
    need(u);
    const { p } = may(b.id, u, edit);
    s.run('INSERT OR IGNORE INTO cared(page) VALUES(?)', p.id);
    const on = b.off !== true;
    s.run('UPDATE cared SET ask=?,ask_at=? WHERE page=?', on ? u.id : '', on ? Date.now() : 0, p.id);
    did(p.id, u.id, on ? 'asked for a yes' : 'took the question back');
    return { ok: 1 };
  },
  /* not yet: back to the editor, with a reason */
  'POST /api/care/no'(q, b, u) {
    need(u);
    const { p } = may(b.id, u, yes);
    s.run("UPDATE cared SET ask='',ask_at=0 WHERE page=?", p.id);
    const why = str(b.why, 200);
    did(p.id, u.id, 'said not yet' + (why ? `: “${why}”` : ''));
    return list(u);
  },
  /* a link that lets somebody in. "owner" gives the page away. */
  'POST /api/care/key'(q, b, u) {
    need(u);
    slow('ck' + u.id, 60, 60);
    const role = b.role as Role | 'start';
    if (![...all, 'start'].includes(role)) throw new No(400, 'Choose what they may do.', 'role');
    const l = b.id ? [String(b.id)] : many(b);
    for (const k of l) {
      const { p, role: my } = may(k, u, role === 'owner' ? ['owner'] : run);
      if ((role === 'owner' || role === 'start') && !held(userOf(p.user)))
        throw new No(400, 'This page belongs to somebody already.');
      if ((role === 'owner' || role === 'start') && l.length > 1) throw new No(400, 'One page at a time.');
      if (role === 'admin' && my !== 'owner') throw new No(403, 'Only the owner can add a manager.', 'role');
    }
    const code = secret();
    s.run('INSERT INTO keys VALUES(?,?,?,?,?)', code, JSON.stringify(l), role, u.id, Date.now() + INVITE);
    return { url: `${at()}/join/${code}`, ...(b.id ? people(pageOf(l[0]!)!, u) : {}) };
  },
  'POST /api/care/unkey'(q, b, u) {
    need(u);
    const { p } = may(b.id, u, run);
    s.run("DELETE FROM keys WHERE code=? AND pages LIKE '%'||?||'%'", str(b.code, 40), p.id);
    return people(p, u);
  },
  /* somebody stops looking after it: by themselves, or because the owner says so */
  'POST /api/care/leave'(q, b, u) {
    need(u);
    const who = str(b.user, 40) || u.id;
    const { p, role } = may(b.id, u, who === u.id ? all : run);
    const x = rowOf(p.id, who);
    if (!x) throw new No(404, 'They do not look after this page.');
    if (x.role === 'owner')
      throw new No(400, 'Somebody has to own this page. Give it to somebody, or delete it.');
    if (x.role === 'admin' && who !== u.id && role !== 'owner')
      throw new No(403, 'Only the owner can take a manager away.', 'role');
    s.run('DELETE FROM care WHERE page=? AND user=?', p.id, who);
    did(p.id, u.id, who === u.id ? 'stopped looking after it' : `took ${nameOf(who)} off this page`);
    return who === u.id ? list(u) : people(p, u);
  },
  'POST /api/care/role'(q, b, u) {
    need(u);
    const { p } = may(b.id, u, ['owner']);
    const role = b.role as Role;
    const x = rowOf(p.id, str(b.user, 40));
    if (!x || x.role === 'owner' || !all.includes(role) || role === 'owner')
      throw new No(400, 'That cannot be changed.');
    s.run('UPDATE care SET role=? WHERE page=? AND user=?', role, p.id, x.user);
    did(p.id, u.id, `made ${nameOf(x.user)} ${ROLES[role].toLowerCase()}`);
    return people(p, u);
  },
  /* put away when a campaign is over: offline, and everything about it stays */
  'POST /api/care/shelf'(q, b, u) {
    need(u);
    const away = b.away === true;
    s.tx(() => {
      for (const k of many(b)) {
        const { p } = may(k, u, run);
        if (p.user === u.id) throw new No(400, 'Your own page cannot be put away. Take it offline instead.');
        s.run('INSERT OR IGNORE INTO cared(page) VALUES(?)', p.id);
        const x = moreOf(p.id)!;
        if (away && !x.was) {
          s.run(
            'UPDATE cared SET was=? WHERE page=?',
            JSON.stringify({ live: p.live, card: p.card, at: p.live_at, listed: p.listed }),
            p.id,
          );
          s.run('UPDATE pages SET live=NULL,card=NULL,live_at=NULL,listed=0 WHERE id=?', p.id);
          did(p.id, u.id, 'put the page away');
        } else if (!away && x.was) {
          const w = JSON.parse(x.was);
          s.run(
            'UPDATE pages SET live=?,card=?,live_at=?,listed=? WHERE id=?',
            ...[w.live, w.card, w.at, w.listed || 0, p.id],
          );
          s.run("UPDATE cared SET was='' WHERE page=?", p.id);
          did(p.id, u.id, 'brought the page back');
        }
      }
    });
    return list(u);
  },
  /* a page to try things becomes a real one */
  'POST /api/care/keep'(q, b, u) {
    need(u);
    const { p } = may(b.id, u, ['owner']);
    s.run('UPDATE cared SET until=0 WHERE page=?', p.id);
    did(p.id, u.id, 'kept the page');
    return list(u);
  },
  'POST /api/care/end'(q, b, u) {
    need(u);
    const { p } = may(b.id, u, ['owner']);
    if (p.user === u.id) throw new No(400, 'Delete your own page under Account.');
    if (str(b.name, 40).toLowerCase() !== (JSON.parse(p.draft) as Kept).name.toLowerCase())
      throw new No(400, 'Type the name of the page to delete it.', 'name');
    gone(p.user);
    return list(u);
  },
  /* one style, one text at the foot, or one part for many pages at once */
  'POST /api/care/push'(q, b, u) {
    need(u);
    slow('cp' + u.id, 30, 60);
    const from = may(b.from, u, edit).p;
    const d: Kept = JSON.parse(from.draft);
    const part = b.part ? d.extra.find((x) => x.k === b.part) : undefined;
    if (!b.style && !b.foot && !part) throw new No(400, 'Choose what to copy.');
    let now = 0;
    let wait = 0;
    s.tx(() => {
      for (const k of many(b)) {
        if (k === from.id) continue;
        const { p } = may(k, u, run);
        const to = userOf(p.user)!;
        const was: Kept = JSON.parse(p.draft);
        const fresh = !!p.live && same(was, p.live);
        const next: Kept = { ...was };
        if (b.style)
          Object.assign(next, along(Object.fromEntries(STYLE.map((x) => [x, d[x]])), from.user, p.user));
        if (b.foot) next.foot = d.foot;
        if (part) {
          const copy: Block = along({ k: part.k, l: part.l }, from.user, p.user);
          const i = next.extra.findIndex((x) => x.k === part.k);
          next.extra =
            i < 0 ? [...next.extra, copy] : next.extra.map((x, n) => (n === i ? { ...x, l: copy.l } : x));
        }
        const ok = clean(next, owns(to), sizes(to));
        if (!ok) continue;
        s.run('UPDATE pages SET draft=?,rev=rev+1 WHERE id=?', JSON.stringify(ok), p.id);
        did(
          p.id,
          u.id,
          `copied ${b.style ? 'the style' : b.foot ? 'the words at the foot' : 'a part'} from ${d.name}`,
        );
        /* a page with nothing else waiting goes online right away. The others wait for somebody to look. */
        if (fresh && b.live === true && !moreOf(p.id)?.until) {
          s.run('UPDATE pages SET live=?,live_at=? WHERE id=?', JSON.stringify(pub(ok)), Date.now(), p.id);
          keepLive(p.id, JSON.stringify(ok));
          now++;
        } else wait++;
        sweep(to);
      }
    });
    return { ...list(u), now, wait };
  },
  /* the words every page of a group carries at its foot */
  'POST /api/care/foot'(q, b, u) {
    need(u);
    const { p } = may(b.id, u, run);
    const d: Kept = JSON.parse(p.draft);
    d.foot = R.footOf({ t: b.t, u: b.u });
    s.run('UPDATE pages SET draft=?,rev=rev+1 WHERE id=?', JSON.stringify(d), p.id);
    did(p.id, u.id, 'changed the words at the foot');
    return { ok: 1, foot: d.foot || null };
  },
  'POST /api/care/report'(q, b, u) {
    need(u);
    const { p } = may(b.id, u, run);
    s.run('INSERT OR IGNORE INTO cared(page) VALUES(?)', p.id);
    if (b.off === true) s.run("UPDATE cared SET code='',mail='' WHERE page=?", p.id);
    else {
      const mail = str(b.mail, 120);
      if (mail && !R.mailOk(mail)) throw new No(400, 'That email does not look right.', 'mail');
      if (!moreOf(p.id)!.code) s.run('UPDATE cared SET code=? WHERE page=?', secret(), p.id);
      /* the month that is running now goes out first, when it is over */
      if (b.mail !== undefined)
        s.run('UPDATE cared SET mail=?,sent=? WHERE page=?', mail, day(Date.now()).slice(0, 7), p.id);
    }
    return people(p, u);
  },
};

/** Everything of these pages can be downloaded in one go. */
export const managed = (me: User): { u: User; p: PageRow }[] => {
  const own = mine(me);
  return [
    ...(own ? [{ u: me, p: own }] : []),
    ...s
      .all<PageRow>(
        "SELECT p.* FROM care c JOIN pages p ON p.id=c.page WHERE c.user=? AND c.role IN('owner','admin') ORDER BY c.at LIMIT 60",
        me.id,
      )
      .map((p) => ({ u: userOf(p.user)!, p })),
  ];
};

/* ---- opening an invitation ---- */

type Key = { code: string; pages: string; role: Role | 'start'; by: string; until: number };
export const keyOf = (code: string) => {
  const x = s.get<Key>('SELECT * FROM keys WHERE code=? AND until>?', code, Date.now());
  const l = x ? (JSON.parse(x.pages) as string[]).map(pageOf).filter((p): p is PageRow => !!p) : [];
  return x && l.length
    ? {
        role: x.role,
        by: nameOf(x.by),
        from: x.by,
        l,
        names: l.map((p) => (JSON.parse(p.draft) as Kept).name),
      }
    : null;
};
/** The page becomes theirs. Their way of signing in moves to the account that holds it, so nothing else has to move. */
const give = (p: PageRow, me: User, code: string): void => {
  const to = userOf(p.user)!;
  if (!held(to)) throw new No(409, 'This page belongs to somebody already.');
  if (mine(me))
    throw new No(
      409,
      'This account has a page already. Sign out, make an account with another email, and open the link again.',
      'has',
    );
  s.tx(() => {
    for (const t of ['sessions', 'identities', 'passkeys', 'steps', 'bits', 'votes', 'wishes'])
      s.run(`UPDATE ${t} SET user=? WHERE user=?`, to.id, me.id);
    s.run('UPDATE OR IGNORE follows SET who=? WHERE who=?', to.id, me.id);
    s.run('UPDATE OR IGNORE care SET user=? WHERE user=?', to.id, me.id);
    s.run('UPDATE keys SET by=? WHERE by=?', to.id, me.id);
    s.run('UPDATE trail SET who=? WHERE who=?', to.id, me.id);
    const { email, pass } = userOf(me.id)!;
    s.run('DELETE FROM users WHERE id=?', me.id);
    s.run('UPDATE users SET email=?,pass=?,seen=? WHERE id=?', email, pass, Date.now(), to.id);
    /* whoever made it helps on, until the new owner says otherwise */
    s.run("UPDATE care SET role='admin' WHERE page=? AND role='owner'", p.id);
    s.run('DELETE FROM care WHERE page=? AND user=?', p.id, to.id);
    s.run('DELETE FROM keys WHERE code=?', code);
    did(p.id, to.id, 'owns this page now');
  });
};
/** Somebody says yes to an invitation. Where to go next. */
export const enter = (code: string, me: User): string => {
  const k = keyOf(code);
  if (!k || k.role === 'start') throw new No(404, 'This link is used or too old. Ask for a new one.');
  if (k.role === 'owner') {
    give(k.l[0]!, me, code);
    return '/';
  }
  s.tx(() => {
    for (const p of k.l) {
      if (p.user === me.id) continue;
      const had = rowOf(p.id, me.id);
      /* a link never takes rights away from somebody who has more */
      if (had && all.indexOf(had.role) <= all.indexOf(k.role as Role)) continue;
      s.run(
        'INSERT INTO care VALUES(?,?,?,?,0,?) ON CONFLICT(page,user) DO UPDATE SET role=excluded.role',
        ...[p.id, me.id, k.role, '', Date.now()],
      );
      did(p.id, me.id, `joined as ${ROLES[k.role as Role].toLowerCase()}`);
    }
    s.run('DELETE FROM keys WHERE code=?', code);
  });
  return '/?in=pages';
};
type Got = Partial<Record<'name' | 'line' | 'job' | 'town' | 'hours' | 'mail' | 'tel' | 'photo', string>> & {
  nets?: Record<string, string>;
  more?: { t: string; u: string }[];
  own?: { t: string; p?: string }[];
  pics?: string[];
};
/** A client filled in the short form. What was found on their website and what they typed becomes the first draft. */
export const begin = (
  code: string,
  f: Record<'name' | 'job' | 'town' | 'mail' | 'tel' | 'words', string>,
  got: Got,
): void => {
  const k = keyOf(code);
  if (!k || k.role !== 'start') throw new No(404, 'This link is used or too old. Ask for a new one.');
  const p = k.l[0]!;
  const u = userOf(p.user)!;
  const d: Kept = JSON.parse(p.draft);
  const put = (x?: string): string => {
    const m = /^data:image\/jpeg;base64,([\w+/=]+)$/.exec(x || '');
    if (!m) return '';
    const n = id();
    s.run('INSERT INTO photos VALUES(?,?,?,?)', n, u.id, Buffer.from(m[1]!, 'base64'), Date.now());
    return `/p/${n}.jpg`;
  };
  const own = (got.own || []).slice(0, 8);
  const next = clean(
    {
      ...d,
      name: f.name || got.name || d.name,
      job: f.job || got.job || d.job,
      town: f.town || got.town || d.town,
      line: got.line || d.line,
      hours: got.hours || d.hours,
      email: f.mail || got.mail || '',
      phone: f.tel || got.tel || '',
      links: { ...d.links, ...got.nets },
      more: got.more?.length ? got.more.slice(0, 12) : d.more,
      photo: put(got.photo) || d.photo,
      work: got.pics?.length ? got.pics.map(put).filter(Boolean) : d.work,
      own: own.length ? own.map((x) => x.t) : d.own,
      services: own.length ? own.map((x) => x.t) : d.services,
      info: own.length ? Object.fromEntries(own.filter((x) => x.p).map((x) => [x.t, { p: x.p }])) : d.info,
    },
    owns(u),
    sizes(u),
  );
  if (!next) throw new No(400, 'That could not be read.');
  s.tx(() => {
    s.run('UPDATE pages SET draft=?,rev=rev+1 WHERE id=?', JSON.stringify(next), p.id);
    s.run('DELETE FROM keys WHERE code=?', code);
    did(p.id, u.id, 'filled in the first form' + (f.words ? `: “${f.words}”` : ''));
  });
};

/* ---- a month for the client ---- */

/** What a client reads about. Talk between the people who help stays between them. */
const TOLD = [
  'changed the page',
  'put the page online',
  'answered a message',
  'sent news',
  'asked for a review',
  'changed the address',
];

export const monthOf = (m: string, now = Date.now()): { m: string; from: number; to: number } => {
  const k = /^20\d\d-(0[1-9]|1[0-2])$/.test(m) ? m : day(now).slice(0, 7);
  const [y, n] = k.split('-').map(Number) as [number, number];
  return { m: k, from: Date.UTC(y, n - 1, 1), to: Date.UTC(y, n, 1) };
};
export const report = (code: string, m: string) => {
  const x = /^[\w-]{22}$/.test(code) ? s.get<More>('SELECT * FROM cared WHERE code=?', code) : undefined;
  const p = x && pageOf(x.page);
  if (!x || !p) return null;
  const { m: month, from, to } = monthOf(m);
  const before = monthOf(day(from - 864e5).slice(0, 7));
  const span = (r: { from: number; to: number }) => {
    const [a, b] = [day(r.from), day(r.to)];
    const sum = (k: string, more = '') =>
      s.count(
        `SELECT coalesce(sum(n),0) n FROM hits WHERE page=? AND kind=? AND day>=? AND day<?${more}`,
        ...[p.id, k, a, b],
      );
    const two = (f: (since: number) => number) => Math.max(0, f(r.from) - (r.to < Date.now() ? f(r.to) : 0));
    return {
      views: sum('view'),
      taps: sum('tap'),
      calls: sum('tap', " AND label IN('Call','WhatsApp','Email')"),
      bots: sum('from', " AND label='AI assistants'"),
      msgs: s.count('SELECT count(*) n FROM messages WHERE page=? AND at>=? AND at<?', p.id, r.from, r.to),
      books: two((t) => cal?.count(p.user, t) || 0),
      won:
        s.count(
          'SELECT coalesce(sum(won),0) n FROM messages WHERE page=? AND won>0 AND at>=? AND at<?',
          ...[p.id, r.from, r.to],
        ) + two((t) => cal?.paid(p.user, t).sum || 0),
    };
  };
  const top = (k: string) =>
    s.all<{ label: string; n: number }>(
      'SELECT label,sum(n) n FROM hits WHERE page=? AND kind=? AND day>=? AND day<? GROUP BY label ORDER BY n DESC LIMIT 5',
      ...[p.id, k, day(from), day(to)],
    );
  const d: Kept = JSON.parse(p.draft);
  return {
    page: p.id,
    name: d.name,
    photo: d.photo,
    cc: d.cc,
    url: p.live && p.slug ? `${at()}/${p.slug}` : '',
    /* whoever looks after it, by the name on their own page */
    by: s
      .all<Care>("SELECT * FROM care WHERE page=? AND role IN('owner','admin') ORDER BY at LIMIT 1", p.id)
      .map((c) => mine(userOf(c.user)!))
      .map((o) => (o ? (JSON.parse(o.draft) as Kept).name : ''))
      .filter(Boolean)[0],
    month,
    now: span({ from, to }),
    was: span(before),
    top: top('tap'),
    from: top('from'),
    did: s.all<{ what: string; n: number }>(
      `SELECT what,count(*) n FROM trail WHERE page=? AND at>=? AND at<? AND what IN(${TOLD.map(() => '?').join()}) GROUP BY what ORDER BY n DESC`,
      ...[p.id, from, to, ...TOLD],
    ),
    others: { before: before.m, after: to < Date.now() ? day(to).slice(0, 7) : '' },
  };
};
/** Reports that go out now: the month that ended, once, from the third hour of the first day. */
export const due = (
  can: (page: string) => boolean,
  now = Date.now(),
): { page: string; mail: string; code: string; month: string }[] => {
  const last = day(new Date(now - 3 * 36e5).setUTCDate(0)).slice(0, 7);
  return (
    s
      .all<More>("SELECT * FROM cared WHERE mail<>'' AND code<>'' AND was='' AND sent<=? LIMIT 100", last)
      /* without a mailbox it waits; the link works all the same */
      .filter((x) => can(x.page))
      .map((x) => {
        s.run('UPDATE cared SET sent=? WHERE page=?', day(now - 3 * 36e5).slice(0, 7), x.page);
        return { page: x.page, mail: x.mail, code: x.code, month: last };
      })
  );
};
