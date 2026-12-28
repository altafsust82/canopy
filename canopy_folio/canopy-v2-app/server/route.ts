/* Every address of Canopy that is not part of the app: published pages, pictures, sign-in, downloads, assistants. */
import fs from 'node:fs';
import type { IncomingMessage as Req, ServerResponse as Res } from 'node:http';
import path from 'node:path';
import { E } from '../src/page/index.ts';
import * as agent from './agent.ts';
import * as concierge from './concierge.ts';
import { id } from './auth.ts';
import { pub, type Kept, type Public } from './clean.ts';
import { badge, cv, idea, ideas, picks } from './club.ts';
import { csv, zip } from './export.ts';
import { label } from './label.ts';
import { easy } from './easy.ts';
import { health, statusPage } from './health.ts';
import * as site from './pages.ts';
import { partFor } from './parts.ts';
import { shortOf } from './shorts.ts';
import * as R from './render.ts';
import type { Sub } from './letters.ts';
import { signed } from './locker.ts';
import type { LiveRow, Message } from './store.ts';
import { API } from './api.ts';
import { need, quiet } from './talk.ts';
import {
  HEAD,
  LEARN,
  No,
  OPEN,
  QUIET,
  TYPE,
  asset,
  at,
  body,
  code,
  FILM,
  FRAMED,
  go,
  ip,
  json,
  learns,
  load,
  lost,
  near,
  ours,
  plain,
  send,
  slow,
  fresh,
  lim,
} from './web.ts';
import { HOME, LIM, base, log, phone, port, root, secure } from './settings.ts';
import {
  alive,
  booking,
  bySlug,
  cal,
  calV,
  called,
  family,
  fans,
  find,
  firmOf,
  forAgent,
  hit,
  kind,
  lent,
  mine,
  oidc,
  papers,
  pics,
  posts,
  s,
  ses,
  state,
  sureOf,
} from './kept.ts';

/* the app starts with the answer to "who is here" already inside, so nobody waits for a second trip */
const start = (q: Req, r: Res) => {
  const u = ses.who(q);
  return send(
    q,
    r,
    200,
    TYPE['.html'],
    load('/index.html')!
      .b.toString()
      .replace(
        '<div id="app">',
        `<script type="application/json" id="who">${JSON.stringify({ ...state(u), calv: calV?.() }).replace(/</g, '\\u003c')}</script><div id="app">`,
      ),
    { 'cache-control': 'no-store' },
  );
};

const lists = (page: string) =>
  csv(
    ['List', 'Name', 'Contact', 'Since', 'Told'],
    s
      .all('SELECT what,name,reply,at,told FROM joins WHERE page=? ORDER BY what,at', page)
      .map((x) => [
        x.what,
        x.name,
        x.reply,
        new Date(x.at).toISOString(),
        x.told ? new Date(x.told).toISOString() : '',
      ]),
  );

const when1 = (t: number) => (t ? new Date(t).toISOString() : '');
/** Who said yes to what, when and where: the proof some countries ask for. */
const subs = (page: string) =>
  csv(
    [
      ...['Email', 'Name', 'State', 'What they agreed to', 'Where'],
      ...['Signed up', 'Asked', 'Said yes', 'Stopped'],
    ],
    s
      .all<Sub>('SELECT * FROM subs WHERE page=? ORDER BY at', page)
      .map((x) => [
        ...[
          x.reply,
          x.name,
          { wait: 'Not confirmed', yes: 'Yes', no: 'Stopped', bad: 'Address does not work' }[x.state],
        ],
        ...[x.words, x.via, when1(x.at), when1(x.asked), when1(x.yes), when1(x.no)],
      ]),
  );

/* any website's assistant may ask, because this only reads what is public and never uses a sign-in */
const FREE = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'content-type, accept, mcp-protocol-version, mcp-session-id, authorization',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
  'access-control-expose-headers': 'ratelimit, retry-after',
};
/** How often one place may ask in ten minutes. Assistants that say who they are may ask more. */
const often = (ua: string) => (family(ua) ? 240 : 80);
/** One question from an assistant, one answer. `page` has a limit of its own, so one page is never overrun. */
const ask = async (
  q: Req,
  r: Res,
  to: (ua: string, by: string) => Parameters<typeof agent.rpc>[0],
  page = '',
): Promise<any> => {
  const M = q.method || 'GET';
  if (M === 'OPTIONS') {
    r.writeHead(204, { ...HEAD, ...FREE });
    r.end();
    return null;
  }
  if (M !== 'POST') {
    json(q, r, 405, { error: 'Send a POST request.' }, { ...FREE, allow: 'POST, OPTIONS' });
    return null;
  }
  const ua = q.headers['user-agent'] || '';
  const who = family(ua);
  const k = 'mc' + who + ip(q);
  const most = often(ua) * LIM;
  const full = lim.over(k, most, 6e5) || (page && lim.over('mp' + page, 6000 * LIM, 864e5));
  const { left, reset } = lim.left(k, most);
  const head = { ...FREE, ratelimit: `limit=${most}, remaining=${left}, reset=${reset}` };
  const no = (status: number, code: number, message: string, h = {}) => {
    json(q, r, status, { jsonrpc: '2.0', id: null, error: { code, message } }, { ...head, ...h });
    return null;
  };
  if (full) {
    return no(429, -32029, `Too many questions. Try again in ${left ? 'an hour' : reset + ' seconds'}.`, {
      'retry-after': String(left ? 3600 : reset),
    });
  }
  let m: any;
  try {
    m = JSON.parse((await body(q, 4e4)).toString());
  } catch {
    return no(400, -32700, 'That could not be read.');
  }
  const a = await agent.rpc(to(ua, who), m);
  if (a) {
    json(q, r, 200, a, head);
  } else {
    r.writeHead(202, { ...HEAD, ...head });
    r.end();
  }
  return m?.method === 'tools/call'
    ? { tool: m.params?.name, ok: !!a && 'result' in a && !(a.result as { isError?: boolean }).isError }
    : null;
};

