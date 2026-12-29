/* Handing a page to somebody: at an event, with short links, on a printed card, and as a mark of initials. */
import type { Message } from './types.ts';
import { $, esc, ini, type Trouble, num } from './dom.ts';
import { S } from './state.ts';
import { I, svg } from './icons.ts';
import { api } from './api.ts';
import { draw } from './draw.ts';
import { kind } from './page.ts';
import { go } from './flow.ts';
import { again } from './acts/inbox.ts';
import { cards } from './share/print.ts';
import { initials } from './share/mark.ts';
import { poster } from './share/poster.ts';
import { say } from './say.ts';
import { yearCard } from './share/year.ts';
import { partCards } from './share/parts.ts';

/** Gives a file to somebody: a phone shares it, a computer saves it. */
export const give = async (b: Blob, name: string, done: string): Promise<void> => {
  const f = new File([b], name, { type: b.type });
  if (navigator.canShare?.({ files: [f] }) && matchMedia('(pointer:coarse)').matches) {
    try {
      return await navigator.share({ files: [f], title: S.name });
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(b);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 9000);
  say(done);
};

/* ---- at an event ---- */

const EVENT = 'canopy-event';
const tidy = (t: string) =>
  t
    .replace(/[^\p{L}\p{N} ._/+-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 24)
    .trim();
const met = (): Message[] => {
  const day = new Date().toDateString();
  return (S.msgs || []).filter(
    (m) => m.tags.split('\n').includes(S.event) && new Date(m.at).toDateString() === day,
  );
};
let looking: ReturnType<typeof setInterval> | undefined;
/** Asks for new people while the code is on the screen. */
const look = async () => {
  if (S.step !== 'meet' || document.hidden) {
    if (S.step !== 'meet') clearInterval(looking);
    return;
  }
  try {
    S.msgs = (await api('GET', '/api/messages')).messages;
    draw();
  } catch {}
};
export const eventCode = (): string => {
  const u = S.page!.url + '?meet=' + encodeURIComponent(S.event).replace(/%20/g, '+');
  return poster(3, false, { url: u, small: [S.job, S.town.trim()].filter(Boolean).join(', ') }).toDataURL(
    'image/png',
  );
};
export const meet = (): string => {
  const l = met();
  const n = l.length;
  return S.event
    ? `<header class="bar meb"><p>You are at<b>${esc(S.event)}</b></p><button class="ico" data-a="back" aria-label="Close">${svg(I.x, 22, 2.2)}</button></header><main class="pub mee"><h1 tabindex="-1" class="vh">You are at ${esc(S.event)}</h1><img class="meq" id="mq1" alt="QR code for my page at ${esc(S.event)}"><p class="meh">Let them scan this. They save you, and can send you their name.</p><button class="mec" data-a="metlist"${n ? '' : ' disabled'}><i aria-hidden="true">${
        n
          ? l
              .slice(0, 3)
              .map((m) => `<u>${ini(m.name)}</u>`)
              .join('')
          : `<u>${svg(I.two, 20, 2)}</u>`
      }</i><span><b>${n ? n + (n === 1 ? ' person' : ' people') + ' today' : 'Nobody yet today'}</b><small>In your messages, with a tag</small></span></button></main><div class="end"><button class="btn w" data-a="elsewhere">Change the event</button></div>`
    : `<header class="bar"><button class="ico" data-a="back" aria-label="Back">${svg(I.back, 24, 2.2)}</button><span></span></header><main class="pub mee ask1"><h1 tabindex="-1">Where are you?</h1><p class="meh">A fair, a meetup, a market. Everybody who scans your code there gets its name as a tag, so you remember where you met.</p><form id="evf" novalidate><label class="nf"><span>Name of the event</span><input id="ev" maxlength="24" autocomplete="off" enterkeyhint="go" placeholder="Leeds Wedding Fair"></label><p class="err" role="alert"></p><button class="btn">Show my code</button></form></main>`;
};

/* ---- the part below the code ---- */

const getShorts = async () => {
  try {
    S.shorts = (await api('GET', '/api/shorts')).shorts;
    if (S.step === 'code') draw(null);
  } catch {}
};
/** What can be shared on its own. Pictures that are missing are drawn first. */
const getParts = async () => {
  try {
    await partCards(6000);
    S.parts = (await api('GET', '/api/parts')).parts;
    if (S.step === 'code' && !document.querySelector('.hdd[open]')) draw(null);
  } catch {}
};
const bare = (u: string) => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
const row = (icon: string, t: string, s: string) =>
  `<i>${svg(icon, 23, 1.9)}</i><span><b>${t}</b><small>${s}</small></span>`;
const parts = (): string => {
  const l = S.parts || [];
  if (!l.length) return '';
  const phone = !!navigator.share && matchMedia('(pointer:coarse)').matches;
  return `<details class="hdd prt"><summary class="hdr">${row(I.share, 'Share one part', 'A link that opens there, with its own picture')}</summary><div><ul>${l
    .map((p) => {
      const u = esc(S.page!.url + '?for=' + encodeURIComponent(p.key));
      return `<li>${p.card ? `<img src="${esc(p.card)}" alt="" width="84" height="44" loading="lazy">` : ''}<span><b>${esc(p.t)}</b>${p.small ? `<small>${esc(p.small)}</small>` : ''}</span><button ${phone ? 'data-sh1' : 'data-cp'}="${u}" aria-label="${phone ? 'Share' : 'Copy the link to'} ${esc(p.t)}">${phone ? 'Share' : 'Copy'}</button></li>`;
    })
    .join('')}</ul></div></details>\n`;
};
/** A card in the wallet of this phone. The other wallet does not open here, so it is not offered. */
const wallets = (): string => {
  const apple = /iPhone|iPad|Macintosh/.test(navigator.userAgent);
  const k = apple ? 'apple' : 'google';
  return S.cards.includes(k)
    ? `<a class="hdr" href="/api/wallet/${k}"${apple ? '' : ' target="_blank" rel="noopener"'}>${row(I.card, `Add to ${apple ? 'Apple' : 'Google'} Wallet`, 'Your name and code, also without internet')}${svg(I.go)}</a>`
    : '';
};
export const handy = (): string => {
  const l = S.shorts || [];
  return `<section class="hnd"><h2>More ways to hand it over</h2>${wallets()}<button class="hdr" data-a="meet">${row(I.two, 'At an event', 'They scan, you get their name')}${svg(I.go)}</button><button class="hdr" data-a="events">${row(I.cal, 'Badges for my event', 'One for every guest, each leads to a page')}${svg(I.go)}</button>
${parts()}<details class="hdd" data-shorts><summary class="hdr">${row(I.link, 'Short links', l.length ? (l.length === 1 ? '1 link' : l.length + ' links') + ', ' + l.reduce((a, x) => a + x.n, 0).toLocaleString() + ' taps' : 'Easy to say, and taps are counted')}</summary><div>${
    l.length
      ? `<ul>${l.map((x) => `<li><span><b>${esc(bare(S.page!.url))}/${esc(x.code)}</b><small>${esc(bare(x.url))}</small></span><em>${num(x.n)}</em><button data-cp="${esc(S.page!.url + '/' + x.code)}">Copy</button><button data-shd="${esc(x.code)}" aria-label="Remove ${esc(x.code)}">${svg(I.x, 18, 2.4)}</button></li>`).join('')}</ul>`
      : ''
  }<form id="shf" novalidate><label class="nf"><span>Where should it lead?</span><input id="su" inputmode="url" autocapitalize="off" autocomplete="off" spellcheck="false" maxlength="500" placeholder="myshop.com/spring-sale"></label><label class="nf"><span>${esc(bare(S.page!.url))}/</span><input id="sc" autocapitalize="off" autocomplete="off" spellcheck="false" maxlength="30" placeholder="sale"></label><p class="err" role="alert"></p><button class="btn w">Make the link</button></form></div></details>
<button class="hdr" data-a="print">${row(I.card, 'Business card', 'A PDF with bleed, ready for a printer')}${svg(I.down, 22, 1.9)}</button>${kind() === 'business' ? '' : `<a class="hdr" href="${esc(S.page!.url)}/cv" target="_blank" rel="noopener">${row(I.let, 'My page as a CV', 'One sheet to print or send')}${svg(I.go)}</a>`}<a class="hdr" href="${esc(S.page!.url)}/print" target="_blank" rel="noopener">${row(I.card, 'My page as a booklet', 'For a gallery, a client or a job talk')}${svg(I.go)}</a><button class="hdr" data-a="year">${row(I.spark, 'My year as a picture', 'Visits, messages and bookings, for stories')}${svg(I.go)}</button><button class="hdr" data-a="mono">${row(I.let, 'My initials', 'A round picture for places without a photo')}${svg(I.down, 22, 1.9)}</button></section>`;
};

export const handActs = {
  year() {
    yearCard();
  },
  meet() {
    try {
      S.event = localStorage.getItem(EVENT) || '';
    } catch {}
    go('meet');
    clearInterval(looking);
    looking = setInterval(look, 15e3);
    void look();
  },
  elsewhere() {
    const was = S.event;
    S.event = '';
    draw();
    $('#ev')!.value = was;
    $('#ev')!.select();
  },
  metlist() {
    S.mt1 = S.event;
    S.mf = 'ask';
    go('inbox');
    again();
  },
  async print() {
    try {
      say('Making your card…');
      await give(await cards(), S.page!.slug + '-card.pdf', 'Card saved');
    } catch (e) {
      say((e as Trouble).message);
    }
  },
  async mono() {
    await give(await initials(), S.page!.slug + '-initials.png', 'Picture saved');
  },
};
export const handForm = async (id: string): Promise<boolean> => {
  if (id === 'evf') {
    const t = tidy($('#ev')!.value);
    if (!t) throw Object.assign(Error('Write where you are.'), { at: 'event' });
    S.event = t;
    try {
      localStorage.setItem(EVENT, t);
    } catch {}
    draw();
    return true;
  }
  if (id === 'shf') {
    S.shorts = (await api('POST', '/api/shorts', { code: $('#sc')!.value, url: $('#su')!.value })).shorts;
    $('#sc')!.value = $('#su')!.value = '';
    draw(null);
    say('Your short link works now');
    return true;
  }
  return false;
};
export const dropShort = async (code: string) => {
  try {
    S.shorts = (await api('POST', '/api/shorts/drop', { code })).shorts;
    draw(null);
    say('Short link removed');
  } catch (e) {
    say((e as Trouble).message);
  }
};
/** What the screens still need once they are there. */
export const handDraw = (first: boolean) => {
  if (S.step === 'meet' && S.event) {
    void document.fonts.load('600 40px HostG').then(() => {
      const i = $<HTMLImageElement>('#mq1');
      if (i) i.src = eventCode();
    });
  }
  if (S.step === 'code' && first) {
    void getShorts();
    void getParts();
  }
  if (S.step === 'home' && first) setTimeout(() => void partCards(8000), 2000);
};
