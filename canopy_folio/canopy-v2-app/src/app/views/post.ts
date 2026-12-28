/* Screens: letters that leave by themselves, news for everybody who asked for it, and the mailbox they leave from. */
import type { NewsDraft, Post1, Step } from '../types.ts';
import { esc, ini } from '../dom.ts';
import { head, I, since, soon, svg } from '../icons.ts';
import { S } from '../state.ts';

const MAIL = 'M4 6.500h16v11H4zM4.500 7l7.500 6 7.500-6';
const ICON = {
  hello: 'M5 5.500h14v10h-7.500L7 19v-3.500H5zM9 9h6M9 12h4',
  tell: 'M12 4a5.500 5.500 0 0 0-5.500 5.500V14L5 16.500h14L17.500 14V9.500A5.500 5.500 0 0 0 12 4zM10 19.500h4',
  sure: 'M9.500 4.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7zM3.500 19a6 6 0 0 1 10-4.400M14 18l2.300 2.300 4.200-4.800',
  week: 'M5 6h14v13H5zM5 10h14M9 3.500V7M15 3.500V7M8.500 14h3',
};
const first = (n: string): string => n.trim().split(/\s+/)[0] || '';
const people = (n: number): string => (n === 1 ? '1 person' : n + ' people');
const yes = (p: Post1) => p.subs.filter((x) => x.state === 'yes');

/** How a letter looks in somebody's mailbox. */
const letter = (p: Post1, title: string, text: string, button: string, foot: string, key = ''): string =>
  `<div class="ltx"${key ? ` id="${key}"` : ''}><header>${S.photo ? `<img alt="" src="${esc(S.photo)}">` : `<i>${ini(S.name || S.job)}</i>`}<span><b>${esc(S.name || S.job)}</b><small>${esc(p.ways?.from || 'your own address')}</small></span></header>${title ? `<h3>${esc(title)}</h3>` : ''}${text
    .split(/\n{2,}/)
    .filter((x) => x.trim())
    .map((x) => `<p>${esc(x)}</p>`)
    .join(
      '',
    )}${button ? `<span class="ltb">${esc(button)}</span>` : ''}<small class="ltf">${esc(foot)}</small></div>`;
/** What news looks like while it is being written. */
export const preview = (): string => {
  const p = S.post!;
  const d = S.nw;
  return letter(
    p,
    d.subject || 'Your subject',
    (d.body || 'Your words show here while you type.').replace(
      /\{name\}/gi,
      first(yes(p)[0]?.name || '') || 'there',
    ),
    d.label || (d.url ? 'Read more' : 'Open my page'),
    `You get this because you asked for news from ${S.name || 'me'}.${p.auto.place ? ' ' + p.auto.place + '.' : ''} No more news`,
    'ltp',
  );
};
const sender = (p: Post1): string =>
  p.ways
    ? `<button class="snr" data-a="mailbox"><i>${svg(I.ok, 20, 2.8)}</i><span><b>${p.ways.mail ? `Sent from ${esc(p.ways.from || 'your mailbox')}` : 'Only texts are switched on'}</b><small>${p.ways.mail === 'app' ? 'The shared address, with your name on it.' : p.ways.mail ? 'Your own mailbox.' : 'Add a mailbox to send email.'} Tap to change.</small></span>${svg(I.go, 20, 2.2)}</button>`
    : `<section class="mbx"><i>${svg(MAIL, 30, 1.7)}</i><h2>First, choose your mailbox</h2><p>Everything below leaves from your own address, so people know it is you. It takes about two minutes, once.</p><button class="btn" data-a="mailbox">Choose my mailbox</button></section>`;
const trouble = (p: Post1): string =>
  p.err
    ? `<p class="wrn">${svg('M12 8v5M12 16.500h.01M12 3.500l9 16.500H3z', 21, 2)}<span><b>The last letter did not leave</b>${esc(p.err)} It is tried again.</span></p>`
    : '';
const none =
  '<div class="none"><b>Letters are not available here</b><p>They need Canopy Calendar, which is not installed.</p></div>';

