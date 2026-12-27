/* What the app can ask for. Each address checks who is asking and what was sent. */
import type { IncomingMessage as Req, OutgoingHttpHeaders as Heads } from 'node:http';
import { amount, mailOk, TABLES } from '../src/rules.ts';
import { lead, SOON } from '../src/leads.ts';
import * as agent from './agent.ts';
import { check, hash, id, weak } from './auth.ts';
import { clean, pub, str, type Kept, type Public } from './clean.ts';
import * as bring from './import.ts';
import * as R from './render.ts';
import type { LiveRow, User } from './store.ts';
import { LIM, log } from './settings.ts';
import { No, ip, lim, slow } from './web.ts';
import {
  bads,
  bySlug,
  cal,
  choose,
  codeFor,
  day,
  fans,
  forAgent,
  hit,
  may,
  mine,
  owns,
  s,
  safe,
  same,
  ses,
  setSlug,
  siteOf,
  state,
  sureOf,
  sweep,
} from './kept.ts';

const mail = (v: unknown) => {
  const e = typeof v === 'string' ? v.trim().slice(0, 200) : '';
  if (!/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/.test(e)) {
    throw new No(400, 'Check the email. It should look like you@email.com.', 'email');
  }
  return e;
};

/** Stops here unless somebody is signed in. */
export function need(u: User | null | undefined): asserts u is User {
  if (!u) {
    throw new No(401, 'Please sign in again.');
  }
}

/** One address of the app: what came in, and who is signed in. A pair answers with extra headers. */
type Answer = object | [object, Heads];

type Call = (q: Req, b: any, u: User | null | undefined) => Answer | Promise<Answer>;

/** The name of the website a visitor came from. Only known names are kept, never the address. */
const SITES = {
  Google: /(^|\.)google\./,
  Bing: /(^|\.)bing\.com$/,
  Instagram: /(^|\.)instagram\.com$/,
  Facebook: /(^|\.)(facebook|fb)\.com$/,
  TikTok: /(^|\.)tiktok\.com$/,
  YouTube: /(^|\.)youtube\.com$/,
  LinkedIn: /(^|\.)(linkedin\.com|lnkd\.in)$/,
  X: /(^|\.)(t\.co|twitter\.com|x\.com)$/,
  WhatsApp: /(^|\.)whatsapp\.com$/,
  Pinterest: /(^|\.)pinterest\./,
  ChatGPT: /(^|\.)(chatgpt|openai)\.com$/,
  Perplexity: /(^|\.)perplexity\.ai$/,
  Claude: /(^|\.)claude\.ai$/,
};
const camefrom = (host: string): string =>
  Object.entries(SITES).find((x) => x[1].test(host.toLowerCase()))?.[0] || 'Other websites';

