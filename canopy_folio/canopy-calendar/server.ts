/* Canopy Calendar on its own: one person's booking page at / and their desk at /desk. */
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import fs from 'node:fs';
import http, { type IncomingMessage } from 'node:http';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { appFrom, calendar, keyIn, type Ice, type Owner, type Reply } from './src/calendar.ts';
import { E, ICON } from './src/pages.ts';

/* helpers that let two people on different networks find each other for a video call:
   stun:host:port, or turn:host:port|name|password. Separate them with a space. */
const iceFrom = (v = ''): Ice[] =>
  v
    .split(/\s+/)
    .filter(Boolean)
    .map((x) => {
      const [urls = '', username, credential] = x.split('|');
      return username ? { urls, username, ...(credential ? { credential } : {}) } : { urls };
    });

const env = process.env,
  port = Number(env.PORT || 4330),
  host = env.HOST || 'localhost',
  base = (env.CALENDAR_URL || `http://localhost:${port}`).replace(/\/+$/, ''),
  secure = base.startsWith('https:'),
  dir = env.CALENDAR_DATA || path.join(path.dirname(fileURLToPath(import.meta.url)), 'storage');

fs.mkdirSync(dir, { recursive: true });
const db = new DatabaseSync(path.join(dir, 'calendar.db'));
db.exec(`PRAGMA journal_mode=WAL;PRAGMA foreign_keys=ON;PRAGMA busy_timeout=4000;
  CREATE TABLE IF NOT EXISTS desk(id INTEGER PRIMARY KEY CHECK(id=1),name TEXT NOT NULL,about TEXT NOT NULL,pass TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS desk_in(hash TEXT PRIMARY KEY,expires INTEGER NOT NULL)`);
type Desk = { name: string; about: string; pass: string };
const me = () => db.prepare('SELECT * FROM desk').get() as Desk | undefined;
const who = (): Owner | null => {
  const m = me();
  return m
    ? { owner: 'desk', slug: 'me', name: m.name, about: m.about, photo: '', colour: '', back: '', book: '/' }
    : null;
};
const cal = calendar({
  db,
  find: (name, owner) => (name === 'me' || owner === 'desk' ? who() : null),
  limit: Number(env.CALENDAR_LIMIT || 1),
  home: 'Canopy Calendar',
  ice: iceFrom(env.CALENDAR_ICE),
  /* passwords for mail, texts and payments are locked with this key. Keep it with your backups, but not in the same place. */
  key: keyIn(path.join(dir, 'calendar.key')),
  site: base,
  app: appFrom(env.CALENDAR_MAIL, env.CALENDAR_MAIL_FROM, env.CALENDAR_TEXT),
  ...(env.CALENDAR_INVOICES ? { invoices: env.CALENDAR_INVOICES } : {}),
});

const mix = (p: string, salt: string): Promise<string> =>
  new Promise((ok, no) =>
    scrypt(
      p.normalize('NFKC'),
      Buffer.from(salt, 'hex'),
      64,
      { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 },
      (e, k) => (e ? no(e) : ok(k.toString('hex'))),
    ),
  );
const sha = (t: string) => createHash('sha256').update(t).digest('hex');

const csp = (frame: string) =>
  `default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors ${frame}`;
const HEAD: Record<string, string> = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'same-origin',
  'x-frame-options': 'SAMEORIGIN',
  'content-security-policy': csp("'self'"),
};
/* the booking page alone may be shown inside other websites, when it is asked for that way */
const { 'x-frame-options': _, ...REST } = HEAD,
  FRAMED = { ...REST, 'content-security-policy': csp('*') };

