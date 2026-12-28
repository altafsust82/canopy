/* Linen, Menu, Cubist and Clinic, drawn in Figma first. The styles in src/drawn/ get their helpers from here too. */
import { draw as drawDrawn } from '../drawn/index.ts';
import type { Helpers } from '../drawn/types.ts';
import { hex } from './colour.ts';
import type { FourId, SetId } from './shade.ts';
import type { Me, Page, Row, Tint } from './types.ts';

const PLANES =
  '<svg viewBox="0 0 390 228" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="var(--p0)" d="M0 0h118l46 108-86 120H0z"/><path fill="var(--p1)" d="M118 0h112l-66 108z"/><path fill="#14110f" d="M0 128l78 100H0z"/><path fill="var(--p2)" d="M164 108l66-108 52 146-86 82H78z"/><path fill="#f3ead9" d="M230 0h84l-32 146z"/><path fill="var(--p0)" d="M314 0h76v104l-108 42z"/><path fill="var(--p1)" d="M282 146l108-42v124H196z"/><path fill="var(--p2)" d="M390 104a72 72 0 0 0-72 124h72z"/><path fill="#14110f" d="M196 228l50-46 34 46z"/><circle cx="118" cy="86" r="25" fill="#f3ead9"/></svg>';
const ORN =
  '<svg class="orn" viewBox="0 0 120 18" aria-hidden="true"><path d="M0 9h44M76 9h44" stroke="currentColor" opacity=".5"/><path fill="currentColor" d="M60 2l7 7-7 7-7-7zM50 7l2.500 2-2.500 2-2.500-2zM70 7l2.500 2-2.500 2-2.500-2z"/></svg>';
/** The painted planes of Cubist. */
export const planes = (me: Me, tint: Tint): string => {
  const main = me.tone ? hex(0.45, 0.17, tint.h) : '#1f3fb0';
  return `--p0:${main};--p1:#e2452b;--p2:#e0a136;--p3:${main}`;
};

const FOOD_WORDS = /chef|restaurant|café|pizza|baker|food|tea|coffee|cook|cream|butcher|cake|cater|bar/i;

const helpers = (c: Page): Helpers => {
  const { E, T, I, me } = c;
  const lazy = c.opt.card ? ' loading="lazy"' : '';
  const words = (o: Row): string =>
    `${o.i || ''}<span>${E(o.t)}${o.k ? `<small>${E(o.k)}</small>` : ''}</span>`;
  const button = (url: string, icon: string, text: string, second = false): string =>
    T(url, `${icon}<span>${text}</span>`, 'mb' + (second ? ' two' : ''));
  const direct = c.call || c.wa;
  return {
    img: (src, cls) => `<div class="${cls}"><img${lazy} alt="" src="${E(src)}"></div>`,
    nm: (largest, width) => `<${c.tag} class="nm" style="${c.thin(largest, width)}">${E(c.n)}</${c.tag}>`,
    row: (cls) => (o) =>
      T(
        o.u,
        words(o) + (me.live && !o.u ? '' : I.GO),
        cls + (o.star ? ' star' : ''),
        o.u === '#message' && o.star ? ` data-about="${E(o.t)}"` : '',
      ),
    serv: (cls) => (o) => c.service(o, cls + (o.star ? ' star' : '')),
    saved: c.save,
    gal: (photos) =>
      photos.length ? `<div class="gal">${photos.map((w, i) => c.shot(w, i + 1)).join('')}</div>` : '',
    acts: direct
      ? `<div class="bs${c.call && c.wa ? ' two' : ''}">` +
        (c.call ? button(c.call, I.TEL, 'Call') : '') +
        (c.wa ? button(c.wa, c.ic('whatsapp'), 'WhatsApp', !!c.call) : '') +
        '</div>'
      : '',
    bd: c.bd,
    ex: c.ex,
    book: c.bk(!!direct),
  };
};
/* without a number to call, one button for whatever is there */
const oneButton = (c: Page, html: string): string =>
  c.hush ? '' : `<div class="bs">${c.T(c.go, html, 'mb')}</div>`;

/** The list under the buttons: highlighted, booking, services, accounts, a message, save contact. */
const list = (c: Page, h: Helpers, cls: string, { services = true, book = h.book } = {}): string => {
  const row = h.row(cls);
  const service = h.serv(cls);
  return (
    '<div class="ls1">' +
    c.star.map(service).join('') +
    (book ? row(book) : '') +
    (services ? c.sv.map(service).join('') : '') +
    [...(c.brief ? c.acc : []), ...(c.ask ? [c.ask] : [])].map(row).join('') +
    h.saved(cls) +
    '</div>'
  );
};
const who = (c: Page): string => c.jb + c.un + c.pl + c.ln;