const row = (k: 'hello' | 'tell' | 'sure' | 'week', name: string, words: string, more = ''): string => {
  const p = S.post!;
  const off = !p.ways?.mail && !(k === 'hello' && p.ways?.text);
  const on = p.auto[k];
  return `<li data-key="${k}" class="${on ? 'on' : ''}"><label><i>${svg(ICON[k], 25, 1.8)}</i><span><b>${name}</b><small>${words}</small></span><input type="checkbox" role="switch" data-au="${k}"${on ? ' checked' : ''}${off ? ' disabled' : ''}></label>${on ? more : ''}</li>`;
};

const auto = (): string => {
  const p = S.post!;
  const a = p.auto;
  const form = S.page?.draft.extra?.some((b) => b.k === 'news');
  return `${sender(p)}${trouble(p)}<ul class="aut">${row(
    'hello',
    'Answer straight away',
    'Everybody who writes gets a first answer from you.',
    `<div class="aux"><label class="nf"><span>Your words</span><textarea data-aw="words" rows="3" maxlength="500" placeholder="${esc(p.said)}">${esc(a.words)}</textarea></label>${letter(p, 'Your message arrived', a.words.trim() || p.said, S.page?.cal?.on ? 'Book a time' : 'Open the page', `${S.name || 'I'} answers you in person after this.`, 'lth')}${p.ways?.text ? `<label class="tg"><span><b>Also by text</b><small>For people who leave a phone number. ${p.ways.text === 'own' ? 'Your text account pays for each one.' : ''}</small></span><input type="checkbox" role="switch" data-au="texts"${a.texts ? ' checked' : ''}></label>` : ''}<p class="hint">Once a day for each person, however often they write.</p>${p.ways?.mail ? '<button class="rb w" data-pt1="hello">Send me a test</button>' : ''}</div>`,
  )}${row('tell', 'Tell me about new messages', 'An email to you when somebody writes.')}${row(
    'sure',
    'Ask before news',
    form
      ? 'Everybody who signs up confirms by email first. It is always on while the sign-up is on your page.'
      : 'People who tick “news” confirm by email first.',
  ).replace('data-au="sure"', form ? 'data-au="sure" disabled' : 'data-au="sure"')}${row(
    'week',
    'My week, on Monday',
    'Visits, messages, money and who still waits, at eight in the morning.',
    '<div class="aux"><button class="rb w" data-pt1="week">Send me one now</button></div>',
  )}</ul>`;
};

const STATE = { send: 'On its way', done: 'Sent', stop: 'Stopped' };
const news = (): string => {
  const p = S.post!;
  const l = yes(p);
  const wait = p.subs.filter((x) => x.state === 'wait').length;
  const form = S.page?.draft.extra?.some((b) => b.k === 'news');
  const gone = p.subs.filter((x) => x.state === 'no' || x.state === 'bad').length;
  return `${trouble(p)}<section class="nwh"><p><b>${l.length}</b>${l.length === 1 ? 'person wants' : 'people want'} your news</p>${wait ? `<small>${people(wait)} ${wait === 1 ? 'has' : 'have'} not confirmed yet${p.ways?.mail ? '' : '. Canopy asks them once your mailbox is chosen'}.</small>` : ''}${l.length || S.nw.body ? '<button class="btn" data-a="write">Write news</button>' : ''}</section>${
    form
      ? ''
      : `<button class="snr" data-fx="part:news"><i>${svg(I.plus, 20, 2.6)}</i><span><b>Put a sign-up on your page</b><small>Visitors leave their email there.</small></span>${svg(I.go, 20, 2.2)}</button>`
  }${p.ways?.mail ? '' : sender(p)}${
    p.letters.length
      ? `<ul class="nwl">${p.letters
          .map((x) => {
            const w = Math.round(((x.sent + x.bad) / Math.max(1, x.total)) * 100);
            return `<li data-key="${x.id}"><details><summary><b>${esc(x.subject)}</b><small>${STATE[x.state]}, ${since(x.at).toLowerCase()}</small><i class="${x.state}"><u style="width:${w}%"></u></i><small>${x.sent} of ${x.total} sent${x.bad ? `, ${x.bad} did not arrive` : ''}</small></summary><p>${esc(x.body)}</p></details>${x.state === 'send' ? `<button class="rb w" data-ld="stop:${x.id}">Stop sending</button>` : ''}</li>`;
          })
          .join('')}</ul>`
      : ''
  }${
    p.subs.length
      ? `<details class="pss sbl"><summary>${svg(I.two, 22, 1.9)}<b>Who is on the list</b></summary><ul>${p.subs
          .filter((x) => x.state === 'yes' || x.state === 'wait')
          .slice(0, 300)
          .map(
            (x) =>
              `<li data-key="${x.id}"><span><b>${esc(x.reply)}</b><small>${x.state === 'yes' ? 'Said yes ' + since(x.yes).toLowerCase() : x.asked ? 'Asked ' + since(x.asked).toLowerCase() + ', no answer yet' : 'Not asked yet'}</small></span><button class="ico" data-ld="drop:${x.id}" aria-label="Take ${esc(x.reply)} off the list">${svg(I.x, 18, 2.4)}</button></li>`,
          )
          .join(
            '',
          )}</ul>${gone ? `<p class="hint">${people(gone)} said no or cannot be reached. They get nothing.</p>` : ''}<a class="txt" href="/api/news.csv" download>Download the list, with the day everybody said yes</a></details>`
      : ''
  }`;
};

