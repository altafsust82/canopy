/* Pages, @names, visits and bookings, as they are kept. */
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import path from 'node:path';
import type * as agent from './agent.ts';
import { id, sessions } from './auth.ts';
import { findCalendar, type Ice } from './calendar.ts';
import { over } from '../src/rules.ts';
import type { Block } from '../src/types.ts';
import { pub, type Kept, type Public } from './clean.ts';
import { providers } from './oidc.ts';
import * as R from './render.ts';
import { open, type LiveRow, type PageRow, type User } from './store.ts';
import { guard } from './unsafe.ts';
import { LIM, base, env, log, secure, store } from './settings.ts';
import { No, at } from './web.ts';

export const s = open(store);

export const ses = sessions(s, secure);

export const oidc = providers(env, base);

/* video calls between two homes need a helper address: "stun:host:port" or "turn:host:port|name|password", with spaces between */
const ices = (v?: string): Ice[] =>
  (v || '')
    .split(/\s+/)
    .filter((x) => /^(stun|turns?):/.test(x))
    .map((x) => {
      const [urls = '', username, credential] = x.split('|');
      return username ? { urls, username, credential } : { urls };
    });

/* links on the list of harmful addresses are never shown to anybody */
export const safe = guard(store, env, log);

type Links = Pick<Public, 'links' | 'more' | 'extra' | 'pin'>;

export const bads = (l: Links) => R.out(l).filter((x) => safe.bad(x[1]));

/** A page as everybody may see it: no harmful links, nothing past its last day, and nothing from inside a locked part. */
export const kind = <T extends Links>(l: T): T => {
  const { pin: _, ...o } = l;
  const links = { ...l.links };
  if (links.web && safe.bad(links.web)) {
    delete links.web;
  }
  return {
    ...o,
    links,
    more: (l.more || []).filter((m) => !over(m.until) && !safe.bad(m.u)),
    ...(l.extra ? { extra: l.extra.map((b) => (b.lock ? { k: b.k, l: [], lock: true } : fit(b))) } : {}),
  } as unknown as T;
};
/** A part without links to harmful websites. */
export const fit = (b: Block): Block => ({
  ...b,
  l: b.l
    .filter((x) => b.k !== 'video' || !safe.bad(x.u!))
    .map((x) => (x.u && safe.bad(x.u) ? { ...x, u: '' } : x)),
});

/* files behind a code or a name get an address that works for one hour */
const KEY = randomBytes(32);
const seal = (v: string) => createHmac('sha256', KEY).update(v).digest('base64url');
export const lend = (f: string): string => {
  const t = (Date.now() + 36e5).toString(36);
  return `${f}?k=${t}.${seal(f + t)}`;
};
export const lent = (f: string, k: string): boolean => {
  const [t = '', x = ''] = k.split('.');
  const a = Buffer.from(x);
  const b = Buffer.from(seal(f + t));
  return parseInt(t, 36) > Date.now() && a.length === b.length && timingSafeEqual(a, b);
};
/** The files of a page: every one of them, or only those that anybody may open. */
export const papers = (d: { extra?: Block[] } | null | undefined | '', free = false): string[] =>
  ((d || {}).extra || [])
    .filter((b) => b.k === 'file' && !(free && b.lock))
    .flatMap((b) => b.l.filter((x) => !(free && x.b)).map((x) => x.f!));

/* Canopy Calendar is its own product in the folder beside this one. Without that folder Canopy runs as before, without booking. */
const other = await findCalendar();

export const cal =
  other?.calendar({
    db: s.db,
    limit: LIM,
    ice: ices(env.CANOPY_ICE),
    key: other.keyIn(path.join(store, 'calendar.key')),
    site: base,
    app: other.appFrom(env.CANOPY_MAIL, env.CANOPY_MAIL_FROM, env.CANOPY_TEXT),
    ...(env.CANOPY_INVOICES ? { invoices: env.CANOPY_INVOICES } : {}),
    find: (name, owner) => {
      const p = owner
        ? s.get<PageRow>('SELECT * FROM pages WHERE user=?', owner)
        : s.get<PageRow>(
            'SELECT p.* FROM slugs a JOIN pages p ON p.id=a.page WHERE a.slug=?',
            String(name).toLowerCase(),
          );
      if (!p || (!p.live && !owner)) {
        return null;
      }
      const l: Public = JSON.parse(p.live || p.draft);
      return {
        owner: p.user,
        slug: p.slug || '',
        name: l.name || 'Canopy',
        about: R.at(l),
        photo: p.live ? l.photo : '',
        colour: R.colour(l),
        glow: R.glow(l),
        home: '/',
        like: p.live ? '/?like=' + p.slug : '',
        back: p.live ? '/' + p.slug : '',
        book: p.slug ? `/${p.slug}/book` : '',
      };
    },
  }) || null;

