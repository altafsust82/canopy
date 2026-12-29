/* A draft for some eyes only: a secret link to the page as it is in the editor. People with the link can leave notes on it
   and say that it looks good. Nothing on such a page counts, sends or books anything. */
import { randomBytes } from 'node:crypto';
import { E } from '../src/page/index.ts';
import { id } from './auth.ts';
import { pub, str, type Kept, type Public } from './clean.ts';
import { alive, kind, mine, s } from './kept.ts';
import * as R from './render.ts';
import type { PageRow, User } from './store.ts';
import { need, type Call } from './talk.ts';
import { ip, No, slow } from './web.ts';

const MOST = 10;
const LIFE = 60 * 864e5;
type Room = {
  code: string;
  page: string;
  name: string;
  at: number;
  opened: number;
  last: number;
  okay: string;
  okay_at: number;
};
type Pin = { id: string; room: string; at: string; body: string; name: string; made: number; done: number };

const own = (u: User): PageRow => {
  const p = mine(u);
  if (!p) throw new No(400, 'Make your page first.');
  return p;
};
const pins = (code: string) =>
  s.all<Pin>('SELECT id,room,at,body,name,made,done FROM pins WHERE room=? ORDER BY made', code);
const list = (p: PageRow) => {
  s.run('DELETE FROM rooms WHERE at<?', Date.now() - LIFE);
  return {
    rooms: s.all<Room>('SELECT * FROM rooms WHERE page=? ORDER BY at DESC', p.id).map((x) => ({
      ...{ code: x.code, name: x.name, at: x.at, opened: x.opened, last: x.last },
      ...(x.okay ? { okay: x.okay, okayAt: x.okay_at, changed: x.okay_at < changed(p.id) } : {}),
      pins: pins(x.code).map(({ room: _, ...y }) => ({ ...y, done: !!y.done })),
    })),
  };
};
/* when the draft last changed after somebody said yes: the yes was for what they saw */
const changed = (page: string): number =>
  s.get<{ at: number }>('SELECT at FROM touched WHERE page=?', page)?.at || 0;
/** The editor saved something. */
export const touched = (page: string): void => {
  if (s.get('SELECT 1 FROM rooms WHERE page=?', page))
    s.run('INSERT INTO touched VALUES(?,?) ON CONFLICT(page) DO UPDATE SET at=excluded.at', page, Date.now());
};
/** Notes and yeses that the owner has not looked at. */
export const talked = (page: string): number =>
  s.count(
    'SELECT count(*) n FROM pins p JOIN rooms r ON r.code=p.room WHERE r.page=? AND p.made>r.seen',
    page,
  ) + s.count('SELECT count(*) n FROM rooms WHERE page=? AND okay_at>seen', page);

const room = (code: unknown): Room => {
  const x =
    typeof code === 'string' && /^[\w-]{22}$/.test(code)
      ? s.get<Room>('SELECT * FROM rooms WHERE code=? AND at>?', code, Date.now() - LIFE)
      : undefined;
  if (!x) throw new No(404, 'This draft is not shared any more.');
  return x;
};
const open = (code: string) =>
  pins(code).map((x) => ({ id: x.id, at: x.at, body: x.body, name: x.name, done: !!x.done }));

