/* Light and dark. A page can be one of them, follow the visitor's phone ("auto"), or stay as it was drawn. */
import { DARK as DRAWN_DARK, IDS as DRAWN, V as DRAWN_PALETTES } from '../drawn/index.ts';
import type { DrawnId, Palette, Palettes } from '../drawn/types.ts';
import { hex } from './colour.ts';
import type { Me, Tint } from './types.ts';

export type FourId = 'linen' | 'menu' | 'cubist' | 'clinic';
/** The styles whose colours are a set of seven, one for light and one for dark. */
export type SetId = FourId | DrawnId;
export const FOUR: readonly FourId[] = ['linen', 'menu', 'cubist', 'clinic'];
export const SETS: readonly SetId[] = [...FOUR, ...DRAWN];
export const isSet = (id: string): id is SetId => (SETS as readonly string[]).includes(id);

/** 1: drawn dark, so it starts dark. */
export const DARK: Readonly<Record<string, 0 | 1>> = {
  photo: 0,
  trade: 1,
  wall: 0,
  cinema: 1,
  linen: 0,
  menu: 0,
  cubist: 0,
  clinic: 0,
  ...DRAWN_DARK,
};
export const isDark = (id: string, me: Me): boolean =>
  me.shade === 'dark' || (me.shade !== 'light' && !!DARK[id]);

/* The first styles were drawn in one shade only. These rules turn them over. S1 is written twice so that it wins. */
const S1 = '.fnt.fnt';
const LIGHT: Record<string, string> = {
  photo: `${S1}{background:linear-gradient(var(--c) 0 60%,var(--s) 60%)}${S1} .bd{background:linear-gradient(var(--c) 0 36px,var(--s) 36px);color:#180b12}${S1} :is(.r,.t){background:#fff;color:#180b12;box-shadow:0 0 0 1px #180b120a,0 12px 26px -14px #180b124d}${S1} :is(small,dt){color:#5d4f57}`,
  trade: `${S1}{background:#f6f1ea;color:#180b12}${S1} .gl{background:#fff;color:#180b12;box-shadow:inset 0 0 0 1.5px #180b1221}${S1} .gl small{color:#5b5358}${S1} .rw,${S1} .inf,${S1} .big>*{box-shadow:0 0 0 1px #180b1212,0 16px 28px -20px #180b1273}`,
  cinema: `${S1}{background:#f7f1ea;color:#1d1311}${S1}.lens{background:radial-gradient(ellipse 88% 40% at 96% 11%,#ffd9a8,transparent 74%),radial-gradient(ellipse 84% 36% at 84% 36%,color-mix(in srgb,var(--g1) 26%,transparent),transparent 76%),radial-gradient(ellipse 84% 30% at 0% 69%,color-mix(in srgb,var(--g2) 20%,transparent),transparent 78%),#f7f1ea}${S1} .sh .tt{color:#f7eadb}${S1} .sv>*{border-color:#1d131133}${S1} .gs>*{background:#fff;box-shadow:inset 0 0 0 1px #1d13111f}${S1} :is(.gs small,dt){color:#5b4c47}${S1} .so>*{background:#1d1311;color:#f7eadb}${S1} .br>*{color:#f7eadb}`,
};
const NIGHT: Record<string, string> = {
  photo: `${S1}{background:var(--c);--gs:var(--c);--gc:#ffffff1c}${S1} .bd{background:radial-gradient(ellipse 95% 58% at 100% 50%,color-mix(in srgb,var(--g1) 50%,transparent),transparent 82%),var(--c);color:#fff}${S1} :is(.r,.t){background:#ffffff1c;box-shadow:inset 0 0 0 1px #ffffff2e;color:#fff}${S1} .act :is(span,a){color:#180b12}${S1} :is(.bd small,dt){color:#ffffffd9}`,
  wall: `${S1}{background:#171412;color:#f3ece4}${S1} .nm{color:inherit}${S1} :is(.jb,.un,.ls small,dt){color:#cfc3b8}${S1} .bt{background:#f3ece4;color:#171412!important}${S1} .bt.lt{background:none;color:#f3ece4!important;box-shadow:inset 0 0 0 1px #f3ece466}${S1} .ls,${S1} .ls>*{border-color:#f3ece43d}${S1} .so>*{background:#f3ece4;color:#171412!important}${S1} .lit{background:linear-gradient(#2a2420,#1d1916 62%,#171412)}${S1} .lit::before{opacity:.16}${S1} .lit::after{background:linear-gradient(#17141200,#171412)}`,
};

