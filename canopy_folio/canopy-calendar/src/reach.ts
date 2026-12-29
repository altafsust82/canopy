// Messages that leave by themselves: booked, moved, cancelled, reminders. By email or text,
// from the owner's own account or from the one of the product around this. The owner chooses.
import { createHash } from 'node:crypto';
import type { Store } from './db.ts';
import { Oops, type Heard } from './get.ts';
import { LATER, REST, type Half } from './half.ts';
import { isAddress, Never, type Box, type Letter } from './mail.ts';
import { local } from './time.ts';
import { No, type Booking, type Owner, type Rules } from './types.ts';
import type { Vault } from './vault.ts';
import { fill, isLang, WORDS, type Lang, type Words } from './words.ts';

export type From = 'off' | 'app' | 'own';
/** What the owner set. Passwords are not in here. */
export type Reach = {
  mail: From;
  text: From;
  /** Hours before a visit that reminders leave. 0 is none. */
  first: number;
  second: number;
  /** The owner's own address: news arrives there, and answers go there. */
  me: string;
  news: boolean;
  host: string;
  port: number;
  user: string;
  from: string;
  sid: string;
  num: string;
  /** The country code of the numbers texts may go to. */
  cc: string;
  /** Most texts in a day. */
  most: number;
  /** The owner's own words under every letter. */
  sign: string;
};
export type Texter = { sid: string; token: string; num: string };
/** The accounts of the product around this. */
export type App = { mail?: Box; text?: Texter };
export type Say = 'new' | 'yes' | 'moved' | 'off' | 'soon' | 'gift' | 'mine' | 'half';
/** What a booking message can be about. */
type Told = Exclude<Say, 'gift' | 'mine' | 'half'>;
/** A letter from the product around this. It leaves through the account the owner chose. */
export type Own = {
  to: string;
  subject: string;
  title: string;
  hello?: string;
  /** Paragraphs, with an empty line between them. */
  words?: string;
  rows?: [string, string][];
  link?: string;
  button?: string;
  foot?: string[];
  /** Words and address of the link that stops these letters. */
  leave?: [string, string];
  how?: 'auto' | 'answer' | 'news';
  /** The same as a text message, for phone numbers. Nothing leaves without it. */
  short?: string;
};
/** again: another try may work. */
export type Sent = { ok: true } | { ok: false; why: string; again: boolean };
type Row = { id: number; cal: string; say: Say; refs: string; at: number; tries: number };
type Saved = { cal: string; data: string; locks: string; ok: number; err: string };
type Locks = { pass?: string; token?: string };
type Gift = Record<'id' | 'code' | 'name' | 'reply' | 'lang' | 'link' | 'until' | 'who', string> & {
  sum: number;
};

const PLAIN: Reach = {
  ...{ mail: 'off', text: 'off', first: 24, second: 0, me: '', news: true, host: '', port: 465 },
  ...{ user: '', from: '', sid: '', num: '', cc: '', most: 50, sign: '' },
};
const AGAIN = [2, 10, 60],
  DAY = 864e5,
  HOUR = 36e5;
export const FIRST = [0, 2, 4, 12, 24, 48, 72],
  SECOND = [0, 1, 2, 3];
/* these share +1 with the United States and Canada, but cost far more */
const DEAR =
  /^\+1(242|246|264|268|284|340|345|441|473|649|658|664|670|671|684|721|758|767|784|787|809|829|849|868|869|876|900|939)/;
const E = (s: string): string => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const sha = (t: string) => createHash('sha256').update(t).digest('hex');
/* a name that is really an advertisement is left out, so nobody can send one through this */
const first = (n: string) => {
  const f = n.trim().split(/\s+/)[0] || '';
  return /[./:@]|www|http/i.test(f) || f.length > 24 ? '' : f;
};

/** A number as the text service wants it, or '' when texts may not go there. */
export const phone = (v: string, cc: string, own = ''): string => {
  if (!cc || v.includes('@')) return '';
  const d = v.replace(/\D/g, ''),
    n = /^\s*\+/.test(v)
      ? '+' + d
      : d.startsWith('00')
        ? '+' + d.slice(2)
        : cc === '1' && d.length === 11 && d[0] === '1'
          ? '+' + d
          : '+' + cc + d.replace(/^0/, '');
  if (!n.startsWith('+' + cc) || n.length < 9 || n.length > 16) return '';
  if (cc === '1' && (n.length !== 12 || (DEAR.test(n) && n.slice(0, 5) !== own.slice(0, 5)))) return '';
  return n;
};

