/* News and automatic letters, for visitors who sign up and for the owner who writes them. */
import { mailOk, risky } from '../src/rules.ts';
import { str, type Public } from './clean.ts';
import { bySlug, cal, mine, s, safe } from './kept.ts';
import {
  asking,
  autoOf,
  draftOf,
  fromNow,
  HELLO,
  helloLetter,
  join,
  keepAuto,
  keepDraft,
  MOST,
  newsLetter,
  queueNews,
  stopNews,
  troubleOf,
  waysOf,
  weekLetter,
  type Auto,
  type Draft,
  type News,
  type Sub,
} from './letters.ts';
import type { PageRow, User } from './store.ts';
import { lines, need, type Call } from './talk.ts';
import { No, ip, slow } from './web.ts';

export const JOINED = 'Also tell me about news and offers';
const own = (u: User): PageRow => {
  const p = mine(u);
  if (!p) throw new No(400, 'Make your page first.');
  return p;
};
/** Everything the screens about letters show. */
const all = (u: User) => {
  const p = own(u);
  const w = waysOf(u.id);
  return {
    can: !!cal?.send,
    ways: w && { ...w, me: w.me || u.email },
    auto: { ...autoOf(p.id), sure: asking(p) },
    said: HELLO,
    err: troubleOf(p.id),
    draft: draftOf(p.id),
    most: w ? MOST[w.mail] : 0,
    subs: s.all<Sub>(
      "SELECT id,reply,name,state,words,via,at,asked,asks,yes,no FROM subs WHERE page=? ORDER BY state='yes' DESC,state='wait' DESC,at DESC LIMIT 5000",
      p.id,
    ),
    letters: s.all<News>(
      'SELECT id,subject,body,url,label,at,state,total,sent,bad FROM letters WHERE page=? ORDER BY at DESC LIMIT 60',
      p.id,
    ),
  };
};
const written = (b: any, whole: boolean): Draft => {
  const d = {
    subject: str(b.subject, 120),
    body: lines(b.body, 4000),
    url: str(b.url, 400),
    label: str(b.label, 40),
  };
  if (!whole) return d;
  if (!d.subject) throw new No(400, 'Write the subject. People see it first.', 'subject');
  if (d.body.length < 10) throw new No(400, 'Write a few words more.', 'body');
  if (d.url) {
    const u = /^https?:\/\//i.test(d.url) ? d.url : 'https://' + d.url;
    if (risky(u) || !URL.canParse(u) || !new URL(u).hostname.includes('.') || safe.bad(u))
      throw new No(400, 'This link does not look right.', 'url');
    d.url = new URL(u).href;
  }
  return d;
};

export const NEWS: Record<string, Call> = {
  /* a visitor asks for news. The answer is always the same, so nobody finds out who is on the list. */
  'POST /api/news'(q, b) {
    if (b.site) return { ok: 1 };
    const no = 'This list is closed now.';
    const p = bySlug(b.to);
    const l: Public | null = p?.live ? JSON.parse(p.live) : null;
    const part = l?.extra?.find((x) => x.k === 'news' && !x.lock);
    if (!p || !part) throw new No(404, no);
    const reply = str(b.reply, 120).toLowerCase();
    if (!mailOk(reply)) throw new No(400, 'Write your email address.', 'reply');
    slow('nj' + ip(q), 10, 60);
    slow('np1' + p.id, 200, 60);
    join(p, reply, str(b.name, 60), part.l[0]?.t || 'News', 'the sign-up on your page');
    return { ok: 1, mail: !!waysOf(p.user)?.mail };
  },

  /* ---- for the owner ---- */
  'GET /api/mail'(q, b, u) {
    need(u);
    return all(u);
  },
  'POST /api/mail'(q, b, u) {
    need(u);
    slow('ma' + u.id, 400, 10);
    const p = own(u);
    if (b.draft !== undefined) keepDraft(p.id, b.draft ? written(b.draft, false) : null);
    if (b.auto && typeof b.auto === 'object') {
      const was = autoOf(p.id);
      const a: Auto = { ...was };
      for (const k of ['hello', 'texts', 'tell', 'sure', 'week'] as const)
        if (typeof b.auto[k] === 'boolean') a[k] = b.auto[k];
      if (b.auto.words !== undefined) a.words = lines(b.auto.words, 500);
      if (b.auto.place !== undefined) a.place = str(b.auto.place, 160);
      if ((a.hello || a.tell || a.week) && !waysOf(u.id))
        throw new No(400, 'Choose your mailbox first.', 'ways');
      if (a.week && !was.week) fromNow(p);
      keepAuto(p.id, a);
    }
    return b.draft !== undefined ? { ok: 1 } : all(u);
  },
  /* one letter to the owner, to see how it looks in a mailbox */
  async 'POST /api/mail/test'(q, b, u) {
    need(u);
    slow('mt' + u.id, 20, 60);
    const p = own(u);
    const w = waysOf(u.id);
    const me = w?.me || u.email;
    if (!w?.mail || !me) throw new No(400, 'Choose your mailbox first.', 'ways');
    const a = autoOf(p.id);
    const x =
      b.what === 'news'
        ? newsLetter(p, written(b, true), { id: '', name: '', reply: me }, a.place)
        : b.what === 'week'
          ? weekLetter(p, me)
          : helloLetter(p, a, me);
    if (!x) throw new No(400, 'This week has no numbers yet, so there is nothing to send.');
    const r = await cal!.send!(u.id, {
      ...x,
      ...(b.what === 'week' ? {} : { subject: 'Test: ' + x.subject }),
    });
    if (!r.ok) throw new No(400, r.why);
    return { to: me };
  },
  'POST /api/mail/send'(q, b, u) {
    need(u);
    const p = own(u);
    const d = written(b, true);
    if (!waysOf(u.id)?.mail) throw new No(400, 'Choose your mailbox first.', 'ways');
    if (!p.live) throw new No(400, 'Publish your page first.');
    if (!s.get("SELECT 1 FROM subs WHERE page=? AND state='yes'", p.id))
      throw new No(400, 'Nobody has said yes to news yet.');
    if (s.get("SELECT 1 FROM letters WHERE page=? AND state='send'", p.id))
      throw new No(400, 'Your last news is still on its way. Wait until it is done.');
    slow('mn' + u.id, 4, 1440);
    queueNews(p, d);
    keepDraft(p.id, null);
    return all(u);
  },
  'POST /api/mail/stop'(q, b, u) {
    need(u);
    if (typeof b.id === 'string') stopNews(own(u).id, b.id);
    return all(u);
  },
  /* takes somebody off the list. The address stays marked, so it is never added again by mistake. */
  'POST /api/mail/drop'(q, b, u) {
    need(u);
    slow('md' + u.id, 300, 10);
    if (typeof b.id === 'string')
      s.run(
        "UPDATE subs SET state='no',no=? WHERE id=? AND page=? AND state<>'no'",
        ...[Date.now(), b.id, own(u).id],
      );
    return all(u);
  },
};
