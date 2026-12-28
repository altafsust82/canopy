/* The second ten of the older designs, drawn again in Figma and built as full page styles, light and dark.
   The same promise as in ten.ts: old names stay, and a name with one way to get in touch is enough. */
import * as art from './next-art.ts';
import { centred, parts } from './ten.ts';
import type { Helpers, NextId, Page, Row } from './types.ts';

/** The @name, or the name itself, as a file would be called. */
const file = (c: Page): string =>
  c.me.un ||
  c.n
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '.')
    .replace(/^\.|\.$/g, '');

/** In a grid of two, the last of an odd number gets the whole width. */
const alone = (c: Page, h: Helpers, cls: string, i: number): ((o: Row) => string) =>
  h.serv(cls + (i === c.sv.length - 1 && c.sv.length % 2 ? ' all' : ''));

/** Job and name, with a short line beside a portrait when there is room for it. */
const beside = (c: Page, who: string, shown: string): string => {
  const short = c.me.line && c.me.line.length < 70 ? c.ln : '';
  return `<div class="sd"><div>${who}${short}</div>${shown}</div>${short ? '' : c.ln}`;
};

const DRAW: Record<NextId, (c: Page, h: Helpers) => string> = {
  terminal: (c, h) => {
    const { pic, portrait, who, list, end } = parts(c, h);
    const dots = '<i></i><i></i><i></i>';
    const shown = pic
      ? `<div class="wi2${portrait}"><p aria-hidden="true">${dots}</p>${h.img(pic, '')}</div>`
      : '';
    return (
      `<div class="br1" aria-hidden="true">${dots}<b>${c.E(file(c))}</b></div>` +
      '<p class="cm" aria-hidden="true">$ whoami</p>' +
      h.nm(56, 340) +
      (portrait && pic ? beside(c, who, shown) : who + shown + c.ln) +
      h.acts +
      h.bd +
      list('sl') +
      end()
    );
  },

  'home-screen': (c, h) => {
    const { pic, who, say, left } = parts(c, h);
    const app = h.serv('wg');
    const apps =
      c.star.map(app).join('') +
      c.sv
        .map((o, i) => alone(c, h, i % 2 ? 'wg r1' : 'wg', i)({ ...o, i: art.APPS[i % art.APPS.length] }))
        .join('');
    const nets = c.acc.map((o) => c.T(o.u, `<i>${o.i || ''}</i><span>${c.E(o.t)}</span>`, 'ap1')).join('');
    const low =
      [h.book, c.ask]
        .filter((o): o is Row => !!o)
        .map(h.row('dk1'))
        .join('') + h.saved('dk1');
    return (
      `<div class="hw${pic ? '' : ' no'}">${pic ? h.img(pic, 'hi1') : art.APPS[2]}<div>${h.nm(60, 300)}${who}</div></div>` +
      say +
      (apps ? `<div class="tg t2">${apps}</div>` : '') +
      (nets ? `<div class="aps">${nets}</div>` : '') +
      (low ? `<div class="dq">${low}</div>` : '') +
      h.gal(left) +
      h.ex +
      c.dl
    );
  },

  'pop-up-book': (c, h) => {
    const { pic, who, say, list, end } = parts(c, h);
    return (
      `<div class="sc1"><div>${art.SCENE}${pic ? h.img(pic, 'pu') : art.BALLOON}</div></div>` +
      centred(h.nm(62, 346) + who + say) +
      list('sl', (i) => art.CUTS[i % 4]) +
      centred(end())
    );
  },

  'film-strip': (c, h) => {
    const { pic, portrait, left, who, say, list } = parts(c, h);
    const strip = left.length ? h.gal(left).replace('class="gal"', 'class="gal fs"') : '';
    return (
      `<div class="fs f1${portrait}">${pic ? h.img(pic, 'fr') : `<div class="fr">${art.LEADER}</div>`}</div>` +
      centred(h.nm(96, 350) + who + say) +
      strip +
      list('sl') +
      centred(h.ex + (c.brief ? '' : c.icons) + c.dl)
    );
  },

  'black-varnish': (c, h) => {
    const { pic, who, say, list, end } = parts(c, h);
    const initial = c.E(([...c.n.trim()][0] || '').toLocaleUpperCase());
    return (
      art.DRIP +
      centred(
        (pic ? h.img(pic, 'ov') : `<div class="ov i" aria-hidden="true"><b>${initial}</b></div>`) +
          h.nm(80, 346) +
          who +
          say,
      ) +
      list('sl', (i) => art.DROPS[i % 4]) +
      centred(end())
    );
  },

  'pipe-run': (c, h) => {
    const { pic, who, say, list, end } = parts(c, h);
    return (
      `<div class="run"><div class="pi1"></div>${art.BEND}` +
      `<div class="ga">${pic ? h.img(pic, '') : `<div>${art.GAUGE}</div>`}</div>` +
      centred(h.nm(62, 306) + who + say) +
      list('sl', () => art.VALVE) +
      art.TAP +
      '</div>' +
      centred(end())
    );
  },

  'painted-sign': (c, h) => {
    const { pic, who, say, list, end } = parts(c, h);
    return (
      `<div class="fa"><div class="co1"></div>${art.BRACKET}${art.BRACKET}<div class="fb ctr">${h.nm(58, 252)}</div></div>` +
      `<div class="wn2">${pic ? h.img(pic, '') : `<div>${art.SHOP}</div>`}</div>` +
      centred(who + say) +
      list('sl') +
      centred(end()) +
      '<div class="ft2" aria-hidden="true"><i></i><i></i></div>'
    );
  },

  'veg-crate': (c, h) => {
    const { pic, portrait, say, list, end } = parts(c, h);
    return (
      `<div class="lb2 ctr">${h.nm(72, 300)}${art.PILE}${c.jb ? c.jb.replace('class="jb"', 'class="jb rb"') : ''}</div>` +
      centred(c.un + c.pl + (pic ? h.img(pic, 'ph1' + portrait) : '') + say) +
      list('sl', (i) => art.VEG[i % 4]) +
      centred(end())
    );
  },

  'ledger-lines': (c, h) => {
    const { pic, portrait, who, list, end } = parts(c, h);
    const shown = pic ? `<div class="mt${portrait}">${h.img(pic, '')}</div>` : '';
    return (
      '<i class="rb2" aria-hidden="true"></i>' +
      h.nm(70, 316) +
      (portrait && pic ? beside(c, who, shown) : who + shown + c.ln) +
      h.acts +
      h.bd +
      list('sl') +
      end()
    );
  },

  'panel-grid': (c, h) => {
    const { pic, left, say, end } = parts(c, h);
    const panels =
      c.star.map(h.serv('pn')).join('') +
      c.sv.map((o, i) => alone(c, h, `pn k${i % 4}${i % 2 ? ' r1' : ''}`, i)({ ...o, i: '' })).join('');
    const plain = h.row('sl');
    const rows =
      [...(h.book ? [h.book] : []), ...(c.brief ? c.acc : []), ...(c.ask ? [c.ask] : [])]
        .map(plain)
        .join('') + h.saved('sl');
    return (
      `<div class="p1">${pic ? h.img(pic, '') : `<div>${art.TOWN}</div>`}${c.jb}</div>` +
      `<div class="p2"><div class="ctr">${h.nm(98, 316)}${c.un}${c.pl}</div></div>` +
      centred(say) +
      (panels ? `<div class="tg t2">${panels}</div>` : '') +
      (rows ? `<div class="ls1">${rows}</div>` : '') +
      end(left)
    );
  },
};

export const drawNext = (id: NextId, c: Page, h: Helpers): string => DRAW[id](c, h);
