/* The colours of each style, light and dark. A colour the owner picked (me.tone) turns the whole set to that hue. */
import { FIVE_PALETTES } from './five-palettes.ts';
import { LAST_PALETTES } from './last-palettes.ts';
import { NEXT_PALETTES } from './next-palettes.ts';
import { TRIO_PALETTES } from './trio-palettes.ts';
import type { DrawnId, FiveId, LastId, Mixer, NextId, Palettes, SwipeId, TenId, TrioId } from './types.ts';

export const TEN: readonly TenId[] = [
  'leafy-gate',
  'string-lights',
  'gig-poster',
  'wax-seal',
  'coffee-counter',
  'food-truck',
  'name-badge',
  'arch-keystone',
  'tile-flip',
  'grid-portrait',
];
export const NEXT: readonly NextId[] = [
  'terminal',
  'home-screen',
  'pop-up-book',
  'film-strip',
  'black-varnish',
  'pipe-run',
  'painted-sign',
  'veg-crate',
  'ledger-lines',
  'panel-grid',
];
export const LAST: readonly LastId[] = ['two-tabs', 'small-site', 'cut-steel', 'block-bento'];
export const FIVE: readonly FiveId[] = ['white-room', 'swiss-poster', 'parchment', 'tube-amp', 'neon-lime'];
export const TRIO: readonly TrioId[] = ['first-edition', 'pegboard', 'river-stones'];
export const SWIPE: readonly SwipeId[] = ['cards', 'deck'];
/** Every style in this folder, in the order people see them. */
export const IDS: readonly DrawnId[] = [...TRIO, ...FIVE, ...TEN, ...NEXT, ...LAST, ...SWIPE];

/** 1: the version drawn in Figma is the dark one, so a page starts dark until its owner says otherwise. */
export const DARK: Readonly<Record<DrawnId, 0 | 1>> = {
  'leafy-gate': 0,
  'string-lights': 1,
  'gig-poster': 0,
  'wax-seal': 1,
  'coffee-counter': 1,
  'food-truck': 0,
  'name-badge': 0,
  'arch-keystone': 1,
  'tile-flip': 0,
  'grid-portrait': 0,
  terminal: 1,
  'home-screen': 0,
  'pop-up-book': 0,
  'film-strip': 0,
  'black-varnish': 1,
  'pipe-run': 0,
  'painted-sign': 1,
  'veg-crate': 0,
  'ledger-lines': 0,
  'panel-grid': 0,
  'two-tabs': 0,
  'small-site': 0,
  'cut-steel': 1,
  'block-bento': 0,
  'white-room': 0,
  'swiss-poster': 0,
  parchment: 0,
  'tube-amp': 1,
  'neon-lime': 1,
  'first-edition': 0,
  pegboard: 1,
  'river-stones': 0,
  cards: 0,
  deck: 0,
};

/** Styles that need lettering beyond Host Grotesk. */
export const FONTS: readonly DrawnId[] = [
  'leafy-gate',
  'string-lights',
  'gig-poster',
  'wax-seal',
  'coffee-counter',
  'food-truck',
  'arch-keystone',
  'terminal',
  'pop-up-book',
  'film-strip',
  'black-varnish',
  'painted-sign',
  'veg-crate',
  'ledger-lines',
  'panel-grid',
  'two-tabs',
  'small-site',
  'cut-steel',
  'parchment',
  'tube-amp',
  'neon-lime',
  'first-edition',
  'pegboard',
  'river-stones',
];

/* the glow behind a swipe card */
const glow = (K: Mixer, h: number): string =>
  ';--g1:' +
  K.hex(0.35, 0.115, h) +
  ';--g2:' +
  K.hex(0.5, 0.165, h) +
  ';--g3:' +
  K.hex(0.48, 0.17, h - 0.45) +
  ';--mm:#ffb26b';
const swipe: Palettes = (K, t) => {
  const h = t.h;
  return [
    [
      K.hex(0.965, 0.016, h),
      '#1b1214',
      '#574a4d',
      '#ffffff',
      '#1b121426',
      '#1b1214',
      '#ffffff',
      '--b2:' + '#fbe3cd' + glow(K, h),
    ],
    [
      K.hex(0.2, 0.035, h),
      '#fff6f3',
      '#ddd0d2',
      K.hex(0.27, 0.045, h),
      '#ffffff33',
      K.hex(0.88, 0.06, h),
      K.hex(0.2, 0.045, h),
      '--b2:' + K.hex(0.26, 0.06, h - 0.35) + glow(K, h),
    ],
  ];
};