const SET_COLOURS: Record<SetId, Palettes> = {
  ...DRAWN_PALETTES /* the four: page, words, quieter words, card, hairline, accent, words on the accent */,
  linen: (K, t, me) => [
    [
      '#e9dcc7',
      '#2e1d14',
      '#5f4837',
      '#f6eddd',
      '#2e1d1459',
      me.tone ? K.hex(0.44, 0.12, t.h) : '#a3451d',
      '#fffaf2',
    ],
    [
      '#231913',
      '#f3e6d3',
      '#cfbca6',
      '#31241b',
      '#f3e6d34d',
      me.tone ? K.hex(0.76, 0.11, t.h) : '#e39263',
      '#22140c',
    ],
  ],
  menu: (K, t, me) => [
    ['#f6ecda', '#2b1a12', '#65503f', '#fbf5e8', '#2b1a1266', me.tone ? t.c : '#2b1a12', '#fbf5e8'],
    [
      '#1c130e',
      '#f4e7d0',
      '#cbb99f',
      '#281c15',
      '#f4e7d059',
      me.tone ? K.hex(0.82, 0.09, t.h) : '#f0dcb8',
      '#23150d',
    ],
  ],
  cubist: (K, t, me) => [
    [
      '#f3ead9',
      '#14110f',
      '#4f463e',
      '#e8dcc4',
      '#14110f33',
      me.tone ? K.hex(0.42, 0.17, t.h) : '#1f3fb0',
      '#ffffff',
    ],
    [
      '#15130f',
      '#f6eddc',
      '#cfc3b0',
      '#26221b',
      '#f6eddc40',
      me.tone ? K.hex(0.8, 0.12, t.h) : '#8fa8ff',
      '#0d1020',
    ],
  ],
  clinic: (K, t, me) => {
    const h = me.tone ? t.h : 2.98;
    return [
      [
        K.hex(0.98, 0.013, h),
        K.hex(0.31, 0.055, h),
        K.hex(0.43, 0.05, h),
        '#ffffff',
        K.hex(0.31, 0.055, h) + '26',
        K.hex(0.37, 0.075, h),
        '#ffffff',
      ],
      [
        K.hex(0.2, 0.03, h),
        K.hex(0.95, 0.02, h),
        K.hex(0.83, 0.035, h),
        K.hex(0.265, 0.04, h),
        K.hex(0.95, 0.02, h) + '33',
        K.hex(0.86, 0.09, h),
        K.hex(0.2, 0.04, h),
      ],
    ];
  },
};

/** Cards of glass let the page through. */
const thin = (p: Palette): Palette => p.with(3, `color-mix(in srgb,${p[3]} 80%,transparent)`) as Palette;
const variables = ([page, ink, soft, card, line, accent, onAccent, extra]: Palette): string =>
  `.fnt{--bg:${page};--ink:${ink};--soft:${soft};--cd:${card};--hl:${line};--a:${accent};--at:${onAccent}` +
  `${extra ? ';' + extra : ''}}`;
const when = (scheme: 'light' | 'dark', css = ''): string =>
  css ? `@media(prefers-color-scheme:${scheme}){${css}}` : '';

/** The rules for the shade this page has. */
export const shade = (id: string, me: Me, tint: Tint): string => {
  if (isSet(id)) {
    const [light, dark] = SET_COLOURS[id]({ hex }, tint, me).map((p) =>
      variables(me.skin === 'glass' ? thin(p) : p),
    ) as [string, string];
    return me.shade === 'auto' ? light + when('dark', dark) : isDark(id, me) ? dark : light;
  }
  if (me.shade === 'light') return LIGHT[id] ?? '';
  if (me.shade === 'dark') return NIGHT[id] ?? '';
  return me.shade === 'auto' ? when('light', LIGHT[id]) + when('dark', NIGHT[id]) : '';
};

/** The colour behind the page, in light and in dark. `own`: what a Trade page is painted in. */
export const behind = (id: string, me: Me, tint: Tint, own: string): [light: string, dark: string] => {
  if (id === 'photo') return [tint.soft, tint.c];
  if (isSet(id)) {
    const [light, dark] = SET_COLOURS[id]({ hex }, tint, me);
    return [light[0], dark[0]];
  }
  if (id === 'trade') return ['#f6f1ea', own];
  return id === 'wall' ? ['#f8f6f2', '#171412'] : ['#f7f1ea', '#0f0b0c'];
};