export const route = async (q: Req, r: Res): Promise<unknown> => {
  const H = q.headers.host || '';
  if (!ours(H)) {
    throw new No(421, 'This address does not belong to this Canopy.');
  }
  const u = new URL('http://x' + q.url);
  const p = u.pathname;
  const M = q.method || 'GET';
  if (
    !['GET', 'HEAD'].includes(M) &&
    !/^\/(mcp|[\w-]{3,40}\/(mcp|llms\.txt|canopy\.json)|news\/(yes|no)\/[\w-]{16,40}\/[\w-]{27})$/.test(p)
  ) {
    const o = q.headers.origin;
    if (
      !o ||
      new URL(o).host !== H ||
      (H.toLowerCase() === HOME.host && new URL(o).protocol !== HOME.protocol)
    ) {
      throw new No(403, 'This request did not come from Canopy.');
    }
  }
  const me = p.startsWith('/api/') ? ses.who(q) : null;
  const as = q.headers['x-canopy-who'];
  /* two accounts in two tabs: what was typed for one never lands in the other */
  if (as && me && me.id !== as) {
    throw new No(409, 'Another account is signed in now.', 'who');
  }
  const f = API[`${M} ${p}`];
  if (f) {
    let b: unknown = {};
    if (M !== 'GET') {
      const t = q.headers['content-type'] || '';
      if (p === '/api/photo') {
        if (t !== 'image/jpeg') {
          throw new No(415, 'Send a JPG photo.');
        }
        need(me);
        b = await body(q, 15e5);
      } else if (p === '/api/partcard') {
        if (t !== 'image/jpeg') {
          throw new No(415, 'Send a JPG picture.');
        }
        need(me);
        b = await body(q, 4e5);
      } else if (p === '/api/attach') {
        if (!/^(application\/pdf|image\/(jpeg|png))$/.test(t)) {
          throw new No(415, 'Choose a photo or a PDF.');
        }
        slow('au' + ip(q), 20, 60);
        b = await body(q, 5.2e6);
      } else if (p === '/api/file') {
        if (!/^(application\/pdf|audio\/)/.test(t)) {
          throw new No(415, 'Choose a PDF, an MP3 or an M4A file.');
        }
        need(me);
        slow('fu' + me.id, 40, 60);
        b = await body(q, 10.4e6);
      } else {
        if (!t.startsWith('application/json')) {
          throw new No(415, 'Send JSON.');
        }
        try {
          b = JSON.parse(
            (await body(q, p === '/api/import' ? 5e6 : p === '/api/draft' ? 16e4 : 4e4)).toString(),
          );
        } catch (e) {
          throw e instanceof No ? e : new No(400, 'That could not be read.');
        }
        if (!b || typeof b !== 'object') {
          b = {};
        }
      }
    }
    const o = await f(q, b, me);
    return Array.isArray(o) ? json(q, r, 200, o[0], o[1]) : json(q, r, 200, o);
  }
  /* assistants: open to every origin, because it only reads what is public and never uses a sign-in */
  const ag = p.match(/^\/([\w-]{3,40})\/(mcp|llms\.txt|canopy\.json)$/);
  if (ag) {
    const x = bySlug(ag[1]);
    const free = FREE;
    if (M === 'OPTIONS') {
      return ask(q, r, () => null as never);
    }
    if (!x?.live || JSON.parse(x.live).ai === false) {
      return json(q, r, 404, { error: 'Assistants are not available for this page.' }, free);
    }
    if (learns(q) && JSON.parse(x.live).shy) {
      return json(
        q,
        r,
        403,
        { error: 'The owner does not allow this page to be used for AI training.' },
        { ...free, ...QUIET },
      );
    }
    const v = forAgent(x as LiveRow);
    if (ag[2] !== 'mcp') {
      return ['GET', 'HEAD'].includes(M)
        ? ag[2] === 'llms.txt'
          ? (called(x.id, q.headers['user-agent'] || '', 'read the page', true),
            fresh(q, r, 'text/markdown; charset=utf-8', agent.llms(v), free))
          : fresh(q, r, TYPE['.json']!, JSON.stringify(agent.manifest(v)), free)
        : json(q, r, 405, { error: 'Not allowed.' }, free);
    }
    const did = await ask(q, r, (_, by) => agent.onPage(v, by), x.id);
    if (did) {
      hit(x.id, 'from', 'AI assistants');
      called(
        x.id,
        q.headers['user-agent'] || '',
        agent.tools(v).find((y) => y.name === did.tool)?.name || 'an unknown tool',
        did.ok,
      );
    }
    return undefined;
  }
  if (p === '/mcp') {
    return ask(q, r, concierge.concierge);
  }
  if (p === '/api/export') {
    need(me);
    const w = me;
    const g = mine(w);
    if (!g || !['GET', 'HEAD'].includes(M)) {
      throw new No(400, 'There is no page to download yet.');
    }
    slow('ex' + w.id, 10, 60);
    const l: Public = g.live ? JSON.parse(g.live) : pub(JSON.parse(g.draft));
    const d: Kept = JSON.parse(g.draft);
    const url = g.slug ? `${at()}/${g.slug}` : at();
    const when = (t: number) => new Date(t).toISOString();
    const rd = (f: string) => fs.readFileSync(path.join(root, f));
    const keep = [...new Set([...pics(l), ...pics(d)])];
    const files: [string, string | Buffer][] = [];
    /* outside Canopy nothing can ask for a code or a name, so those parts stay out of the page. The files themselves are all here. */
    const plainly = kind<Public>(l);
    plainly.extra = plainly.extra
      ?.filter((b) => !b.lock)
      .map((b) => (b.k === 'file' ? { ...b, l: b.l.filter((y) => !y.b) } : b));
    let h = R.html(plainly, { base: at(), url, at: g.live_at || Date.now(), un: g.slug || 'page' });
    const fonts = [...h.matchAll(/href="\/build\/fonts\.css"/g)].length > 0;
    h = h
      .replace(/<script src="\/public\.js"[^>]*><\/script>/, '')
      .replace(/<dialog[^]*?<\/dialog>/g, '')
      .replace(/<div class="ptop">[^]*?<\/div>/, '')
      .replace(/<button data-report[^>]*>[^<]*<\/button>/, '')
      .replace(/<meta property="og:image[^>]*>/g, '')
      .replace(/<a [^>]*href="(?:#message|\/[^"]*\/book[^"]*)"[^>]*>([^]*?)<\/a>/g, '')
      .replaceAll('"/p/', '"photos/')
      .replaceAll('"/f/', '"files/')
      .replaceAll('"/public.css', '"public.css')
      .replaceAll('"/build/', '"build/')
      .replaceAll(`"/${g.slug || 'page'}/icon.svg`, '"icon.svg')
      .replace(/<a href="[^"]*\?easy=1"[^>]*>[^<]*<\/a>/, '')
      .replaceAll('(/profiles/', '(profiles/')
      .replaceAll('"/profiles/', '"profiles/');
    files.push(
      ['index.html', h],
      ['public.css', rd('public.css')],
      ['icon.svg', R.badge(l)],
      ['fonts/host-grotesk.woff2', rd('fonts/host-grotesk.woff2')],
    );
    if (fonts) {
      files.push(['build/fonts.css', rd('build/fonts.css')]);
      for (const f of fs.readdirSync(path.join(root, 'profiles/fonts'))) {
        files.push(['profiles/fonts/' + f, rd('profiles/fonts/' + f)]);
      }
    }
    if (h.includes('impasto')) {
      files.push(['profiles/img/impasto.webp', rd('profiles/img/impasto.webp')]);
    }
    for (const k of keep) {
      const f = s.get('SELECT bytes FROM photos WHERE id=? AND user=?', k.slice(3, 35), w.id);
      if (f) {
        files.push(['photos/' + k.slice(3), Buffer.from(f.bytes)]);
      }
    }
    for (const k of new Set([...papers(l), ...papers(d)])) {
      const f = s.get('SELECT bytes FROM files WHERE id=? AND user=?', k.slice(3, 35), w.id);
      if (f) {
        files.push(['files/' + k.slice(3), Buffer.from(f.bytes)]);
      }
    }
    for (const f of s.all('SELECT id,kind,bytes FROM attach WHERE page=? AND message IS NOT NULL', g.id)) {
      files.push([`sent to you/${f.id}.${f.kind}`, Buffer.from(f.bytes)]);
    }
    files.push(
      [
        'page.json',
        JSON.stringify(
          { page: g.live ? R.json(l, { base: at(), url, at: g.live_at!, un: g.slug! }) : null, draft: d },
          null,
          2,
        ),
      ],
      [
        'messages.csv',
        csv(
          [
            'When',
            'Name',
            'Reply to',
            'Message',
            'About',
            'Needed',
            'Came from',
            'You answered',
            'Finished',
            'Brought in',
            'Your note',
            ...['Form', 'Day', 'Tags', 'Post or advert', 'Written with', 'Agreed to'],
          ],
          s
            .all<Message>('SELECT * FROM messages WHERE page=? ORDER BY at', g.id)
            .map((m) => [
              when(m.at),
              m.name,
              m.reply,
              m.body,
              m.about,
              { now: 'This week', month: 'This month', look: 'Just asking' }[m.soon as string] || '',
              m.via,
              m.sent ? when(m.sent) : '',
              m.done ? 'Yes' : 'No',
              m.won || '',
              m.note,
              ...[m.form, m.day, String(m.tags).split('\n').join(', '), m.camp, m.bot],
              String(m.okay).includes('news') ? 'An answer, and news' : 'An answer',
            ]),
        ),
      ],
      ['waiting lists.csv', lists(g.id)],
      ['news list and consent.csv', subs(g.id)],
      [
        'guest book and reviews.csv',
        csv(
          ['When', 'Kind', 'Name', 'Words', 'Stars', 'Your answer', 'On your page'],
          s
            .all(
              "SELECT at,'Note' k,name,body,'' stars,answer,shown FROM notes WHERE page=? UNION ALL SELECT at,'Review',name,body,stars,'',shown FROM reviews WHERE page=? AND at>0 ORDER BY 1",
              g.id,
              g.id,
            )
            .map((x) => [when(x.at), x.k, x.name, x.body, x.stars, x.answer, x.shown ? 'Yes' : 'No']),
        ),
      ],
      [
        'bookings.csv',
        csv(
          [
            ...['Start', 'End', 'Visit', 'Extras', 'With', 'People', 'Where', 'Name', 'Contact', 'Address'],
            ...[
              'Answers',
              'Note',
              'Your note',
              'Status',
              'Came',
              'Price',
              'Brought in',
              'Came from',
              'Post or advert',
            ],
          ],
          (cal?.list(w.id) || []).map((b) => [
            when(b.start),
            when(b.end),
            b.kind || 'Blocked',
            b.extras,
            b.staff,
            b.kind ? b.people : '',
            b.place,
            b.name,
            b.reply,
            b.addr,
            b.answers,
            b.note,
            b.client,
            { ok: 'Confirmed', ask: 'Waiting for your answer', off: 'Cancelled' }[b.status],
            { came: 'Yes', missed: 'No', '': '' }[b.came],
            b.price || '',
            b.paid || '',
            b.via || '',
            b.camp || '',
          ]),
        ),
      ],
      [
        'Read me.txt',
        'This is everything you have on Canopy.\r\n\r\nindex.html   your page. Open it in any browser, or put this folder on any web host.\r\npage.json    the same page as data\r\nmessages.csv and bookings.csv   open them in Excel, Numbers or Google Sheets\r\nphotos       your pictures\r\nfiles        your PDFs and sound files\r\nsent to you  pictures and PDFs that came with requests\r\n\r\nThe message form and online booking need Canopy, so they are left out here.\r\n',
      ],
    );
    return send(q, r, 200, 'application/zip', zip(files), {
      'content-disposition': 'attachment; filename="my-canopy-page.zip"',
      'cache-control': 'no-store',
    });
  }
  if (p === '/api/lists.csv') {
    need(me);
    const g = mine(me);
    if (!g || !['GET', 'HEAD'].includes(M)) {
      throw new No(400, 'There are no lists yet.');
    }
    slow('ex' + me.id, 10, 60);
    return send(q, r, 200, 'text/csv; charset=utf-8', lists(g.id), {
      'content-disposition': 'attachment; filename="waiting-lists.csv"',
      'cache-control': 'no-store',
    });
  }
  if (p === '/api/news.csv') {
    need(me);
    const g = mine(me);
    if (!g || !['GET', 'HEAD'].includes(M)) {
      throw new No(400, 'There is no list yet.');
    }
    slow('ex' + me.id, 10, 60);
    return send(q, r, 200, 'text/csv; charset=utf-8', subs(g.id), {
      'content-disposition': 'attachment; filename="news-list.csv"',
      'cache-control': 'no-store',
    });
  }
  if (p === '/api/numbers.csv') {
    need(me);
    const g = mine(me);
    if (!g || !['GET', 'HEAD'].includes(M)) {
      throw new No(400, 'There are no numbers yet.');
    }
    slow('ex' + me.id, 10, 60);
    const what: Record<string, string> = {
      view: 'Visits',
      tap: 'Taps',
      from: 'Came from',
      camp: 'Post or advert',
    };
    return send(
      q,
      r,
      200,
      'text/csv; charset=utf-8',
      csv(
        ['Day', 'What', 'Which', 'How many'],
        s
          .all('SELECT day,kind,label,n FROM hits WHERE page=? ORDER BY day,kind,n DESC', g.id)
          .map((x) => [x.day, what[x.kind] || x.kind, x.label, x.n]),
      ),
      { 'content-disposition': 'attachment; filename="canopy-numbers.csv"', 'cache-control': 'no-store' },
    );
  }
  if (cal && /^\/(api\/)?cal\//.test(p)) {
    let b: unknown = {};
    if (!['GET', 'HEAD'].includes(M)) {
      if (!(q.headers['content-type'] || '').startsWith('application/json')) {
        throw new No(415, 'Send JSON.');
      }
      try {
        b = JSON.parse((await body(q, p === '/api/cal/rules' ? 2e5 : 4e4)).toString());
      } catch (e) {
        throw e instanceof No ? e : new No(400, 'That could not be read.');
      }
    }
    const w = ses.who(q);
    const m = w && mine(w);
    const o = await cal.handle({
      method: M,
      path: p,
      query: Object.fromEntries(u.searchParams),
      body: b,
      owner: w?.id,
      ip: ip(q),
      base: at(),
      name: m ? JSON.parse(m.draft).name : '',
      quiet: quiet(q),
    });
    if (!o) {
      return lost(q, r);
    }
    return o.json ? json(q, r, o.status, o.json) : send(q, r, o.status, o.type!, (o.file || o.text)!, o.head);
  }
  if (p.startsWith('/api/')) {
    throw new No(404, 'Nothing here.');
  }
  if (!['GET', 'HEAD'].includes(M) && !(M === 'POST' && (p.startsWith('/news/') || p === '/ideas'))) {
    throw new No(405, 'Not allowed.');
  }
  const a = p.match(/^\/auth\/([a-z]+)(\/callback)?$/);
  if (a) {
    const k = a[1]!;
    const mark = secure ? '__Host-canopy-go' : 'canopy-go';
    const set = (v: string, n: number) =>
      `${mark}=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${n}${secure ? '; Secure' : ''}`;
    if (!oidc.has(k) || at() !== base) {
      return go(r, '/?auth=off');
    }
    try {
      if (!a[2]) {
        slow('oa' + ip(q), 40, 15);
        const x = await oidc.begin(k, ses.who(q)?.id);
        return go(r, x.url, { 'set-cookie': set(x.state, 600) });
      }
      const st = u.searchParams.get('state') || '';
      const kept = (q.headers.cookie || '')
        .split(/;\s*/)
        .find((c) => c.startsWith(mark + '='))
        ?.slice(mark.length + 1);
      if (!st || st !== kept) {
        return go(r, '/?auth=failed');
      }
      if (u.searchParams.get('error') || !u.searchParams.get('code')) {
        return go(r, '/?auth=cancelled', { 'set-cookie': set('', 0) });
      }
      const c = await oidc.finish(k, st, u.searchParams.get('code')!);
      const has = s.get<{ user: string }>('SELECT user FROM identities WHERE provider=? AND sub=?', k, c.sub);
      const me = ses.who(q);
      if (c.user) {
        if (!me || me.id !== c.user) {
          return go(r, '/?auth=failed', { 'set-cookie': set('', 0) });
        }
        if (has && has.user !== me.id) {
          return go(r, '/?auth=used', { 'set-cookie': set('', 0) });
        }
        if (!has) {
          s.run('INSERT INTO identities VALUES(?,?,?)', k, c.sub, me.id);
        }
        firmOf(me.id, c.firm);
        return go(r, '/?auth=linked', { 'set-cookie': set('', 0) });
      }
      let who = has?.user;
      if (!who) {
        /* an account made with a password is never joined by email alone: its owner must sign in and connect it */
        if (!c.email) {
          return go(r, '/?auth=noemail', { 'set-cookie': set('', 0) });
        }
        if (s.get('SELECT 1 FROM users WHERE email=?', c.email)) {
          return go(r, '/?auth=exists', { 'set-cookie': set('', 0) });
        }
        const fresh = (who = id());
        s.tx(() => {
          s.run('INSERT INTO users(id,email,pass,created) VALUES(?,?,?,?)', fresh, c.email, null, Date.now());
          s.run('INSERT INTO identities VALUES(?,?,?)', k, c.sub, fresh);
        });
      }
      firmOf(who, c.firm);
      return go(r, '/?auth=ok', { 'set-cookie': [ses.start(who), set('', 0)] });
    } catch (e) {
      if (e instanceof No) {
        throw e;
      }
      log('sign-in with', k, 'failed:', (e as Error).message);
      return go(r, '/?auth=failed');
    }
  }
  if (p === '/') {
    return start(q, r);
  }
  if (p === '/canopy-v2-app' || p === '/canopy-v2-app/') {
    return go(r, '/');
  }
  if (OPEN.test(p)) {
    return asset(q, r, p, u.searchParams.get('v')) || lost(q, r);
  }
  /* the picture of one part. It never changes: a new picture has a new address */
  const pc = p.match(/^\/c\/([0-9a-f]{32})\.jpg$/);
  if (pc) {
    const x = s.get<{ bytes: Uint8Array; live: string | null }>(
      'SELECT c.bytes,g.live FROM cards c JOIN pages g ON g.id=c.page WHERE c.id=?',
      pc[1]!,
    );
    const l: Public | null = x?.live ? JSON.parse(x.live) : null;
    if (!l || l.adult) {
      return lost(q, r);
    }
    if (l.shy && learns(q)) {
      return send(
        q,
        r,
        403,
        TYPE['.txt'],
        'The owner does not allow this picture to be used for AI training.\n',
        QUIET,
      );
    }
    return send(q, r, 200, 'image/jpeg', Buffer.from(x!.bytes), {
      'cross-origin-resource-policy': 'cross-origin',
      'cache-control': 'public, max-age=300',
      ...(l.shy ? QUIET : {}),
    });
  }
  const ph = p.match(/^\/p\/([0-9a-f]{32})\.jpg$/);
  if (ph) {
    const x = s.get<{ user: string; bytes: Uint8Array; live: string | null; card: string | null }>(
      'SELECT f.user,f.bytes,g.live,g.card FROM photos f LEFT JOIN pages g ON g.user=f.user WHERE f.id=?',
      ph[1]!,
    );
    const pubd = x?.live && pics(JSON.parse(x.live), x.card).includes(p);
    if (!x || (!pubd && ses.who(q)?.id !== x.user)) {
      return lost(q, r);
    }
    const shy = !!x.live && pubd && !!JSON.parse(x.live).shy;
    if (shy && learns(q)) {
      return send(
        q,
        r,
        403,
        TYPE['.txt'],
        'The owner does not allow this picture to be used for AI training.\n',
        QUIET,
      );
    }
    const same = pubd && q.headers['if-none-match'] === `"${ph[1]}${shy ? '-n' : ''}"`;
    const h = {
      'cross-origin-resource-policy': pubd ? 'cross-origin' : 'same-origin',
      'cache-control': pubd ? 'public, max-age=300' : 'private, no-store',
      ...(shy ? QUIET : {}),
      ...(pubd ? { etag: `"${ph[1]}${shy ? '-n' : ''}"` } : {}),
    };
    if (same) {
      r.writeHead(304, { ...HEAD, ...h });
      return r.end();
    }
    return send(
      q,
      r,
      200,
      'image/jpeg',
      shy ? label(x.bytes, JSON.parse(x.live!).name) : Buffer.from(x.bytes),
      h,
    );
  }
  /* a small picture beside a post. Canopy keeps it, so the other website never learns who looks. */
  const th = p.match(/^\/t\/([\w-]{16,40})$/);
  if (th) {
    const x = posts.picture(th[1]!);
    return x
      ? send(q, r, 200, x.kind, Buffer.from(x.bytes), {
          'cache-control': 'public, max-age=604800, immutable',
        })
      : lost(q, r);
  }
  /* a file somebody sent with a request: for the owner of the page only */
  const af = p.match(/^\/a\/([\w-]{16,40})$/);
  if (af) {
    const w = ses.who(q);
    const x =
      w &&
      s.get<{ kind: 'jpg'; bytes: Uint8Array }>(
        'SELECT a.kind,a.bytes FROM attach a JOIN pages g ON g.id=a.page WHERE a.id=? AND g.user=?',
        af[1]!,
        w.id,
      );
    if (!x) {
      return lost(q, r);
    }
    return send(
      q,
      r,
      200,
      { jpg: 'image/jpeg', png: 'image/png', pdf: 'application/pdf' }[x.kind],
      Buffer.from(x.bytes),
      {
        'content-disposition': `inline; filename="file.${x.kind}"`,
        'cache-control': 'private, no-store',
        'x-robots-tag': 'noindex, noai',
        /* a stranger made it, so it may not run or load anything */
        ...(x.kind === ('pdf' as string)
          ? {}
          : {
              'content-security-policy':
                "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; sandbox",
            }),
      },
    );
  }
  /* a link from an email: yes to news, or no more of it. Programs that look at links first change nothing, because only the
     button counts. Mail programs with their own "unsubscribe" button send the same. */
  const nw = p.match(/^\/news\/(yes|no)\/([\w-]{16,40})\/([\w-]{27})$/);
  if (nw) {
    slow('nw' + ip(q), 60, 10);
    const [, how, k, sig] = nw as unknown as [string, 'yes' | 'no', string, string];
    const x =
      signed('news ' + how, k, sig) &&
      s.get('SELECT b.state,g.slug,g.live,g.draft FROM subs b JOIN pages g ON g.id=b.page WHERE b.id=?', k);
    if (!x) {
      return lost(q, r);
    }
    if (M === 'POST') {
      await body(q, 2e3);
      /* a yes counts only while they are asked. After a "no" they sign up again on the page. */
      if (how === 'yes') {
        s.run("UPDATE subs SET state='yes',yes=? WHERE id=? AND state='wait'", Date.now(), k);
      } else {
        s.run("UPDATE subs SET state='no',no=? WHERE id=? AND state<>'no'", Date.now(), k);
      }
      x.state = s.get('SELECT state FROM subs WHERE id=?', k)!.state;
    }
    const l: Public = JSON.parse(x.live || x.draft);
    const name = E(l.name);
    const face = l.photo ? `<img alt="" src="${E(l.photo)}">` : '';
    const open = x.live ? `<p><a class="b" href="/${x.slug}">Open the page</a></p>` : '';
    r.setHeader('x-robots-tag', 'noindex');
    r.setHeader('referrer-policy', 'no-referrer');
    return plain(
      q,
      r,
      200,
      'News from ' + l.name,
      `<div class="nws2">${face}${
        how === 'yes'
          ? x.state === 'yes'
            ? `<h1>You are in</h1><p>You get news from ${name} by email. Every one has a link to stop.</p>${open}`
            : x.state === 'wait'
              ? `<h1>News from ${name}</h1><p>One tap, and you get it by email. Every one has a link to stop.</p><form method="post"><button class="b">Yes, I want news</button></form>`
              : `<h1>This link is not in use any more</h1><p>You can sign up again on the page.</p>${open}`
          : x.state === 'no'
            ? `<h1>No more news</h1><p>${name} cannot send you news any more. Answers to your own messages and bookings still reach you.</p>${open}`
            : `<h1>No more news from ${name}?</h1><p>Your address then stays off the list for good, unless you sign up again.</p><form method="post"><button class="b">Stop the news</button></form>`
      }</div>`,
    );
  }
  const rv = p.match(/^\/review\/([\w-]{16,40})$/);
  if (rv) {
    slow('rw' + ip(q), 60, 10);
    const x = s.get(
      'SELECT v.at,v.name,g.slug,g.live FROM reviews v JOIN pages g ON g.id=v.page WHERE v.code=?',
      rv[1]!,
    );
    if (!x?.live) {
      return lost(q, r);
    }
    const l: Public = JSON.parse(x.live);
    r.setHeader('x-robots-tag', 'noindex');
    r.setHeader('referrer-policy', 'no-referrer');
    return plain(
      q,
      r,
      200,
      'Write about ' + l.name,
      x.at
        ? `<h1>Thank you</h1><p>Your review for ${E(l.name)} is in. This link works once.</p><p><a class="b" href="/${x.slug}">Open the page</a></p>`
        : `<form id="rvf" class="rvw" data-code="${E(rv[1]!)}" data-slug="${E(x.slug)}" data-name="${E(l.name)}" novalidate>${l.photo ? `<img alt="" src="${E(l.photo)}">` : ''}<h1>How was it with ${E(l.name)}?</h1><fieldset><legend>Your stars</legend>${[5, 4, 3, 2, 1].map((n) => `<input type="radio" name="stars" value="${n}" id="st${n}"><label for="st${n}"><span>${n} out of 5</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.600l2.900 6 6.500.900-4.700 4.600 1.100 6.500L12 17.500l-5.800 3.100 1.100-6.500L2.600 9.500l6.500-.900z"/></svg></label>`).join('')}</fieldset><label class="tx"><span>A few words</span><textarea name="body" rows="4" maxlength="500"></textarea></label><label class="tx"><span>Your name, as it will show</span><input name="name" maxlength="40" autocomplete="given-name" value="${E(String(x.name).split(/\s+/)[0]!)}"></label><p class="me" role="alert"></p><button class="b">Send review</button><small>${E(l.name)} chooses if it shows, but can never change your words.</small></form><script src="/public.js" defer></script>`,
    );
  }
  const fl = p.match(/^\/f\/([0-9a-f]{32})\.(pdf|mp3|m4a)$/);
  if (fl) {
    const x = s.get<{ user: string; kind: string; bytes: Uint8Array; live: string | null }>(
      'SELECT f.user,f.kind,f.bytes,g.live FROM files f LEFT JOIN pages g ON g.user=f.user WHERE f.id=?',
      fl[1]!,
    );
    const live: Public | null = x?.live ? JSON.parse(x.live) : null;
    const free = papers(live, true).includes(p);
    const ok =
      !!x &&
      x.kind === fl[2] &&
      (free ||
        (papers(live).includes(p) && lent(p, u.searchParams.get('k') || '')) ||
        ses.who(q)?.id === x.user);
    if (!ok) {
      return lost(q, r);
    }
    if (live?.shy && learns(q)) {
      return send(
        q,
        r,
        403,
        TYPE['.txt'],
        'The owner does not allow this file to be used for AI training.\n',
        QUIET,
      );
    }
    const b = Buffer.from(x.bytes);
    const h = {
      'content-disposition': 'inline',
      'accept-ranges': 'bytes',
      'cache-control': free ? 'public, max-age=300' : 'private, no-store',
      'x-robots-tag': free && live?.list && !live.shy ? null : 'noindex, noai',
    };
    const type = TYPE[('.' + x.kind) as '.pdf'];
    /* a player asks for a piece at a time */
    const w = /^bytes=(\d*)-(\d*)$/.exec(q.headers.range || '');
    if (w && (w[1] || w[2])) {
      const from = w[1] ? +w[1] : Math.max(0, b.length - +w[2]!);
      const to = w[1] && w[2] ? Math.min(+w[2], b.length - 1) : b.length - 1;
      if (from > to) {
        return send(q, r, 416, TYPE['.txt'], '', { ...h, 'content-range': `bytes */${b.length}` });
      }
      return send(q, r, 206, type, b.subarray(from, to + 1), {
        ...h,
        'content-range': `bytes ${from}-${to}/${b.length}`,
      });
    }
    return send(q, r, 200, type, b, h);
  }
  if (p === '/phone') {
    if (!/^(::1|127\.|::ffff:127\.)/.test(q.socket.remoteAddress || '')) {
      return lost(q, r);
    }
    const l = near();
    return plain(
      q,
      r,
      200,
      'Open Canopy on your phone',
      !phone
        ? '<h1>Phone mode is off</h1><p>Close Canopy, then start it with Start-Canopy-Phone.cmd.</p>'
        : !l.length
          ? '<h1>No network found</h1><p>Join your Wi-Fi or your phone’s hotspot, then refresh this page.</p>'
          : `<h1>Scan with your phone</h1><p>Your phone must be on the same Wi-Fi as this computer, or this computer on your phone’s hotspot.</p>${l
              .slice(0, 3)
              .map(
                (x) =>
                  `<div class="qr">${code(`http://${x.ip}:${port}/`)}<p><b>http://${x.ip}:${port}</b><br>${E(x.n)}</p></div>`,
              )
              .join(
                '',
              )}<p>If you change network, refresh this page for a new code.</p><p>Do this only on Wi-Fi you trust, such as home. Everyone on it can open this address, and it has no lock like https yet. Close Canopy when you finish.</p>`,
    );
  }
  if (p === '/robots.txt') {
    return send(
      q,
      r,
      200,
      TYPE['.txt'],
      `User-agent: *\nDisallow: /api/\nDisallow: /auth/\n${((l: { slug: string }[]) => (l.length ? `\n${LEARN.map((n) => 'User-agent: ' + n).join('\n')}\nDisallow: /api/\nDisallow: /auth/\nDisallow: /p/\n${l.map((x) => `Disallow: /${x.slug}$\nDisallow: /${x.slug}/\nDisallow: /${x.slug}.json\n`).join('')}\n` : ''))(s.all<{ slug: string }>('SELECT slug FROM pages WHERE listed=1 AND live LIKE \'%"shy":true%\' ORDER BY live_at DESC LIMIT 4000'))}Sitemap: ${at()}/sitemap.xml\n`,
    );
  }
  if (p === '/sitemap.xml') {
    return send(
      q,
      r,
      200,
      TYPE['.xml'],
      `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${E(at())}/directory</loc></url>${s
        .all<LiveRow>(
          'SELECT slug,live_at FROM pages WHERE listed=1 AND live IS NOT NULL ORDER BY live_at DESC LIMIT 40000',
        )
        .map(
          (x) =>
            `<url><loc>${E(at())}/${x.slug}</loc><lastmod>${new Date(x.live_at).toISOString()}</lastmod></url>`,
        )
        .join('')}</urlset>`,
    );
  }
  if (p === '/llms.txt') {
    return send(
      q,
      r,
      200,
      TYPE['.txt'],
      `# Canopy\n\nPages for people and small businesses: who they are, what they offer and how to reach them.\n\n- Tools for assistants (MCP): ${at()}/mcp. Search pages, read them, and prepare a message, a request or a booking that a person confirms.\n- Search listed pages: ${at()}/directory.json?q=plumber+leeds\n- Any page as data: add .json to its address, for example ${at()}/name.json\n`,
    );
  }
  if (p === '/.well-known/canopy.json') {
    return json(
      q,
      r,
      200,
      {
        version: '1.0',
        name: 'Canopy',
        about:
          'Pages of people and small businesses. Each page can be read by assistants, and can prepare a message or booking that a person confirms.',
        directory: at() + '/directory.json?q={words}',
        ...concierge.about(),
        page: {
          data: at() + '/{name}.json',
          manifest: at() + '/{name}/canopy.json',
          mcp: at() + '/{name}/mcp',
          llms: at() + '/{name}/llms.txt',
        },
      },
      { 'access-control-allow-origin': '*' },
    );
  }
  if (p === '/status' || p === '/status.json') {
    const now = health();
    return p === '/status'
      ? plain(q, r, 200, 'Is Canopy working?', statusPage(now))
      : json(q, r, 200, now, { 'access-control-allow-origin': '*' });
  }
  if (p === '/ideas') {
    if (M === 'POST') {
      return go(r, await idea(q, ses.who(q)));
    }
    return plain(q, r, 200, 'What should come next?', ideas(ses.who(q), u.searchParams.has('sent')));
  }
  if (p === '/picks') {
    return plain(q, r, 200, 'Picked this week', picks());
  }
  /* the code on a badge. Many people scan from one Wi-Fi, so the limit is wide. */
  const eb = p.match(/^\/e\/([a-z0-9]{10})$/);
  if (eb) {
    slow('bd' + ip(q), 1500, 10);
    const o = badge(eb[1]!, (u.searchParams.get('k') || '').slice(0, 40), ses.who(q));
    if (!o) {
      return lost(q, r);
    }
    r.setHeader('x-robots-tag', 'noindex, noai');
    return 'to' in o ? go(r, o.to) : plain(q, r, 200, o.title, o.html);
  }
  if (site.PAGES[p]) {
    const x = site.PAGES[p];
    return plain(q, r, 200, x.title, typeof x.html === 'function' ? x.html(Date.now()) : x.html);
  }
  if (p === '/directory' || p === '/directory.json') {
    const w = (u.searchParams.get('q') || '').slice(0, 80);
    const n = Math.max(0, Math.min(400, parseInt(u.searchParams.get('page') || '') || 0));
    const l = find(w, n * 24);
    const more = l.length > 24;
    const x = l.slice(0, 24).map((z) => ({ ...z, live: kind<Public>(JSON.parse(z.live)) }));
    if (p.endsWith('n')) {
      return fresh(
        q,
        r,
        TYPE['.json']!,
        JSON.stringify({
          results: l
            .slice(0, 24)
            .filter((z) => JSON.parse(z.live).ai !== false)
            .map((z) => forAgent(z).json),
          next: more ? `${at()}/directory.json?${new URLSearchParams({ q: w, page: String(n + 1) })}` : null,
        }),
      );
    }
    return plain(
      q,
      r,
      200,
      'Find someone',
      '<h1>Find someone</h1><p class="lead"><a href="/picks">Picked this week</a></p><form action="/directory"><input name="q" aria-label="Job, name or town" placeholder="Job or town" maxlength="80" value="' +
        E(w) +
        '"><button>Search</button></form>' +
        (x.length
          ? `<ul>${x.map((z) => `<li><a href="/${z.slug}">${z.live.photo ? `<img alt="" src="${E(z.live.photo)}">` : `<i>${E((z.live.name.match(/[\p{L}\p{N}]/u) || [''])[0]!)}</i>`}<span><b>${E(z.live.name)}</b>@${z.slug}, ${E(R.at(z.live))}</span></a></li>`).join('')}</ul>`
          : `<p>${w ? 'Nobody listed matches that yet.' : 'Nobody is listed yet.'}</p>`) +
        (more
          ? `<p><a class="b" href="/directory?${E(String(new URLSearchParams({ q: w, page: String(n + 1) })))}">More</a></p>`
          : ''),
    );
  }
  const bk = cal && p.match(/^\/@?([\w-]{3,40})\/book\/?$/);
  if (bk && cal) {
    const x = bySlug(bk[1]);
    if (!x?.live) {
      return lost(q, r);
    }
    const slug = x.slug!;
    if (p !== `/${slug}/book`) {
      return go(r, `/${slug}/book${u.search}`);
    }
    const me = u.searchParams.has('try') ? ses.who(q)?.id : '';
    /* the owner may practise a booking before anybody else can book */
    if (!cal.about(x.user).on && me !== x.user) {
      return go(r, '/' + slug);
    }
    const l: Public = JSON.parse(x.live);
    const of = {
      slug,
      name: l.name,
      about: R.at(l),
      photo: l.photo,
      colour: R.colour(l),
      glow: R.glow(l),
      home: '/',
      like: '/?like=' + slug,
      back: '/' + slug,
      book: `/${slug}/book`,
    };
    const o = cal.page(of, Object.fromEntries(u.searchParams), me);
    return send(q, r, o.status, o.type!, o.text!, { ...o.head, ...(o.frame ? FRAMED : {}) });
  }
  /* the page as a CV, for somebody who has to print or file it */
  const vi = p.match(/^\/@?([\w-]{3,40})\/cv\/?$/);
  if (vi) {
    const x = bySlug(vi[1]);
    const l: Public | null = x?.live ? JSON.parse(x.live) : null;
    if (!l) {
      return lost(q, r);
    }
    if (p !== `/${x!.slug}/cv`) {
      return go(r, `/${x!.slug}/cv`);
    }
    if (l.shy && learns(q)) {
      return send(
        q,
        r,
        403,
        TYPE['.txt'],
        'The owner does not allow this page to be used for AI training.\n',
        QUIET,
      );
    }
    const o = cv(x!.slug!);
    if (!o) {
      return go(r, '/' + x!.slug);
    }
    r.setHeader('x-robots-tag', l.shy ? 'noindex, noai, noimageai' : 'noindex');
    return plain(q, r, 200, o.title, o.html);
  }
  /* the page's own small picture */
  const ic = p.match(/^\/([\w-]{3,40})\/icon\.svg$/);
  if (ic) {
    const x = bySlug(ic[1]);
    return x?.live
      ? fresh(q, r, TYPE['.svg']!, R.badge(JSON.parse(x.live)), { 'cache-control': 'public, max-age=3600' })
      : lost(q, r);
  }
  /* a short link of somebody's own: canopy/name/word */
  const sh = p.match(/^\/@?([\w-]{3,40})\/([a-z0-9][a-z0-9-]{0,29})\/?$/i);
  if (sh) {
    const x = bySlug(sh[1]);
    const to = x?.live ? shortOf(x.id, sh[2]!.toLowerCase()) : '';
    if (!to) {
      return lost(q, r);
    }
    if (M === 'GET' && !quiet(q)) {
      hit(x!.id, 'short', sh[2]!.toLowerCase());
    }
    return go(r, to, { 'x-robots-tag': 'noindex' });
  }
  const g = p.match(/^\/(@?[\w-]{3,40})(\.json)?\/?$/);
  if (g) {
    const k = g[1]!.toLowerCase().replace(/^@/, '');
    const x = s.get<LiveRow>(
      'SELECT p.id,p.user,p.slug,p.live,p.live_at,p.card FROM slugs a JOIN pages p ON p.id=a.page WHERE a.slug=?',
      k,
    );
    if (!x?.live) {
      return g[2] ? json(q, r, 404, { error: 'Not found' }) : lost(q, r);
    }
    if (x.slug !== g[1] || p.endsWith('/')) {
      return go(r, `/${x.slug}${g[2] || ''}`);
    }
    const o = {
      base: at(),
      url: `${at()}/${x.slug}`,
      at: x.live_at,
      un: x.slug,
      card: x.card || undefined,
      fans: fans(x.id),
      sure: sureOf(x.user, JSON.parse(x.live)),
      ...booking(x.user, x.slug),
      ...alive(x.id, JSON.parse(x.live)),
    };
    const l = kind<Public>(JSON.parse(x.live));
    const part = g[2] ? undefined : partFor(x.id, l, u.searchParams.get('for'));
    const crumbs = q.headers.cookie || '';
    /* two choices of a visitor, kept in their own browser: the easier page, and being old enough */
    for (const [k, name] of [
      ['easy', 'canopy-easy'],
      ['18', 'canopy-18'],
    ] as const) {
      const v = g[2] ? null : u.searchParams.get(k);
      if (v === '1' || v === '0') {
        return go(r, '/' + x.slug, {
          'set-cookie': `${name}=${v}; Path=/; SameSite=Lax; HttpOnly${v === '0' ? '; Max-Age=0' : k === 'easy' ? '; Max-Age=31536000' : ''}${secure ? '; Secure' : ''}`,
        });
      }
    }
    if (l.adult && !g[2] && !/(^|;\s*)canopy-18=1/.test(crumbs)) {
      return plain(
        q,
        r,
        200,
        'Only for adults',
        `<div class="doc"><h1>Are you 18 or older?</h1><p>${E(l.name)} marked this page as only for adults.</p><p><a class="b" href="/${x.slug}?18=1" rel="nofollow">I am 18 or older</a></p><p><a href="/directory">Take me somewhere else</a></p></div>`,
        '<meta name="robots" content="noindex"><meta name="rating" content="adult">',
      );
    }
    if (l.shy && learns(q)) {
      return send(
        q,
        r,
        403,
        TYPE['.txt'],
        'The owner does not allow this page to be used for AI training.\n',
        QUIET,
      );
    }
    if (g[2] && l.ai === false) {
      return json(q, r, 404, { error: 'The owner keeps this page from programs.' });
    }
    return g[2]
      ? fresh(q, r, TYPE['.json']!, JSON.stringify(forAgent(x).json), {
          'access-control-allow-origin': '*',
          ...(l.shy ? QUIET : {}),
          ...(l.list ? {} : { 'x-robots-tag': l.shy ? 'noindex, noai, noimageai' : 'noindex' }),
        })
      : send(
          q,
          r,
          200,
          TYPE['.html'],
          /(^|;\s*)canopy-easy=1/.test(crumbs) ? easy(l, o) : R.html(l, { ...o, part }),
          {
            ...(l.shy ? QUIET : {}),
            ...(l.extra?.some((b) => b.k === 'video' || b.k === 'place' || b.lock) ? FILM : {}),
          },
        );
  }
  return lost(q, r);
};
