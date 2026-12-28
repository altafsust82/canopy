/* What people do together: vote on ideas, get picked for the week, and meet at an event where every badge leads to a page.
   And one page as a CV, for somebody who has to print or file it. */
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import type { IncomingMessage as Req } from 'node:http';
import path from 'node:path';
import { E } from '../src/page/index.ts';
import { id } from './auth.ts';
import { str, type Public } from './clean.ts';
import { csv } from './export.ts';
import { bySlug, kind, mine, s } from './kept.ts';
import { sign, signed } from './locker.ts';
import { accounts, open } from './render.ts';
import { root } from './settings.ts';
import type { User } from './store.ts';
import { need, type Call } from './talk.ts';
import { No, at, body, ip, slow } from './web.ts';

/* ---- ideas ---- */

type Idea = { id: string; t: string; d: string; at: 'next' | 'maybe' | 'done' };
const IDEAS: Idea[] = JSON.parse(fs.readFileSync(path.join(root, 'data/ideas.json'), 'utf8'));
const open1 = (k: unknown): boolean => IDEAS.some((x) => x.id === k && x.at !== 'done');
const GROUP: [Idea['at'], string, string][] = [
  ['next', 'Being built', 'We work on these now.'],
  ['maybe', 'Ideas', 'The ones with the most votes are looked at first.'],
  ['done', 'Ready', 'You can use these today.'],
];
/** The list, with one vote for each account. */
export const ideas = (u: User | null | undefined, sent = false): string => {
  const n = new Map(
    s.all('SELECT idea,count(*) n FROM votes GROUP BY idea').map((x) => [x.idea as string, x.n as number]),
  );
  const my = new Set(
    u ? s.all('SELECT idea FROM votes WHERE user=?', u.id).map((x) => x.idea as string) : [],
  );
  const own = u
    ? s
        .all('SELECT body FROM wishes WHERE user=? ORDER BY at DESC LIMIT 5', u.id)
        .map((x) => x.body as string)
    : [];
  const votes = (x: Idea) => n.get(x.id) || 0;
  const one = (x: Idea) => {
    const c = votes(x);
    const say = `${c} ${c === 1 ? 'vote' : 'votes'}`;
    const face = `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.500 12.500L10 7l5.500 5.500" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/></svg><b>${c}</b>`;
    const v =
      x.at === 'done'
        ? '<i class="ok1" aria-hidden="true"><svg viewBox="0 0 20 20"><path d="M4.500 10.500l3.700 3.700 7.300-8" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg></i>'
        : u
          ? `<form method="post" action="/ideas"><button name="vote" value="${E(x.id)}" class="vt" aria-pressed="${my.has(x.id)}" aria-label="${my.has(x.id) ? 'Take back my vote for' : 'Vote for'} ${E(x.t)}, ${say}">${face}</button></form>`
          : `<a class="vt" href="/?in=ideas" rel="nofollow" aria-label="Sign in to vote for ${E(x.t)}, ${say}">${face}</a>`;
    return `<li id="i-${E(x.id)}">${v}<div><h3>${E(x.t)}</h3><p>${E(x.d)}</p></div></li>`;
  };
  return `<div class="ids"><h1>What should come next?</h1><p class="lead">Vote for what would help you. ${u ? 'Tap again to take a vote back.' : '<a href="/?in=ideas" rel="nofollow">Sign in</a> to vote.'}</p>${GROUP.map(
    ([k, t, d]) => {
      const l = IDEAS.filter((x) => x.at === k);
      if (k !== 'done') l.sort((a, b) => votes(b) - votes(a));
      return l.length
        ? `<section class="g-${k}"><h2>${t}</h2><p>${d}</p><ul>${l.map(one).join('')}</ul></section>`
        : '';
    },
  ).join(
    '',
  )}<section class="wsh" id="own"><h2>Something else?</h2>${sent ? '<p role="status"><b>Thank you. A person reads it.</b></p>' : ''}${
    u
      ? `<form method="post" action="/ideas"><label for="wi">What would you like to do that you cannot do now?</label><textarea id="wi" name="wish" maxlength="280" rows="3" required></textarea><button>Send it</button></form>${own.length ? `<h3>What you sent</h3><ul class="ownw">${own.map((x) => `<li>${E(x)}</li>`).join('')}</ul>` : ''}`
      : '<p><a class="b" href="/?in=ideas" rel="nofollow">Sign in to tell us</a></p>'
  }<p class="q">Only the people who make Canopy read what you send. Votes are shown as numbers, never with names.</p></section></div>`;
};
/** A vote or a wish from the plain form. Gives back where to go next. */
export const idea = async (q: Req, u: User | null | undefined): Promise<string> => {
  if (q.headers.origin !== at()) throw new No(403, 'That came from another website.');
  if (!u) return '/?in=ideas';
  slow('id' + u.id, 60, 10);
  const f = new URLSearchParams((await body(q, 4e3)).toString());
  const v = f.get('vote');
  if (v && open1(v)) {
    if (!s.run('DELETE FROM votes WHERE idea=? AND user=?', v, u.id).changes)
      s.run('INSERT INTO votes VALUES(?,?,?)', v, u.id, Date.now());
    return '/ideas#i-' + v;
  }
  const w = str(f.get('wish'), 280);
  if (w.length < 4) return '/ideas#own';
  slow('wi' + u.id, 5, 1440);
  s.run('INSERT INTO wishes VALUES(?,?,?,?)', id(), u.id, w, Date.now());
  return '/ideas?sent=1#own';
};