export const calV = other && (() => ({ css: other.ver('calendar.css'), js: other.ver('desk.js') }));

if (!cal) {
  log('Canopy Calendar is not here, so booking is off.');
}

export const booking = (user: string, slug: string) => {
  const c = cal?.about(user);
  return {
    next: c?.on ? cal!.soon(user) : '',
    ...(c?.on ? { book: `/${slug}/book`, bookTypes: c.types } : {}),
    open: c?.open || null,
  };
};

export const day = (t: number) => new Date(t).toISOString().slice(0, 10);

export const hit = (page: string, kind: 'view' | 'from' | 'tap', label = '') =>
  s.run(
    'INSERT INTO hits VALUES(?,?,?,?,1) ON CONFLICT(page,day,kind,label) DO UPDATE SET n=n+1',
    page,
    day(Date.now()),
    kind,
    label,
  );

/* what an assistant may know about a page: only what every visitor can already see */
export const forAgent = (x: LiveRow): agent.Known => {
  const l = kind<Public>(JSON.parse(x.live));
  const v = cal?.visits(x.user);
  const url = `${at()}/${x.slug}`;
  const k = booking(x.user, x.slug);
  return {
    url,
    json: R.json(l, { base: at(), url, at: x.live_at, un: x.slug, sure: sureOf(x.user, l), ...k }),
    book: v ? url + '/book' : '',
    types: (v?.types || []).map((t) => ({
      ...{ id: t.id, name: t.name, mins: t.mins, about: t.about },
      price: t.price ? t.price + ' ' + v!.money : '',
    })),
    tz: v?.tz || '',
    times: v?.times,
  };
};

/* what assistants did on a page: which tool, which assistant and whether it worked. Never what somebody asked or wrote. */
const FAMILY: [RegExp, string][] = [
  [/claude|anthropic/i, 'Claude'],
  [/openai|chatgpt|gptbot/i, 'ChatGPT'],
  [/gemini|google/i, 'Gemini'],
  [/perplexity/i, 'Perplexity'],
  [/copilot|bing/i, 'Copilot'],
  [/mistral/i, 'Mistral'],
  [/cursor|vscode|visual studio/i, 'A coding assistant'],
];
export const called = (page: string, agent: string, tool: string, ok: boolean) => {
  s.run(
    'INSERT INTO calls(page,at,who,tool,ok) VALUES(?,?,?,?,?)',
    page,
    Date.now(),
    FAMILY.find((x) => x[0].test(agent))?.[1] || 'An assistant',
    tool.slice(0, 40),
    ok ? 1 : 0,
  );
  s.run(
    'DELETE FROM calls WHERE page=? AND (at<? OR id<=(SELECT id FROM calls WHERE page=? ORDER BY id DESC LIMIT 1 OFFSET 1000))',
    page,
    Date.now() - 90 * 864e5,
    page,
  );
};

/* a website is "verified" only while the page still shows the very address that was proved */
export const siteOf = (v: string) => {
  try {
    const u = new URL(/^https?:/i.test(v) ? v : 'https://' + v);
    return u.hostname.replace(/^www\./, '') + u.pathname.replace(/\/+$/, '');
  } catch {
    return '';
  }
};

