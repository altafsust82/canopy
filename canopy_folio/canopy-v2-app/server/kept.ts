/* Pages, @names, visits and bookings, as they are kept. */
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import path from 'node:path';
import * as agent from './agent.ts';
import { id, sessions } from './auth.ts';
import { findCalendar, type Ice } from './calendar.ts';
import { over } from '../src/rules.ts';
import type { Block, Note, Post, Said } from '../src/types.ts';
import { shutOn } from '../src/reads.ts';
import { free as proFree } from './programs.ts';
import { seenBy } from './seen.ts';
import { feeds } from './feeds.ts';
import { pub, type Kept, type Public } from './clean.ts';
import { providers } from './oidc.ts';
import { tied } from './ties.ts';
import { weekly } from './weekly.ts';
import { wallet } from './wallet.ts';
import * as R from './render.ts';
import { camefrom } from './sites.ts';
import { open, type LiveRow, type PageRow, type User } from './store.ts';
import { guard } from './unsafe.ts';
import { LIM, base, env, log, secure, store } from './settings.ts';
import { No, at } from './web.ts';
import { bossy } from '../src/leads.ts';
import { PHOTOS } from '../src/rules.ts';
import { clubs, going, pals } from './groups.ts';
import { sign, signed } from './locker.ts';
import { AWAY, brandOf } from './names.ts';
import { talked } from './rooms.ts';
import { quick } from './person.ts';
import { readNow } from './bits.ts';
import { lettering } from './lettering.ts';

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

/** Accounts people connected: Instagram, TikTok, YouTube, Spotify, ORCID and Google Business. */
export const ties = tied(s, env, base, log);
export const cards = wallet(env, store, log);

export const posts = feeds(s, (u) => safe.bad(u), log, ties.posts);

/** Numbers from open lists, looked up again once a week. */
export const counts = weekly(s, log);

/** What visitors and customers added to a page, and the newest posts: only what its owner let in. */
export const alive = (
  page: string,
  l: Pick<Public, 'extra'> & Partial<Pick<Public, 'links' | 'more'>>,
  all = false,
) => {
  const user = s.get<{ user: string }>('SELECT user FROM pages WHERE id=?', page)?.user || '';
  /* Instagram and TikTok show their posts elsewhere only when their owner connected them */
  const open = (u: string) => !shutOn(u) || ties.mine(user, u);
  const tie = ties.onPage(user, [
    ...(l.links ? R.accounts({ links: l.links, more: l.more || [] }).map((x) => x.url) : []),
    ...(l.extra || []).filter((b) => b.k === 'feed').flatMap((b) => b.l.map((x) => x.u!)),
  ]);
  const has = (k: Block['k']) => l.extra?.find((b) => b.k === k && (all || !b.lock));
  const feed = has('feed');
  const club = has('club');
  const pal = has('pals');
  const gig = has('gig');
  const issue = has('news')?.l[0]?.u;
  const letter = issue ? posts.posts(issue)[0] : undefined;
  const fast = (l as { fast?: boolean }).fast && !all ? quick(page) : '';
  return {
    ...(tie.length ? { tied: tie } : {}),
    ...((c) => (c.length ? { counts: c } : {}))(counts.of(l)),
    ...(fast ? { quick: fast } : {}),
    ...(feed
      ? {
          posts: Object.fromEntries(
            feed.l
              .filter((x) => open(x.u!))
              .map((x): [string, Post[]] => [x.u!, posts.posts(x.u!).map(({ b: _, ...y }) => y)]),
          ),
        }
      : {}),
    /* only for the owner: lists that did not answer three times or more, and when they last did */
    ...(feed && all
      ? {
          stuck: feed.l
            .filter((x) => open(x.u!))
            .map((x) => ({ u: x.u!, ...posts.state(x.u!) }))
            .filter((x) => x.fails > 2)
            .map((x) => ({ u: x.u, good: x.good })),
        }
      : {}),
    ...(has('wall') ? { notes: notesOf(page) } : {}),
    ...(club ? { clubs: clubs(club.l) } : {}),
    ...(pal ? { pals: pals(s, pal.l) } : {}),
    ...(gig ? { going: going(s, page, gig.l) } : {}),
    ...(letter?.b ? { issue: letter } : {}),
    ...signs(page),
    said: saidOf(page),
  };
};
/** Applause as numbers, and where somebody is live until the time they chose is over. */
const signs = (
  page: string,
): { claps?: Record<string, Record<string, number>>; air?: { u: string; t: string; until: number } } => {
  const claps: Record<string, Record<string, number>> = {};
  for (const x of s.all<{ what: string; kind: string; n: number }>(
    'SELECT what,kind,n FROM claps WHERE page=? AND n>0',
    page,
  )) {
    (claps[x.what] ??= {})[x.kind] = x.n;
  }
  const a = s.get<{ url: string; name: string; until: number }>(
    'SELECT url,name,until FROM air WHERE page=? AND until>?',
    page,
    Date.now(),
  );
  return {
    ...(Object.keys(claps).length ? { claps } : {}),
    ...(a && !safe.bad(a.url) ? { air: { u: a.url, t: a.name, until: a.until } } : {}),
  };
};
export const notesOf = (page: string): Note[] =>
  s
    .all<{ id: string; name: string; body: string; answer: string; at: number }>(
      'SELECT id,name,body,answer,at FROM notes WHERE page=? AND shown=1 ORDER BY at DESC LIMIT 60',
      page,
    )
    .map((x) => ({ id: x.id, n: x.name, t: x.body, a: x.answer, at: x.at }));
