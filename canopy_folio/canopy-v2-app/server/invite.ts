/* What a client sees: the invitation to a page, the short form that starts one, and the report of a month. */
import type { IncomingMessage as Req } from 'node:http';
import { E } from '../src/page/index.ts';
import { cash } from '../src/rules.ts';
import { begin, enter, keyOf, report } from './care.ts';
import { str } from './clean.ts';
import type { User } from './store.ts';
import { at, body, ip, No, slow } from './web.ts';

const CAN: Record<string, string> = {
  admin: 'You can do everything here, except give the page away or delete it.',
  editor: 'You can change the page. Somebody else says yes before it goes online.',
  reviewer: 'You see every change first, and say yes before it goes online.',
  reader: 'You can see how the page does. You cannot change anything.',
};
type Shown = { title: string; html: string; code?: number };
const USED: Shown = {
  code: 404,
  title: 'This link is used or too old',
  html: '<h1>This link is used or too old</h1><p>Each link works once, for two weeks. Ask for a new one.</p>',
};
const box = (n: string, t: string, more = '', small = '') =>
  `<label><span>${t}</span><input name="${n}" ${more}>${small ? `<small>${small}</small>` : ''}</label>`;

export const joinPage = (
  code: string,
  me: User | null | undefined,
  wrong = '',
  had: Record<string, string> = {},
): Shown => {
  const k = keyOf(code);
  if (!k) return USED;
  const by = E(k.by);
  const name = E(k.names[0] || 'your page');
  const err = wrong ? `<p class="jer" role="alert">${E(wrong)}</p>` : '';
  const v = (n: string) => (had[n] ? ` value="${E(had[n]!)}"` : '');
  if (k.role === 'start')
    return {
      title: `Start ${k.names[0] || 'your page'}`,
      html: `<div class="jn"><h1>${by} is making a page for you</h1><p class="lead">Give your website or one of your profiles. Canopy reads what everybody can see there, and ${by} makes the rest.</p>${err}<form method="post">${box('name', 'Your name, or the name of your business', `required maxlength="40" autocomplete="organization"${v('name')}`)}${box('url', 'Your website, or a profile such as Instagram', `maxlength="300" inputmode="url" autocapitalize="off" spellcheck="false" placeholder="yourname.com"${v('url')}`, 'Leave it empty if you have none.')}${box('job', 'What do you do?', `maxlength="60" placeholder="Florist"${v('job')}`)}<div>${box('town', 'Town', `maxlength="60" autocomplete="address-level2"${v('town')}`)}${box('tel', 'Phone', `type="tel" maxlength="30" autocomplete="tel"${v('tel')}`)}</div>${box('mail', 'Email', `type="email" maxlength="120" autocomplete="email"${v('mail')}`)}<label><span>What should people do on your page?</span><textarea name="words" rows="3" maxlength="300" placeholder="Book a table, and see the menu">${E(had.words || '')}</textarea></label><button class="b">Send it to ${by}</button><p class="q">Your phone and email are not shown to anybody until the page is ready and you agreed.</p></form></div>`,
    };
  if (k.role === 'owner')
    return {
      title: `${k.names[0]} is yours`,
      html: `<div class="jn"><h1>${name} is ready for you</h1><p class="lead">${by} made this page and gives it to you. After this it belongs to your account, with its messages, bookings and numbers. ${by} can go on helping until you say otherwise.</p>${err}${
        !me
          ? `<p><a class="b" href="/?in=join/${code}" rel="nofollow">Make your account</a></p>`
          : `<form method="post"><button class="b">Take it over</button><p class="q">You are signed in as ${E(me.email || '')}.</p></form>`
      }</div>`,
    };
  const n = k.l.length;
  return {
    title: `Look after ${n > 1 ? n + ' pages' : k.names[0]}`,
    html: `<div class="jn"><h1>${n > 1 ? `Help with ${n} pages` : `Help with ${name}`}</h1><p class="lead">${by} asks you to look after ${n > 1 ? 'these pages' : 'this page'}. ${CAN[k.role]}</p>${
      n > 1
        ? `<ul class="jnl">${k.names
            .slice(0, 12)
            .map((x) => `<li>${E(x)}</li>`)
            .join('')}${n > 12 ? `<li>and ${n - 12} more</li>` : ''}</ul>`
        : ''
    }${err}${
      !me
        ? `<p><a class="b" href="/?in=join/${code}" rel="nofollow">Sign in or make an account</a></p>`
        : `<form method="post"><button class="b">Yes, I will help</button><p class="q">You are signed in as ${E(me.email || '')}.</p></form>`
    }</div>`,
  };
};

