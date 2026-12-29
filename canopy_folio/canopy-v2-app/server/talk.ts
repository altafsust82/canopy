/* Everything somebody can send to a page, and what its owner does with it: messages, request forms, files, notes, waiting lists and reviews. */
import type { IncomingMessage as Req, OutgoingHttpHeaders as Heads } from 'node:http';
import { answered, asks, mailOk, risky } from '../src/rules.ts';
import { SOON } from '../src/leads.ts';
import { shutOn } from '../src/reads.ts';
import { id } from './auth.ts';
import { str, type Kept, type Public } from './clean.ts';
import { Oops } from './import.ts';
import { bySlug, cal, mine, notesOf, posts, prepared, s, safe, state, ties } from './kept.ts';
import { club, pal } from './groups.ts';
import { halfway, join, wrote } from './letters.ts';
import { camefrom } from './sites.ts';
import type { PageRow, User } from './store.ts';
import { No, at, ip, slow } from './web.ts';

/** Stops here unless somebody is signed in. */
export function need(u: User | null | undefined): asserts u is User {
  if (!u) {
    throw new No(401, 'Please sign in again.');
  }
}
/** One address of the app: what came in, and who is signed in. A pair answers with extra headers. */
type Answer = object | [object, Heads];
export type Call = (q: Req, b: any, u: User | null | undefined) => Answer | Promise<Answer>;

export { camefrom };

/** Who writes, and where to answer. Both are needed. */
export const from = (b: { name?: unknown; reply?: unknown }): [name: string, reply: string] => {
  const name = str(b.name, 60);
  const reply = str(b.reply, 120);
  const digits = reply.replace(/\D/g, '').length;
  if (!name) {
    throw new No(400, 'Add your name.', 'name');
  }
  if (!mailOk(reply) && !(/^[+\d\s().-]+$/.test(reply) && digits > 6 && digits < 16)) {
    throw new No(400, 'Add an email or phone number, so they can reply.', 'reply');
  }
  return [name, reply];
};
/** Text with lines, as somebody typed it. */
export const lines = (v: unknown, n: number): string =>
  typeof v === 'string'
    ? v
        .replace(/\r\n?/g, '\n')
        .replace(/[^\P{Cc}\n]|\p{Cf}/gu, '')
        .replace(/\n{3,}/g, '\n\n')
        .trim()
        .slice(0, n)
        .toWellFormed()
        .replace(/\ufffd$/, '')
    : '';

type Fresh = {
  name: string;
  reply: string;
  text: string;
  about: string;
  soon?: string;
  via?: string;
  form?: string;
  answers?: string;
  day?: string;
  camp?: string;
  bot?: string;
  okay?: string;
  tags?: string;
};
export const keepMessage = (page: string, m: Fresh): string => {
  if (s.count('SELECT count(*) n FROM messages WHERE page=?', page) >= 2000) {
    throw new No(429, 'This inbox is full.');
  }
  const k = id();
  s.run(
    'INSERT INTO messages(id,page,name,reply,body,about,at,soon,via,form,answers,day,camp,bot,okay,tags) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
    ...[k, page, m.name, m.reply, m.text, m.about, Date.now(), m.soon || '', m.via || ''],
    ...[m.form || '', m.answers || '', m.day || '', m.camp || '', m.bot || '', m.okay || '', m.tags || ''],
  );
  const who = s.get<{ user: string }>('SELECT user FROM pages WHERE id=?', page);
  if (who) cal?.tell?.(who.user, 'message.new', k);
  return k;
};
/** A page that is online, or a plain "no". */
const onlinePage = (k: unknown, no: string): [PageRow, Public] => {
  const p = bySlug(k);
  if (!p?.live) {
    throw new No(404, no);
  }
  return [p, JSON.parse(p.live)];
};
/** Visitors who ask not to be followed leave no trace of where they came from. */
export const quiet = (q: Req) => q.headers['sec-gpc'] === '1' || q.headers.dnt === '1';
/** Which advert or post somebody came through: "instagram / spring". */
export const campOf = (v: unknown): string => str(v, 80).replace(/[^\p{L}\p{N} ._/+-]/gu, '');
/** The event where they scanned the code. */
const metAt = (v: unknown): string => /^Met at (.{1,24})$/.exec(campOf(v))?.[1]?.trim() || '';
/** Tags, one on each line. */
const tagsOf = (v: unknown): string =>
  Array.isArray(v) ? [...new Set(v.map((x) => str(x, 24)).filter(Boolean))].slice(0, 6).join('\n') : '';

