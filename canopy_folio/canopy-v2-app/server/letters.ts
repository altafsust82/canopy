/* Letters that leave by themselves: the first answer to a message, the question "do you really want news?", news, and the
   owner's own weekly summary. All of them go through the mailbox the owner chose in the calendar. Nothing here has a
   mailbox of its own, and nothing leaves before the owner chose one. */
import { cash } from '../src/rules.ts';
import { lead } from '../src/leads.ts';
import type { Letter } from './calendar.ts';
import { id } from './auth.ts';
import type { Kept, Public } from './clean.ts';
import { cal, day, s } from './kept.ts';
import { due as reports, report } from './care.ts';
import { sign } from './locker.ts';
import { base, log } from './settings.ts';
import type { PageRow } from './store.ts';
import { weekOf } from './week.ts';

export type Sub = {
  id: string;
  page: string;
  reply: string;
  name: string;
  /** wait: has not said yes yet. bad: the address does not take email. */
  state: 'wait' | 'yes' | 'no' | 'bad';
  /** What they agreed to, word for word, and where. */
  words: string;
  via: string;
  at: number;
  asked: number;
  asks: number;
  yes: number;
  no: number;
};
export type News = {
  id: string;
  page: string;
  subject: string;
  body: string;
  url: string;
  label: string;
  at: number;
  state: 'send' | 'done' | 'stop';
  total: number;
  sent: number;
  bad: number;
};
type Kind = 'told' | 'hello' | 'sure' | 'week' | 'news' | 'half' | 'month';
type Mail = { id: number; page: string; kind: Kind; ref: string; reply: string; at: number; tries: number };
/** What the owner wants to leave by itself. */
export type Auto = {
  /** Answer a new message at once, in these words, and also to phone numbers. */
  hello: boolean;
  words: string;
  texts: boolean;
  /** An email to the owner for every new message. */
  tell: boolean;
  /** Ask people to confirm before they get news. */
  sure: boolean;
  week: boolean;
  /** Where the owner is, for the foot of news. */
  place: string;
};
export const HELLO = 'Thank you for writing. I read every message myself and answer as soon as I can.';
const NONE: Auto = {
  hello: false,
  words: '',
  texts: false,
  tell: false,
  sure: false,
  week: false,
  place: '',
};
export type Draft = { subject: string; body: string; url: string; label: string };
type Row = { json: string; draft: string; last: string; day: string; n: number; err: string };

const rowOf = (page: string) => s.get<Row>('SELECT * FROM mailset WHERE page=?', page);
export const autoOf = (page: string): Auto => ({ ...NONE, ...JSON.parse(rowOf(page)?.json || '{}') });
export const draftOf = (page: string): Draft | null => JSON.parse(rowOf(page)?.draft || 'null');
export const troubleOf = (page: string) => rowOf(page)?.err || '';
const put = (page: string, k: 'json' | 'draft' | 'last' | 'err', v: string) =>
  s.run(
    `INSERT INTO mailset(page,${k}) VALUES(?,?) ON CONFLICT(page) DO UPDATE SET ${k}=excluded.${k}`,
    page,
    v,
  );
export const keepAuto = (page: string, a: Auto) => put(page, 'json', JSON.stringify(a));
export const keepDraft = (page: string, d: Draft | null) => put(page, 'draft', d ? JSON.stringify(d) : '');

/** What letters can leave with. null when the owner chose nothing yet. */
export const waysOf = (user: string) => {
  const w = cal?.ways?.(user);
  return w && (w.mail || w.text) ? w : null;
};
/** New people are asked once the owner wants that, or has the sign-up on the page. */
export const asking = (p: PageRow): boolean =>
  autoOf(p.id).sure ||
  !!(p.live && (JSON.parse(p.live) as Public).extra?.some((b) => b.k === 'news' && !b.lock));

