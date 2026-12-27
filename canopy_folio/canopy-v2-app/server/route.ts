/* Every address of Canopy that is not part of the app: published pages, pictures, sign-in, downloads, assistants. */
import fs from 'node:fs';
import type { IncomingMessage as Req, ServerResponse as Res } from 'node:http';
import path from 'node:path';
import { E } from '../src/page/index.ts';
import * as agent from './agent.ts';
import { id } from './auth.ts';
import { pub, type Kept, type Public } from './clean.ts';
import { csv, zip } from './export.ts';
import { label } from './label.ts';
import * as site from './pages.ts';
import * as R from './render.ts';
import type { LiveRow, Message } from './store.ts';
import { API, need } from './api.ts';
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
  made,
  near,
  ours,
  plain,
  send,
  slow,
} from './web.ts';
import { HOME, base, log, phone, port, root, secure } from './settings.ts';
import {
  booking,
  bySlug,
  cal,
  calV,
  called,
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

export const route = async (q: Req, r: Res): Promise<unknown> => {
  const H = q.headers.host || '';
  if (!ours(H)) {
    throw new No(421, 'This address does not belong to this Canopy.');
  }
  const u = new URL('http://x' + q.url);
  const p = u.pathname;
  const M = q.method || 'GET';
  if (!['GET', 'HEAD'].includes(M) && !/^\/[\w-]{3,40}\/(mcp|llms\.txt|canopy\.json)$/.test(p)) {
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
    const free = {
      'access-control-allow-origin': '*',
      'access-control-allow-headers':
        'content-type, accept, mcp-protocol-version, mcp-session-id, authorization',
      'access-control-allow-methods': 'GET, POST, OPTIONS',
    };
    if (M === 'OPTIONS') {
      r.writeHead(204, { ...HEAD, ...free });
      return r.end();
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
            send(q, r, 200, 'text/markdown; charset=utf-8', agent.llms(v), free))
          : json(q, r, 200, agent.manifest(v), free)
        : json(q, r, 405, { error: 'Not allowed.' }, free);
    }
    if (M !== 'POST') {
      return json(q, r, 405, { error: 'Send a POST request.' }, { ...free, allow: 'POST, OPTIONS' });
    }
    slow('mc' + ip(q), 240, 10);
    let m: any;
    try {
      m = JSON.parse((await body(q, 4e4)).toString());
    } catch {
      return json(
        q,
        r,
        400,
        { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'That could not be read.' } },
        free,
      );
    }
    const a = await agent.rpc(v, m);
    if (m?.method === 'tools/call') {
      hit(x.id, 'from', 'AI assistants');
      const tool = agent.tools(v).find((y) => y.name === m.params?.name)?.name || 'an unknown tool';
      called(
        x.id,
        q.headers['user-agent'] || '',
        tool,
        !!a && 'result' in a && !(a.result as { isError?: boolean }).isError,
      );
    }
    if (!a) {
      r.writeHead(202, { ...HEAD, ...free });
      return r.end();
    }
    return json(q, r, 200, a, free);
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
    const css = /build\/page\.css/.test(h);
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
      .replaceAll('"/icon.svg', '"icon.svg')
      .replaceAll('(/profiles/', '(profiles/')
      .replaceAll('"/profiles/', '"profiles/');
    files.push(
      ['index.html', h],
      ['public.css', rd('public.css')],
      ['icon.svg', rd('icon.svg')],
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
    if (css) {
      files.push(['build/page.css', made.get('/build/page.css')!]);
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
            ]),
        ),
      ],
      [
        'bookings.csv',
        csv(
          [
            ...['Start', 'End', 'Visit', 'Extras', 'With', 'People', 'Where', 'Name', 'Contact', 'Address'],
            ...['Answers', 'Note', 'Your note', 'Status', 'Came', 'Price', 'Brought in'],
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
          ]),
        ),
      ],
      [
        'Read me.txt',
        'This is everything you have on Canopy.\r\n\r\nindex.html   your page. Open it in any browser, or put this folder on any web host.\r\npage.json    the same page as data\r\nmessages.csv and bookings.csv   open them in Excel, Numbers or Google Sheets\r\nphotos       your pictures\r\nfiles        your PDFs and sound files\r\n\r\nThe message form and online booking need Canopy, so they are left out here.\r\n',
      ],
    );
    return send(q, r, 200, 'application/zip', zip(files), {
      'content-disposition': 'attachment; filename="my-canopy-page.zip"',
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
    const what: Record<string, string> = { view: 'Visits', tap: 'Taps', from: 'Came from' };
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
    });
    if (!o) {
      return lost(q, r);
    }
    return o.json ? json(q, r, o.status, o.json) : send(q, r, o.status, o.type!, (o.file || o.text)!, o.head);
  }
  if (p.startsWith('/api/')) {
    throw new No(404, 'Nothing here.');
  }
  if (!['GET', 'HEAD'].includes(M)) {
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
          s.run('INSERT INTO users VALUES(?,?,?,?)', fresh, c.email, null, Date.now());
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
  if (OPEN.test(p) || made.has(p)) {
    return asset(q, r, p, u.searchParams.get('v')) || lost(q, r);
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
      `# Canopy\n\nPages for people and small businesses: who they are, what they offer and how to reach them.\n\n- Search listed pages: ${at()}/directory.json?q=plumber+leeds\n- Any page as data: add .json to its address, for example ${at()}/name.json\n`,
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
  if (site.PAGES[p]) {
    const x = site.PAGES[p];
    return plain(q, r, 200, x.title, typeof x.html === 'function' ? x.html(Date.now()) : x.html);
  }
  if (p === '/directory' || p === '/directory.json') {
    const w = (u.searchParams.get('q') || '').slice(0, 80);
    const n = Math.max(0, Math.min(400, parseInt(u.searchParams.get('page') || '') || 0));
    const l = find(w, n);
    const more = l.length > 24;
    const x = l.slice(0, 24).map((z) => ({ ...z, live: kind<Public>(JSON.parse(z.live)) }));
    if (p.endsWith('n')) {
      return json(q, r, 200, {
        results: x.map((z) =>
          R.json(z.live, { base: at(), url: `${at()}/${z.slug}`, at: z.live_at, un: z.slug }),
        ),
        next: more ? `${at()}/directory.json?${new URLSearchParams({ q: w, page: String(n + 1) })}` : null,
      });
    }
    return plain(
      q,
      r,
      200,
      'Find someone',
      '<h1>Find someone</h1><form action="/directory"><input name="q" aria-label="Job, name or town" placeholder="Job or town" maxlength="80" value="' +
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
    if (!cal.about(x.user).on) {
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
    const o = cal.page(of, Object.fromEntries(u.searchParams));
    return send(q, r, o.status, o.type!, o.text!, { ...o.head, ...(o.frame ? FRAMED : {}) });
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
    };
    const l = kind<Public>(JSON.parse(x.live));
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
    return g[2]
      ? json(q, r, 200, R.json(l, o), {
          'access-control-allow-origin': '*',
          ...(l.shy ? QUIET : {}),
          ...(l.list ? {} : { 'x-robots-tag': l.shy ? 'noindex, noai, noimageai' : 'noindex' }),
        })
      : send(q, r, 200, TYPE['.html'], R.html(l, o), {
          ...(l.shy ? QUIET : {}),
          ...(l.extra?.some((b) => b.k === 'video' || b.lock) ? FILM : {}),
        });
  }
  return lost(q, r);
};