/* true: the code was on the website. 'mail': they signed in with a business email there, at most a year ago. The code is the stronger one: ask for it before anybody can sell. */
export const sureOf = (user: string, l?: Pick<Public, 'links'> | null): boolean | 'mail' => {
  const w = l?.links?.web && siteOf(l.links.web);
  return (
    !!w &&
    (!!s.get('SELECT 1 FROM proofs WHERE user=? AND site=?', user, w) ||
      (!!s.get(
        'SELECT 1 FROM proofs WHERE user=? AND site=? AND at>?',
        user,
        '@' + w,
        Date.now() - 365 * 864e5,
      ) &&
        'mail'))
  );
};

export const firmOf = (user: string, d: string) =>
  d && s.run('INSERT OR REPLACE INTO proofs VALUES(?,?,?)', user, '@' + d, Date.now());

export const codeFor = (user: string, site: string) =>
  'canopy-' +
  createHash('sha256')
    .update('proof ' + user + ' ' + site)
    .digest('hex')
    .slice(0, 14);

const ways = () => (at() === base ? oidc.list : []);

/* pages and addresses */
const TAKEN = new Set(
  'buffer switch api auth p cal calendar book booking bookings desk directory build fonts profiles data figma tools server storage screens admin login signin signup account settings help support about terms privacy legal blog news press jobs careers status security contact pricing canopy canopy-folio www mail app dashboard search explore home index new edit publish draft me user users team billing pay payments shop store report abuse robots sitemap llms favicon well-known static assets public null undefined'.split(
    ' ',
  ),
);

const SLUG = /^[a-z0-9](?:[a-z0-9]|[-_](?=[a-z0-9])){2,39}$/;

export const mine = (u: User) => s.get<PageRow>('SELECT * FROM pages WHERE user=?', u.id);

export const owns = (u: User) => (k: string) =>
  !!s.get('SELECT 1 FROM photos WHERE id=? AND user=?', k, u.id);

/** How large a file of theirs is; 0 when it is not theirs. */
export const sizes = (u: User) => (f: string) =>
  s.get<{ size: number }>('SELECT size FROM files WHERE id=? AND user=?', f.slice(3, 35), u.id)?.size || 0;

export const same = (d: Kept, live: string) => JSON.stringify(pub(d)) === live;

export const fans = (k: string) => s.count('SELECT count(*) n FROM follows WHERE page=? AND blocked=0', k);

export const pics = (
  d: { photo?: string; work?: string[]; marked?: Record<string, string> } | null | undefined | '',
  card?: string | null,
): string[] =>
  [(d || {}).photo, ...((d || {}).work || []), ...Object.values((d || {}).marked || {}), card].filter(
    (x): x is string => !!x,
  );

export const bySlug = (k: unknown) =>
  typeof k === 'string'
    ? s.get<PageRow>('SELECT p.* FROM slugs a JOIN pages p ON p.id=a.page WHERE a.slug=?', k.toLowerCase())
    : undefined;

export const state = (u?: User | null) => {
  if (!u) {
    return { user: null, page: null, with: ways(), base: at() };
  }
  const p = mine(u);
  const d: Kept | undefined = p && JSON.parse(p.draft);
  return {
    user: {
      id: u.id,
      email: u.email || '',
      password: !!u.pass,
      seats: ses.count(u.id),
      pro: !!s.get('SELECT 1 FROM perks WHERE user=?', u.id),
      linked: s.all('SELECT provider FROM identities WHERE user=?', u.id).map((x) => x.provider as string),
    },
    page:
      p && d
        ? {
            draft: d,
            rev: p.rev,
            slug: p.slug,
            url: p.slug ? `${at()}/${p.slug}` : '',
            live: !!p.live,
            changed: !!p.live && !same(d, p.live),
            msgs: s.count('SELECT count(*) n FROM messages WHERE page=?', p.id),
            unread: s.count('SELECT count(*) n FROM messages WHERE page=? AND read=0', p.id),
            fans: fans(p.id),
            cal: cal ? { ...cal.about(u.id), soon: cal.soon(u.id) } : null,
            sure: sureOf(u.id, d),
            week: Array.from({ length: 7 }, (_, i) =>
              s.count(
                "SELECT coalesce(sum(n),0) n FROM hits WHERE page=? AND day=? AND kind='view'",
                p.id,
                day(Date.now() - (6 - i) * 864e5),
              ),
            ),
            late: s.count(
              'SELECT count(*) n FROM messages WHERE page=? AND done=0 AND ((later=0 AND sent=0 AND at<?) OR (later>0 AND later<?))',
              p.id,
              Date.now() - 2 * 864e5,
              Date.now(),
            ),
            poke: s.count(
              'SELECT count(*) n FROM messages WHERE page=? AND done=0 AND later=0 AND sent>0 AND sent<? AND nudged<2',
              p.id,
              Date.now() - 2 * 864e5,
            ),
            bad: bads(d).map((x) => x[0]),
            won: s.count("SELECT count(*) n FROM messages WHERE page=? AND (won>0 OR stage='won')", p.id),
            /* which networks and places people came from is in the numbers; this is only whether assistants came at all */
            bots: s.count('SELECT count(*) n FROM calls WHERE page=? AND at>?', p.id, Date.now() - 7 * 864e5),
          }
        : null,
    follows: s.count('SELECT count(*) n FROM follows WHERE who=?', u.id),
    with: ways(),
    base: at(),
  };
};