export const PALETTES: Record<DrawnId, Palettes> = {
  'leafy-gate': (K, t, me) => {
    const h = me.tone ? t.h : 2.2,
      c = me.tone ? K.hex(0.4, 0.1, h) : '#1f4a26';
    return [
      [
        K.hex(0.885, 0.045, h),
        K.hex(0.31, 0.06, h),
        K.hex(0.42, 0.05, h),
        K.hex(0.945, 0.025, h),
        K.hex(0.31, 0.06, h) + '33',
        c,
        '#ffffff',
        '--lf:#3c6b3f;--lf2:#5f8f55;--lf3:#275131',
      ],
      [
        K.hex(0.235, 0.035, h),
        K.hex(0.95, 0.025, h),
        K.hex(0.83, 0.035, h),
        K.hex(0.3, 0.04, h),
        K.hex(0.95, 0.025, h) + '33',
        K.hex(0.86, 0.09, h),
        K.hex(0.23, 0.04, h),
        '--lf:#6fa365;--lf2:#93c183;--lf3:#4c8050',
      ],
    ];
  },
  'string-lights': (K, t, me) => {
    const h = me.tone ? t.h : 4.85;
    return [
      [
        '#f8ecdc',
        K.hex(0.28, 0.075, h),
        K.hex(0.42, 0.06, h),
        '#fff8ee',
        K.hex(0.28, 0.075, h) + '2e',
        K.hex(0.34, 0.1, h),
        '#ffffff',
        '--sky:linear-gradient(#f8ecdc,#f9dcc4 34%,#f3cfc6 62%,#f8ecdc);--wi:' + K.hex(0.28, 0.075, h),
      ],
      [
        K.hex(0.225, 0.065, h),
        '#fff3dc',
        '#e9d8d3',
        '#ffffff14',
        '#fff3dc38',
        '#f4c267',
        '#2a1638',
        '--sky:linear-gradient(' +
          K.hex(0.225, 0.065, h) +
          ',' +
          K.hex(0.3, 0.08, h) +
          ' 34%,' +
          K.hex(0.37, 0.085, h + 0.75) +
          ' 66%,' +
          K.hex(0.225, 0.065, h) +
          ');--wi:#0a0b1c',
      ],
    ];
  },
  'gig-poster': (K, t, me) => {
    const h = me.tone ? t.h : 3.35,
      c = K.hex(0.47, 0.08, h);
    return [
      [
        '#efc95f',
        '#17201f',
        '#45401f',
        '#fbf3df',
        '#17201f40',
        '#17201f',
        '#ffffff',
        '--rd:#b92f1a;--tl:' + c + ';--du:' + K.hex(0.33, 0.06, h) + ';--ct:#17201f;--cs:#544d33',
      ],
      [
        '#171e1e',
        '#f5d583',
        '#dccb9f',
        '#263230',
        '#f5d58340',
        '#f3cd63',
        '#17201f',
        '--rd:#c4371f;--tl:' + c + ';--du:' + K.hex(0.33, 0.06, h) + ';--ct:#f8eccf;--cs:#d5c9a8',
      ],
    ];
  },
  'wax-seal': (K, t, me) => {
    const h = me.tone ? t.h : 0.25,
      d = K.hex(0.27, 0.085, h);
    return [
      [
        K.hex(0.93, 0.022, h),
        d,
        K.hex(0.42, 0.06, h),
        '#fffaf2',
        d + '26',
        K.hex(0.37, 0.12, h),
        '#ffffff',
        '--ct:' +
          d +
          ';--cs:' +
          K.hex(0.43, 0.05, h) +
          ';--w1:' +
          K.hex(0.54, 0.18, h) +
          ';--w2:' +
          K.hex(0.4, 0.15, h) +
          ';--w3:' +
          K.hex(0.29, 0.11, h) +
          ';--e1:#f6ead9;--e2:#ead9c4',
      ],
      [
        K.hex(0.305, 0.095, h),
        '#fdf1e8',
        K.hex(0.88, 0.04, h),
        '#f7efe3',
        '#fdf1e840',
        '#f7efe3',
        d,
        '--ct:' +
          d +
          ';--cs:' +
          K.hex(0.43, 0.05, h) +
          ';--w1:' +
          K.hex(0.56, 0.19, h) +
          ';--w2:' +
          K.hex(0.42, 0.16, h) +
          ';--w3:' +
          K.hex(0.3, 0.12, h) +
          ';--e1:#f3e7d6;--e2:#e5d4bd',
      ],
    ];
  },
  'coffee-counter': (K, t, me) => {
    const h = me.tone ? t.h : 0.68;
    return [
      [
        '#f7eadb',
        '#3a1a0e',
        '#6b4634',
        '#fffaf2',
        '#3a1a0e2b',
        K.hex(0.45, 0.13, h),
        '#ffffff',
        '--ct:#3a1a0e;--cs:#6b4634',
      ],
      [
        K.hex(0.46, 0.118, h),
        '#fff5e8',
        '#ffe9d8',
        '#fcf1e2',
        '#fff5e84d',
        '#35170c',
        '#fff5e8',
        '--ct:#35170c;--cs:#6b4634',
      ],
    ];
  },
  'food-truck': (K, t, me) => {
    const h = me.tone ? t.h : 3.28,
      b = K.hex(0.56, 0.095, h),
      b2 = K.hex(0.45, 0.08, h);
    return [
      [
        '#fac3a8',
        '#17282e',
        '#51413b',
        '#fdf4e5',
        '#17282e',
        '#c4261d',
        '#ffffff',
        '--bo:' + b + ';--b2:' + b2 + ';--ct:#17282e;--rd:#26353b',
      ],
      [
        '#1b272d',
        '#fdebd6',
        '#dcc9ba',
        '#293940',
        '#fdebd666',
        '#ff9468',
        '#24120a',
        '--bo:' + b + ';--b2:' + b2 + ';--ct:#fdebd6;--rd:#0d1417',
      ],
    ];
  },
  'name-badge': (K, t, me) => {
    const h = me.tone ? t.h : 0.45,
      s = K.hex(0.5, 0.19, h);
    return [
      [
        '#ffd640',
        '#1b1a14',
        '#4d461c',
        '#ffffff',
        '#1b1a1424',
        '#18171b',
        '#ffffff',
        '--st:' +
          s +
          ';--s2:' +
          K.hex(0.4, 0.16, h) +
          ';--ct:#1b1a14;--cs:#4f4c44;--nm:' +
          K.hex(0.47, 0.18, h),
      ],
      [
        '#1c1b18',
        '#ffe48a',
        '#dccf9f',
        '#2c2a25',
        '#ffe48a33',
        '#ffd640',
        '#1b1a14',
        '--st:' +
          s +
          ';--s2:' +
          K.hex(0.4, 0.16, h) +
          ';--ct:#fbf4dc;--cs:#d3cbb4;--nm:' +
          K.hex(0.78, 0.13, h),
      ],
    ];
  },
  'arch-keystone': (K, t, me) => {
    const h = me.tone ? t.h : 2.7;
    return [
      [
        '#eee5d3',
        K.hex(0.3, 0.045, h),
        K.hex(0.42, 0.04, h),
        '#fdf7ea',
        K.hex(0.3, 0.045, h) + '66',
        K.hex(0.34, 0.06, h),
        '#ffffff',
        '--ct:#2a2013;--cs:#5b4d39',
      ],
      [
        K.hex(0.31, 0.05, h),
        '#f8efdc',
        K.hex(0.87, 0.03, h),
        '#f0e2c8',
        '#f8efdca6',
        '#f8efd4',
        K.hex(0.27, 0.05, h),
        '--ct:#2a2013;--cs:#5b4d39',
      ],
    ];
  },
  'tile-flip': (K, t, me) => {
    const h = me.tone ? t.h : 4.6,
      c = K.hex(0.42, 0.155, h);
    return [
      [
        '#ece5da',
        '#17213c',
        '#4c5162',
        '#fffdf8',
        '#17213c26',
        '#17213c',
        '#ffffff',
        '--co:' + c + ';--ct:#17213c;--cs:#4c5162',
      ],
      [
        '#191b22',
        '#f4efe4',
        '#c9c6bd',
        '#282b35',
        '#f4efe433',
        '#f4efe4',
        '#191b22',
        '--co:' + c + ';--ct:#f4efe4;--cs:#c9c6bd',
      ],
    ];
  },
  'grid-portrait': (K, t, me) => {
    const o = me.tone ? K.hex(0.74, 0.14, t.h) : '#f08a3a',
      m = me.tone ? K.hex(0.8, 0.07, t.h + 2.2) : '#a3cbb3';
    return [
      [
        '#fcf2e2',
        '#151413',
        '#544d44',
        '#f8dfba',
        '#1514132e',
        '#161514',
        '#ffffff',
        '--b1:' + o + ';--b2:' + m + ';--b3:#f8dfba;--b4:#1d1b1a;--ct:#151413;--cs:#40382f',
      ],
      [
        '#161514',
        '#fcf2e2',
        '#cfc4b4',
        '#f8dfba',
        '#fcf2e233',
        '#fcf2e2',
        '#161514',
        '--b1:' + o + ';--b2:' + m + ';--b3:#f8dfba;--b4:#35312d;--ct:#151413;--cs:#40382f',
      ],
    ];
  },
  ...NEXT_PALETTES,
  ...LAST_PALETTES,
  ...FIVE_PALETTES,
  ...TRIO_PALETTES,
  cards: swipe,
  deck: swipe,
};
