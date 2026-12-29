/* The colours of the three styles for writers, trades and care. */
import type { Palettes, TrioId } from './types.ts';

export const TRIO_PALETTES: Record<TrioId, Palettes> = {
  /* cream paper by day, a reading lamp by night */
  'first-edition': (K, t, me) => {
    const cloth = me.tone ? K.hex(0.44, 0.15, t.h) : '#a8261b';
    const book = `--cl:${cloth};--gd:#e3bd6d;--ct:var(--ink)`;
    return [
      [
        '#f4efe3',
        '#191614',
        '#544c44',
        '#fbf8f0',
        '#19161438',
        '#191614',
        '#fbf8f0',
        `${book};--rb:${me.tone ? K.hex(0.47, 0.17, t.h) : '#b3261b'};--un:#cfc7b8`,
      ],
      [
        '#1c1815',
        '#f3eadb',
        '#cbbfae',
        '#282320',
        '#f3eadb38',
        '#f3eadb',
        '#1c1815',
        `${book};--rb:${me.tone ? K.hex(0.76, 0.13, t.h) : '#f08a78'};--un:#0d0b0a`,
      ],
    ];
  },

  /* a slate tool wall, or the same wall painted pale */
  pegboard: (K, t, me) => {
    const own = !!me.tone;
    const amber = own ? K.hex(0.8, 0.155, t.h) : '#f9b021';
    const more = `--am:${amber};--ai:#16212b;--ct:#f6f3ea;--cs:#c3ccd4;--hole:#1d2a35`;
    return [
      [
        '#d9dfe4',
        '#16212b',
        '#43515d',
        '#22313d',
        '#16212b38',
        '#16212b',
        '#f6f3ea',
        `${more};--pg7:#8b98a3;--ps:#ffffff`,
      ],
      [
        '#33475a',
        '#f6f3ea',
        '#d3dbe2',
        '#1d2a35',
        '#f6f3ea38',
        amber,
        '#16212b',
        `${more};--pg7:#1a2631;--ps:#52687b`,
      ],
    ];
  },

  /* sage and stone in daylight, or at dusk */
  'river-stones': (K, t, me) => {
    const h = me.tone ? t.h : 2.18;
    const c = me.tone ? 1.5 : 0.72;
    return [
      [
        '#f8f4ec',
        K.hex(0.36, 0.04 * c, h),
        K.hex(0.45, 0.035 * c, h),
        K.hex(0.89, 0.03 * c, h),
        K.hex(0.36, 0.04, h) + '30',
        K.hex(0.42, 0.055 * c, h),
        '#ffffff',
        `--sb:#e9dfd1;--s1:${K.hex(0.79, 0.045 * c, h)};--s2:${K.hex(0.6, 0.05 * c, h)};--s3:#d8cbb8;--s4:#b3a48e;--sn:#f4dcc0;--rk:#dccfbc;--h1:${K.hex(0.88, 0.03 * c, h)};--h2:${K.hex(0.8, 0.04 * c, h)};--h3:${K.hex(0.69, 0.05 * c, h)}`,
      ],
      [
        K.hex(0.26, 0.018 * c, h),
        '#f1ede3',
        '#cfcfc0',
        K.hex(0.35, 0.03 * c, h),
        '#f1ede330',
        K.hex(0.84, 0.06 * c, h),
        K.hex(0.24, 0.03, h),
        `--sb:#453f37;--s1:${K.hex(0.68, 0.05 * c, h)};--s2:${K.hex(0.46, 0.05 * c, h)};--s3:#a99c88;--s4:#71675a;--sn:#e9c49a;--rk:#5a5547;--h1:${K.hex(0.32, 0.03 * c, h)};--h2:${K.hex(0.37, 0.035 * c, h)};--h3:${K.hex(0.43, 0.04 * c, h)}`,
      ],
    ];
  },
};