export const ROOMS: Record<string, Call> = {
  'GET /api/rooms'(q, b, u) {
    need(u);
    const p = own(u);
    const o = list(p);
    s.run('UPDATE rooms SET seen=? WHERE page=?', Date.now(), p.id);
    return o;
  },
  'POST /api/rooms'(q, b, u) {
    need(u);
    slow('rm' + u.id, 30, 60);
    const p = own(u);
    const name = str(b.name, 40);
    if (!name) throw new No(400, 'Who is it for?', 'name');
    if (s.count('SELECT count(*) n FROM rooms WHERE page=?', p.id) >= MOST)
      throw new No(400, `You share this draft with ${MOST} people already. Close one first.`);
    s.run(
      "INSERT INTO rooms(code,page,name,at,opened,last,okay,okay_at,seen) VALUES(?,?,?,?,0,0,'',0,?)",
      ...[randomBytes(16).toString('base64url'), p.id, name, Date.now(), Date.now()],
    );
    return list(p);
  },
  'POST /api/rooms/close'(q, b, u) {
    need(u);
    const p = own(u);
    if (typeof b.code === 'string') s.run('DELETE FROM rooms WHERE code=? AND page=?', b.code, p.id);
    return list(p);
  },
  'POST /api/rooms/done'(q, b, u) {
    need(u);
    const p = own(u);
    if (typeof b.id === 'string')
      s.run(
        'UPDATE pins SET done=? WHERE id=? AND room IN (SELECT code FROM rooms WHERE page=?)',
        ...[b.done === false ? 0 : 1, b.id, p.id],
      );
    return list(p);
  },
  /* ---- for whoever has the link ---- */
  'POST /api/pin'(q, b) {
    slow('pn' + ip(q), 40, 60);
    const x = room(b.code);
    const body = typeof b.body === 'string' ? str(b.body.replace(/\s*\n\s*/g, ' '), 500) : '';
    const name = str(b.name, 40);
    if (!body) throw new No(400, 'Write your note.', 'body');
    if (!name) throw new No(400, 'Add your name.', 'name');
    if (pins(x.code).length >= 60) throw new No(429, 'There are 60 notes already. That is the most.');
    s.run(
      'INSERT INTO pins(id,room,at,body,name,made,done) VALUES(?,?,?,?,?,?,0)',
      ...[id(), x.code, str(b.at, 60), body, name, Date.now()],
    );
    return { pins: open(x.code) };
  },
  'POST /api/pin/okay'(q, b) {
    slow('pn' + ip(q), 40, 60);
    const x = room(b.code);
    const name = str(b.name, 40);
    if (!name) throw new No(400, 'Add your name.', 'name');
    s.run('UPDATE rooms SET okay=?,okay_at=? WHERE code=?', name, Date.now(), x.code);
    return { ok: 1 };
  },
};

/** The draft as a page, or nothing when the link is over. */
export const draftOf = (code: string, base: string): { html: string; l: Public } | null => {
  let x: Room;
  try {
    x = room(code);
  } catch {
    return null;
  }
  const p = s.get<PageRow>('SELECT * FROM pages WHERE id=?', x.page);
  if (!p) return null;
  const d: Kept = JSON.parse(p.draft);
  if (!d.name) return null;
  s.run('UPDATE rooms SET opened=opened+1,last=? WHERE code=?', Date.now(), x.code);
  const l = kind<Public>(pub(d));
  const html = R.html(l, {
    base,
    url: `${base}/draft/${x.code}`,
    at: Date.now(),
    un: p.slug || 'draft',
    ...alive(p.id, l),
  });
  const data = JSON.stringify({ code: x.code, who: x.name, n: d.name, okay: x.okay, pins: open(x.code) });
  return {
    l,
    html: html
      .replace(/<meta name="robots"[^>]*>/g, '')
      .replace(/<link rel="(?:canonical|alternate)"[^>]*>/g, '')
      .replace(/<meta (?:property|name)="(?:og|twitter|profile):[^>]*>/g, '')
      .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '')
      .replace(/<title>[^<]*/, () => `<title>Draft: ${E(d.name)}`)
      .replace('</head>', '<meta name="robots" content="noindex,nofollow"></head>')
      .replace(/<a data-follow=[\s\S]*?<\/a>/, '<b class="dfb">Draft, not public</b>')
      .replace(/<button data-share[\s\S]*?<\/button>/, '')
      .replace(
        /<dialog id="report"[\s\S]*?<\/footer>/,
        () => `<script type="application/json" id="room">${data.replace(/</g, '\\u003c')}</script>`,
      ),
  };
};
