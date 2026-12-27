/* Two swipe styles, for people used to card pages: "cards" fills the screen, "deck" is a stack of paper cards.
   The page is split into cards by itself, and a card with nothing on it is left out. On a live page the browser does the
   swiping; while somebody edits, the cards stand below each other so all of them can be seen. */
import type { Helpers, Page, SwipeId } from './types.ts';

/** p: a photo fills it, g: the glow, c: paper, m: amber. */
type Ground = 'p' | 'g' | 'c' | 'm';
type Card = { title: string; ground: Ground; html: string };

const inner = (html: string, cls = ''): string => `<div class="in${cls}">${html}</div>`;

export const drawSwipe = (id: SwipeId, c: Page, h: Helpers): string => {
  const { E, T, I, me, n, face, work, acc, real } = c;
  const full = id === 'cards';
  const us = c.kind === 'business';
  const heading = (text: string): string =>
    real ? `<h2 class="hh">${text}</h2>` : `<h3 class="hh">${text}</h3>`;
  const list = (rows: string, style = ''): string => `<div class="ls1"${style}>${rows}</div>`;

  const pic = face || work[0];
  const photos = face ? work : work.slice(1);
  const cards: Card[] = [];
  const add = (title: string, ground: Ground, html: string): void => void cards.push({ title, ground, html });

  /* who they are */
  const star = c.star.map(h.serv('sl')).join('');
  const who =
    h.nm(full ? 68 : 46, full ? 346 : 270) +
    c.jb +
    c.un +
    c.pl +
    c.ln +
    h.acts +
    (full ? star + h.bd : '') +
    c.icons;
  if (full) {
    const speed = c.opt.card ? ' loading="lazy"' : ' fetchpriority="high"';
    const photo = pic ? `<div class="im"><img${speed} alt="" src="${E(pic)}"></div>` : '';
    add('About', pic ? 'p' : 'g', photo + inner(who, ' ab'));
  } else {
    const initial = E([...n.trim()][0]?.toLocaleUpperCase() || '');
    const top = pic ? h.img(pic, 'pt') : `<div class="pt n" aria-hidden="true">${initial}</div>`;
    add('About', 'c', inner(top + who, ' ab'));
  }

  /* what they offer: the deck has no room for the highlight and badges on its first card, so they come here */
  const offers = (full ? '' : star) + c.sv.map(h.serv('sl')).join('');
  const proof = full ? '' : h.bd;
  if (offers || proof) {
    add('Services', 'g', inner(heading(us ? 'What we offer' : 'What I offer') + list(offers) + proof));
  }

  /* photos of the work: one big, the rest to choose from */
  const first = photos[0];
  if (first !== undefined) {
    const small = (src: string, i: number): string =>
      real
        ? `<button data-th="${E(src)}" aria-pressed="${!i}" aria-label="Show photo ${i + 1}">` +
          `<img loading="lazy" alt="" src="${E(src)}"></button>`
        : `<div${i ? '' : ' aria-pressed="true"'}><img alt="" src="${E(src)}"></div>`;
    const big = `<img data-big loading="lazy" alt="${E('Work by ' + n + ', photo 1')}" src="${E(first)}">`;
    const open = `<a class="opn" target="_blank" href="${E(first)}" aria-label="Open the whole photo">${I.UP}</a>`;
    add(
      'Photos',
      'p',
      `<div class="im w">${big}</div>` +
        inner(photos.length > 1 ? `<div class="ths">${photos.map(small).join('')}</div>` : '') +
        (real ? open : ''),
    );
  }

  /* accounts: one alone is already an icon on the first card */
  if (acc.length > 1 || acc.some((o) => o.own)) {
    const title = heading(us ? 'Find us here' : 'Find me here');
    add('Links', full ? 'c' : 'm', inner(title + list(acc.map(h.row('sl')).join(''))));
  }

  /* how to reach them */
  const talk = (c.ask ? h.row('sl')(c.ask) : '') + h.saved('sl');
  if (me.book || talk || c.dl) {
    const book = me.book
      ? (me.next ? `<p class="nx">Next free: ${E(me.next)}</p>` : '') +
        `<div class="bs">${T(me.book, `<span>${E(me.bookMain ? c.p.c : 'Book a time')}</span>${I.GO}`, 'mb')}</div>`
      : '';
    const rows = talk ? list(talk, me.book ? ' style="margin-top:14px"' : '') : '';
    const title = heading(me.book ? 'Find a time' : 'Get in touch');
    add(me.book ? 'Book' : 'Contact', full ? 'm' : 'c', inner(title + book + rows + c.dl));
  }

  if (h.ex) add(me.extra?.length ? 'More' : 'Story', 'g', inner(h.ex));

  const anchor = (o: Card): string => 'c-' + o.title.toLowerCase();
  const tab = (o: Card, i: number): string => {
    const now = i ? '' : ' aria-current="true"';
    const label = `<i></i><span>${o.title}</span>`;
    return real ? `<a href="#${anchor(o)}"${now}>${label}</a>` : `<div${now}>${label}</div>`;
  };
  const strip = cards.map(tab).join('');
  const ground = cards[0]?.ground;
  const tabs =
    cards.length > 1
      ? real
        ? `<nav class="tbs" aria-label="Cards" data-k="${ground}">${strip}</nav>`
        : `<div class="tbs" data-k="${ground}">${strip}</div>`
      : full
        ? ''
        : '<div style="height:40px"></div>';
  const track = cards
    .map(
      (o) =>
        `<section class="cd1" id="${anchor(o)}" aria-label="${o.title}" data-k="${o.ground}">` +
        `<div class="bx ${o.ground}">${o.html}</div></section>`,
    )
    .join('');
  return (
    `<div class="${real ? 'real' : 'stk'}${tabs ? '' : ' solo1'}">` +
    `<div class="wr"><div class="trk">${track}</div>${tabs}</div></div>`
  );
};
