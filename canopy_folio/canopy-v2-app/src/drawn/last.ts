/* The last four of the older designs, drawn again in Figma: a card index, a magazine, a tool chest and building blocks.
   The same promise as in ten.ts: old names stay, and a name with one way to get in touch is enough. */
import * as art from './last-art.ts';
import { centred, parts, poster } from './ten.ts';
import type { Helpers, LastId, Page } from './types.ts';

/** A main button that stands alone can become a sticker on the cover. */
const alone = (acts: string): boolean => acts.split('class="mb').length === 2;

const DRAW: Record<LastId, (c: Page, h: Helpers) => string> = {
  'two-tabs': (c, h) => {
    const { pic, portrait, who, say, list, end } = parts(c, h);
    const long = Math.max(...`${c.n} ${c.me.live ? c.name : ''}`.split(/\s+/).map((w) => w.length)) > 10;
    const top = pic
      ? `<div class="ixr${long ? ' lg' : ''}"><div>${h.nm(54, long ? 306 : 186)}${who}</div><div class="ph1${portrait}">${h.img(pic, '')}${art.CLIP}</div></div>`
      : h.nm(62, 296) + who;
    return (
      `<div class="ix">${top}${say}</div>` +
      `<div class="bx1">${list('sl')}<div class="dw" aria-hidden="true"><b>A – Z</b></div></div>` +
      end()
    );
  },

  'small-site': (c, h) => {
    const { pic, portrait, left, list } = parts(c, h);
    /* a round button breaks no word: a long one is set smaller, a very long one gets the wide button */
    const word = Math.max(
      ...h.acts
        .replace(/<[^>]*>/g, ' ')
        .split(/\s+/)
        .map((w) => w.length),
    );
    const sticker = !!pic && alone(h.acts) && word < 14;
    const short = c.me.line && c.me.line.length < 64 ? c.ln : '';
    const initial = c.E(([...c.n.trim()][0] || '').toLocaleUpperCase());
    const tag = c.real ? 'h2' : 'h3';
    return (
      `<div class="cv1${pic ? portrait : ' no'}">${pic ? h.img(pic, 'cvp') : `<b class="cvi" aria-hidden="true">${initial}</b>`}` +
      `<div class="cvt">${poster(c, 284, portrait ? 62 : 118)}${c.jb}</div><div class="cvb"><div>${short}${c.un}${c.pl}</div>${sticker ? (word > 9 ? `<div class="lw">${h.acts}</div>` : h.acts) : ''}</div></div>` +
      (short ? '' : c.ln) +
      (sticker ? '' : h.acts) +
      h.bd +
      (c.sv.length ? `<${tag} class="ins">Inside</${tag}>` : '') +
      list('sl', (i) => `<i class="nr" aria-hidden="true">${i + 1}</i>`) +
      h.gal(left) +
      h.ex +
      centred((c.brief ? '' : c.icons) + c.dl)
    );
  },

  'cut-steel': (c, h) => {
    const { pic, portrait, say, list, end } = parts(c, h);
    return (
      `<div class="pl1 ctr">${poster(c, 226, 76)}${c.jb}</div>` +
      `<div class="bz${portrait}">${pic ? h.img(pic, '') : `<div>${art.SPARKS}</div>`}</div>` +
      centred(c.un + c.pl + say) +
      list('sl') +
      centred(end()) +
      '<div class="trd" aria-hidden="true"></div>'
    );
  },

  'block-bento': (c, h) => {
    const { pic, portrait, left } = parts(c, h);
    const blocks =
      c.star.map(h.serv('bk1')).join('') +
      c.sv
        .map((o, i) =>
          h.serv(
            `bk1 k${i % 4}${i % 2 ? ' r1' : ''}${i === c.sv.length - 1 && c.sv.length % 2 ? ' all' : ''}`,
          )({ ...o, i: art.SHAPES[i % 4] }),
        )
        .join('');
    const plain = h.row('sl');
    const rows =
      [...(h.book ? [h.book] : []), ...(c.brief ? c.acc : []), ...(c.ask ? [c.ask] : [])]
        .map(plain)
        .join('') + h.saved('sl');
    return (
      `<div class="bn">${h.nm(92, 338)}${c.jb}${c.un}${c.pl}</div>` +
      (pic
        ? `<div class="bp">${h.img(pic, 'bpp' + portrait)}<div>${art.QUARTERS}</div></div>`
        : `<div class="bp no">${art.PATTERN}</div>`) +
      c.ln +
      h.acts +
      h.bd +
      (blocks ? `<div class="tg t2">${blocks}</div>` : '') +
      (rows ? `<div class="ls1">${rows}</div>` : '') +
      h.gal(left) +
      h.ex +
      (c.brief ? '' : c.icons) +
      c.dl
    );
  },
};

export const drawLast = (id: LastId, c: Page, h: Helpers): string => DRAW[id](c, h);