const inside = (q: IncomingMessage): boolean => {
  const t = (q.headers.cookie || '')
    .split(/;\s*/)
    .find((c) => c.startsWith('cal='))
    ?.slice(4);
  return !!t && !!db.prepare('SELECT 1 FROM desk_in WHERE hash=? AND expires>?').get(sha(t), Date.now());
};
const enter = (): string => {
  const t = randomBytes(32).toString('hex');
  db.prepare('DELETE FROM desk_in WHERE expires<?').run(Date.now());
  db.prepare('INSERT INTO desk_in VALUES(?,?)').run(sha(t), Date.now() + 30 * 864e5);
  return `cal=${t}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000${secure ? '; Secure' : ''}`;
};
const page = (title: string, inner: string, js = '') =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${E(title)}</title><link rel="icon" href="${ICON}"><meta name="robots" content="noindex"><link rel="stylesheet" href="/cal/web/calendar.css"></head><body class="cc-page"><main id="cc-book" class="cc-solo">${inner}</main>${js}</body></html>`;

class Large extends Error {}
const read = (q: IncomingMessage): Promise<string> =>
  new Promise((ok, no) => {
    let n = 0;
    const l: Buffer[] = [];
    q.on('data', (d: Buffer) => {
      n += d.length;
      if (n > 2e5) {
        no(new Large());
        q.destroy();
      } else l.push(d);
    });
    q.on('end', () => ok(Buffer.concat(l).toString()));
    q.on('error', no);
  });
const isLocal = (q: IncomingMessage) => /^(::1|127\.|::ffff:127\.)/.test(q.socket.remoteAddress || '');
/* only our own names are answered, so a hostile site cannot point its name here */
const HOME = new URL(base).host,
  ours = (h: string) =>
    h.toLowerCase() === HOME ||
    /^(?:localhost|\[::1\]|127\.0\.0\.1|10(?:\.\d{1,3}){3}|192\.168(?:\.\d{1,3}){2}|172\.(?:1[6-9]|2\d|3[01])(?:\.\d{1,3}){2})(?::\d+)?$/.test(
      h,
    );
const same = (q: IncomingMessage): boolean => {
  try {
    return new URL(q.headers.origin || '').host === q.headers.host;
  } catch {
    return false;
  }
};

let tries: number[] = [];
const HTML = 'text/html; charset=utf-8';
const field = (n: string, l: string, t: string, a: string) =>
  `<label><span>${l}</span><input name="${n}" type="${t}" autocomplete="${a}" maxlength="200"></label>`;
const door = (m: Desk | undefined, bad: boolean) =>
  page(
    'Your calendar',
    `<h1>${m ? 'Your calendar' : 'Set up your calendar'}</h1><form id="cc-f" method="post" action="/desk">${m ? '' : field('name', 'Your name or business', 'text', 'name') + field('about', 'What you do (optional)', 'text', 'off')}${field('pass', m ? 'Password' : 'Choose a password, 8 characters or more', 'password', m ? 'current-password' : 'new-password')}<p class="cc-err">${bad ? (m ? 'That password is not right.' : 'Fill in your name and a password of 8 characters or more.') : ''}</p><button class="cc-btn">${m ? 'Open' : 'Start'}</button></form>`,
  );

export const server = http.createServer(async (q, r) => {
  const send = (
    s: number,
    type: string,
    b: string | Buffer,
    h: Record<string, string> = {},
    frame = false,
  ) => {
    const body = Buffer.isBuffer(b) ? b : Buffer.from(b);
    r.writeHead(s, {
      ...(frame ? FRAMED : HEAD),
      'content-type': type,
      'content-length': body.length,
      'cache-control': 'no-store',
      ...h,
    });
    r.end(q.method === 'HEAD' ? undefined : body);
  };
  const go = (to: string, h: Record<string, string> = {}) => {
    r.writeHead(303, { ...HEAD, location: to, ...h });
    r.end();
  };
  const give = (o: Reply) =>
    o.json
      ? send(o.status, 'application/json; charset=utf-8', JSON.stringify(o.json))
      : send(o.status, o.type || HTML, o.file || o.text || '', o.head, o.frame);
  const words = (v: string | null, n: number) => (v || '').replace(/\s+/g, ' ').trim().slice(0, n);

  /** Signing in, or the first set-up from the computer it runs on. */
  const signIn = async (raw: string) => {
    const f = new URLSearchParams(raw),
      pass = f.get('pass') || '',
      m = me();
    tries = tries.filter((t) => Date.now() - t < 9e5);
    if (tries.length >= 12)
      return send(
        429,
        HTML,
        page('Wait', '<h1>Too many tries</h1><p class="cc-note">Wait a few minutes, then try again.</p>'),
      );
    tries.push(Date.now());
    if (m) {
      const [salt = '', hash = ''] = m.pass.split(':');
      if (
        pass.length > 200 ||
        !timingSafeEqual(Buffer.from(await mix(pass, salt), 'hex'), Buffer.from(hash, 'hex'))
      )
        return go('/desk?bad');
    } else {
      const name = words(f.get('name'), 60);
      if (!isLocal(q) || !name || pass.length < 8 || pass.length > 200) return go('/desk?bad');
      const salt = randomBytes(16).toString('hex');
      db.prepare('INSERT INTO desk VALUES(1,?,?,?)').run(
        name,
        words(f.get('about'), 80),
        salt + ':' + (await mix(pass, salt)),
      );
    }
    tries = [];
    return go('/desk', { 'set-cookie': enter() });
  };

  try {
    if (!ours(q.headers.host || ''))
      return send(421, 'text/plain', 'This address does not belong to this calendar.');
    const u = new URL('http://x' + q.url),
      p = u.pathname,
      query = Object.fromEntries(u.searchParams);
    let raw = '',
      body: unknown = {};
    if (q.method !== 'GET' && q.method !== 'HEAD') {
      if (!same(q)) return send(403, 'text/plain', 'Not allowed');
      raw = await read(q);
    }
    if (p === '/desk') {
      if (q.method === 'POST') return await signIn(raw);
      const m = me();
      if (!m && !isLocal(q))
        return send(
          403,
          HTML,
          page(
            'Not ready',
            '<h1>Not ready yet</h1><p class="cc-note">Open this on the computer it runs on to set it up.</p>',
          ),
        );
      if (!m || !inside(q)) return send(200, HTML, door(m, u.searchParams.has('bad')));
      return send(
        200,
        HTML,
        page(
          'Calendar',
          '<div id="desk"></div><p class="cc-note cc-mid"><a href="/">See your booking page</a></p>',
          '<script src="/cal/web/desk.js"></script><script src="/start.js"></script>',
        ),
      );
    }
    if (p === '/start.js')
      return send(200, 'text/javascript; charset=utf-8', 'CanopyDesk(document.getElementById("desk"))');
    if (p === '/') {
      const w = who();
      return w ? give(cal.page(w, query, inside(q) ? 'desk' : '')) : go('/desk');
    }
    if (raw)
      try {
        body = JSON.parse(raw);
      } catch {
        return send(400, 'application/json', '{"error":"That could not be read."}');
      }
    const o = await cal.handle({
      ...{ method: q.method || 'GET', path: p, query, body, base, name: me()?.name || '' },
      quiet: q.headers.dnt === '1' || q.headers['sec-gpc'] === '1',
      ...{ ip: q.socket.remoteAddress || '', ...(inside(q) ? { owner: 'desk' } : {}) },
    });
    return o
      ? give(o)
      : send(
          404,
          HTML,
          page('Not found', '<h1>This page is not here</h1><p class="cc-note">The link may be wrong.</p>'),
        );
  } catch (e) {
    const large = e instanceof Large;
    if (!large && !(e as NodeJS.ErrnoException).code)
      console.log(q.method, q.url?.split('?')[0], (e as Error).stack);
    if (!r.headersSent)
      send(large ? 413 : 500, 'application/json', '{"error":"Something went wrong here. Try again."}');
  }
});
server.on('error', (e) => {
  console.log(e.message);
  process.exit(1);
});
server.listen(port, host, () =>
  console.log(`Canopy Calendar is running at ${base}\nYour desk: ${base}/desk`),
);
for (const x of ['SIGINT', 'SIGTERM'])
  process.on(x, () => {
    server.close();
    db.close();
    process.exit(0);
  });