/* ---- picked by hand, every week ---- */

type Pick1 = { why: string; week: string; slug: string; live: string };
const week = (d: string): string =>
  new Date(d).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
/** Only pages that are online, that anybody may find, and that are for everybody. */
export const picks = (): string => {
  const l = s
    .all<Pick1>(
      'SELECT k.why,k.week,g.slug,g.live FROM picks k JOIN pages g ON g.id=k.page WHERE g.live IS NOT NULL AND g.listed=1 ORDER BY k.week DESC,k.at LIMIT 60',
    )
    .map((x) => ({ ...x, l: kind<Public>(JSON.parse(x.live)) }));
  const weeks = [...new Set(l.map((x) => x.week))];
  return `<div class="pks"><h1>Picked this week</h1><p class="lead">Pages we like, chosen by hand. Nobody can pay to be here.</p>${
    weeks.length
      ? weeks
          .map(
            (w, i) =>
              `<section>${i || weeks.length > 1 ? `<h2>${i ? 'Week of ' + week(w) : 'New'}</h2>` : ''}<ul class="${i ? 'old' : 'new'}">${l
                .filter((x) => x.week === w)
                .map(({ l: p, slug, why }) => {
                  const pic = p.photo || p.work[0];
                  return `<li><a href="/${E(slug)}">${pic ? `<img alt="" src="${E(pic)}" loading="lazy">` : `<i>${E((p.name.match(/[\p{L}\p{N}]/u) || [''])[0]!)}</i>`}<span><b>${E(p.name)}</b><small>${E([p.job, p.town].filter(Boolean).join(', '))}</small>${why ? `<q>${E(why)}</q>` : ''}</span></a></li>`;
                })
                .join('')}</ul></section>`,
          )
          .join('')
      : '<div class="non"><p><b>The first picks are on their way.</b></p><p>Until then, look through everybody who can be found.</p></div>'
  }<p class="ask2"><a class="b" href="/directory">Find someone</a></p><p class="q">To be chosen, switch on “List me in the directory” when you publish.</p></div>`;
};

/* ---- an event where every badge leads to a page ---- */

