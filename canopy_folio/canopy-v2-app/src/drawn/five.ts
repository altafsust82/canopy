/* Five styles from the second release, drawn in Figma: a gallery room, a Swiss poster, an academic's page, a guitar amp and
   a running track. The same promise as in ten.ts: a name with one way to get in touch is enough. */
import * as art from './five-art.ts';
import { centred, parts } from './ten.ts';
import type { FiveId, Helpers, Page } from './types.ts';

const two = (i: number): string => String(i + 1).padStart(2, '0');
const number = (i: number): string => `<i class="no9" aria-hidden="true">${two(i)}</i>`;
const roman = (i: number): string => {
  let n = i + 1;
  let r = '';
  for (const [v, s] of [
    [50, 'L'],
    [40, 'XL'],
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
  ] as const)
    while (n >= v) {
      r += s;
      n -= v;
    }
  return `<i class="no9" aria-hidden="true">${r}</i>`;
};
/** A name in lines, as big as fits. The last line can look different. */
const stacked = ({ E, tag, lines, px }: Page, name: string, width: number, largest: number): string => {
  const { l, s } = lines(name, width, largest);
  return `<${tag} class="nm" style="${px(s)}">${l.map((x) => `<span>${E(x)} </span>`).join('')}</${tag}>`;
};

const DRAW: Record<FiveId, (c: Page, h: Helpers) => string> = {
  'white-room': (c, h) => {
    const { pic, portrait, who, list, end } = parts(c, h);
    return (
      `<div class="rm9">${art.LAMPS}<div class="fm9${portrait}"><div>${pic ? h.img(pic, '') : `<div>${art.STUDY}</div>`}</div></div>` +
      `<div class="lb9">${h.nm(40, 236)}${who}</div></div>` +
      c.ln +
      h.acts +
      h.bd +
      list('sl', (i) => `<i class="no9" aria-hidden="true">${i + 1}</i>`) +
      end() +
      '<div class="fl9" aria-hidden="true"></div>'
    );
  },

  'swiss-poster': (c, h) => {
    const { pic, portrait, who, list, end } = parts(c, h);
    return (
      `<div class="sw9">${stacked(c, c.n.toLocaleLowerCase(), 372, 122)}` +
      `<div class="ci9${pic ? '' : ' no'}">${pic ? h.img(pic, 'rn9' + portrait) : '<i></i>'}</div>` +
      `<div class="mt9">${who}</div>${c.ln}${h.acts}</div>` +
      h.bd +
      list('sl', number) +
      '<div class="dg9" aria-hidden="true"><i></i><i></i></div>' +
      end()
    );
  },

  parchment: (c, h) => {
    const { pic, portrait, who, list, end } = parts(c, h);
    return (
      '<div class="fr9" aria-hidden="true"><i></i><i></i><i></i><i></i></div>' +
      centred(
        art.CREST +
          h.nm(44, 296) +
          who +
          art.FLEUR +
          (pic ? `<div class="ov9${portrait}">${h.img(pic, '')}</div>` : ''),
      ) +
      c.ln +
      h.acts +
      h.bd +
      list('sl', roman) +
      centred(art.FLEUR) +
      end()
    );
  },

  'tube-amp': (c, h) => {
    const { pic, portrait, who, say, list, end } = parts(c, h);
    return (
      `<div class="hd9${portrait}">${pic ? h.img(pic, '') : `<div>${art.TUBES}</div>`}</div>` +
      `<div class="pn9 ctr"><div class="np9">${h.nm(42, 258)}</div>${who}${art.KNOBS}</div>` +
      centred(say) +
      list('sl', () => art.LAMP) +
      (pic ? `<div class="hd9 tb9" aria-hidden="true"><div>${art.TUBES}</div></div>` : '') +
      centred(end())
    );
  },

  'neon-lime': (c, h) => {
    const { pic, portrait, who, list, end } = parts(c, h);
    return (
      `<div class="tk9${pic ? '' : ' no'}">${art.TRACK}${pic ? `<div class="ph9${portrait}">${h.img(pic, '')}</div>` : ''}` +
      `<div class="nb9">${art.TAPE}${stacked(c, c.n.toLocaleUpperCase(), 312, pic ? 96 : 118)}</div></div>` +
      `<div class="wh9">${who}</div>` +
      h.acts +
      h.bd +
      (c.ln ? `<div class="qt9">${c.ln}</div>` : '') +
      list('sl', number) +
      end()
    );
  },
};

export const drawFive = (id: FiveId, c: Page, h: Helpers): string => DRAW[id](c, h);