const write = (): string => {
  const p = S.post!;
  const d = S.nw;
  const n = yes(p).length;
  const box = (k: keyof NewsDraft, words: string, most: number, ph: string, more = ''): string =>
    `<label class="nf"><span>${words}</span><input data-nw="${k}" maxlength="${most}" value="${esc(d[k])}" placeholder="${esc(ph)}"${more}></label>`;
  const days = p.most ? Math.ceil(n / p.most) : 1;
  return `<div class="wrt"><form id="nwf" novalidate>${box('subject', 'Subject', 120, 'Something new at the studio')}<label class="nf"><span>Your words</span><textarea class="big" data-nw="body" rows="7" maxlength="4000" placeholder="Hi {name},">${esc(d.body)}</textarea></label><p class="hint">{name} becomes the first name, or “there”.</p><details class="pss"${d.url || d.label ? ' open' : ''}><summary>${svg(I.link, 22, 1.9)}<b>The button</b></summary>${box('url', 'Where it leads (your page, if empty)', 300, 'yoursite.com/new', ' inputmode="url" autocapitalize="off" autocomplete="off" spellcheck="false"')}${box('label', 'Words on it', 40, d.url ? 'Read more' : 'Open my page')}</details><details class="pss"${p.auto.place ? '' : ' data-need'}><summary>${svg('M12 20.500s6.500-5.800 6.500-10.500a6.500 6.500 0 0 0-13 0c0 4.700 6.500 10.500 6.500 10.500zM12 7.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z', 22, 1.9)}<b>${p.auto.place ? 'Your postal address' : 'Add your postal address'}</b></summary><label class="nf"><span>At the end of every news email</span><input data-aw="place" maxlength="160" value="${esc(p.auto.place)}" placeholder="Studio, 12 Hill Road, Leeds" autocomplete="street-address"></label><p class="hint">The law asks for it in many countries, such as Canada and the USA.</p></details><p class="err" id="nwx" role="alert"></p></form><section aria-label="How it looks"><h2>How it looks</h2>${preview()}</section></div><div class="wrb"><p class="err" id="nwy" role="alert"></p>${
    p.ways?.mail
      ? `<button class="btn w" data-pt1="news">Send me a test</button><button class="btn" data-a="sendnews"${n ? '' : ' disabled'}>${n ? `Send to ${people(n)}` : 'Nobody said yes yet'}</button>${days > 1 ? `<small>Your mailbox sends about ${p.most} a day, so this takes ${days} days.</small>` : ''}`
      : '<button class="btn" data-a="mailbox">Choose my mailbox first</button>'
  }</div>`;
};
const screen = (title: string, words: string, f: () => string, cls: string): string =>
  `${head()}<main class="pub acc ltq ${cls}"><h1 tabindex="-1">${title}</h1>${words ? `<p class="sub2">${words}</p>` : ''}${!S.post ? soon('One moment', 3) : S.post.can ? f() : none}</main>`;

export const postViews = {
  auto: () => screen('Automatic', 'What leaves by itself, in your name.', auto, 'atm'),
  news: () => screen('News', '', news, 'nws1'),
  write: () => screen('Write news', '', write, 'wrs'),
  mailbox: () => `${head()}<main class="pub acc ltq mbp"><div id="cd" data-hold></div></main>`,
} satisfies Partial<Record<Step, () => string>>;