/** A day has room for this many news letters: a private mailbox stops people who send more, and the shared one is for everybody. */
export const MOST = { own: 300, app: 100, '': 0 } as const;
const link = (how: 'yes' | 'no', sub: string) => `${base}/news/${how}/${sub}/${sign('news ' + how, sub)}`;
const first = (n: string) => /^[\p{L}'’-]{2,20}$/u.exec(n.trim().split(/\s+/)[0] || '')?.[0] || '';
const pageOf = (id: string) => s.get<PageRow>('SELECT * FROM pages WHERE id=?', id);
const many = (n: number, one: string, more = one + 's') => `${n} ${n === 1 ? one : more}`;

export const newsLetter = (
  p: PageRow,
  d: Draft,
  to: Pick<Sub, 'id' | 'name' | 'reply'>,
  place: string,
): Letter => {
  const l: Public = JSON.parse(p.live || p.draft);
  const body = d.body.replace(/\{name\}/gi, first(to.name) || 'there');
  const url = d.url || (p.slug ? `${base}/${p.slug}?utm_source=newsletter` : '');
  return {
    ...{ to: to.reply, subject: d.subject, title: d.subject, words: body, how: 'news' },
    ...(url ? { link: url, button: d.label || (d.url ? 'Read more' : 'Open my page') } : {}),
    foot: [`You get this because you asked for news from ${l.name}.`, ...(place ? [place] : [])],
    ...(to.id ? { leave: ['No more news', link('no', to.id)] as [string, string] } : {}),
  };
};
export const helloLetter = (p: PageRow, a: Auto, to: string, name = ''): Letter => {
  const l: Public = JSON.parse(p.live || p.draft);
  const book = cal?.about(p.user).on;
  const url = `${base}/${p.slug}${book ? '/book' : ''}`;
  const words = a.words.trim() || HELLO;
  return {
    ...{ to, subject: `Your message to ${l.name}`, title: 'Your message arrived', how: 'answer' },
    ...{ hello: `Hi${first(name) ? ' ' + first(name) : ''},`, words },
    ...{ link: url, button: book ? 'Book a time' : 'Open the page' },
    foot: [`${l.name} answers you in person after this.`],
    short: `${l.name}: ${words.replace(/\s+/g, ' ').slice(0, 220)} ${url}`,
  };
};
/** The week that ended, beside the one before. null when nothing happened. */
export const weekLetter = (p: PageRow, to: string, now = Date.now()): Letter | null => {
  const d: Kept = JSON.parse(p.draft);
  const w = 7 * 864e5;
  const two = (f: (from: number, to: number) => number): [number, number] => [
    f(now - w, now),
    f(now - 2 * w, now - w),
  ];
  const hits = (k: string) =>
    two((a, b) =>
      s.count(
        'SELECT coalesce(sum(n),0) n FROM hits WHERE page=? AND kind=? AND day>? AND day<=?',
        ...[p.id, k, day(a), day(b)],
      ),
    );
  const rows = (sql: string) => two((a, b) => s.count(sql, p.id, a, b));
  const views = hits('view');
  const taps = hits('tap');
  const wrote = rows('SELECT count(*) n FROM messages WHERE page=? AND at>? AND at<=?');
  const books = two((a, b) => (cal ? cal.count(p.user, a) - cal.count(p.user, b) : 0));
  const won = rows('SELECT coalesce(sum(won),0) n FROM messages WHERE page=? AND won>0 AND at>? AND at<=?');
  const paid = two((a, b) => (cal ? cal.paid(p.user, a).sum - cal.paid(p.user, b).sum : 0));
  const news = rows("SELECT count(*) n FROM subs WHERE page=? AND state='yes' AND yes>? AND yes<=?");
  const open = s.all(
    "SELECT name,body,about,reply,soon,via,form,day FROM messages WHERE page=? AND done=0 AND sent=0 AND later<? AND stage NOT IN('talk','quote') ORDER BY at DESC LIMIT 100",
    ...[p.id, now],
  );
  const hot = open.filter((m) => lead(m as never, { before: '', prices: {} }).heat === 'hot');
  const quotes = s.count("SELECT count(*) n FROM messages WHERE page=? AND done=0 AND stage='quote'", p.id);
  const cc = d.cc || 'US';
  const vs = ([a, b]: number[], f = (n: number) => String(n)) => `${f(a!)}, the week before ${f(b!)}`;
  const money: [number, number] = [won[0] + paid[0], won[1] + paid[1]];
  if (![views, taps, wrote, books, money, news].some((x) => x[0]) && !open.length) return null;
  const lines = [
    hot.length &&
      `${hot
        .slice(0, 3)
        .map((m) => first(m.name) || 'Somebody')
        .join(', ')} ${hot.length === 1 ? 'looks' : 'look'} ready to go ahead. Answer them first.`,
    open.length && `${many(open.length, 'message waits', 'messages wait')} for your answer.`,
    quotes && `${many(quotes, 'quote is', 'quotes are')} still open.`,
  ].filter(Boolean);
  return {
    to,
    subject: `Your week: ${many(views[0], 'visit')}, ${many(wrote[0], 'message')}`,
    title: 'Your week on Canopy',
    words: lines.join('\n') || 'Nothing waits for you.',
    rows: [
      ['Visits', vs(views)],
      ['Taps on your page', vs(taps)],
      ['New messages', vs(wrote)],
      ...(books[0] || books[1] ? [['New bookings', vs(books)] as [string, string]] : []),
      ...(money[0] || money[1] ? [['Brought in', vs(money, (n) => cash(n, cc))] as [string, string]] : []),
      ...(news[0] || news[1] ? [['New people for your news', vs(news)] as [string, string]] : []),
    ],
    ...{ link: base + '/', button: 'Open Canopy' },
    foot: ['You switched this summary on. You can switch it off under Messages, Automatic.'],
  };
};

/** The month that ended, for the client of somebody who looks after this page. */
const monthLetter = (ref: string, to: string): Letter | null => {
  const [code = '', month = ''] = ref.split(' ');
  const r = report(code, month);
  if (!r) return null;
  const name = new Date(month + '-15T12:00Z').toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' });
  const { now, was } = r;
  const vs = (a: number, b: number, f = (n: number) => String(n)) => `${f(a)}, the month before ${f(b)}`;
  return {
    to,
    subject: `${r.name} in ${name}: ${many(now.views, 'visit')}, ${many(now.msgs, 'message')}`,
    title: `${name} for ${r.name}`,
    words: r.by ? `From ${r.by}, who looks after your page.` : 'How your page did.',
    rows: [
      ['Visits', vs(now.views, was.views)],
      ['Messages', vs(now.msgs, was.msgs)],
      ['Bookings', vs(now.books, was.books)],
      ['Calls, WhatsApp and email', vs(now.calls, was.calls)],
      ...(now.won || was.won
        ? [['Brought in', vs(now.won, was.won, (n) => cash(n, r.cc))] as [string, string]]
        : []),
    ],
    ...{ link: `${base}/report/${code}?m=${month}`, button: 'See the whole report' },
    foot: ['Answer this email if you do not want these reports.'],
  };
};

const later = (page: string, kind: Kind, ref: string, reply: string, at = Date.now()) =>
  s.run('INSERT INTO mails(page,kind,ref,reply,at,tries) VALUES(?,?,?,?,?,0)', page, kind, ref, reply, at);

/** A new message came in: the owner hears about it, and the visitor gets the first answer. */
export const wrote = (p: PageRow, message: string, reply: string) => {
  /* they finished, so there is nothing to remind them of */
  s.run("DELETE FROM mails WHERE page=? AND kind='half' AND reply=?", p.id, reply.toLowerCase());
  const a = autoOf(p.id);
  const w = (a.hello || a.tell) && waysOf(p.user);
  if (!w) return;
  const me = w.me || s.get<{ email: string }>('SELECT email FROM users WHERE id=?', p.user)?.email;
  if (a.tell && w.mail && me) later(p.id, 'told', message, me);
  const can = reply.includes('@') ? w.mail : w.text && a.texts;
  /* one first answer in a day, however often they write */
  const again = s.count(
    'SELECT count(*) n FROM messages WHERE page=? AND lower(reply)=? AND at>? AND id<>?',
    ...[p.id, reply.toLowerCase(), Date.now() - 864e5, message],
  );
  if (a.hello && can && !again && reply.toLowerCase() !== me?.toLowerCase())
    later(p.id, 'hello', message, reply);
  soon();
};
const REST = 7 * 864e5;
/** Somebody began a message and wants one reminder in case they do not finish. One email after an hour, and then none for a week. */
export const halfway = (p: PageRow, reply: string, name: string, off: boolean) => {
  const k = reply.toLowerCase();
  if (off) {
    if (s.run("DELETE FROM mails WHERE page=? AND kind='half' AND reply=?", p.id, k).changes)
      s.run('DELETE FROM halves WHERE page=? AND reply=?', p.id, k);
    return;
  }
  s.run('DELETE FROM halves WHERE at<?', Date.now() - REST);
  if (
    !waysOf(p.user)?.mail ||
    s.get('SELECT 1 FROM halves WHERE page=? AND reply=?', p.id, k) ||
    s.count('SELECT count(*) n FROM halves WHERE page=?', p.id) >= 300
  )
    return;
  s.run('INSERT INTO halves VALUES(?,?,?)', p.id, k, Date.now());
  later(p.id, 'half', name, k, Date.now() + 36e5);
};
/** Puts somebody on the list. They count only after they said yes in their own mailbox. */
export const join = (p: PageRow, reply: string, name: string, words: string, via: string) => {
  const k = reply.toLowerCase();
  const had = s.get<Sub>('SELECT * FROM subs WHERE page=? AND reply=?', p.id, k);
  if (!had) {
    if (s.count('SELECT count(*) n FROM subs WHERE page=?', p.id) >= 5000) return;
    s.run(
      "INSERT INTO subs(id,page,reply,name,state,words,via,at) VALUES(?,?,?,?,'wait',?,?,?)",
      ...[id(), p.id, k, name, words, via, Date.now()],
    );
  } else if (had.state !== 'yes') {
    /* they ask again themselves. Three questions are enough, and never two in a day. */
    if (had.asks >= 3 || (had.asked && Date.now() - had.asked < 864e5)) return;
    s.run(
      "UPDATE subs SET state='wait',asked=0,name=CASE WHEN ?<>'' THEN ? ELSE name END,words=?,via=?,at=? WHERE id=?",
      ...[name, name, words, via, Date.now(), had.id],
    );
  } else return;
  soon();
};
export const queueNews = (p: PageRow, d: Draft): string => {
  const k = id();
  s.tx(() => {
    const l = s.all<Sub>("SELECT id,reply FROM subs WHERE page=? AND state='yes' ORDER BY yes", p.id);
    s.run(
      "INSERT INTO letters(id,page,subject,body,url,label,at,state,total,sent,bad) VALUES(?,?,?,?,?,?,?,'send',?,0,0)",
      ...[k, p.id, d.subject, d.body, d.url, d.label, Date.now(), l.length],
    );
    for (const x of l) later(p.id, 'news', k + ' ' + x.id, x.reply);
  });
  soon();
  return k;
};
export const stopNews = (page: string, letter: string) =>
  s.tx(() => {
    if (
      !s.run("UPDATE letters SET state='stop' WHERE id=? AND page=? AND state='send'", letter, page).changes
    )
      return;
    s.run("DELETE FROM mails WHERE page=? AND kind='news' AND ref LIKE ?||' %'", page, letter);
  });

/** What one line of the queue says. null when it is not wanted any more. */
const made = (p: PageRow, m: Mail): Letter | null => {
  const a = autoOf(p.id);
  if (m.kind === 'news') {
    const [k = '', sub = ''] = m.ref.split(' ');
    const n = s.get<News>("SELECT * FROM letters WHERE id=? AND state='send'", k);
    const x = s.get<Sub>("SELECT * FROM subs WHERE id=? AND state='yes'", sub);
    return n && x ? newsLetter(p, n, x, a.place) : null;
  }
  if (m.kind === 'sure') {
    const x = s.get<Sub>("SELECT * FROM subs WHERE id=? AND state='wait'", m.ref);
    const l: Public = JSON.parse(p.live || p.draft);
    return x
      ? {
          ...{ to: x.reply, subject: `Do you want news from ${l.name}?`, title: 'One tap, and you are in' },
          ...{ hello: `Hi${first(x.name) ? ' ' + first(x.name) : ''},` },
          words: `Somebody asked for news from ${l.name} with this address. If that was you, say yes below.\n\nIf not, do nothing. You then hear nothing more about it.`,
          ...{ link: link('yes', x.id), button: 'Yes, I want news' },
        }
      : null;
  }
  if (m.kind === 'week') return weekLetter(p, m.reply);
  if (m.kind === 'month') return monthLetter(m.ref, m.reply);
  if (m.kind === 'half') {
    const l: Public | null = p.live ? JSON.parse(p.live) : null;
    return l?.msg
      ? {
          ...{ to: m.reply, subject: `Your message to ${l.name}`, title: 'Your message is not sent yet' },
          ...{ hello: `Hi${first(m.ref) ? ' ' + first(m.ref) : ''},`, how: 'answer' },
          words: `You began a message to ${l.name} and asked for one reminder. On the same device your words are still there.`,
          ...{ link: `${base}/${p.slug}#message`, button: 'Finish it' },
          foot: ['This is the only reminder. Nothing more follows.'],
        }
      : null;
  }
  const x = s.get<{ name: string; reply: string; body: string; about: string }>(
    'SELECT name,reply,body,about FROM messages WHERE id=?',
    m.ref,
  );
  if (!x) return null;
  if (m.kind === 'hello') return a.hello ? helloLetter(p, a, m.reply, x.name) : null;
  return {
    ...{ to: m.reply, subject: `New message from ${x.name}`, title: `${x.name} wrote to you` },
    words: x.body.slice(0, 600) + (x.body.length > 600 ? '…' : ''),
    rows: [['Answer to', x.reply], ...(x.about ? [['About', x.about] as [string, string]] : [])],
    ...{ link: base + '/', button: 'Answer in Canopy' },
    foot: ['You switched these emails on. You can switch them off under Messages, Automatic.'],
  };
};

const WAIT = [5, 30, 180, 720];
const one = async (m: Mail) => {
  const p = pageOf(m.page);
  const drop = () => s.run('DELETE FROM mails WHERE id=?', m.id);
  const news = m.kind === 'news' ? m.ref.split(' ') : null;
  const w = p && waysOf(p.user);
  const letter = p && w ? made(p, m) : null;
  if (!p || !letter) {
    drop();
  } else {
    const today = day(Date.now());
    if (news && w) {
      const r = rowOf(p.id);
      if (r?.day === today && r.n >= MOST[w.mail]) {
        /* tomorrow is another day, and the mailbox stays in good standing */
        const t = new Date().setUTCHours(24, 5, 0, 0);
        s.run("UPDATE mails SET at=? WHERE page=? AND kind='news' AND at<?", t, p.id, t);
        return;
      }
    }
    const r = await cal!.send!(p.user, letter);
    if (r.ok) {
      drop();
      put(p.id, 'err', '');
      s.run(
        'UPDATE mailset SET n=CASE WHEN day=? THEN n+1 ELSE 1 END,day=? WHERE page=?',
        ...[today, today, p.id],
      );
      if (news) s.run('UPDATE letters SET sent=sent+1 WHERE id=?', news[0]!);
      if (m.kind === 'sure') s.run('UPDATE subs SET asked=?,asks=asks+1 WHERE id=?', Date.now(), m.ref);
    } else if (r.again && m.tries < WAIT.length) {
      put(p.id, 'err', r.why);
      s.run('UPDATE mails SET tries=tries+1,at=? WHERE id=?', Date.now() + WAIT[m.tries]! * 6e4, m.id);
      /* the mailbox itself is in trouble: the others of this page wait too */
      s.run(
        'UPDATE mails SET at=? WHERE page=? AND at<?',
        Date.now() + WAIT[m.tries]! * 6e4,
        p.id,
        Date.now(),
      );
    } else {
      drop();
      if (news) {
        s.run('UPDATE letters SET bad=bad+1 WHERE id=?', news[0]!);
        if (!r.again) s.run("UPDATE subs SET state='bad' WHERE id=?", news[1]!);
      }
      if (m.kind === 'sure') s.run("UPDATE subs SET state='bad' WHERE id=?", m.ref);
    }
  }
  if (
    news &&
    !s.get("SELECT 1 FROM mails WHERE page=? AND kind='news' AND ref LIKE ?||' %'", m.page, news[0]!)
  )
    s.run("UPDATE letters SET state='done' WHERE id=? AND state='send'", news[0]!);
};

/** Everybody who waits for the question gets it once, as soon as there is a mailbox. */
const ask = () => {
  for (const { page } of s.all<{ page: string }>(
    "SELECT DISTINCT page FROM subs WHERE state='wait' AND asked=0 LIMIT 200",
  )) {
    const p = pageOf(page);
    if (!p || !asking(p) || !waysOf(p.user)?.mail) continue;
    for (const x of s.all<Sub>(
      "SELECT id,reply FROM subs WHERE page=? AND state='wait' AND asked=0 AND at>? ORDER BY at LIMIT 10",
      ...[page, Date.now() - 180 * 864e5],
    )) {
      later(page, 'sure', x.id, x.reply);
      s.run('UPDATE subs SET asked=? WHERE id=?', Date.now(), x.id);
    }
  }
};
/** On Monday morning, where the owner is. */
const weeks = () => {
  for (const x of s.all<{ page: string; json: string; last: string }>(
    'SELECT page,json,last FROM mailset WHERE json LIKE \'%"week":true%\'',
  )) {
    const p = pageOf(x.page);
    const w = p && waysOf(p.user);
    if (!p || !w?.mail) continue;
    const { monday, due } = weekOf(cal?.zone(p.user) || 'UTC', Date.now());
    if (!due || x.last === monday) continue;
    const to = w.me || s.get<{ email: string }>('SELECT email FROM users WHERE id=?', p.user)?.email;
    put(p.id, 'last', monday);
    if (to) later(p.id, 'week', monday, to);
  }
};
/** From the day it is switched on: the week that already began is not sent. */
export const fromNow = (p: PageRow) =>
  put(p.id, 'last', weekOf(cal?.zone(p.user) || 'UTC', Date.now()).monday);

/** On the first day of a month, from the mailbox of the page. */
const months = () => {
  for (const x of reports((page) => !!waysOf(pageOf(page)?.user || '')?.mail))
    later(x.page, 'month', `${x.code} ${x.month}`, x.mail);
};

let going: Promise<void> | null = null;
let more = false;
/** Sends what is due. News goes last and slowly, about ten in a minute for one page. */
export const tick = (): Promise<void> => {
  if (going) {
    more = true;
    return going;
  }
  if (!cal?.send) return Promise.resolve();
  going = (async () => {
    try {
      do {
        more = false;
        ask();
        weeks();
        months();
        const l = s.all<Mail>(
          "SELECT * FROM mails WHERE at<=? AND kind<>'news' ORDER BY id LIMIT 40",
          Date.now(),
        );
        for (const m of l) await one(m);
      } while (more);
      for (const { page } of s.all<{ page: string }>(
        "SELECT DISTINCT page FROM mails WHERE kind='news' AND at<=? LIMIT 40",
        Date.now(),
      )) {
        for (const m of s.all<Mail>(
          "SELECT * FROM mails WHERE page=? AND kind='news' AND at<=? ORDER BY id LIMIT 10",
          ...[page, Date.now()],
        ))
          await one(m);
      }
    } catch (e) {
      log('letters:', (e as Error).message);
    }
  })();
  /* a run with nothing to do ends before the line above does, so the mark is taken away here */
  const mine = going.then(() => {
    going = null;
    if (more) void tick();
  });
  return mine;
};
/** Right after something was put in the queue. Whoever asked does not wait for it. */
const soon = () => setImmediate(() => void tick());
