/* Programmes about money: friends who bring friends, designers, agencies, students, charities and prices by country.
   All of them are off until the people who run Canopy switch them on with CANOPY_PROGRAMS. Nothing is paid out from here:
   this keeps honest count of what is owed, and the first money comes in only once Pro is on sale. */
import type { IncomingMessage as Req } from 'node:http';
import { id } from './auth.ts';
import { str, type Kept, type Public } from './clean.ts';
import { DIRECTORY } from './directory.ts';
import { cal, mine, s } from './kept.ts';
import { E } from '../src/page/index.ts';
import { env } from './settings.ts';
import type { PageRow, User } from './store.ts';
import { at, body, No, slow } from './web.ts';

const KIND = ['friends', 'designers', 'partners', 'students', 'charities', 'prices', 'fees'] as const;
type Kind = (typeof KIND)[number];
const open = new Set((env.CANOPY_PROGRAMS || '').split(/[\s,]+/).filter(Boolean));
/** Fees cost the owner of a page something, so "all" is not enough: they have to be named. */
export const on = (k: Kind): boolean => open.has(k) || (k !== 'fees' && open.has('all'));
export const any = (): boolean => KIND.some(on);

/* ---- what is owed ---- */

const MONTH = 30.44 * 864e5;
/** Shares of what somebody they brought pays: how much, and for how many months. Partners have no end. */
export const SHARE = {
  friends: { part: 0.2, months: 24 },
  partners: { part: 0.2, months: Infinity },
  look: { part: 0.5, months: 12 },
} as const;
type By = keyof typeof SHARE;
type Brought = { user: string; by: string; kind: By; at: number };

/** A code for the link somebody shares. It says nothing about them. */
const codeOf = (u: string): string => {
  const had = s.get<{ code: string }>('SELECT code FROM refs WHERE user=?', u)?.code;
  if (had) return had;
  const code = id()
    .replace(/[^a-z0-9]/gi, '')
    .slice(0, 10)
    .toLowerCase();
  s.run('INSERT INTO refs VALUES(?,?)', code, u);
  return code;
};
const yes = (u: string, k: Kind): boolean =>
  !!s.get(
    "SELECT 1 FROM progs WHERE user=? AND kind=? AND state='yes' AND (until=0 OR until>?)",
    u,
    k,
    Date.now(),
  );

/** Somebody new published a page and came through a link. Counted once, never for yourself, and never later. */
export const invited = (u: User, code: string): void => {
  if (!/^[a-z0-9]{6,12}$/.test(code)) return;
  const by = s.get<{ user: string }>('SELECT user FROM refs WHERE code=?', code)?.user;
  if (!by || by === u.id || s.get('SELECT 1 FROM brought WHERE user=?', u.id)) return;
  /* two people who each bring the other is one person with two accounts */
  if (s.get('SELECT 1 FROM brought WHERE user=? AND by=?', by, u.id)) return;
  const kind: By | '' = on('partners') && yes(by, 'partners') ? 'partners' : on('friends') ? 'friends' : '';
  if (kind) s.run('INSERT INTO brought VALUES(?,?,?,?)', u.id, by, kind, Date.now());
};
const owe = (who: string, from: string, kind: string, cents: number, money: string, now: number) => {
  if (cents > 0)
    s.run(
      'INSERT INTO earned(who,source,kind,cents,money,at) VALUES(?,?,?,?,?,?)',
      who,
      from,
      kind,
      cents,
      money,
      now,
    );
};
/** Somebody paid for Canopy. Whoever brought them gets their share, for as long as it lasts. */
export const paid = (user: string, cents: number, money: string, now = Date.now()): number => {
  const b = s.get<Brought>('SELECT * FROM brought WHERE user=?', user);
  if (!b || !(cents > 0)) return 0;
  const { part, months } = SHARE[b.kind];
  if (now - b.at > months * MONTH) return 0;
  const n = Math.floor(cents * part);
  owe(b.by, user, b.kind, n, money, now);
  return n;
};
/** A look was sold: all of it goes to the designer, and half of what the buyer pays for Canopy in the first year. */
export const sold = (look: string, buyer: string, cents: number, money: string, now = Date.now()): number => {
  const x = s.get<{ user: string }>("SELECT user FROM looks WHERE id=? AND state='yes'", look);
  if (!x || x.user === buyer || !(cents > 0)) return 0;
  s.run('UPDATE looks SET used=used+1 WHERE id=?', look);
  owe(x.user, buyer, 'look', cents, money, now);
  if (!s.get('SELECT 1 FROM brought WHERE user=?', buyer))
    s.run("INSERT INTO brought VALUES(?,?,'look',?)", buyer, x.user, now);
  return cents;
};
/** Pro without paying: a student or a charity, for the year it was agreed for. */
export const free = (u: string): boolean =>
  (on('students') && yes(u, 'students')) || (on('charities') && yes(u, 'charities'));

