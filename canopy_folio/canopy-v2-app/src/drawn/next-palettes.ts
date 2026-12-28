/* The colours of the second ten, light and dark. A colour the owner picked (me.tone) turns the whole set to that hue. */
import type { NextId, Palettes } from './types.ts';

export const NEXT_PALETTES: Record<NextId, Palettes> = {
  /* an editor window: three colours for the words, as in code */
  terminal: (K, t, me) => {
    const h = me.tone ? t.h : 5.2;
    const own = !!me.tone;
    return [
      [
        K.hex(0.965, 0.012, h),
        K.hex(0.26, 0.07, h),
        K.hex(0.44, 0.05, h),
        '#ffffff',
        K.hex(0.26, 0.07, h) + '2b',
        own ? K.hex(0.44, 0.14, h) : '#a1430f',
        '#ffffff',
        `--c1:${own ? K.hex(0.44, 0.14, h) : '#a1430f'};--c2:#6540b5;--c3:#0f6b4a`,
      ],
      [
        K.hex(0.19, 0.045, h),
        '#f6effb',
        K.hex(0.8, 0.045, h),
        K.hex(0.255, 0.055, h),
        K.hex(0.8, 0.045, h) + '3d',
        own ? K.hex(0.84, 0.1, h) : '#ffb37a',
        K.hex(0.19, 0.045, h),
        `--c1:${own ? K.hex(0.84, 0.1, h) : '#ffb37a'};--c2:#cbb4ff;--c3:#98e5bf`,
      ],
    ];
  },

  /* a wallpaper of three soft colours, and glass on top */
  'home-screen': (K, t, me) => {
    const h = me.tone ? t.h : 0.65;
    const cool = h + 3.95;
    return [
      [
        K.hex(0.86, 0.055, h),
        '#18203a',
        '#333c58',
        '#ffffffbd',
        '#18203a24',
        '#18203a',
        '#ffffff',
        `--w1:${K.hex(0.83, 0.095, h)};--w2:${K.hex(0.76, 0.075, cool)};--w3:${K.hex(0.8, 0.11, h - 0.3)};--hb:${K.hex(0.42, 0.11, cool)};--gl:#ffffffb3`,
      ],
      [
        K.hex(0.24, 0.045, cool),
        '#f8f5ff',
        '#d6d4e6',
        '#ffffff1f',
        '#ffffff33',
        '#ffffff',
        '#18203a',
        `--w1:${K.hex(0.38, 0.09, h - 0.3)};--w2:${K.hex(0.36, 0.09, cool)};--w3:${K.hex(0.33, 0.09, h - 0.8)};--hb:${K.hex(0.3, 0.09, cool)};--gl:#ffffff2e`,
      ],
    ];
  },

  /* cut paper by day, and the same scene at night */
  'pop-up-book': (K, t, me) => {
    const h = me.tone ? t.h : 3.3;
    return [
      [
        '#f7ecdb',
        K.hex(0.36, 0.06, h),
        '#54605a',
        '#fffaf0',
        K.hex(0.36, 0.06, h) + '2e',
        '#b93f2b',
        '#ffffff',
        `--sk:${me.tone ? K.hex(0.86, 0.05, h) : '#b4dae4'};--hf:${K.hex(0.76, 0.06, h)};--su:#e9b64f;--s2:#bf8a35;--cl:#fff3d9;--c2:#ded3b6;--b1:${K.hex(0.43, 0.075, h)}`,
      ],
      [
        K.hex(0.235, 0.035, h + 0.5),
        '#fdf1da',
        '#cfd2c6',
        K.hex(0.3, 0.04, h + 0.5),
        '#fdf1da33',
        '#f3937a',
        '#2b0f08',
        `--sk:${K.hex(0.3, 0.07, h + 1.2)};--hf:${K.hex(0.4, 0.06, h + 0.9)};--su:#fbf0cf;--s2:#c9bd97;--cl:#8f9dbd;--c2:#6d7a9c;--b1:${K.hex(0.43, 0.075, h)}`,
      ],
    ];
  },

  /* a light table with black film on it; at night the film is the orange of a negative */
  'film-strip': (K, t, me) => [
    [
      '#f4f2ec',
      '#141312',
      '#544e47',
      '#ffffff',
      '#14131233',
      '#141312',
      '#ffffff',
      `--fm:#151312;--rd:${me.tone ? K.hex(0.52, 0.19, t.h) : '#cf2f1b'}`,
    ],
    [
      '#161413',
      '#f7f2e7',
      '#cac1b3',
      '#27231f',
      '#f7f2e738',
      '#f7f2e7',
      '#161413',
      `--fm:${me.tone ? K.hex(0.36, 0.075, t.h) : '#5c3118'};--rd:${me.tone ? K.hex(0.76, 0.14, t.h) : '#ff7a5e'}`,
    ],
  ],

  'black-varnish': (K, t, me) => {
    const h = me.tone ? t.h : 0.36;
    const paint = `--v1:${K.hex(0.55, 0.19, h)};--v2:${K.hex(0.4, 0.155, h)};--v3:${K.hex(0.24, 0.095, h)}`;
    return [
      [
        K.hex(0.955, 0.018, h),
        K.hex(0.22, 0.06, h),
        K.hex(0.43, 0.05, h),
        '#fffaf8',
        K.hex(0.22, 0.06, h) + '2b',
        K.hex(0.4, 0.155, h),
        '#ffffff',
        paint,
      ],
      [
        K.hex(0.135, 0.018, h),
        '#fbf1ec',
        K.hex(0.83, 0.02, h),
        K.hex(0.21, 0.03, h),
        '#fbf1ec38',
        K.hex(0.4, 0.155, h),
        '#ffffff',
        paint,
      ],
    ];
  },

  'pipe-run': (K, t, me) => {
    const h = me.tone ? t.h : 4.35;
    return [
      [
        K.hex(0.88, 0.028, h),
        K.hex(0.29, 0.085, h),
        K.hex(0.41, 0.06, h),
        '#ffffff',
        K.hex(0.29, 0.085, h) + '29',
        K.hex(0.32, 0.1, h),
        '#ffffff',
        '--tl:#ffffff94;--ts:#1a34540d',
      ],
      [
        K.hex(0.25, 0.05, h),
        '#eff5fb',
        K.hex(0.83, 0.03, h),
        K.hex(0.33, 0.055, h),
        '#eff5fb38',
        '#ffbd92',
        '#2c1407',
        '--tl:#ffffff14;--ts:#0000001a',
      ],
    ];
  },

  /* a shop front in dark paint with gold letters, or in pale paint with dark ones */
  'painted-sign': (K, t, me) => {
    const h = me.tone ? t.h : 2.85;
    const deep = K.hex(0.37, 0.07, h);
    return [
      [
        K.hex(0.875, 0.03, h),
        K.hex(0.28, 0.055, h),
        K.hex(0.4, 0.05, h),
        '#fffaf0',
        K.hex(0.28, 0.055, h) + '40',
        deep,
        '#ffffff',
        `--ct:${deep};--cs:${K.hex(0.43, 0.05, h)};--w1:${K.hex(0.95, 0.02, h)};--w2:${K.hex(0.79, 0.04, h)};--w3:${K.hex(0.68, 0.045, h)};--go:${deep};--g2:#ffffff;--g3:#0000`,
      ],
      [
        deep,
        '#fcf2da',
        '#dde0c9',
        '#f9f0da',
        '#fcf2da40',
        '#f9f0da',
        K.hex(0.28, 0.06, h),
        `--ct:${K.hex(0.28, 0.06, h)};--cs:${K.hex(0.43, 0.05, h)};--w1:${K.hex(0.48, 0.085, h)};--w2:${K.hex(0.3, 0.06, h)};--w3:${K.hex(0.215, 0.045, h)};--go:#f3dca2;--g2:#8c6a2b;--g3:#0a1f17`,
      ],
    ];
  },

  'veg-crate': (K, t, me) => {
    const h = me.tone ? t.h : 2.75;
    const leaf = K.hex(0.35, 0.075, h);
    return [
      [
        '#dbb487',
        '#2c190b',
        '#533519',
        '#ebcda2',
        '#2c190b38',
        '#b0261a',
        '#ffffff',
        `--gn:${leaf};--lb:#f7e8cb;--gp:#8d6237;--gr:#7a4e2512;--ra:#d8412d`,
      ],
      [
        '#38261a',
        '#fcecd3',
        '#dfc8a9',
        '#4e3625',
        '#fcecd338',
        '#f58a6c',
        '#2b0e06',
        `--gn:${leaf};--lb:#efdcb9;--gp:#1d120a;--gr:#ffffff0a;--ra:#c23a28`,
      ],
    ];
  },

  'ledger-lines': (K, t, me) => {
    const h = me.tone ? t.h : 4.6;
    const paper = me.tone ? t.h : 3.1;
    return [
      [
        K.hex(0.945, 0.014, paper),
        K.hex(0.33, 0.11, h),
        K.hex(0.45, 0.07, h),
        '#ffffffb3',
        K.hex(0.33, 0.11, h) + '38',
        K.hex(0.36, 0.13, h),
        '#ffffff',
        `--kc:#171c26;--mg:#c8373a;--sp:${K.hex(0.37, 0.065, 2.9)};--s2:${K.hex(0.29, 0.055, 2.9)}`,
      ],
      [
        K.hex(0.235, 0.028, paper),
        '#eaf4ee',
        K.hex(0.82, 0.025, paper),
        '#ffffff14',
        '#eaf4ee33',
        '#eaf4ee',
        K.hex(0.235, 0.028, paper),
        `--kc:#c9a86a;--mg:#ea746a;--sp:${K.hex(0.42, 0.075, 2.9)};--s2:${K.hex(0.33, 0.06, 2.9)}`,
      ],
    ];
  },

  'panel-grid': (K, t, me) => {
    const main = me.tone ? K.hex(0.74, 0.13, t.h) : '#22b8ec';
    const inks = `--k1:${main};--k2:#ffda33;--k3:#ff6a57;--k4:#ffffff`;
    return [
      ['#fbf7ec', '#121212', '#474139', '#ffffff', '#121212', '#ffffff', '#121212', inks],
      ['#191a2c', '#fff9ea', '#d3cfdf', '#2a2c48', '#fff9ea40', '#ffffff', '#121212', inks],
    ];
  },
};