type Read = (url: string) => Promise<object>;
export const joined = async (
  q: Req,
  code: string,
  me: User | null | undefined,
  read: Read,
): Promise<Shown | string> => {
  if (q.headers.origin !== at()) throw new No(403, 'That came from another website.');
  slow('jo' + ip(q), 30, 60);
  const k = keyOf(code);
  if (!k) return USED;
  if (k.role !== 'start') {
    if (!me) return `/?in=join/${code}`;
    try {
      return enter(code, me);
    } catch (e) {
      if (e instanceof No) return joinPage(code, me, e.message);
      throw e;
    }
  }
  const g = new URLSearchParams((await body(q, 8e3)).toString());
  const f = {
    name: str(g.get('name'), 40),
    job: str(g.get('job'), 60),
    town: str(g.get('town'), 60),
    mail: str(g.get('mail'), 120),
    tel: str(g.get('tel'), 30),
    words: str(g.get('words'), 300),
  };
  const url = str(g.get('url'), 300);
  if (!f.name) return joinPage(code, me, 'Please give a name.', { ...f, url });
  let got = {};
  let note = '';
  if (url) {
    try {
      got = await read(url);
    } catch {
      /* it still helps whoever makes the page to know the address */
      note = `Website: ${url}`;
    }
  }
  begin(code, { ...f, words: [f.words, note].filter(Boolean).join(' · ') }, got);
  return {
    title: 'Thank you',
    html: `<div class="jn"><h1>Thank you, ${E(f.name)}</h1><p class="lead">${E(k.by)} has everything and starts from here. You will get a link to look at your page before anybody else sees it.</p></div>`,
  };
};

const word = (m: string): string =>
  new Date(m + '-15T12:00Z').toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
export const reportPage = (code: string, m: string): Shown | null => {
  const r = report(code, m);
  if (!r) return null;
  const n = (v: number) => v.toLocaleString('en-GB');
  const vs = (a: number, b: number) =>
    !b
      ? ''
      : a === b
        ? 'The same as the month before'
        : `${a > b ? '+' : '−'}${Math.round((Math.abs(a - b) / b) * 100)} % on the month before`;
  const { now, was } = r;
  const tile = (t: string, v: string, s = '') =>
    `<li><span>${t}</span><b>${v}</b>${s ? `<small>${s}</small>` : ''}</li>`;
  const bars = (h: string, l: { label: string; n: number }[]) =>
    l.length
      ? `<section><h2>${h}</h2><ul class="rpb">${l.map((x) => `<li><span>${E(x.label)}<b>${n(x.n)}</b></span><i style="width:${Math.max(2, (x.n / l[0]!.n) * 100).toFixed(1)}%"></i></li>`).join('')}</ul></section>`
      : '';
  const none = !now.views && !now.msgs && !now.books;
  return {
    title: `${r.name}, ${word(r.month)}`,
    html: `<nav><span class="rpn">${r.others.before ? `<a href="?m=${r.others.before}">${word(r.others.before).split(' ')[0]}</a>` : ''}${r.others.after ? `<a href="?m=${r.others.after}">${word(r.others.after).split(' ')[0]}</a>` : ''}</span><button data-print>Print, or save as a PDF</button></nav><main class="rpt"><header>${r.photo ? `<img alt="" src="${E(r.photo)}">` : ''}<div><p class="jb">${word(r.month)}</p><h1${r.name.length > 16 ? ' class="lg"' : ''}>${E(r.name)}</h1>${r.by ? `<p class="ln">Looked after by ${E(r.by)}</p>` : ''}</div></header>${
      none
        ? '<section><p class="ln">Nobody came in this month yet.</p></section>'
        : `<ul class="rpk">${tile('Visits', n(now.views), vs(now.views, was.views))}${tile('Messages', n(now.msgs), vs(now.msgs, was.msgs))}${tile('Bookings', n(now.books), vs(now.books, was.books))}${tile('Calls, WhatsApp and email', n(now.calls), vs(now.calls, was.calls))}${now.bots ? tile('Asked by AI assistants', n(now.bots)) : ''}${now.won ? tile('Brought in', E(cash(now.won, r.cc)), vs(now.won, was.won)) : ''}</ul>${bars('What people tapped', r.top)}${bars('Where they came from', r.from)}`
    }${r.did.length ? `<section><h2>What was done</h2><ul class="ls">${r.did.map((x) => `<li>${E(x.what[0]!.toUpperCase() + x.what.slice(1))}${x.n > 1 ? `, ${x.n} times` : ''}</li>`).join('')}</ul></section>` : ''}<section class="rpf"><p>Visits are counted without recognising anybody. “Brought in” is what was written down for messages and bookings.</p>${r.url ? `<p>${E(r.url.replace(/^https?:\/\//, ''))}</p>` : ''}</section></main>`,
  };
};