const DAY = 864e5;
/** Guests nobody claimed are forgotten this long after the event. */
const KEEP = 60 * DAY;
type Seat = {
  code: string;
  n: number;
  name: string;
  job: string;
  firm: string;
  page: string | null;
  at: number;
};
type Ev = { id: string; user: string; name: string; day: string; place: string; at: number };
export const tidyEvents = (): void => {
  s.run('DELETE FROM events WHERE day<?', new Date(Date.now() - KEEP).toISOString().slice(0, 10));
};
const LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789';
const code = (): string => [...randomBytes(10)].map((b) => LETTERS[b % LETTERS.length]).join('');
/* freeing a badge changes n, so the private link that was used before stops working */
const keyOf = (x: Pick<Seat, 'code' | 'n'>): string => sign('seat ' + x.n, x.code);
/** Guests as they come out of a spreadsheet or a ticket shop: a name, then work and company if they are there. */
export const guests = (v: unknown): { name: string; job: string; firm: string }[] => {
  if (typeof v !== 'string') return [];
  const rows = v
    .slice(0, 8e4)
    .split(/\r?\n/)
    .map((r) => {
      const by = r.includes('\t') ? '\t' : r.includes(';') ? ';' : ',';
      const out: string[] = [];
      let c = '';
      let quoted = false;
      for (let i = 0; i < r.length; i++) {
        const h = r[i]!;
        if (h === '"') {
          if (quoted && r[i + 1] === '"') c += r[++i];
          else quoted = !quoted;
        } else if (h === by && !quoted) {
          out.push(c);
          c = '';
        } else c += h;
      }
      return [...out, c].map((x) => str(x, 60));
    })
    .filter((r) => r.some(Boolean));
  if (!rows.length) return [];
  /* a first row with the names of the columns says where things are */
  const h = rows[0]!.map((x) => x.toLowerCase());
  const col = (re: RegExp) => h.findIndex((x) => re.test(x));
  const first = col(/^(first ?name|given name)$/);
  const last = col(/^(last ?name|surname|family name)$/);
  const name = col(/^(full ?name|name|attendee( name)?|guest( name)?)$/);
  const has = name >= 0 || first >= 0;
  const job = has ? col(/^(job( title)?|title|role|position|what they do|work)$/) : 1;
  const firm = has ? col(/^(company( name)?|organi[sz]ation|firm|employer|business)$/) : 2;
  const seen = new Set<string>();
  return (
    (has ? rows.slice(1) : rows)
      .map((r) => ({
        name:
          name >= 0
            ? r[name] || ''
            : has
              ? str([r[first], last >= 0 ? r[last] : ''].filter(Boolean).join(' '), 60)
              : r[0]!,
        job: r[job] || '',
        firm: r[firm] || '',
      }))
      /* an email address is nobody's job, and Canopy does not need it */
      .map((x) => ({ ...x, job: x.job.includes('@') ? '' : x.job, firm: x.firm.includes('@') ? '' : x.firm }))
      .filter((x) => {
        const k = (x.name + '\n' + x.firm).toLowerCase();
        return x.name && !x.name.includes('@') && !seen.has(k) && !!seen.add(k);
      })
  );
};
const MOST = 500;
const host = (u: User): User => {
  if (!mine(u)?.live) throw new No(400, 'Publish your page first.');
  return u;
};
const evs = (u: User) => {
  tidyEvents();
  return {
    events: s.all(
      'SELECT e.id,e.name,e.day,e.place,count(t.code) n,count(t.page) claimed FROM events e LEFT JOIN seats t ON t.event=e.id WHERE e.user=? GROUP BY e.id ORDER BY e.day DESC,e.at DESC',
      u.id,
    ),
  };
};
const mineEv = (u: User, k: unknown): Ev => {
  const e = typeof k === 'string' && s.get<Ev>('SELECT * FROM events WHERE id=? AND user=?', k, u.id);
  if (!e) throw new No(404, 'That event is gone.');
  return e;
};
const seats = (e: Ev) =>
  s.all<Seat & { slug: string | null }>(
    'SELECT t.*,CASE WHEN g.live IS NULL THEN NULL ELSE g.slug END slug FROM seats t LEFT JOIN pages g ON g.id=t.page WHERE t.event=? ORDER BY t.name COLLATE NOCASE,t.code',
    e.id,
  );