/* ---- a small share of the work Canopy brings ---- */

/** The share in percent, between 0 and 2. */
export const FEE = Math.min(2, Math.max(0, Number(env.CANOPY_FEE || 1) || 0));
type Fees = { money: string; l: { month: string; n: number; sum: number; fee: number }[] };
/** Only visits that took place and were paid, and only when an assistant or the directory brought them. It is a count: nothing is
    charged from here. Fees start with the month they are switched on for, and never look back before it. */
export const fees = (
  u: string,
  since = Date.parse(env.CANOPY_FEE_FROM || '') || Date.now() - 366 * 864e5,
): Fees => {
  const x = cal?.brought?.(u, since, DIRECTORY);
  const m = new Map<string, Fees['l'][number]>();
  for (const y of x?.l || []) {
    const month = new Date(y.at).toISOString().slice(0, 7);
    const o = m.get(month) || { month, n: 0, sum: 0, fee: 0 };
    o.n++;
    o.sum = Math.round((o.sum + y.sum) * 100) / 100;
    /* rounded down for each visit, so nobody ever pays more than the share */
    o.fee = Math.round((o.fee + Math.floor(y.sum * FEE + 1e-6) / 100) * 100) / 100;
    m.set(month, o);
  }
  return { money: x?.money || 'USD', l: [...m.values()].sort((a, b) => (a.month < b.month ? 1 : -1)) };
};

/* ---- prices by country ---- */

/** What Pro costs each month where life costs less. Three steps, so nobody can wonder about their own number. */
const BAND: readonly (readonly [string, number])[] = [
  ['IN PK BD LK NP ID VN PH EG NG KE GH ET TZ UG', 0.35],
  ['BR MX CO AR PE CL TR ZA TH MY UA RO BG RS MA TN DO EC GT', 0.55],
  ['PL CZ HU SK HR LT LV EE PT GR', 0.8],
];
export const priceIn = (land: string, usd = Number(env.CANOPY_PRO) || 15): number => {
  if (!on('prices')) return usd;
  const part = BAND.find(([l]) => l.split(' ').includes(land))?.[1] || 1;
  return Math.max(1, Math.round(usd * part));
};

/* ---- looks by designers ---- */

const STYLE = ['look', 'tone', 'shade', 'font', 'round', 'edge', 'skin'] as const;
type Look = {
  id: string;
  user: string;
  page: string;
  name: string;
  json: string;
  cents: number;
  state: string;
  used: number;
};
const styleOf = (d: Kept | Public): string =>
  JSON.stringify(Object.fromEntries(STYLE.filter((k) => d[k as 'look']).map((k) => [k, d[k as 'look']])));
/** Puts the look of somebody else on your own page. Only the design changes, never a word. */
const wear = (u: User, x: Look): void => {
  const p = mine(u);
  if (!p) throw new No(400, 'Make your page first.');
  const d = JSON.parse(p.draft) as Record<string, unknown>;
  for (const k of STYLE) delete d[k];
  s.run(
    'UPDATE pages SET draft=?,rev=rev+1 WHERE id=?',
    JSON.stringify({ ...d, ...JSON.parse(x.json) }),
    p.id,
  );
  if (x.user !== u.id) s.run('UPDATE looks SET used=used+1 WHERE id=?', x.id);
};
const slugOf = (page: string): string =>
  s.get<PageRow>('SELECT slug FROM pages WHERE id=? AND live IS NOT NULL', page)?.slug || '';

/* ---- the pages ---- */

const ASK: Partial<Record<Kind, { t: string; d: string; q: string; go: string }>> = {
  students: {
    t: 'Students and teachers',
    d: 'Pro is free while you study or teach. You ask once a year.',
    q: 'Your school, and a page or address there that shows you',
    go: 'Ask for free Pro',
  },
  charities: {
    t: 'Charities',
    d: 'Pro is free for registered charities.',
    q: 'Your charity, its number and its website',
    go: 'Ask for free Pro',
  },
  partners: {
    t: 'Agencies',
    d: 'You make pages for others. You get 20% of what your clients pay for Pro, for as long as they stay, and a place on the list of partners.',
    q: 'Your agency, its website and how many clients you look after',
    go: 'Become a partner',
  },
};
const STATE: Record<string, string> = {
  wait: 'We read it and answer here.',
  yes: 'Yes. It is switched on for you.',
  no: 'Not this time. You can ask again with more to show.',
};
const cash = (cents: number, money: string): string =>
  new Intl.NumberFormat('en', { style: 'currency', currency: money }).format(cents / 100);