export const API: Record<string, Call> = {
  'GET /api/me': (q, b, u) => state(u),
  async 'POST /api/signup'(q, b) {
    slow('up' + ip(q), 10, 60);
    const email = mail(b.email);
    const w = weak(b.password, email);
    if (w) {
      throw new No(400, w, 'password');
    }
    const h = await hash(b.password);
    if (s.get('SELECT 1 FROM users WHERE email=?', email)) {
      throw new No(409, 'There is already an account with this email. Sign in instead.', 'signin');
    }
    const u: User = { id: id(), email, pass: h, created: Date.now() };
    try {
      s.run('INSERT INTO users VALUES(?,?,?,?)', u.id, email, h, u.created);
    } catch {
      throw new No(409, 'There is already an account with this email. Sign in instead.', 'signin');
    }
    const c = ses.start(u.id);
    return [state(u), { 'set-cookie': c }];
  },
  async 'POST /api/signin'(q, b) {
    const email = mail(b.email);
    const k = 'in' + ip(q) + email.toLowerCase();
    slow('in' + ip(q), 40, 15);
    slow(k, 10, 15);
    slow('ia' + email.toLowerCase(), 300, 60);
    const u = s.get<User>('SELECT * FROM users WHERE email=?', email);
    if (
      typeof b.password !== 'string' ||
      b.password.length > 200 ||
      !(await check(b.password, u?.pass)) ||
      !u
    ) {
      throw new No(401, 'That email and password do not match.', 'password');
    }
    lim.clear(k);
    const c = ses.start(u.id);
    return [state(u), { 'set-cookie': c }];
  },
  'POST /api/signout': (q) => [{ ok: 1 }, { 'set-cookie': ses.end(q) }],
  /* a lost phone or a shared computer: every other sign-in ends */
  'POST /api/signout/others'(q, b, u) {
    need(u);
    ses.others(q, u.id);
    return state(u);
  },
  async 'POST /api/password'(q, b, u) {
    need(u);
    slow('pw' + u.id, 10, 15);
    if (u.pass && !(typeof b.old === 'string' && b.old.length <= 200 && (await check(b.old, u.pass)))) {
      throw new No(401, 'The old password is not right.', 'old');
    }
    const w = weak(b.password, u.email || '');
    if (w) {
      throw new No(400, w, 'password');
    }
    s.run('UPDATE users SET pass=? WHERE id=?', await hash(b.password), u.id);
    s.run('DELETE FROM sessions WHERE user=?', u.id);
    return [{ ok: 1 }, { 'set-cookie': ses.start(u.id) }];
  },
  async 'POST /api/delete'(q, b, u) {
    need(u);
    slow('pw' + u.id, 10, 15);
    if (
      u.pass
        ? !(typeof b.password === 'string' && b.password.length <= 200 && (await check(b.password, u.pass)))
        : b.sure !== true
    ) {
      throw new No(401, 'That password is not right.', 'password');
    }
    cal?.remove(u.id);
    s.run('DELETE FROM users WHERE id=?', u.id);
    return [{ ok: 1 }, { 'set-cookie': ses.end(q) }];
  },
  'PUT /api/draft'(q, b, u) {
    need(u);
    slow('dr' + u.id, 600, 10);
    const d = clean(b.draft, owns(u));
    if (!d) {
      throw new No(400, 'That page could not be read.');
    }
    const p = mine(u);
    if (!p) {
      s.run('INSERT INTO pages(id,user,draft) VALUES(?,?,?)', id(), u.id, JSON.stringify(d));
    } else {
      if (b.rev !== p.rev && b.force !== true) {
        throw new No(409, 'This page was changed on another device.', 'rev');
      }
      s.run('UPDATE pages SET draft=?,rev=rev+1 WHERE id=?', JSON.stringify(d), p.id);
    }
    sweep(u);
    return state(u);
  },
  'POST /api/photo'(q, b, u) {
    need(u);
    slow('ph' + u.id, 90, 60);
    if (b.length < 200 || b[0] !== 255 || b[1] !== 216 || b[2] !== 255) {
      throw new No(400, 'That file is not a photo Canopy can use.');
    }
    sweep(u);
    if (s.count('SELECT count(*) n FROM photos WHERE user=?', u.id) >= 110) {
      throw new No(429, 'Too many photos in one hour. Try again later.');
    }
    const k = id();
    s.run('INSERT INTO photos VALUES(?,?,?,?)', k, u.id, b, Date.now());
    return { photo: `/p/${k}.jpg` };
  },
  'POST /api/publish'(q, b, u) {
    need(u);
    slow('pub' + u.id, 60, 10);
    const p = mine(u);
    if (!p) {
      throw new No(400, 'There is no page to publish yet.');
    }
    if (b.rev !== p.rev) {
      throw new No(409, 'This page was changed on another device.', 'rev');
    }
    const d: Kept = JSON.parse(p.draft);
    if (!d.name) {
      throw new No(400, 'Add the name for your page.', 'name');
    }
    const no = bads(d)[0];
    if (no) {
      throw new No(
        400,
        `“${no[0]}” leads to an address on a list of harmful websites. Remove that link, then publish.`,
        'link',
      );
    }
    if (d.mark && d.work.some((x) => !d.marked[x])) {
      throw new No(400, 'Your name is not on every picture yet. Try again in a moment.', 'mark');
    }
    const live = pub(d);
    const card =
      typeof b.card === 'string' && /^\/p\/[0-9a-f]{32}\.jpg$/.test(b.card) && owns(u)(b.card.slice(3, 35))
        ? b.card
        : null;
    const want = typeof b.handle === 'string' ? b.handle.trim().replace(/^@/, '').toLowerCase() : '';
    if (want && want !== p.slug) {
      may(p, want);
    }
    s.tx(() => {
      if (want && want !== p.slug) {
        setSlug(p, want);
      } else if (!p.slug) {
        setSlug(p, choose(d.name, p.id));
      }
      s.run(
        'UPDATE pages SET card=?,live=?,live_at=?,listed=?,find=? WHERE id=?',
        card,
        JSON.stringify(live),
        Date.now(),
        live.list ? 1 : 0,
        [live.name, live.job, live.town, live.line, ...live.services].join(' ').toLowerCase(),
        p.id,
      );
    });
    return state(u);
  },
  'POST /api/unpublish'(q, b, u) {
    need(u);
    s.run('UPDATE pages SET live=NULL,card=NULL,live_at=NULL,listed=0 WHERE user=?', u.id);
    sweep(u);
    return state(u);
  },
  'POST /api/slug'(q, b, u) {
    need(u);
    slow('sl' + u.id, 20, 60);
    const p = mine(u);
    const x = typeof b.slug === 'string' ? b.slug.trim().replace(/^@/, '').toLowerCase() : '';
    if (!p?.slug) {
      throw new No(400, 'Publish your page first.');
    }
    may(p, x);
    s.tx(() => setSlug(p, x));
    return state(u);
  },
  /* a free @name for somebody about to publish */
  'GET /api/name'(q, b, u) {
    slow('nm' + ip(q), 240, 10);
    const v = new URL('http://x' + q.url).searchParams.get('for') || '';
    const p = u && mine(u);
    return { name: choose(v.slice(0, 60), p?.id || '') };
  },
  /* messages from visitors. No account is needed to write; only the owner of the page can read. */
  'POST /api/message'(q, b) {
    if (b.site) {
      return { ok: 1 };
    }
    const p = bySlug(b.to);
    const l: Public | '' | null | undefined = p?.live && JSON.parse(p.live);
    if (!p || !l || !l.msg) {
      throw new No(404, 'This page does not take messages now.');
    }
    const name = str(b.name, 60);
    const reply = str(b.reply, 120);
    const text =
      typeof b.body === 'string'
        ? b.body
            .replace(/\r\n?/g, '\n')
            .replace(/[^\P{Cc}\n]|\p{Cf}/gu, '')
            .replace(/\n{3,}/g, '\n\n')
            .trim()
            .slice(0, 1000)
            .toWellFormed()
            .replace(/\ufffd$/, '')
        : '';
    const digits = reply.replace(/\D/g, '').length;
    if (!name) {
      throw new No(400, 'Add your name.', 'name');
    }
    if (!mailOk(reply) && !(/^[+\d\s().-]+$/.test(reply) && digits > 6 && digits < 16)) {
      throw new No(400, 'Add an email or phone number, so they can reply.', 'reply');
    }
    if (text.length < 2) {
      throw new No(400, 'Write your message.', 'body');
    }
    slow('ms' + ip(q), 8, 60);
    slow('mp' + p.id, 60, 60);
    if (s.count('SELECT count(*) n FROM messages WHERE page=?', p.id) >= 2000) {
      throw new No(429, 'This inbox is full.');
    }
    s.run(
      'INSERT INTO messages VALUES(?,?,?,?,?,?,?,0,0,0,0,0,?,?)',
      id(),
      p.id,
      name,
      reply,
      text,
      str(b.about, 60),
      Date.now(),
      SOON.includes(b.soon) ? b.soon : '',
      typeof b.via === 'string' && b.via && q.headers['sec-gpc'] !== '1' && q.headers.dnt !== '1'
        ? camefrom(b.via)
        : '',
    );
    return { ok: 1 };
  },
  'GET /api/messages'(q, b, u) {
    need(u);
    const p = mine(u);
    if (!p) {
      return { messages: [] };
    }
    const l = s.all(
      'SELECT id,name,reply,body,about,at,read,done,won,sent,nudged,soon,via FROM messages WHERE page=? ORDER BY at DESC LIMIT 200',
      p.id,
    );
    const d: Kept = JSON.parse(p.draft);
    const prices: Record<string, number> = {};
    for (const [k, v] of Object.entries(d.info || {})) {
      prices[k] = amount((v.p || '').match(/\d[\d.,]*/)?.[0] || '');
    }
    const who = (r: string) => (r.includes('@') ? r.toLowerCase().trim() : r.replace(/\D/g, '').slice(-9));
    const wrote = new Set<string>();
    /* the oldest first, so only the second message counts as writing again */
    for (const m of [...l].reverse()) {
      const k = who(m.reply);
      if (!m.done && !m.sent) {
        Object.assign(
          m,
          lead(m as Parameters<typeof lead>[0], {
            before: cal?.knows(u!.id, m.reply) ? 'booked' : wrote.has(k) ? 'wrote' : '',
            prices,
          }),
        );
      }
      wrote.add(k);
    }
    return { messages: l };
  },
  'POST /api/messages/read'(q, b, u) {
    need(u);
    const p = mine(u);
    if (p) {
      s.run('UPDATE messages SET read=1 WHERE page=? AND at<=?', p.id, Number.isFinite(b.to) ? b.to : 0);
    }
    return state(u);
  },
  'POST /api/messages/done'(q, b, u) {
    need(u);
    const p = mine(u);
    if (p && typeof b.id === 'string') {
      s.run('UPDATE messages SET done=? WHERE id=? AND page=?', b.done ? 1 : 0, b.id, p.id);
    }
    return state(u);
  },
  /* the owner answered. A second time means a follow-up went out. */
  'POST /api/messages/sent'(q, b, u) {
    need(u);
    const p = mine(u);
    if (p && typeof b.id === 'string') {
      if (b.on === false) {
        s.run('UPDATE messages SET sent=0,nudged=0 WHERE id=? AND page=?', b.id, p.id);
      } else {
        s.run(
          'UPDATE messages SET nudged=nudged+(sent>0),sent=?,done=0 WHERE id=? AND page=?',
          Date.now(),
          b.id,
          p.id,
        );
      }
    }
    const m =
      p &&
      typeof b.id === 'string' &&
      s.get('SELECT sent,nudged,done FROM messages WHERE id=? AND page=?', b.id, p.id);
    return { ...state(u), now: m || null };
  },
  /* what this conversation brought in. Only the owner sees it. */
  'POST /api/messages/won'(q, b, u) {
    need(u);
    const p = mine(u);
    const n = amount(b.sum);
    if (p && typeof b.id === 'string') {
      s.run(
        'UPDATE messages SET won=?,done=CASE WHEN ?>0 THEN 1 ELSE done END WHERE id=? AND page=?',
        n,
        n,
        b.id,
        p.id,
      );
    }
    return { ...state(u), won: n };
  },
  /* bring a page over. Reads it once, keeps nothing, and the person ticks what to use. */
  async 'POST /api/import'(q, b) {
    slow('im' + ip(q), 12, 60);
    slow('im', 200, 60);
    let r: bring.Found;
    try {
      /* the free websites Google closed in 2024 */
      const old = typeof b.google === 'string' ? str(b.google, 200) : '';
      if (b.google !== undefined) {
        if (old.length < 2) {
          throw new No(400, 'Type the name of your old site first.', 'google');
        }
        r = await bring.oldGoogle(old, R.help);
      } else if (typeof b.file === 'string' && b.file.length > (b.paste === true ? 3 : 20)) {
        const f = b.file.trim();
        r =
          b.paste === true && !/<a\b/i.test(f)
            ? bring.readText(f, R.help)
            : b.zip === true
              ? bring.readZip(Buffer.from(f, 'base64'), R.help)
              : f[0] === '{'
                ? bring.readJson(JSON.parse(f), R.help)
                : bring.googleSite(f, R.help) ||
                  bring.read(
                    f,
                    typeof b.url === 'string' && /^https?:/.test(b.url) ? b.url : 'https://web.archive.org/',
                    R.help,
                  );
      } else {
        const u = str(b.url, 500);
        if (u.length < 4) {
          throw new No(400, 'Paste a link first.', 'url');
        }
        if (/(^|[/.])tap\.bio(\/|$)/i.test(u)) {
          throw new No(
            400,
            'Tap Bio has closed and its old pages are empty, so nobody can read them. If you still have your links in a note, message or saved page, use “Paste your links” below.',
            'paste',
          );
        }
        const g = await bring.get(/^https?:\/\//i.test(u) ? u : 'https://' + u);
        if (!/html/.test(g.type)) {
          throw new No(400, 'That link is not a web page.', 'url');
        }
        const h = g.body.toString('utf8');
        r = bring.googleSite(h, R.help) || bring.read(h, g.url, R.help);
      }
    } catch (e) {
      if (e instanceof No) {
        throw e;
      }
      throw new No(
        400,
        e instanceof bring.Oops ? e.message : 'That page could not be read.',
        b.google === undefined ? 'url' : 'google',
      );
    }
    if ((b.paste === true || !r.name) && !r.more.length && !Object.keys(r.nets).some((k) => k !== 'web')) {
      throw new No(
        400,
        b.paste === true
          ? 'There are no links in that text yet.'
          : 'Nothing was found on that page. It may only load inside a browser.',
        b.paste === true ? 'paste' : 'url',
      );
    }
    const all = r.more.length;
    r.more = r.more.filter((m) => !safe.bad(m.u));
    if (safe.bad(r.nets.web || '')) {
      delete r.nets.web;
    }
    const pic = await bring.photo(r.pic);
    delete r.pic;
    if (r.pics) {
      r.pics = (await Promise.all(r.pics.map((x) => bring.photo(x)))).filter(Boolean).slice(0, 6);
    }
    return { ...r, photo: pic, left: all - r.more.length };
  },
  /* prove a website: a code on the page, or a TXT record */
  async 'POST /api/prove'(q, b, u) {
    need(u);
    const p = mine(u);
    const d: Kept | undefined = p && JSON.parse(p.draft);
    const web = d?.links?.web;
    const url = web && (/^https?:/i.test(web) ? web : 'https://' + web);
    const site = web && siteOf(web);
    if (!url || !site) {
      throw new No(400, 'Add your website first.');
    }
    const code = codeFor(u.id, site);
    if (!b.check) {
      return { code, site, sure: sureOf(u.id, d) };
    }
    slow('pv' + u.id, 20, 60);
    let ok: boolean;
    try {
      ok = await bring.holds(url, code);
    } catch (e) {
      throw new No(400, e instanceof bring.Oops ? e.message : 'That page could not be read.');
    }
    if (!ok) {
      throw new No(400, 'The code is not there yet. Save your website, then try again.');
    }
    s.run('INSERT OR REPLACE INTO proofs VALUES(?,?,?)', u.id, site, Date.now());
    return state(u);
  },
  /* start from somebody's page: only its looks and the usual services of that job, nothing personal */
  'GET /api/like'(q) {
    slow('lk' + ip(q), 120, 10);
    const p = bySlug(new URL('http://x' + q.url).searchParams.get('name'));
    const l: Public | '' | null | undefined = p?.live && JSON.parse(p.live);
    if (!p || !l) {
      throw new No(404, 'That page is not here now.');
    }
    const usual = new Set(R.offers(l.job));
    return {
      un: p.slug,
      job: usual.size ? l.job : '',
      look: l.look,
      tone: l.tone,
      font: l.font,
      shade: l.shade || '',
      round: l.round || '',
      edge: l.edge || '',
      room: l.room || '',
      services: l.services.filter((x) => usual.has(x)),
      books: !!cal?.about(p.user).on,
    };
  },
  /* a visit or a tap: only a number goes up. No cookie, no address, nothing about the visitor. */
  'POST /api/hit'(q, b, u) {
    if (q.headers['sec-gpc'] === '1' || q.headers.dnt === '1') {
      return { ok: 1 };
    }
    if (lim.over('hi' + ip(q), 240 * LIM, 6e5)) {
      return { ok: 1 };
    }
    const p = bySlug(b.name);
    if (!p?.live || p.user === u?.id) {
      return { ok: 1 };
    }
    if (b.kind === 'view') {
      hit(p.id, 'view');
      const f = typeof b.from === 'string' ? b.from.toLowerCase() : '';
      const n = f ? camefrom(f) : 'Typed, scanned or an app';
      hit(p.id, 'from', n);
    } else if (b.kind === 'tap' && R.labels(JSON.parse(p.live)).has(b.label)) {
      hit(p.id, 'tap', b.label);
    }
    return { ok: 1 };
  },
  'GET /api/stats'(q, b, u) {
    need(u);
    const p = mine(u);
    const n = new URL('http://x' + q.url).searchParams.get('days') === '30' ? 30 : 7;
    const from = day(Date.now() - (n - 1) * 864e5);
    const t0 = Date.parse(from);
    if (!p) {
      return { days: n, views: 0, taps: 0, touch: 0, paid: { n: 0, sum: 0 }, top: [], from: [], each: [] };
    }
    const sum = (k: string) =>
      s.count('SELECT coalesce(sum(n),0) n FROM hits WHERE page=? AND kind=? AND day>=?', p.id, k, from);
    const list = (k: string) =>
      s.all<{ label: string; n: number }>(
        'SELECT label,sum(n) n FROM hits WHERE page=? AND kind=? AND day>=? GROUP BY label ORDER BY n DESC LIMIT 12',
        p.id,
        k,
        from,
      );
    const top = list('tap');
    const e = new Map(
      s
        .all<{ day: string; n: number }>(
          "SELECT day,n FROM hits WHERE page=? AND kind='view' AND day>=?",
          p.id,
          from,
        )
        .map((x) => [x.day, x.n] as const),
    );
    const msgs = s.count('SELECT count(*) n FROM messages WHERE page=? AND at>=?', p.id, t0);
    const books = cal?.count(u.id, t0) || 0;
    const direct = top
      .filter((x) => ['Call', 'WhatsApp', 'Email'].includes(x.label))
      .reduce((a, x) => a + x.n, 0);
    const w = s.get<{ n: number; sum: number }>(
      'SELECT count(*) n,coalesce(sum(won),0) sum FROM messages WHERE page=? AND won>0 AND at>=?',
      p.id,
      t0,
    )!;
    const k = cal?.paid(u.id, t0) || { n: 0, sum: 0 };
    return {
      paid: { n: w.n + k.n, sum: Math.round((w.sum + k.sum) * 100) / 100 },
      days: n,
      views: sum('view'),
      taps: sum('tap'),
      touch: msgs + books + direct,
      msgs,
      books,
      direct,
      top: top.slice(0, 8),
      from: list('from').slice(0, 6),
      each: Array.from({ length: n }, (_, i) => {
        const d = day(t0 + i * 864e5);
        return [d, e.get(d) || 0];
      }),
    };
  },
  'POST /api/report'(q, b) {
    slow('rp' + ip(q), 6, 60);
    const p = bySlug(b.name);
    const why = ['fake', 'harm', 'scam', 'other'].includes(b.why) ? b.why : '';
    if (!why) {
      throw new No(400, 'Choose what is wrong.', 'why');
    }
    if (!p?.live) {
      throw new No(404, 'That page is not here now.');
    }
    s.run('INSERT INTO reports VALUES(?,?,?,?,?)', id(), p.id, why, str(b.note, 600), Date.now());
    log('page reported:', p.slug, why);
    return { ok: 1 };
  },
  /* these switches work straight away, without publishing */
  'POST /api/assist'(q, b, u) {
    need(u);
    const p = mine(u);
    if (!p) {
      throw new No(400, 'There is no page yet.');
    }
    const set = (j: string) => {
      const o = JSON.parse(j);
      if (typeof b.ai === 'boolean') {
        o.ai = b.ai;
      }
      if (typeof b.shy === 'boolean') {
        o.shy = b.shy;
      }
      if (TABLES.includes(b.stat) || b.stat === '') {
        o.stat = b.stat;
      }
      return JSON.stringify(o);
    };
    s.run(
      'UPDATE pages SET draft=?,live=?,rev=rev+1 WHERE id=?',
      set(p.draft),
      p.live ? set(p.live) : null,
      p.id,
    );
    return state(u);
  },
  /* try the assistant tools on your own page, before or after publishing */
  async 'POST /api/agent'(q, b, u) {
    need(u);
    slow('ag' + u.id, 120, 10);
    const p = mine(u);
    if (!p?.live) {
      throw new No(400, 'Publish your page first.');
    }
    const r = await agent.call(forAgent(p as LiveRow), str(b.tool, 40), b.args || {});
    if (!r) {
      throw new No(400, 'That is not possible on this page.');
    }
    return { answer: r.structuredContent || r.content[0]!.text };
  },
  'POST /api/messages/delete'(q, b, u) {
    need(u);
    const p = mine(u);
    if (p && typeof b.id === 'string') {
      s.run('DELETE FROM messages WHERE id=? AND page=?', b.id, p.id);
    }
    return state(u);
  },
  /* following: a visitor's own state on a page, then follow, list and remove */
  'GET /api/visit'(q, b, u) {
    const p = bySlug(new URL('http://x' + q.url).searchParams.get('name'));
    const my = !!u && p?.user === u.id;
    return {
      signed: !!u,
      mine: my,
      ...(my && p?.live && !same(JSON.parse(p.draft), p.live) ? { changed: true } : {}),
      following: !!u && !!p && !!s.get('SELECT 1 FROM follows WHERE who=? AND page=?', u.id, p.id),
    };
  },
  'POST /api/follow'(q, b, u) {
    need(u);
    slow('fo' + u.id, 120, 60);
    const p = bySlug(b.name);
    if (!p || (b.on && !p.live)) {
      throw new No(404, 'That page is not here now.');
    }
    if (p.user === u.id) {
      throw new No(400, 'This is your own page.');
    }
    if (b.on) {
      if (s.count('SELECT count(*) n FROM follows WHERE who=?', u.id) >= 2000) {
        throw new No(429, 'You follow as many people as Canopy allows.');
      }
      s.run('INSERT OR IGNORE INTO follows(who,page,at) VALUES(?,?,?)', u.id, p.id, Date.now());
    } else {
      s.run('DELETE FROM follows WHERE who=? AND page=? AND blocked=0', u.id, p.id);
    }
    const n = fans(p.id);
    return {
      following: !!b.on,
      fans: n ? n.toLocaleString('en') + (n === 1 ? ' follower' : ' followers') : '',
    };
  },
  'GET /api/people'(q, b, u) {
    need(u);
    const p = mine(u);
    const show = (x: LiveRow) => {
      const l: Public = JSON.parse(x.live);
      return { name: l.name, un: x.slug, job: R.at(l), photo: l.photo, at: x.live_at };
    };
    const on = 'p.live IS NOT NULL';
    return {
      following: s
        .all<LiveRow>(
          `SELECT p.slug,p.live,p.live_at FROM follows f JOIN pages p ON p.id=f.page WHERE f.who=? AND ${on} ORDER BY p.live_at DESC LIMIT 500`,
          u.id,
        )
        .map(show),
      followers: p
        ? s
            .all<LiveRow>(
              `SELECT p.slug,p.live,p.live_at FROM follows f JOIN pages p ON p.user=f.who WHERE f.page=? AND f.blocked=0 AND ${on} ORDER BY f.at DESC LIMIT 500`,
              p.id,
            )
            .map(show)
        : [],
      all: p ? fans(p.id) : 0,
    };
  },
  'POST /api/follower/remove'(q, b, u) {
    need(u);
    const p = mine(u);
    const x = bySlug(b.name);
    if (p && x) {
      s.run('UPDATE follows SET blocked=1 WHERE who=? AND page=?', x.user, p.id);
    }
    return state(u);
  },
};