const shown = (e: Ev) => ({
  event: { id: e.id, name: e.name, day: e.day, place: e.place },
  seats: seats(e).map((x) => ({
    ...{ code: x.code, name: x.name, job: x.job, firm: x.firm, claimed: !!x.page, slug: x.slug || '' },
    ...{ badge: `${at()}/e/${x.code}`, own: x.page ? '' : `${at()}/e/${x.code}?k=${keyOf(x)}` },
  })),
});
const put = (e: Ev, l: ReturnType<typeof guests>): number => {
  const old = new Set(seats(e).map((x) => (x.name + '\n' + x.firm).toLowerCase()));
  const fresh = l.filter((x) => !old.has((x.name + '\n' + x.firm).toLowerCase()));
  if (old.size + fresh.length > MOST) throw new No(400, `One event can have ${MOST} guests.`, 'guests');
  for (const x of fresh)
    s.run('INSERT INTO seats VALUES(?,0,?,?,?,?,NULL,0)', code(), e.id, x.name, x.job, x.firm);
  return fresh.length;
};
const seatBy = (v: unknown): (Seat & { event: string; ev: string }) | null => {
  const [c = '', k = ''] = typeof v === 'string' ? v.split('.') : [];
  const x = /^[a-z0-9]{10}$/.test(c)
    ? s.get<Seat & { event: string; ev: string }>(
        'SELECT t.*,e.name ev FROM seats t JOIN events e ON e.id=t.event WHERE t.code=?',
        c,
      )
    : undefined;
  return x && signed('seat ' + x.n, x.code, k) ? x : null;
};
/** The badge now leads to this page. Quietly nothing when the link is not right any more. */
export const claim = (page: string, v: unknown): boolean => {
  const x = seatBy(v);
  return (
    !!x &&
    !!s.run('UPDATE seats SET page=?,at=? WHERE code=? AND page IS NULL', page, Date.now(), x.code).changes
  );
};
/** What a badge leads to: the person's page, or who it is and nothing more. */
export const badge = (
  c: string,
  k: string,
  u: User | null | undefined,
): { to: string } | { title: string; html: string } | null => {
  const x = s.get<Seat & { ev: string; slug: string | null; live: string | null; user: string | null }>(
    'SELECT t.*,e.name ev,g.slug,g.live,g.user FROM seats t JOIN events e ON e.id=t.event LEFT JOIN pages g ON g.id=t.page WHERE t.code=?',
    c,
  );
  if (!x) return null;
  if (x.page && x.live && x.slug)
    return { to: `/${x.slug}?meet=${encodeURIComponent(tag(x.ev)).replace(/%20/g, '+')}` };
  const my = !x.page && !!k && signed('seat ' + x.n, x.code, k);
  const who = `<p class="evn">${E(x.ev)}</p><h1${x.name.split(/[\s-]+/).some((w) => w.length > 11) ? ' class="lng"' : ''}>${E(x.name)}</h1>${x.job || x.firm ? `<p class="lead">${E([x.job, x.firm].filter(Boolean).join(', '))}</p>` : ''}`;
  const has = my && u && mine(u)?.live;
  return {
    title: x.name + ', ' + x.ev,
    html: `<div class="evbdg">${who}${
      my
        ? `<div class="mybd"><h2>This badge is yours</h2><p>${has ? 'Everybody who scans it gets to your page and can write to you.' : 'Make a page in a few minutes. Everybody who scans your badge then gets to it and can write to you.'}</p><p><a class="b" href="/?seat=${E(x.code)}.${E(k)}" rel="nofollow">${has ? 'Lead it to my page' : 'Make my page'}</a></p><p class="q">Keep this link to yourself. Whoever opens it first can say where your badge leads.</p></div>`
        : `<p>There is no page behind this badge yet.</p><p class="q">Is this your badge? Use the private link the organiser gave you.</p>`
    }</div>`,
  };
};
/** The same letters the message form accepts as the name of an event. */
const tag = (t: string) =>
  t
    .replace(/[^\p{L}\p{N} ._/+-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 24)
    .trim();
const arg = (q: Req, k: string) => new URL('http://x' + q.url).searchParams.get(k) || '';

export const CLUB: Record<string, Call> = {
  'GET /api/events'(q, b, u) {
    need(u);
    return evs(u);
  },
  'POST /api/events'(q, b, u) {
    need(u);
    host(u);
    slow('ev' + u.id, 30, 60);
    const name = str(b.name, 40);
    const day = str(b.day, 10);
    if (!tag(name)) throw new No(400, 'Give the event a name.', 'name');
    if (!/^20\d\d-\d\d-\d\d$/.test(day) || !Date.parse(day)) throw new No(400, 'Choose the day.', 'day');
    if (Date.parse(day) < Date.now() - 2 * DAY) throw new No(400, 'That day is over.', 'day');
    if (Date.parse(day) > Date.now() + 800 * DAY) throw new No(400, 'That day is too far away.', 'day');
    const l = guests(b.guests);
    if (!l.length) throw new No(400, 'Paste at least one guest. One on each line.', 'guests');
    if (s.count('SELECT count(*) n FROM events WHERE user=?', u.id) >= 20)
      throw new No(400, 'You have 20 events. Remove one first.');
    const e: Ev = { id: id(), user: u.id, name, day, place: str(b.place, 60), at: Date.now() };
    s.tx(() => {
      s.run('INSERT INTO events VALUES(?,?,?,?,?,?)', e.id, e.user, e.name, e.day, e.place, e.at);
      put(e, l);
    });
    return { ...evs(u), ...shown(e) };
  },
  'GET /api/events/one'(q, b, u) {
    need(u);
    return shown(mineEv(u, arg(q, 'id')));
  },
  'POST /api/events/add'(q, b, u) {
    need(u);
    slow('ev' + u.id, 30, 60);
    const e = mineEv(u, b.id);
    const l = guests(b.guests);
    if (!l.length) throw new No(400, 'Paste at least one guest. One on each line.', 'guests');
    const n = s.tx(() => put(e, l));
    return { ...evs(u), ...shown(e), added: n };
  },
  /* somebody else took the badge, or a guest is not coming */
  'POST /api/events/seat'(q, b, u) {
    need(u);
    const e = mineEv(u, b.id);
    const c = str(b.code, 10);
    if (b.do === 'free') s.run('UPDATE seats SET page=NULL,at=0,n=n+1 WHERE code=? AND event=?', c, e.id);
    else if (b.do === 'drop') s.run('DELETE FROM seats WHERE code=? AND event=?', c, e.id);
    return { ...evs(u), ...shown(e) };
  },
  'POST /api/events/drop'(q, b, u) {
    need(u);
    s.run('DELETE FROM events WHERE id=?', mineEv(u, b.id).id);
    return evs(u);
  },
  /* the links, for an organiser who sends them with a mail program of their own */
  'GET /api/events/csv'(q, b, u) {
    need(u);
    const x = shown(mineEv(u, arg(q, 'id')));
    return {
      csv: csv(
        ['Name', 'Work', 'Company', 'Link on the badge', 'Private link', 'Has a page'],
        x.seats.map((t) => [t.name, t.job, t.firm, t.badge, t.own, t.claimed ? 'Yes' : 'No']),
      ),
    };
  },
  /* the guest with the private link */
  'GET /api/seat'(q) {
    slow('se' + ip(q), 300, 10);
    const x = seatBy(arg(q, 's'));
    if (!x || x.page) throw new No(404, 'This badge already leads to a page, or the link is not right.');
    return { name: x.name, job: x.job, event: x.ev };
  },
  'POST /api/seat'(q, b, u) {
    need(u);
    slow('se' + ip(q), 300, 10);
    const p = mine(u);
    if (!p?.live) throw new No(400, 'Publish your page first.');
    if (!claim(p.id, b.seat))
      throw new No(404, 'This badge already leads to a page, or the link is not right.');
    return { ok: 1 };
  },
};

/* ---- one page as a CV ---- */

/** Only what every visitor already sees, in the order somebody who hires reads it. */
export const cv = (slug: string): { title: string; html: string } | null => {
  const x = bySlug(slug);
  const l: Public | null = x?.live ? kind<Public>(JSON.parse(x.live)) : null;
  if (!l || l.about === 'business' || l.adult) return null;
  const url = at() + '/' + x!.slug;
  const part = (t: string, h: string) => (h ? `<section><h2>${t}</h2>${h}</section>` : '');
  const list = (a: string[]) => (a.length ? `<ul>${a.map((y) => `<li>${y}</li>`).join('')}</ul>` : '');
  const short = (u: string) => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
  const facts = l.facts.filter((f) => f[0] !== 'Hours');
  const nums = open(l, 'num').filter((n) => n.t && n.v);
  return {
    title: l.name + ', CV',
    html: `<article class="cvp"><header>${l.photo ? `<img alt="" src="${E(l.photo)}">` : ''}<div><h1>${E(l.name)}</h1><p>${E([l.job, l.town].filter(Boolean).join(', '))}</p></div></header>${l.line ? `<p class="lead">${E(l.line)}</p>` : ''}<p class="con">${[
      ...facts.map(
        ([k, v]) =>
          `<a href="${k === 'Phone' ? 'tel:' + E(v.replace(/[^\d+]/g, '')) : 'mailto:' + E(v)}">${E(v)}</a>`,
      ),
      `<a href="${E(url)}">${E(short(url))}</a>`,
    ].join('')}</p>${part(
      'Path',
      l.path.length
        ? `<dl>${l.path.map((m) => `<div><dt>${E(m.y || '')}</dt><dd>${E(m.t)}</dd></div>`).join('')}</dl>`
        : '',
    )}${part(
      'Projects',
      l.story
        .map(
          (p) =>
            `<h3>${E(p.t)}</h3>${[p.a, p.b, p.c]
              .filter(Boolean)
              .map((y) => `<p>${E(y!)}</p>`)
              .join('')}`,
        )
        .join(''),
    )}${part('Certificates and awards', list(l.badge.map(E)))}${part('What I do', list(l.services.map(E)))}${part(
      'In numbers',
      list(nums.map((n) => `<b>${E(n.v!)}</b> ${E(n.t!)}`)),
    )}${part(
      'Elsewhere',
      list(
        accounts(l).map((a) => `${E(a.name)}: <a href="${E(a.url)}" rel="noopener">${E(short(a.url))}</a>`),
      ),
    )}<p class="cvfoot"><a class="b" href="/${E(x!.slug!)}">See the full page</a><span>To print or keep it as a PDF, use “Print” in your browser.</span></p></article>`,
  };
};