const saidOf = (page: string): Said[] =>
  s
    .all<{ name: string; body: string; stars: number; at: number; b: number }>(
      "SELECT name,body,stars,at,visit<>'' b FROM reviews WHERE page=? AND shown=1 ORDER BY at DESC LIMIT 12",
      page,
    )
    .map((x) => ({ n: x.name, t: x.body, r: x.stars, at: x.at, ...(x.b ? { b: 1 as const } : {}) }));

type Links = Pick<Public, 'links' | 'more' | 'extra' | 'pin' | 'bye'> & Partial<Pick<Public, 'story'>>;

export const bads = (l: Links) => R.out(l).filter((x) => safe.bad(x[1]));

/** A page as everybody may see it: no harmful links, nothing past its last day, and nothing from inside a locked part. */
export const kind = <T extends Links>(all: T, who: Parameters<typeof seenBy>[1] = {}): T => {
  const l = seenBy(all, who);
  const { pin: _, ...o } = l;
  const links = { ...l.links };
  if (links.web && safe.bad(links.web)) {
    delete links.web;
  }
  return {
    ...o,
    links,
    more: (l.more || []).filter((m) => !over(m.until) && !safe.bad(m.u)),
    ...(l.bye?.u && safe.bad(l.bye.u) ? { bye: { d: l.bye.d } } : {}),
    ...(l.extra ? { extra: l.extra.map((b) => (b.lock ? { k: b.k, l: [], lock: true } : fit(b))) } : {}),
  } as unknown as T;
};
/** A part without links to harmful websites. */
export const fit = (b: Block): Block => ({
  ...b,
  l: b.l
    .filter((x) => !['video', 'feed', 'tip', 'club', 'demo'].includes(b.k) || !x.u || !safe.bad(x.u))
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
export const papers = (d: { extra?: Block[] } | null | undefined | '', free = false): string[] => [
  ...((d || {}).extra || [])
    .filter((b) => (b.k === 'file' || b.k === 'solid') && !(free && b.lock))
    .flatMap((b) => b.l.filter((x) => !(free && x.b)).map((x) => x.f!)),
  /* a font of the owner's own is a file of the page too */
  ...(((d || {}) as { face?: string }).face ? [((d || {}) as { face?: string }).face!.split(' ')[0]!] : []),
];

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
    /* a booking that an assistant prepared: only a link that Canopy signed counts */
    helper: (owner, link) => {
      const p = s.get<{ id: string }>('SELECT id FROM pages WHERE user=?', owner);
      return (p && prepared(p.id, link)?.by) || '';
    },
    named: camefrom,
    used: (owner, what) => {
      const p = s.get<{ id: string }>('SELECT id FROM pages WHERE user=?', owner);
      if (p) used(p.id, what);
    },
    /* a new message, read at the moment it is sent on: what was deleted meanwhile stays here */
    outside: (owner, event, ref) => {
      const m = s.get<Record<string, string | number>>(
        'SELECT m.* FROM messages m JOIN pages p ON p.id=m.page WHERE m.id=? AND p.user=?',
        ref,
        owner,
      );
      return m
        ? {
            line: `New message from ${m.name}${m.about ? ` about ${m.about}` : ''}: ${String(m.body).slice(0, 300)} ${m.reply}`,
            data: {
              message: {
                ...{ id: m.id, name: m.name, contact: m.reply, text: m.body, about: m.about, when: m.soon },
                ...{ day: m.day, from: m.via, campaign: m.camp },
              },
            },
          }
        : null;
    },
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
        type: lettering(l),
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

/** Is there anything on this day in the owner's calendar? Days are counted where the owner is. */
export const busy = (user: string): ((day: string) => boolean) | null => {
  const timeZone = cal?.zone(user);
  if (!timeZone) return null;
  const f = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const l = cal!
    .list(user)
    .filter((b) => b.status !== 'off' && b.end > Date.now())
    .map((b): [string, string] => [f.format(b.start), f.format(b.end - 1)]);
  return (d) => l.some(([a, b]) => a <= d && d <= b);
};

export const day = (t: number) => new Date(t).toISOString().slice(0, 10);

export const hit = (
  page: string,
  kind: 'view' | 'from' | 'tap' | 'camp' | 'short' | 'part' | 'act',
  label = '',
) =>
  s.run(
    'INSERT INTO hits VALUES(?,?,?,?,1) ON CONFLICT(page,day,kind,label) DO UPDATE SET n=n+1',
    page,
    day(Date.now()),
    kind,
    label,
  );

/** A link that an assistant prepared. Null when it was changed on the way or is too old. */
export const prepared = (page: string, link: unknown): { by: string; get: URLSearchParams } | null => {
  if (typeof link !== 'string' || link.length > 12000) return null;
  const get = new URLSearchParams(link);
  const sig = get.get('sig') || '';
  get.delete('sig');
  return sig && signed('draft', page + '\n' + get, sig) && parseInt(get.get('till') || '', 36) > Date.now()
    ? { by: get.get('by') || 'An assistant', get }
    : null;
};

/* what an assistant may know about a page: only what every visitor can already see, without what the owner keeps back.
   Kept for a few seconds, because assistants ask several things in a row. Free times are always asked anew. */
const soonAgain = new Map<string, { live: string; till: number; v: agent.Known }>();
export const forAgent = (x: LiveRow): agent.Known => {
  const k = at() + ' ' + x.id;
  const had = soonAgain.get(k);
  if (had && had.live === x.live && had.till > Date.now()) return had.v;
  const v = known(x);
  if (soonAgain.size > 800) soonAgain.clear();
  soonAgain.set(k, { live: x.live, till: Date.now() + 5000, v });
  return v;
};
/** The whole page as data, before the owner's choices. */
const everything = (x: LiveRow, l: Public) =>
  R.json(l, {
    ...{ base: at(), url: `${at()}/${x.slug}`, at: x.live_at, un: x.slug, sure: sureOf(x.user, l) },
    ...booking(x.user, x.slug),
    ...alive(x.id, l),
  });
/** For the owner: exactly what an assistant gets, and which parts can be kept back. */
export const sees = (x: LiveRow) => {
  const l = kind<Public>(JSON.parse(x.live));
  const all = everything(x, l);
  return {
    data: forAgent(x).json,
    parts: Object.entries(agent.PARTS)
      .map(([id, keys]) => {
        const v = keys.map((k) => all[k]).find((y) => y !== undefined);
        const n = Array.isArray(v) ? v.length : v && id === 'contact' ? Object.keys(v).length : v ? 1 : 0;
        return { id, n, on: !l.mute?.includes(id) };
      })
      .filter((y) => y.n),
  };
};
const known = (x: LiveRow): agent.Known => {
  const l = kind<Public>(JSON.parse(x.live));
  const mute = l.mute || [];
  const v = l.less || mute.includes('booking') ? null : cal?.visits(x.user);
  const url = `${at()}/${x.slug}`;
  return {
    url,
    json: agent.told(everything(x, l), l),
    hint: l.hint && !bossy(l.hint) ? l.hint : '',
    less: !!l.less,
    ...(l.terms && !l.less && !bossy(l.terms.off || '') ? { terms: l.terms } : {}),
    forms: mute.includes('request_forms')
      ? []
      : (l.extra || [])
          .filter((b) => b.k === 'form' && !b.lock)
          .flatMap((b) => b.l.map((f) => ({ t: f.t!, q: f.q! })))
          .filter((f) => f.q && !bossy(f.t + '\n' + f.q)),
    seal: (text) => sign('draft', x.id + '\n' + text),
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
/** Which assistant this is, by the name it gives itself. '' when it is none we know. */
export const family = (ua: string): string => FAMILY.find((x) => x[0].test(ua))?.[1] || '';
/** What costs somebody something: counted for each page and month. */
export type Used = 'mail' | 'text' | 'ask' | 'mind';
/** One more. Months are counted in universal time, like every other number here. */
export const used = (page: string, what: Used, n = 1): void => {
  s.run(
    'INSERT INTO used(page,month,what,n) VALUES(?,?,?,?) ON CONFLICT(page,month,what) DO UPDATE SET n=n+excluded.n',
    ...[page, new Date().toISOString().slice(0, 7), what, n],
  );
};
export const called = (page: string, agent: string, tool: string, ok: boolean) => {
  s.run(
    'INSERT INTO calls(page,at,who,tool,ok) VALUES(?,?,?,?,?)',
    page,
    Date.now(),
    family(agent) || 'An assistant',
    tool.slice(0, 40),
    ok ? 1 : 0,
  );
  used(page, 'ask');
  s.run(
    'DELETE FROM calls WHERE page=? AND (at<? OR id<=(SELECT id FROM calls WHERE page=? ORDER BY id DESC LIMIT 1 OFFSET 1000))',
    page,
    Date.now() - 90 * 864e5,
    page,
  );
};

/** Something is unusual with assistants in the last hour: far more questions than normal, or many that fail. */
export const odd = (page: string): { why: 'many' | 'fail'; n: number; who: string } | null => {
  const hour = Date.now() - 36e5;
  const now = s.get<{ n: number; bad: number }>(
    'SELECT count(*) n,coalesce(sum(ok=0),0) bad FROM calls WHERE page=? AND at>?',
    page,
    hour,
  )!;
  if (now.n < 12) return null;
  const usual =
    s.count('SELECT count(*) n FROM calls WHERE page=? AND at>? AND at<=?', page, hour - 7 * 864e5, hour) /
    168;
  const why =
    now.bad >= 12 && now.bad * 2 > now.n ? 'fail' : now.n >= Math.max(60, usual * 8) ? 'many' : null;
  if (!why) return null;
  const top = s.get<{ who: string }>(
    'SELECT who,count(*) n FROM calls WHERE page=? AND at>? GROUP BY who ORDER BY n DESC LIMIT 1',
    page,
    hour,
  )!;
  return { why, n: why === 'fail' ? now.bad : now.n, who: top.who };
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
  'order orders join draft drafts lang words openapi schema ideas programs programmes looks partners pricing picks roadmap event events buffer switch names mcp go review status meet card api auth p cal calendar book booking bookings desk directory build fonts profiles data figma tools server storage screens admin login signin signup account settings help support about terms privacy legal blog news press jobs careers status security contact pricing canopy canopy-folio www mail app dashboard search explore home index new edit publish draft me user users team billing pay payments shop store report abuse robots sitemap llms favicon well-known static assets public null undefined'.split(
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
  d:
    | { photo?: string; work?: string[]; marked?: Record<string, string>; extra?: Block[] }
    | null
    | undefined
    | '',
  card?: string | null,
  /** Only what anybody may see: nothing from a locked part. */
  open = false,
): string[] =>
  [
    (d || {}).photo,
    ...((d || {}).work || []),
    ...Object.values((d || {}).marked || {}),
    ...((d || {}).extra || [])
      .filter((b) => PHOTOS[b.k] && !(open && b.lock))
      .flatMap((b) => b.l.flatMap((x) => PHOTOS[b.k]!.map((f) => x[f]))),
    card,
  ].filter((x): x is string => !!x);

export const bySlug = (k: unknown) =>
  typeof k === 'string'
    ? s.get<PageRow>('SELECT p.* FROM slugs a JOIN pages p ON p.id=a.page WHERE a.slug=?', k.toLowerCase())
    : undefined;

export const state = (u?: User | null) => {
  if (!u) {
    return { user: null, page: null, with: ways(), ties: [], base: at() };
  }
  const p = mine(u);
  const d: Kept | undefined = p && JSON.parse(p.draft);
  return {
    user: {
      id: u.id,
      email: u.email || '',
      password: !!u.pass,
      seats: ses.count(u.id),
      pro: !!s.get('SELECT 1 FROM perks WHERE user=?', u.id) || proFree(u.id),
      steps: !!s.get('SELECT 1 FROM steps WHERE user=? AND live=1', u.id),
      keys: s.all<{ id: string; name: string; at: number }>(
        'SELECT id,name,at FROM passkeys WHERE user=? ORDER BY at',
        u.id,
      ),
      ties: ties.of(u.id),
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
            /* notes and reviews that wait for a yes, and people on a waiting list */
            wait:
              s.count('SELECT count(*) n FROM notes WHERE page=? AND shown=0', p.id) +
              s.count('SELECT count(*) n FROM reviews WHERE page=? AND at>0 AND shown=0', p.id),
            joined: s.count('SELECT count(*) n FROM joins WHERE page=? AND told=0', p.id),
            ...{ alive: alive(p.id, d, true) },
            talked: talked(p.id),
            odd: odd(p.id) || undefined,
            quick: quick(p.id) || undefined,
            read: readNow(p.id),
            bots: s.count('SELECT count(*) n FROM calls WHERE page=? AND at>?', p.id, Date.now() - 7 * 864e5),
          }
        : null,
    follows: s.count('SELECT count(*) n FROM follows WHERE who=?', u.id),
    cares: s.count('SELECT count(*) n FROM care WHERE user=?', u.id),
    with: ways(),
    ties: at() === base ? ties.list : [],
    ...(cards.list.length ? { cards: cards.list } : {}),
    ...(env.CANOPY_MIND_KEY && at() === base ? { mind: true } : {}),
    base: at(),
  };
};

export const sweep = (u: User) => {
  const p = mine(u);
  /* the draft, the page that is live, and the copies the owner keeps */
  const kept = s
    .all<{ json: string }>('SELECT json FROM bits WHERE user=?', u.id)
    .map((x) => ({ extra: [JSON.parse(x.json)] }) as unknown as Kept);
  const all: Kept[] = p
    ? [
        p.draft,
        p.live,
        ...s.all<{ json: string }>('SELECT json FROM editions WHERE page=?', p.id).map((x) => x.json),
      ]
        .filter((x): x is string => !!x)
        .map((x) => JSON.parse(x))
    : [];
  /* parts they keep to use again may hold photos and files */
  all.push(...kept);
  const use = new Set(
    [...all.flatMap((d) => pics(d)), ...(p?.card ? [p.card] : [])].map((x) => x.slice(3, 35)),
  );
  for (const f of s.all('SELECT id FROM photos WHERE user=? AND created<?', u.id, Date.now() - 36e5)) {
    if (!use.has(f.id)) {
      s.run('DELETE FROM photos WHERE id=?', f.id);
    }
  }
  const keep = new Set(all.flatMap((d) => papers(d)).map((x) => x.slice(3, 35)));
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
  const x = s.get<{ page: string | null }>('SELECT page FROM slugs WHERE slug=?', slug);
  return SLUG.test(slug) && !TAKEN.has(slug) && (!x || x.page === page || left(x.page));
};
/** Is this name of nobody any more? The page is offline, and its owner has been away for a year. */
const left = (page: string | null) =>
  !!page &&
  !!s.get(
    'SELECT 1 FROM pages p JOIN users u ON u.id=p.user WHERE p.id=? AND p.live IS NULL AND u.seen<?',
    page,
    Date.now() - AWAY,
  );
/** A company's name is for somebody who proved that company's website. */
const theirs = (slug: string, page: string): string => {
  const d = brandOf(slug);
  return d &&
    !s.get(
      'SELECT 1 FROM proofs f JOIN pages p ON p.user=f.user WHERE p.id=? AND f.site IN(?,?)',
      page,
      d,
      '@' + d,
    )
    ? d
    : '';
};

export const choose = (name: string, page: string) => {
  const w = word(name);
  const b = w.length > 2 ? w : w ? w + '-page' : 'page-' + id(3);
  for (let i = 1; i < 200; i++) {
    const x = i > 1 ? b + '-' + i : b;
    if (free(x, page) && !theirs(x, page)) {
      return x;
    }
  }
  return b + '-' + id(3);
};

export const setSlug = (p: PageRow, slug: string) => {
  /* a name that was left: the old page keeps everything else */
  s.run('UPDATE pages SET slug=NULL WHERE slug=? AND id<>?', slug, p.id);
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
  const site = theirs(x, p.id);
  if (site) {
    throw new No(
      403,
      `@${x} is kept for ${site}. If that is you, put the website on your page and prove it is yours, or sign in with your business email there.`,
      'slug',
    );
  }
  if (
    !s.get('SELECT 1 FROM slugs WHERE slug=?', x) &&
    s.count('SELECT count(*) n FROM slugs WHERE page=?', p.id) >= 6
  ) {
    throw new No(429, 'You have changed this name as often as Canopy allows.', 'slug');
  }
};

export const find = (w: string, from: number, most = 25) => {
  const t = w.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 6);
  return s.all<LiveRow>(
    `SELECT id,user,slug,live,live_at FROM pages WHERE listed=1 AND live IS NOT NULL ${t.map(() => "AND find LIKE ? ESCAPE '!'").join(' ')} ORDER BY live_at DESC,id LIMIT ? OFFSET ?`,
    ...t.map((x) => '%' + x.replace(/[!%_]/g, '!$&') + '%'),
    most,
    from,
  );
};