export const reaching = (o: {
  S: Store;
  V: Vault;
  app: App;
  rules(c: { rules: string }): Rules;
  whoOf(owner: string): Owner | null;
  mail(b: Box, m: Letter): Promise<void>;
  call(method: string, url: string, head: Record<string, string>, body?: string): Promise<Heard>;
  site: string;
  used?(owner: string, what: 'mail' | 'text'): void;
}) => {
  const { S, V, app, rules, whoOf } = o,
    { get, all, run, count } = S;
  const row = (cal: string) => get<Saved>('SELECT * FROM cal_reach WHERE cal=?', cal),
    of = (x: Saved | undefined): Reach => ({ ...PLAIN, ...(x ? (JSON.parse(x.data) as Reach) : {}) }),
    locks = (x: Saved | undefined): Locks =>
      x?.locks ? (JSON.parse(V.open('reach' + x.cal, x.locks) || '{}') as Locks) : {};

  const boxOf = (r: Reach, k: Locks): Box | null =>
      r.mail === 'app'
        ? app.mail || null
        : r.mail === 'own' && k.pass
          ? { host: r.host, port: r.port, user: r.user, pass: k.pass, from: r.from }
          : null,
    texterOf = (r: Reach, k: Locks): Texter | null =>
      r.text === 'app'
        ? app.text || null
        : r.text === 'own' && k.token
          ? { sid: r.sid, token: k.token, num: r.num }
          : null;

  /** What the owner's screen may know. Never a password. */
  const shown = (cal: string) => {
    const x = row(cal),
      r = of(x),
      k = locks(x);
    return {
      ...r,
      ...{ pass: !!k.pass, token: !!k.token, ok: x?.ok || 0, err: x?.err || '' },
      app: { mail: !!app.mail, text: !!app.text },
      waiting: count('SELECT count(*) n FROM cal_out WHERE cal=?', cal),
    };
  };

  const text = (v: unknown, n: number) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
  const one = <T>(v: unknown, l: readonly T[], d: T): T => (l.includes(v as T) ? (v as T) : d);
  const save = (cal: string, b: Record<string, unknown>) => {
    const x = row(cal),
      old = of(x),
      k = locks(x),
      WHERE = ['off', 'app', 'own'] as const,
      r: Reach = {
        mail: one(b.mail, WHERE, old.mail),
        text: one(b.text, WHERE, old.text),
        first: one(Number(b.first), FIRST, old.first),
        second: one(Number(b.second), SECOND, old.second),
        me: b.me === undefined ? old.me : text(b.me, 120),
        news: typeof b.news === 'boolean' ? b.news : old.news,
        host: b.host === undefined ? old.host : text(b.host, 120).toLowerCase(),
        port: one(Number(b.port), [465, 587], old.port),
        user: b.user === undefined ? old.user : text(b.user, 120),
        from: b.from === undefined ? old.from : text(b.from, 120),
        sid: b.sid === undefined ? old.sid : text(b.sid, 40),
        num: b.num === undefined ? old.num : text(b.num, 20),
        cc: b.cc === undefined ? old.cc : text(b.cc, 6).replace(/\D/g, ''),
        most: Math.max(1, Math.min(1000, Math.round(Number(b.most)) || old.most)),
        sign: b.sign === undefined ? old.sign : text(b.sign, 240),
      };
    /* a saved password belongs to one mailbox. Somewhere else it is never tried. */
    if (r.host !== old.host || r.user !== old.user) delete k.pass;
    if (r.sid !== old.sid) delete k.token;
    if (text(b.pass, 300))
      k.pass = text(b.pass, 300).replace(/^([a-z]{4}) ([a-z]{4}) ([a-z]{4}) ([a-z]{4})$/, '$1$2$3$4');
    if (text(b.token, 100)) k.token = text(b.token, 100);
    if (r.me && !isAddress(r.me)) throw new No(400, 'Check your own email address.', 'me');
    if (r.mail === 'app' && !app.mail)
      throw new No(400, 'That is not ready yet. Use your own mailbox.', 'mail');
    if (r.text === 'app' && !app.text)
      throw new No(400, 'That is not ready yet. Use your own account.', 'text');
    if (r.mail === 'own') {
      if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(r.host) && !r.host.startsWith('localhost'))
        throw new No(400, 'Write the name of the mail server, like smtp.example.com.', 'host');
      if (!isAddress(r.from)) throw new No(400, 'Write the address the messages come from.', 'from');
      if (!r.user) throw new No(400, 'Write the name you sign in to this mailbox with.', 'user');
      if (!k.pass) throw new No(400, 'Add the password for this mailbox.', 'pass');
    }
    if (r.text === 'own') {
      if (!/^AC[0-9a-f]{32}$/i.test(r.sid))
        throw new No(400, 'The Account SID starts with AC and has 34 signs.', 'sid');
      r.num = '+' + r.num.replace(/\D/g, '');
      if (r.num.length < 9)
        throw new No(400, 'Write the number the texts come from, with + and the country.', 'num');
      if (!k.token) throw new No(400, 'Add the Auth Token of this account.', 'token');
    }
    if (r.text !== 'off' && !/^[1-9]\d{0,3}$/.test(r.cc))
      throw new No(400, 'Choose the country your clients have their numbers in.', 'cc');
    run(
      `INSERT INTO cal_reach(cal,data,locks,ok,err) VALUES(?,?,?,0,'') ON CONFLICT(cal) DO UPDATE SET data=excluded.data,locks=excluded.locks,err=''`,
      ...[cal, JSON.stringify(r), Object.keys(k).length ? V.shut('reach' + cal, JSON.stringify(k)) : ''],
    );
  };

  /* ---- the words ---- */
  type Made = {
    to: string;
    subject: string;
    title: string;
    hello: string;
    lead: string;
    rows: [string, string][];
    link: string;
    button: string;
    foot: string[];
    short: string;
    leave?: [string, string];
    how?: 'auto' | 'answer' | 'news';
  };
  const day = (t: number) => new Date(t).toISOString().slice(0, 10);
  const when = (r: Rules, t: number, lang: string, short = false) => {
    const f = new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : lang, {
      ...{
        timeZone: r.tz,
        weekday: short ? 'short' : 'long',
        day: 'numeric',
        month: short ? 'short' : 'long',
      },
      ...{ hour: '2-digit', minute: '2-digit' },
    });
    return f.format(t);
  };
  const zone = (r: Rules, t: number, lang: string) =>
    new Intl.DateTimeFormat(lang, { timeZone: r.tz, timeZoneName: 'long' })
      .formatToParts(t)
      .find((p) => p.type === 'timeZoneName')?.value || r.tz;

  const LINE: Record<Told, [keyof Words, keyof Words]> = {
    new: ['new', 'sNew'],
    yes: ['yes', 'sYes'],
    moved: ['moved', 'sMoved'],
    off: ['off', 'sOff'],
    soon: ['soon', 'sSoon'],
  };
  const visit = (r: Rules, w: Owner, say: Told, l: Booking[], pay: boolean): Made => {
    const b = l[0]!,
      lang: Lang = isLang(b.lang) ? b.lang : 'en',
      T = WORDS[lang],
      who = w.name,
      asked = b.status === 'ask' && say !== 'off',
      [a, s] = asked && say === 'new' ? (['ask', 'sAsk'] as const) : LINE[say],
      key = V.open('link', b.link),
      link = key && o.site ? o.site + '/cal/b/' + key : '',
      all = l.map((x) => when(r, x.start, lang)),
      where =
        b.place === 'yours'
          ? T.yours
          : b.place === 'phone'
            ? T.phone
            : b.place === 'online'
              ? T.online
              : say === 'off'
                ? ''
                : r.where;
    return {
      to: b.reply,
      subject: `${T[a]}: ${b.kind}, ${when(r, b.start, lang, true)}`,
      title: T[a],
      hello: first(b.name) ? fill(T.hi, { name: first(b.name) }) : '',
      lead: asked ? fill(T.wait, { who }) : '',
      rows: [
        [T.what, b.kind],
        [T.when, all.join('\n') + '\n' + zone(r, b.start, lang)],
        [T.with, who],
        ...(where ? [[T.where, where] as [string, string]] : []),
      ],
      ...{ link, button: T.open },
      foot: [
        ...(pay && link && say !== 'off' ? [T.pay] : []),
        ...(say === 'off' ? [] : [link ? T.keep : fill(T.talk, { who })]),
        fill(T.why, { who }),
      ],
      short:
        fill(T[s], {
          who,
          what: b.kind,
          when:
            all.length > 1
              ? all.length + ' x, ' + when(r, b.start, lang, true)
              : when(r, b.start, lang, true),
        }) + (link ? ' ' + fill(T.sOpen, { link }) : ''),
    };
  };
  const giftWords = (r: Rules, w: Owner, g: Gift): Made => {
    const lang: Lang = isLang(g.lang) ? g.lang : 'en',
      T = WORDS[lang],
      key = V.open('link', g.link),
      code = (g.code.match(/.{4}/g) || []).join(' '),
      money = new Intl.NumberFormat(lang, { style: 'currency', currency: r.money }).format(g.sum);
    return {
      ...{ to: g.reply, subject: `${T.gift}, ${w.name}`, title: T.gift },
      hello: first(g.who) ? fill(T.hi, { name: first(g.who) }) : '',
      lead: first(g.name) ? fill(T.giftFor, { name: first(g.name) }) : '',
      rows: [
        [T.code, code],
        [T.worth, money],
        [T.with, w.name],
        ...(g.until
          ? [
              [
                T.until,
                new Intl.DateTimeFormat(lang, { dateStyle: 'long', timeZone: 'UTC' }).format(
                  Date.parse(g.until),
                ),
              ] as [string, string],
            ]
          : []),
      ],
      ...{
        link: key && o.site ? o.site + '/cal/gift/' + key : '',
        button: T.giftOpen,
        foot: [fill(T.why, { who: w.name })],
      },
      short: fill(T.sGift, { who: w.name, code }),
    };
  };
  /** For somebody who started and asked to be reminded once. */
  const halfWords = (r: Rules, w: Owner, h: Half): Made | null => {
    const lang: Lang = isLang(h.lang) ? h.lang : 'en',
      T = WORDS[lang],
      t = r.types.find((x) => x.id === h.type),
      page = w.book || '';
    if (!r.on || !page || (!/^https?:/.test(page) && !o.site)) return null;
    return {
      ...{ to: h.reply, subject: `${T.half}, ${w.name}`, title: T.half },
      hello: first(h.name) ? fill(T.hi, { name: first(h.name) }) : '',
      lead: T.halfLead,
      rows: [...(t ? [[T.what, t.name] as [string, string]] : []), [T.with, w.name]],
      link: (/^https?:/.test(page) ? page : o.site + page) + (t ? '?v=' + t.id : ''),
      ...{ button: T.halfOpen, foot: [T.halfWhy], short: '' },
    };
  };
  /** News for the owner. */
  const mine = (r: Rules, me: string, l: Booking[], say: string): Made => {
    const b = l[0]!,
      t =
        {
          new: b.status === 'ask' ? 'Somebody asks for a time' : 'A new booking',
          moved: 'A booking was moved',
          off: 'A booking was cancelled',
        }[say] || 'A new booking';
    return {
      ...{
        to: me,
        subject: `${t}: ${b.name}, ${when(r, b.start, 'en', true)}`,
        title: t,
        hello: '',
        lead: '',
      },
      rows: [
        ['Who', b.name],
        ['Contact', b.reply],
        ['What', b.kind],
        ['When', l.map((x) => when(r, x.start, 'en')).join('\n')],
        ...(b.note ? [['Note', b.note] as [string, string]] : []),
      ],
      ...{
        link: '',
        button: '',
        foot: [b.status === 'ask' ? 'Open your calendar to say yes or no.' : 'It is in your calendar.'],
        short: '',
      },
    };
  };
  /** Fonts that every mail program has. The one for headings is close to the page's own. */
  const TYPE = {
    serif: 'font-family:Georgia,Times New Roman,serif;font-weight:400;letter-spacing:-.01em',
    poster: 'font-family:Impact,Arial Narrow,Arial,sans-serif;font-weight:400;text-transform:uppercase',
    mono: 'font-family:Consolas,Menlo,Courier New,monospace;font-weight:700;letter-spacing:-.03em',
    '': 'font-weight:700',
  };
  const html = (m: Made, colour: string, w: Owner, sign: string) =>
    `<!doctype html><html><body style="margin:0;background:#f6eeec;padding:24px 12px;font:16px/1.5 -apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#180b12"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:20px;overflow:hidden"><tr><td style="background:${colour};color:#ffffff;padding:28px 28px 26px;"><div style="font-size:15px;font-weight:600;margin:0 0 8px">${E(w.name)}</div><div style="font-size:26px;line-height:1.2;${TYPE[w.type || '']}">${E(m.title)}</div></td></tr><tr><td style="padding:24px 28px 28px">${m.hello ? `<p style="margin:0 0 12px">${E(m.hello)}</p>` : ''}${
      m.lead
        ? m.lead
            .split(/\n{2,}/)
            .map((p) => `<p style="margin:0 0 16px">${E(p).replace(/\n/g, '<br>')}</p>`)
            .join('')
        : ''
    }<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${m.rows.map(([k, v]) => `<tr><td style="padding:10px 16px 10px 0;border-top:1px solid #f0e3e2;color:#6d5560;vertical-align:top;width:84px">${E(k)}</td><td style="padding:10px 0;border-top:1px solid #f0e3e2;font-weight:600">${E(v).replace(/\n/g, '<br>')}</td></tr>`).join('')}</table>${m.link ? `<p style="margin:22px 0 6px"><a href="${E(m.link)}" style="display:inline-block;background:${colour};color:#ffffff;text-decoration:none;font-weight:700;padding:14px 24px;border-radius:999px">${E(m.button)}</a></p>` : ''}${sign ? `<p style="margin:22px 0 0;padding:16px 0 0;border-top:1px solid #f0e3e2">${E(sign).replace(/\n/g, '<br>')}</p>` : ''}${m.foot.map((x) => `<p style="margin:14px 0 0;color:#6d5560;font-size:14px">${E(x)}</p>`).join('')}${m.leave ? `<p style="margin:14px 0 0;font-size:14px"><a href="${E(m.leave[1])}" style="color:#6d5560">${E(m.leave[0])}</a></p>` : ''}</td></tr></table></td></tr></table></body></html>`;
  const plain = (m: Made, sign: string) =>
    [
      m.title,
      '',
      ...(m.hello ? [m.hello] : []),
      ...(m.lead ? [m.lead] : []),
      '',
      ...m.rows.map(([k, v]) => `${k}: ${v.replace(/\n/g, ', ')}`),
      '',
      ...(m.link ? [`${m.button}: ${m.link}`, ''] : []),
      ...(sign ? [sign, ''] : []),
      ...m.foot,
      ...(m.leave ? ['', m.leave.join(': ')] : []),
    ].join('\n');

  /* ---- sending ---- */
  /** Counts one message. false when this address or this day has had enough. */
  const may = (cal: string, who: string, most: number): boolean => {
    const d = day(Date.now()),
      k = who ? sha(who).slice(0, 24) : '',
      had = get<{ n: number }>('SELECT n FROM cal_sent WHERE cal=? AND who=? AND day=?', cal, k, d)?.n || 0;
    if (had >= most) return false;
    run('INSERT INTO cal_sent VALUES(?,?,?,1) ON CONFLICT(cal,who,day) DO UPDATE SET n=n+1', cal, k, d);
    return true;
  };
  /** true when it left. false when it may not, or there is nothing to send it with. */
  const deliver = async (cal: string, r: Reach, k: Locks, w: Owner, m: Made): Promise<boolean> => {
    if (m.to.includes('@')) {
      const b = boxOf(r, k);
      if (!b || !isAddress(m.to)) return false;
      /* the shared mailbox is not a way to fill somebody's inbox from many calendars */
      if (!may(cal, m.to.toLowerCase(), 12) || (r.mail === 'app' && !may('', m.to.toLowerCase(), 20)))
        return false;
      const colour = /^#[0-9a-f]{6}$/i.test(w.colour || '') ? w.colour! : '#4a0d2b';
      await o.mail(b, {
        to: m.to,
        subject: m.subject,
        text: plain(m, m.to === r.me ? '' : r.sign),
        html: html(m, colour, w, m.to === r.me ? '' : r.sign),
        name: w.name,
        back: m.to === r.me ? '' : r.me,
        ...(m.how ? { how: m.how } : {}),
        ...(m.leave ? { leave: m.leave[1] } : {}),
      });
      if (w.owner) o.used?.(w.owner, 'mail');
      return true;
    }
    const t = texterOf(r, k),
      to = t && phone(m.to, r.cc, t.num);
    if (!t || !to || !m.short || !may(cal, to, 8) || !may(cal, '', r.most)) return false;
    const x = await o.call(
      'POST',
      `https://api.twilio.com/2010-04-01/Accounts/${t.sid}/Messages.json`,
      {
        authorization: 'Basic ' + Buffer.from(`${t.sid}:${t.token}`).toString('base64'),
        'content-type': 'application/x-www-form-urlencoded',
      },
      new URLSearchParams({ To: to, From: t.num, Body: m.short }).toString(),
    );
    if (x.code >= 200 && x.code < 300) {
      if (w.owner) o.used?.(w.owner, 'text');
      return true;
    }
    if (x.code === 401 || x.code === 403) throw new Oops('The text account did not accept the SID or token.');
    /* a number that cannot get texts, or that asked for no more */
    if (x.code === 400) throw new Never('A text could not go to one number.');
    throw new Oops('The text service did not answer.');
  };

  const make = (c: { id: string; owner: string; rules: string }, r: Reach, x: Row): Made | null => {
    const R = rules(c),
      w = whoOf(c.owner);
    if (!w) return null;
    if (x.say === 'gift') {
      const g = get<Gift>("SELECT * FROM cal_gift WHERE id=? AND cal=? AND state='on'", x.refs, c.id);
      return g?.reply ? giftWords(R, w, g) : null;
    }
    if (x.say === 'half') {
      const h = get<Half>('SELECT * FROM cal_half WHERE id=? AND cal=?', x.refs, c.id);
      return h ? halfWords(R, w, h) : null;
    }
    const [how = '', ids = ''] = x.say === 'mine' ? x.refs.split(':') : [x.say, x.refs],
      off = how === 'off',
      l = ids
        .split(',')
        .flatMap((id) => get<Booking>('SELECT * FROM cal_bookings WHERE id=? AND cal=?', id, c.id) || [])
        .filter((b) => (b.status === 'off') === off && b.start > Date.now() && b.reply)
        .sort((a, b) => a.start - b.start);
    if (!l.length) return null;
    if (x.say === 'mine') return r.me && r.news ? mine(R, r.me, l, how) : null;
    const pay = !!l[0]!.inv && !l[0]!.settled;
    return visit(R, w, x.say as 'new', l, pay);
  };

  let going: Promise<void> | null = null,
    more = false;
  const round = async (): Promise<void> => {
    const now = Date.now(),
      cals = all<{ cal: string }>('SELECT DISTINCT cal FROM cal_out WHERE next<=? LIMIT 50', now);
    await Promise.all(
      cals.map(async ({ cal }) => {
        const c = get<{ id: string; owner: string; rules: string }>(
            'SELECT * FROM cal_calendars WHERE id=?',
            cal,
          ),
          x = row(cal),
          r = of(x),
          k = locks(x);
        for (const q of all<Row>(
          'SELECT * FROM cal_out WHERE cal=? AND next<=? ORDER BY id LIMIT 20',
          cal,
          now,
        )) {
          const m = c && now - q.at < DAY ? make(c, r, q) : null;
          let err = '',
            give = true;
          if (m)
            try {
              const left = await deliver(cal, r, k, whoOf(c!.owner)!, m);
              if (left) run("UPDATE cal_reach SET ok=?,err='' WHERE cal=?", Date.now(), cal);
              if (left && q.say === 'soon')
                for (const id of q.refs.split(','))
                  run('UPDATE cal_bookings SET told=? WHERE id=?', Date.now(), id);
            } catch (e) {
              err = e instanceof Oops ? e.message : 'It could not be sent.';
              give = e instanceof Never || q.tries >= AGAIN.length;
              run('UPDATE cal_reach SET err=? WHERE cal=?', err, cal);
            }
          if (give) run('DELETE FROM cal_out WHERE id=?', q.id);
          else {
            run(
              'UPDATE cal_out SET tries=tries+1,next=? WHERE id=?',
              Date.now() + AGAIN[q.tries]! * 6e4,
              q.id,
            );
            return; // the same account would refuse the others too
          }
        }
        if (all('SELECT 1 FROM cal_out WHERE cal=? AND next<=? LIMIT 1', cal, now).length) more = true;
      }),
    );
  };
  const flush = (): Promise<void> => {
    if (going) {
      more = true;
      return going;
    }
    return (going = (async () => {
      do {
        more = false;
        await round();
      } while (more);
    })().finally(() => (going = null)));
  };

  const on = (cal: string) => {
    const r = of(row(cal));
    return r.mail !== 'off' || r.text !== 'off' ? r : null;
  };
  const put = (cal: string, say: Say, refs: string) => {
    if (count('SELECT count(*) n FROM cal_out WHERE cal=?', cal) >= 2000) return;
    run(
      'INSERT INTO cal_out(cal,say,refs,at,tries,next) VALUES(?,?,?,?,0,?)',
      cal,
      say,
      refs,
      Date.now(),
      Date.now(),
    );
    setTimeout(() => void flush().catch(() => {}), 5).unref();
  };
  /** Something happened to a booking. guest: the visitor did it, so the owner hears about it. Dates of one series share one message. */
  const tell = (b: Booking, say: Exclude<Told, 'soon'>, guest: boolean): void => {
    const r = b.kind && b.reply && on(b.cal);
    if (!r) return;
    for (const [k, pre] of [[say, ''], ...(guest && r.news && r.me ? [['mine', say + ':']] : [])] as [
      Say,
      string,
    ][]) {
      const had =
        b.series &&
        all<Row>(
          'SELECT * FROM cal_out WHERE cal=? AND say=? AND tries=0 AND at>? ORDER BY id DESC LIMIT 20',
          b.cal,
          k,
          Date.now() - 2000,
        ).find(
          (x) =>
            x.refs.startsWith(pre) &&
            count(
              'SELECT count(*) n FROM cal_bookings WHERE id=? AND series=?',
              x.refs.slice(pre.length).split(',')[0]!,
              b.series,
            ),
        );
      if (had) run("UPDATE cal_out SET refs=refs||','||? WHERE id=?", b.id, had.id);
      else put(b.cal, k, pre + b.id);
    }
  };

  /** Once a minute: visits that come near. Somebody who booked later than that needs no reminder. */
  const tick = async (): Promise<void> => {
    const now = Date.now();
    run('DELETE FROM cal_sent WHERE day<?', day(now - 2 * DAY));
    run('DELETE FROM cal_half WHERE at<?', now - REST * DAY);
    for (const x of all<Saved>('SELECT * FROM cal_reach')) {
      const r = of(x);
      if (r.mail === 'off' && r.text === 'off') continue;
      if (r.mail !== 'off')
        for (const h of all<Half>(
          'SELECT * FROM cal_half WHERE cal=? AND sent=0 AND at<? LIMIT 50',
          ...[x.cal, now - LATER * 6e4],
        )) {
          run('UPDATE cal_half SET sent=? WHERE id=?', now, h.id);
          /* a reminder that is a day late helps nobody */
          if (now - h.at < DAY) put(x.cal, 'half', h.id);
        }
      for (const [bit, h] of [
        [1, r.first],
        [2, r.second],
      ] as const) {
        if (!h) continue;
        const lead = h * HOUR;
        for (const b of all<{ id: string; start: number }>(
          `SELECT id,start FROM cal_bookings WHERE cal=? AND status='ok' AND kind<>'' AND reply<>'' AND due=0 AND nudged&?=0
             AND start>? AND start<=? AND at<start-? LIMIT 200`,
          ...[x.cal, bit, now, now + lead, lead],
        )) {
          run('UPDATE cal_bookings SET nudged=nudged|? WHERE id=?', bit, b.id);
          /* after a long pause of this server a late one is worse than none */
          if (b.start - now > lead / 2) put(x.cal, 'soon', b.id);
        }
      }
    }
    await flush();
  };

  /** Sends one now, to the owner, and says what went wrong. */
  const test = async (c: { id: string; owner: string }, to: string): Promise<void> => {
    const x = row(c.id),
      r = of(x),
      w = whoOf(c.owner),
      mailed = to.includes('@');
    if (!w || (mailed ? !boxOf(r, locks(x)) : !texterOf(r, locks(x))))
      throw new No(400, mailed ? 'Switch email on first.' : 'Switch texts on first.');
    if (mailed ? !isAddress(to) : !phone(to, r.cc, r.num))
      throw new No(
        400,
        mailed ? 'Check your own email address.' : 'Texts only go to numbers of the country you chose.',
        'to',
      );
    const t = 'It works';
    try {
      const left = await deliver(c.id, r, locks(x), w, {
        ...{
          to,
          subject: 'A test from your calendar',
          title: t,
          hello: '',
          lead: 'Your booking messages can now be sent.',
        },
        ...{
          rows: [],
          link: '',
          button: '',
          foot: [],
          short: `${w.name}: a test from your calendar. It works.`,
        },
      });
      if (!left) throw new Oops('Enough for today to this address. Try again tomorrow.');
      run("UPDATE cal_reach SET ok=?,err='' WHERE cal=?", Date.now(), c.id);
    } catch (e) {
      const err = e instanceof Oops ? e.message : 'It could not be sent.';
      run('UPDATE cal_reach SET err=? WHERE cal=?', err, c.id);
      throw new No(400, err);
    }
  };
  /** An example of the reminder, for the owner to read. */
  const sample = (c: { id: string; owner: string; rules: string }): string => {
    const R = rules(c),
      w = whoOf(c.owner),
      t = R.types[0];
    if (!w || !t) return '';
    const x = Date.parse(local(R.tz, Date.now() + DAY).date + 'T10:00:00Z'),
      ten = x + (600 - local(R.tz, x).min) * 6e4;
    return fill(WORDS.en.sSoon, {
      who: w.name,
      what: t.name,
      when: when(R, ten, 'en', true),
    });
  };
  /** What letters of the product around this can leave with. '' is not at all. */
  const ways = (cal: string) => {
    const x = row(cal),
      r = of(x),
      k = locks(x),
      b = boxOf(r, k);
    return {
      mail: b ? (r.mail as 'app' | 'own') : ('' as const),
      from: b?.from || '',
      text: texterOf(r, k) ? (r.text as 'app' | 'own') : ('' as const),
      me: r.me,
    };
  };
  const send = async (c: { id: string; owner: string }, m: Own): Promise<Sent> => {
    const x = row(c.id),
      w = whoOf(c.owner);
    if (!w) return { ok: false, why: 'There is no page to send from.', again: false };
    try {
      const left = await deliver(c.id, of(x), locks(x), w, {
        ...{ to: m.to, subject: m.subject, title: m.title, hello: m.hello || '', lead: m.words || '' },
        ...{ rows: m.rows || [], link: m.link || '', button: m.button || '', foot: m.foot || [] },
        ...{ short: m.short || '' },
        ...(m.leave ? { leave: m.leave } : {}),
        ...(m.how ? { how: m.how } : {}),
      });
      if (!left) return { ok: false, why: 'Enough for today to this address.', again: false };
      run("UPDATE cal_reach SET ok=?,err='' WHERE cal=?", Date.now(), c.id);
      return { ok: true };
    } catch (e) {
      const why = e instanceof Oops ? e.message : 'It could not be sent.';
      if (!(e instanceof Never)) run('UPDATE cal_reach SET err=? WHERE cal=?', why, c.id);
      return { ok: false, why, again: !(e instanceof Never) };
    }
  };
  /** What would leave for a new booking, without sending it. */
  const would = (c: { id: string; owner: string; rules: string }, l: Booking[]) => {
    const r = of(row(c.id)),
      R = rules(c),
      w = whoOf(c.owner)!,
      mailed = l[0]!.reply.includes('@'),
      words = ({ title, hello, lead, rows, foot, short }: Made) => ({
        title,
        hello,
        lead,
        rows,
        foot,
        short,
      });
    return {
      by: mailed ? (r.mail !== 'off' ? 'mail' : '') : r.text !== 'off' ? 'text' : '',
      client: words(visit(R, w, 'new', l, false)),
      own: r.mail !== 'off' && r.news && r.me ? words(mine(R, r.me, l, 'new')) : null,
    };
  };
  return { shown, save, tell, tick, flush, test, put, on, sample, ways, send, would };
};
export type Reaching = ReturnType<typeof reaching>;