const DRAW: Record<FourId, (c: Page, h: Helpers) => string> = {
  linen: (c, h) => {
    const top = c.work[0] || c.face;
    return (
      '<div class="art"></div>' +
      (top ? h.img(top, 'fr1' + (top === c.face ? ' p' : '')) : '') +
      h.nm(66, 330) +
      who(c) +
      h.acts +
      h.bd +
      list(c, h, 'li1') +
      h.gal(c.work.slice(1)) +
      h.ex +
      (c.brief ? '' : c.icons) +
      c.dl
    );
  },

  menu: (c, h) => {
    const { E, T, me } = c;
    const top = c.face || c.work[0];
    const company = c.kind === 'business';
    const small = company && top === c.face ? ' k' : ''; // a logo needs less room than a face
    const dish = (o: Row): string => {
      const info = (me.live && me.info?.[o.t]) || {};
      const price = info.p ? `<i></i><em class="pr1">${E(info.p)}</em>` : '';
      return T(
        o.u,
        `<p><span>${E(o.t)}</span>${price}</p>${info.d ? `<small>${E(info.d)}</small>` : ''}`,
        'dish',
        o.u === '#message' ? ` data-about="${E(o.t)}"` : '',
      );
    };
    const title = FOOD_WORDS.test(c.name) ? 'On the menu' : company ? 'What we offer' : 'What I offer';
    const tag = c.real ? 'h2' : 'h3';
    return (
      '<div class="frm">' +
      (top ? h.img(top, 'arch' + small) : '') +
      h.nm(54, 310) +
      who(c) +
      h.acts +
      h.bd +
      (c.sv.length ? `<${tag} class="mh">${title}</${tag}>${c.sv.map(dish).join('')}${ORN}` : '') +
      list(c, h, 'li1', { services: false }) +
      h.gal(top === c.work[0] ? c.work.slice(1) : c.work) +
      h.ex +
      (c.brief ? '' : c.icons) +
      c.dl +
      '</div>'
    );
  },

  cubist: (c, h) => {
    const top = c.work[0] || c.face;
    const lazy = c.opt.card ? ' loading="lazy"' : '';
    return (
      `<div class="art${top ? ' pc' : ''}">${PLANES}${top ? `<img${lazy} alt="" src="${c.E(top)}">` : ''}</div>` +
      h.nm(74, 350) +
      who(c) +
      h.acts +
      h.bd +
      list(c, h, 'sl') +
      h.gal(top === c.work[0] ? c.work.slice(1) : c.work) +
      h.ex +
      (c.brief ? '' : c.icons) +
      c.dl
    );
  },

  clinic: (c, h) => {
    const { E, T, me } = c;
    const top = c.work[0];
    const soon =
      me.book && me.next
        ? `<div class="card1"><p>Next free time</p><b>${E(me.next)}</b>` +
          `<div class="bs">${T(me.book, E(me.bookMain ? c.p.c : 'Book a time'), 'mb')}</div></div>`
        : '';
    return (
      '<i class="or a"></i><i class="or bb"></i><i class="or c"></i>' +
      (top ? h.img(top, 'pc1') : '') +
      (c.face ? h.img(c.face, 'av1') : '') +
      h.nm(56, 346) +
      who(c) +
      soon +
      (soon && !c.call && !c.wa ? '' : h.acts) +
      h.bd +
      list(c, h, 'sl', { book: soon ? null : h.book }) +
      h.gal(c.work.slice(1)) +
      h.ex +
      (c.brief ? '' : c.icons) +
      c.dl.replace('<dl>', '<dl class="card1">')
    );
  },
};

export const drawSet = (id: SetId, c: Page): string => {
  const h = helpers(c);
  if (id in DRAW) {
    const four = id as FourId;
    return DRAW[four](c, { ...h, acts: h.acts || oneButton(c, c.E(c.p.c)) });
  }
  return drawDrawn(id as Exclude<SetId, FourId>, c, {
    ...h,
    acts: h.acts || oneButton(c, `<span>${c.E(c.p.c)}</span>${c.I.GO}`),
  });
};