/* what a visitor may send with a request. What it really is decides, not what it is called. */
const KINDS: [kind: string, is: (b: Buffer) => boolean][] = [
  ['jpg', (b) => b[0] === 255 && b[1] === 216 && b[2] === 255],
  ['png', (b) => b.subarray(1, 4).toString('latin1') === 'PNG'],
  ['pdf', (b) => b.subarray(0, 5).toString('latin1') === '%PDF-'],
];
const LINK = /https?:|www\.|\b[\w-]+\.(com|net|org|ru|cn|xyz|top|io|co|info|shop|site|online)\b/i;
/** A word the owner does not want in the guest book. */
export const banned = (ban: string, text: string): boolean => {
  const flat = (v: string) => v.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '');
  const t = ' ' + flat(text).replace(/[^\p{L}\p{N}]+/gu, ' ') + ' ';
  return ban
    .split(/[,\n]/)
    .map((w) =>
      flat(w)
        .replace(/[^\p{L}\p{N}]+/gu, ' ')
        .trim(),
    )
    .some((w) => w && t.includes(' ' + w + ' '));
};
const person = (r: string) => (r.includes('@') ? r.toLowerCase().trim() : r.replace(/[^\d+]/g, ''));

export const TALK: Record<string, Call> = {
  /* messages from visitors. No account is needed to write; only the owner of the page can read. */
  'POST /api/message'(q, b) {
    if (b.site) {
      return { ok: 1 };
    }
    const no = 'This page does not take messages now.';
    const [p, l] = onlinePage(b.to, no);
    const form =
      b.form === undefined ? undefined : l.extra?.find((x) => x.k === 'form')?.l.find((x) => x.t === b.form);
    if (b.form === undefined ? !l.msg : !form) {
      throw new No(404, b.form === undefined ? no : 'This form has changed. Load the page again.');
    }
    let text = lines(b.body, 1000);
    let answers = '';
    let day = '';
    let soon = SOON.includes(b.soon) ? b.soon : '';
    if (form) {
      const a = answered(asks(form.q!), b.answers);
      if ('at' in a) {
        throw new No(400, a.say, 'q' + a.at);
      }
      answers = JSON.stringify(a.l);
      text = a.l.map((x) => x[0] + '\n' + x[1]).join('\n\n');
      day = a.day;
      const w = a.l.map((x) => x[1]);
      soon ||= w.some((x) => ['This week', 'As soon as possible'].includes(x))
        ? 'now'
        : w.includes('This month')
          ? 'month'
          : '';
    }
    const [name, reply] = from(b);
    if (!form && text.length < 2) {
      throw new No(400, 'Write your message.', 'body');
    }
    slow('ms' + ip(q), 8, 60);
    slow('mp' + p.id, 60, 60);
    const k = keepMessage(p.id, {
      ...{ name, reply, text, soon, answers, day },
      about: form ? form.t! : str(b.about, 60),
      form: form?.t,
      tags: [form ? str(form.t, 24) : '', metAt(b.camp)].filter(Boolean).join('\n'),
      via: typeof b.via === 'string' && b.via && !quiet(q) ? camefrom(b.via) : '',
      camp: quiet(q) ? '' : campOf(b.camp),
      bot: str(prepared(p.id, b.made)?.by, 40),
      /* sending is agreeing to an answer. News is only for people who ticked it. */
      okay: b.news === true ? 'reply,news' : 'reply',
    });
    if (b.news === true && mailOk(reply)) {
      join(p, reply, name, 'Also tell me about news and offers', 'a message');
    }
    wrote(p, k, reply);
    if (form?.b && Array.isArray(b.files)) {
      for (const f of b.files.slice(0, 3)) {
        if (typeof f === 'string') {
          s.run('UPDATE attach SET message=? WHERE id=? AND page=? AND message IS NULL', k, f, p.id);
        }
      }
    }
    return { ok: 1 };
  },
  /* one reminder by email for somebody who stops halfway, only when they tick it */
  'POST /api/half'(q, b) {
    slow('hf' + ip(q), 12, 60);
    const [p, l] = onlinePage(b.to, 'This page does not take messages now.');
    if (!l.msg || !mailOk(b.reply)) throw new No(400, 'Add your email first.', 'reply');
    halfway(p, str(b.reply, 120), str(b.name, 60), b.off === true);
    return { ok: 1 };
  },
  /* a link that an assistant prepared: is it still as it was made? The page shows the answer before it fills anything in. */
  'POST /api/prepared'(q, b) {
    slow('pr' + ip(q), 60, 10);
    const [p] = onlinePage(b.to, 'This page is not here any more.');
    const x = prepared(p.id, b.made);
    return x ? { ok: true, by: x.by } : { ok: false };
  },
  /* a photo or a PDF for a request. Only the owner of the page can open it, and it goes when the message goes. */
  'POST /api/attach'(q, b: Buffer) {
    const [p, l] = onlinePage(
      new URL('http://x' + q.url).searchParams.get('to'),
      'This page does not take files now.',
    );
    if (!l.extra?.some((x) => x.k === 'form' && x.l.some((y) => y.b))) {
      throw new No(404, 'This page does not take files now.');
    }
    slow('at' + ip(q), 12, 60);
    slow('ap' + p.id, 120, 60);
    const kind = b.length > 100 && KINDS.find((x) => x[1](b))?.[0];
    if (!kind) {
      throw new No(400, 'Choose a photo or a PDF.');
    }
    s.run('DELETE FROM attach WHERE message IS NULL AND at<?', Date.now() - 36e5);
    if (s.count('SELECT coalesce(sum(size),0) n FROM attach WHERE page=?', p.id) + b.length > 3e8) {
      throw new No(429, 'There is no room for files on this page now. Send your request without them.');
    }
    const k = id();
    s.run('INSERT INTO attach VALUES(?,?,NULL,?,?,?,?)', k, p.id, kind, b.length, b, Date.now());
    return { file: k };
  },
  /* a waiting list: "tell me when it is here" */
  'POST /api/join'(q, b) {
    if (b.site) {
      return { ok: 1 };
    }
    const [p, l] = onlinePage(b.to, 'This list is closed now.');
    const what = str(b.what, 60);
    if (
      !l.extra?.some(
        (x) =>
          (x.k === 'pack' || x.k === 'count' || x.k === 'gig') &&
          x.l.some((y) => (x.k === 'pack' ? y.s : y.b) && y.t === what),
      )
    ) {
      throw new No(404, 'This list is closed now.');
    }
    const [name, reply] = from(b);
    slow('jo' + ip(q), 10, 60);
    slow('jp' + p.id, 300, 60);
    if (s.count('SELECT count(*) n FROM joins WHERE page=?', p.id) >= 5000) {
      throw new No(429, 'This list is full.');
    }
    /* a date with a number of places */
    const most = Number(l.extra?.find((x) => x.k === 'gig')?.l.find((y) => y.b && y.t === what)?.n || 0);
    if (most && s.count('SELECT count(*) n FROM joins WHERE page=? AND what=?', p.id, what) >= most) {
      throw new No(409, 'It is full now. Write a message, in case a place opens.');
    }
    /* writing twice keeps one place. The answer is the same, so nobody can find out who is on a list. */
    s.run(
      'INSERT OR IGNORE INTO joins VALUES(?,?,?,?,?,?,0)',
      id(),
      p.id,
      what,
      name,
      person(reply),
      Date.now(),
    );
    return { ok: 1 };
  },
  /* the guest book. Nothing shows before the owner lets it in. */
  'POST /api/note'(q, b) {
    if (b.site) {
      return { ok: 1 };
    }
    const no = 'The guest book is closed now.';
    const [p, l] = onlinePage(b.to, no);
    if (!l.extra?.some((x) => x.k === 'wall')) {
      throw new No(404, no);
    }
    const name = str(b.name, 40);
    const text = lines(b.body, 280);
    if (text.length < 2) {
      throw new No(400, 'Write your note.', 'body');
    }
    if (!name) {
      throw new No(400, 'Add your name.', 'name');
    }
    if (LINK.test(text) || LINK.test(name)) {
      throw new No(400, 'Links cannot be in a note.', 'body');
    }
    if (banned((JSON.parse(p.draft) as Kept).ban || '', name + ' ' + text)) {
      throw new No(400, 'The owner does not allow one of these words.', 'body');
    }
    slow('no' + ip(q), 5, 60);
    slow('np' + p.id, 60, 60);
    if (s.count('SELECT count(*) n FROM notes WHERE page=? AND shown=0', p.id) >= 300) {
      throw new No(429, 'Many notes are waiting already. Try again another day.');
    }
    s.run('INSERT INTO notes(id,page,name,body,at) VALUES(?,?,?,?,?)', id(), p.id, name, text, Date.now());
    return { ok: 1 };
  },
  /* a review by a real customer: the owner sends a link, and only that link can write one */
  'POST /api/review'(q, b) {
    slow('rv' + ip(q), 20, 60);
    const x = typeof b.code === 'string' && s.get('SELECT id FROM reviews WHERE code=? AND at=0', b.code);
    if (!x) {
      throw new No(404, 'This link was used already, or it is not right.');
    }
    const stars = [1, 2, 3, 4, 5].includes(b.stars) ? (b.stars as number) : 0;
    const text = lines(b.body, 500);
    const name = str(b.name, 40);
    if (!stars) {
      throw new No(400, 'Choose the stars.', 'stars');
    }
    if (text.length < 2) {
      throw new No(400, 'Write a few words.', 'body');
    }
    if (!name) {
      throw new No(400, 'Add your name. A first name is enough.', 'name');
    }
    s.run(
      'UPDATE reviews SET stars=?,body=?,name=?,at=? WHERE id=? AND at=0',
      stars,
      text,
      name,
      Date.now(),
      x.id,
    );
    return { ok: 1 };
  },

  /* ---- for the owner ---- */

  /* how many are in a group, and whether a page to recommend is online */
  async 'POST /api/look'(q, b, u) {
    need(u);
    slow('lk' + u.id, 60, 10);
    const h = (str(b.h, 80).match(/([\w-]{3,40})\/?$/)?.[1] || '').toLowerCase();
    if (h) {
      const p = pal(s, h);
      if (!p) throw new No(404, 'There is no page with that name.', 'h');
      return { h, pal: p };
    }
    return { club: await club(str(b.u, 200)) };
  },
  /* the newest posts of an address: looks once, and says plainly when there is no list */
  async 'POST /api/feed'(q, b, u) {
    need(u);
    slow('fe' + u.id, 40, 10);
    const v = str(b.u, 300);
    const x = /^https?:\/\//i.test(v) ? v : 'https://' + v;
    if (!v || risky(x) || !URL.canParse(x) || safe.bad(x)) {
      throw new No(400, 'Paste the address of your channel, blog or podcast.', 'u');
    }
    const url = new URL(x).href.slice(0, 400);
    const shut = shutOn(url);
    if (shut && !ties.mine(u.id, url)) return { posts: [], u: url, shut };
    try {
      const o = b.look === true ? posts.state(url) : await posts.fresh(url);
      return { ...o, u: url };
    } catch (e) {
      throw new No(400, e instanceof Oops ? e.message : 'That address could not be read.', 'u');
    }
  },
  /* everything that waits for the owner's yes, and everybody on a list */
  'GET /api/more'(q, b, u) {
    need(u);
    const p = mine(u);
    if (!p) {
      return { notes: [], joins: [], reviews: [] };
    }
    return {
      notes: s.all(
        'SELECT id,name,body,answer,at,shown FROM notes WHERE page=? ORDER BY shown,at DESC LIMIT 400',
        p.id,
      ),
      joins: s.all(
        'SELECT id,what,name,reply,at,told FROM joins WHERE page=? ORDER BY what,at LIMIT 5000',
        p.id,
      ),
      reviews: s.all(
        'SELECT id,name,body,stars,asked,at,shown FROM reviews WHERE page=? ORDER BY at=0,shown,at DESC LIMIT 400',
        p.id,
      ),
    };
  },
  'POST /api/notes'(q, b, u) {
    need(u);
    slow('nk' + u.id, 300, 10);
    const p = mine(u);
    if (p && typeof b.id === 'string') {
      if (b.drop === true) {
        s.run('DELETE FROM notes WHERE id=? AND page=?', b.id, p.id);
      } else {
        if (typeof b.show === 'boolean') {
          s.run('UPDATE notes SET shown=? WHERE id=? AND page=?', b.show ? 1 : 0, b.id, p.id);
        }
        if (b.answer !== undefined) {
          s.run('UPDATE notes SET answer=? WHERE id=? AND page=?', lines(b.answer, 280), b.id, p.id);
        }
      }
    }
    return { ...state(u), notes: p ? notesOf(p.id) : [] };
  },
  'POST /api/joins'(q, b, u) {
    need(u);
    slow('jk' + u.id, 300, 10);
    const p = mine(u);
    if (p) {
      if (typeof b.drop === 'string') {
        s.run('DELETE FROM joins WHERE id=? AND page=?', b.drop, p.id);
      }
      if (typeof b.told === 'string') {
        s.run('UPDATE joins SET told=? WHERE id=? AND page=?', b.on === false ? 0 : Date.now(), b.told, p.id);
      }
    }
    return state(u);
  },
  /* a link for one customer. The owner sends it from their own phone or mail. */
  'POST /api/reviews/ask'(q, b, u) {
    need(u);
    slow('ra' + u.id, 60, 60);
    const p = mine(u);
    /* after a message, or after a visit that took place */
    const been = typeof b.booking === 'string' && cal?.visited?.(u.id, b.booking);
    const m = been
      ? { id: null, name: been.name }
      : p &&
        typeof b.id === 'string' &&
        s.get<{ id: string; name: string }>('SELECT id,name FROM messages WHERE id=? AND page=?', b.id, p.id);
    if (!p?.live || !m) {
      throw new No(400, 'Publish your page first. Then customers can write about you.');
    }
    const had = s.get<{ code: string; at: number }>(
      `SELECT code,at FROM reviews WHERE page=? AND ${been ? 'visit' : 'message'}=? ORDER BY asked DESC`,
      p.id,
      m.id || String(b.booking),
    );
    if (had?.at) {
      throw new No(400, 'This customer wrote a review already.');
    }
    const code = had?.code || id();
    if (!had) {
      s.run(
        'INSERT INTO reviews(id,page,message,code,name,asked,visit) VALUES(?,?,?,?,?,?,?)',
        id(),
        p.id,
        m.id,
        code,
        m.name,
        Date.now(),
        been ? String(b.booking) : '',
      );
    }
    return { link: `${at()}/review/${code}` };
  },
  /* the owner chooses which reviews show. The words themselves can never be changed. */
  'POST /api/reviews'(q, b, u) {
    need(u);
    slow('rk' + u.id, 300, 10);
    const p = mine(u);
    if (p && typeof b.id === 'string') {
      if (b.drop === true) {
        s.run('DELETE FROM reviews WHERE id=? AND page=?', b.id, p.id);
      } else if (typeof b.show === 'boolean') {
        s.run('UPDATE reviews SET shown=? WHERE id=? AND page=? AND at>0', b.show ? 1 : 0, b.id, p.id);
      }
    }
    return state(u);
  },
  'POST /api/messages/tags'(q, b, u) {
    need(u);
    slow('tg' + u.id, 300, 10);
    const p = mine(u);
    if (p && typeof b.id === 'string') {
      s.run('UPDATE messages SET tags=? WHERE id=? AND page=?', tagsOf(b.tags), b.id, p.id);
    }
    return { ok: 1 };
  },
};