export const sweep = (u: User) => {
  const p = mine(u);
  const use = new Set(
    p
      ? [...pics(JSON.parse(p.draft), p.card), ...pics(p.live && JSON.parse(p.live))].map((x) =>
          x.slice(3, 35),
        )
      : [],
  );
  for (const f of s.all('SELECT id FROM photos WHERE user=? AND created<?', u.id, Date.now() - 36e5)) {
    if (!use.has(f.id)) {
      s.run('DELETE FROM photos WHERE id=?', f.id);
    }
  }
  const keep = new Set(
    p
      ? [...papers(JSON.parse(p.draft)), ...papers(p.live && JSON.parse(p.live))].map((x) => x.slice(3, 35))
      : [],
  );
  for (const f of s.all('SELECT id FROM files WHERE user=? AND created<?', u.id, Date.now() - 36e5)) {
    if (!keep.has(f.id)) {
      s.run('DELETE FROM files WHERE id=?', f.id);
    }
  }
};

const word = (n: string) =>
  n
    .normalize('NFKD')
    .replace(/[\u0300-\u036f’']/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 34)
    .replace(/^-|-$/g, '');

const free = (slug: string, page: string) => {
  const x = s.get('SELECT page FROM slugs WHERE slug=?', slug);
  return SLUG.test(slug) && !TAKEN.has(slug) && (!x || x.page === page);
};

export const choose = (name: string, page: string) => {
  const w = word(name);
  const b = w.length > 2 ? w : w ? w + '-page' : 'page-' + id(3);
  for (let i = 1; i < 200; i++) {
    const x = i > 1 ? b + '-' + i : b;
    if (free(x, page)) {
      return x;
    }
  }
  return b + '-' + id(3);
};

export const setSlug = (p: PageRow, slug: string) => {
  s.run('INSERT INTO slugs VALUES(?,?) ON CONFLICT(slug) DO UPDATE SET page=excluded.page', slug, p.id);
  s.run('UPDATE pages SET slug=? WHERE id=?', slug, p.id);
};

/* may this page take this @name? */
export const may = (p: PageRow, x: string) => {
  if (!SLUG.test(x)) {
    throw new No(400, 'Use 3 to 40 letters, numbers, dashes or underscores.', 'slug');
  }
  if (!free(x, p.id)) {
    throw new No(409, `@${x} is taken. Try another.`, 'slug');
  }
  if (
    !s.get('SELECT 1 FROM slugs WHERE slug=?', x) &&
    s.count('SELECT count(*) n FROM slugs WHERE page=?', p.id) >= 6
  ) {
    throw new No(429, 'You have changed this name as often as Canopy allows.', 'slug');
  }
};

export const find = (w: string, n: number) => {
  const t = w.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 6);
  return s.all<LiveRow>(
    `SELECT slug,live,live_at FROM pages WHERE listed=1 AND live IS NOT NULL ${t.map(() => "AND find LIKE ? ESCAPE '!'").join(' ')} ORDER BY live_at DESC LIMIT 25 OFFSET ?`,
    ...t.map((x) => '%' + x.replace(/[!%_]/g, '!$&') + '%'),
    n * 24,
  );
};
