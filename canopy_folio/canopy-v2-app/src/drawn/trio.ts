/* Three styles from the third release, drawn in Figma: a cloth-bound book for writers, a tool wall for trades and river
   stones for people who listen. The same promise as in ten.ts: a name with one way to get in touch is enough. */
import { centred, parts } from './ten.ts';
import * as art from './trio-art.ts';
import type { Helpers, Page, TrioId } from './types.ts';

const two = (i: number): string => `<i class="no7" aria-hidden="true">${String(i + 1).padStart(2, '0')}</i>`;
/** The first letter of the first and the last word of a name. */
const letters = (name: string): string => {
  const words = name.split(/\s+/).filter((w) => /^[\p{L}\p{N}]/u.test(w));
  const ends = words.length > 1 ? [words[0]!, words.at(-1)!] : words;
  return ends.map((w) => [...w][0]!.toLocaleUpperCase()).join('');
};

const DRAW: Record<TrioId, (c: Page, h: Helpers) => string> = {
  'first-edition': (c, h) => {
    const { pic, portrait, who, say, list, end } = parts(c, h);
    const cover = pic ? h.img(pic, 'cp7' + portrait) : `<b>${c.E(letters(c.n))}</b>`;
    return (
      `<div class="bk7">${art.BOOK}<div class="cv7${pic ? '' : ' no'}">${cover}</div>` +
      `<div class="sp7" aria-hidden="true"><span>${c.E(c.n)}</span></div></div>` +
      centred(`<div class="ti7">${h.nm(74, 330)}</div>${who}${say}`) +
      list('sl', two) +
      art.STARS +
      centred(end()) +
      `<div class="fo7" aria-hidden="true">${art.CURL}</div>`
    );
  },

  pegboard: (c, h) => {
    const { pic, portrait, who, say, list, end } = parts(c, h);
    return (
      (pic ? `<div class="hp7${portrait}">${h.img(pic, '')}${art.HOOKS}</div>` : art.BENCH) +
      `<div class="pl7${pic ? ' up' : ''} ctr">${h.nm(62, 290)}${who}</div>` +
      say +
      list('sl', (i) => art.TOOLS[i % art.TOOLS.length]) +
      '<div class="hz7" aria-hidden="true"></div>' +
      end()
    );
  },

  'river-stones': (c, h) => {
    const { pic, portrait, who, say, list, end } = parts(c, h);
    return (
      (pic
        ? `<div class="pb7"><i></i><i></i>${h.img(pic, 'pp7' + portrait)}</div>`
        : `<div class="cn7">${art.CAIRN}</div>`) +
      centred(h.nm(54, 330) + who + say) +
      list('sl', (i) => art.QUIET[i % art.QUIET.length]) +
      centred(end()) +
      `<div class="hs7" aria-hidden="true">${art.HILLS}</div>`
    );
  },
};

export const drawTrio = (id: TrioId, c: Page, h: Helpers): string => DRAW[id](c, h);