export const programs = (u: User | null | undefined): string => {
  const card = (t: string, d: string, more: string) =>
    `<section class="wsh"><h2>${t}</h2><p>${d}</p>${more}</section>`;
  const into = '<p><a class="b" href="/?in=programs" rel="nofollow">Sign in to take part</a></p>';
  const out: string[] = [];
  if (on('friends')) {
    const n = u ? s.count('SELECT count(*) n FROM brought WHERE by=?', u.id) : 0;
    out.push(
      card(
        'Bring a friend',
        'You get 20% of what they pay for Pro, for 24 months. They pay the same as everybody.',
        u
          ? `<label for="rf">Your link</label><input id="rf" readonly value="${E(at())}/?by=${codeOf(u.id)}"><p>${n ? `${n} ${n === 1 ? 'person has' : 'people have'} come through it and published a page.` : 'Nobody has come through it yet.'}</p>`
          : into,
      ),
    );
  }
  for (const k of ['partners', 'students', 'charities'] as const) {
    if (!on(k)) continue;
    const a = ASK[k]!;
    const had =
      u &&
      s.get<{ state: string; until: number }>(
        'SELECT state,until FROM progs WHERE user=? AND kind=?',
        u.id,
        k,
      );
    const over = had && had.until > 0 && had.until < Date.now();
    out.push(
      card(
        a.t,
        a.d,
        !u
          ? into
          : had && had.state !== 'no' && !over
            ? `<p role="status"><b>${STATE[had.state]}</b></p>`
            : `${had ? `<p>${over ? 'Your year is over. Ask again if it is still true.' : STATE.no}</p>` : ''}<form method="post" action="/programs"><label for="q-${k}">${a.q}</label><textarea id="q-${k}" name="note" maxlength="600" rows="3" required></textarea><button name="kind" value="${k}">${a.go}</button></form>`,
      ),
    );
  }
  if (on('fees') && u) {
    const { l, money } = fees(u.id);
    out.push(
      card(
        'Work that Canopy brought you',
        `${FEE}% of visits that took place and were paid, and only when an assistant prepared the booking or somebody found you in the directory. Everything else is yours alone. This is only a count: nothing is taken from here.`,
        l.length
          ? `<ul class="ownw">${l
              .slice(0, 12)
              .map(
                (x) =>
                  `<li><b>${new Date(x.month + '-15').toLocaleDateString('en', { month: 'long', year: 'numeric' })}</b>, ${x.n} ${x.n === 1 ? 'visit' : 'visits'}, ${cash(x.sum * 100, money)}. The share is ${cash(x.fee * 100, money)}.</li>`,
              )
              .join('')}</ul>`
          : '<p>Nothing yet.</p>',
      ),
    );
  }
  if (on('designers')) {
    const l = u ? s.all<Look>('SELECT * FROM looks WHERE user=? ORDER BY at DESC', u.id) : [];
    const p = u && mine(u);
    out.push(
      card(
        'Designers',
        'Offer the look of your page to others. A free one can be used straight away. For one with a price you keep all of it, and half of what a new customer pays for Pro in their first year.',
        !u
          ? into
          : `${l.length ? `<ul class="ownw">${l.map((x) => `<li><b>${E(x.name)}</b>, ${x.cents ? cash(x.cents, 'USD') : 'free'}, used ${x.used} times. ${x.state === 'wait' ? 'We look at it first.' : x.state === 'yes' ? 'On the list.' : 'Not on the list.'}</li>`).join('')}</ul>` : ''}${p?.live ? '<form method="post" action="/programs"><label for="ln">Its name</label><input id="ln" name="name" maxlength="40" required><label for="lp">Price in US dollars, 0 for free</label><input id="lp" name="price" inputmode="decimal" maxlength="6" value="0"><button name="kind" value="look">Offer the look of my page</button></form>' : '<p>Publish your page first. Its look is what you offer.</p>'}`,
      ),
    );
  }
  const l = u
    ? s.all<{ money: string; n: number; paid: number }>(
        'SELECT money,sum(cents) n,sum(CASE WHEN out>0 THEN cents ELSE 0 END) paid FROM earned WHERE who=? GROUP BY money',
        u.id,
      )
    : [];
  return `<div class="ids"><h1>Do more with Canopy</h1><p class="lead">For people who bring others, design for others, learn, teach or help.</p>${l.length ? `<section class="wsh"><h2>What you have earned</h2>${l.map((x) => `<p><b>${cash(x.n, x.money)}</b>, of which ${cash(x.paid, x.money)} is paid out.</p>`).join('')}</section>` : ''}${out.join('')}${on('designers') ? '<p><a class="b" href="/looks">See looks by designers</a></p>' : ''}${on('partners') ? '<p><a href="/partners">See the partners</a></p>' : ''}</div>`;
};
export const partners = (): string => {
  const l = s
    .all<{ slug: string; live: string }>(
      "SELECT g.slug,g.live FROM progs x JOIN pages g ON g.user=x.user WHERE x.kind='partners' AND x.state='yes' AND g.live IS NOT NULL AND g.listed=1 ORDER BY x.at LIMIT 200",
    )
    .map((x) => ({ slug: x.slug, l: JSON.parse(x.live) as Public }));
  return `<div class="pks"><h1>Partners</h1><p class="lead">Agencies who make Canopy pages for others.</p>${
    l.length
      ? `<ul class="new">${l.map(({ slug, l: p }) => `<li><a href="/${E(slug)}">${p.photo ? `<img alt="" src="${E(p.photo)}" loading="lazy">` : `<i>${E(p.name.slice(0, 1))}</i>`}<span><b>${E(p.name)}</b><small>${E([p.job, p.town].filter(Boolean).join(', '))}</small></span></a></li>`).join('')}</ul>`
      : '<p>Nobody yet.</p>'
  }</div>`;
};
export const looks = (u: User | null | undefined): string => {
  const l = s
    .all<Look>("SELECT * FROM looks WHERE state='yes' ORDER BY used DESC,at LIMIT 100")
    .filter((x) => slugOf(x.page));
  return `<div class="ids"><h1>Looks by designers</h1><p class="lead">Put one on your own page. Your words and photos stay as they are, and you see it before anybody else does.</p>${
    l.length
      ? `<ul class="ownw">${l
          .map(
            (x) =>
              `<li id="l-${x.id}"><h2>${E(x.name)}</h2><p><a href="/${E(slugOf(x.page))}">See it on their page</a></p>${
                x.cents
                  ? `<p>${cash(x.cents, 'USD')}. Paying for a look is not possible yet.</p>`
                  : u
                    ? `<form method="post" action="/programs"><input type="hidden" name="look" value="${x.id}"><button name="kind" value="wear">Use this look</button></form>`
                    : '<p><a href="/?in=programs" rel="nofollow">Sign in to use it</a></p>'
              }</li>`,
          )
          .join('')}</ul>`
      : '<p>None yet.</p>'
  }</div>`;
};
/** What the plain forms send. Gives back where to go next. */
export const program = async (q: Req, u: User | null | undefined): Promise<string> => {
  if (q.headers.origin !== at()) throw new No(403, 'That came from another website.');
  if (!u) return '/?in=programs';
  slow('pg' + u.id, 30, 10);
  const f = new URLSearchParams((await body(q, 8e3)).toString());
  const k = f.get('kind') || '';
  if (k === 'wear' && on('designers')) {
    const x = s.get<Look>(
      "SELECT * FROM looks WHERE id=? AND state='yes' AND cents=0",
      str(f.get('look'), 60),
    );
    if (!x) return '/looks';
    wear(u, x);
    return '/';
  }
  if (k === 'look' && on('designers')) {
    const p = mine(u);
    const name = str(f.get('name'), 40);
    const n = Math.round(Number((f.get('price') || '0').replace(',', '.')) * 100);
    if (!p?.live || name.length < 2 || !(n >= 0 && n <= 50000)) return '/programs';
    if (s.count('SELECT count(*) n FROM looks WHERE user=?', u.id) >= 20) return '/programs';
    s.run(
      "INSERT INTO looks(id,user,page,name,json,cents,state,used,at) VALUES(?,?,?,?,?,?,'wait',0,?)",
      ...[id(), u.id, p.id, name, styleOf(JSON.parse(p.live)), n, Date.now()],
    );
    return '/programs';
  }
  const note = str(f.get('note'), 600);
  if ((k === 'students' || k === 'charities' || k === 'partners') && on(k) && note.length > 3) {
    s.run(
      "INSERT INTO progs VALUES(?,?,?,'wait',?,0) ON CONFLICT(user,kind) DO UPDATE SET note=excluded.note,state='wait',at=excluded.at,until=0 WHERE state='no' OR (until>0 AND until<excluded.at)",
      ...[u.id, k, note, Date.now()],
    );
  }
  return '/programs';
};
