/* The colours of the last four: page, words, quieter words, card, hairline, accent, words on it, and what each needs. */
import type { LastId, Palettes } from './types.ts';

export const LAST_PALETTES: Record<LastId, Palettes> = {
  /* oat paper and cream cards, tabs in four quiet colours */
  'two-tabs': (K, t, me) => {
    const deep = me.tone ? K.hex(0.42, 0.095, t.h) : '#1f5a40';
    const tabs = me.tone
      ? `--t1:${K.hex(0.6, 0.12, t.h)};--t2:${K.hex(0.74, 0.1, t.h + 0.9)};--t3:${K.hex(0.66, 0.07, t.h + 1.9)};--t4:${K.hex(0.6, 0.08, t.h - 1.1)}`
      : '--t1:#bf5b3d;--t2:#cf9b36;--t3:#7e9b73;--t4:#5e88a4';
    const paper = '--rl:#d6614f;--bl:#8fb0c44d;--oa:#93602f;--ob:#7a4b22;--ct:#22302a;--cs:#555b4c';
    return [
      ['#e4d9c5', '#22302a', '#515848', '#f8f1e2', '#22302a38', deep, '#fff9ec', `${tabs};${paper}`],
      ['#16201b', '#f3e9d6', '#c4beab', '#ece1cb', '#f3e9d633', deep, '#fff9ec', `${tabs};${paper}`],
    ];
  },

  /* print: off-white, ink, one strong colour */
  'small-site': (K, t, me) => {
    const own = !!me.tone;
    return [
      [
        '#f7f4ee',
        '#15130f',
        '#5d564c',
        '#ffffff',
        '#15130f3d',
        own ? K.hex(0.48, 0.17, t.h) : '#c5371a',
        '#ffffff',
        `--cb:${own ? K.hex(0.87, 0.06, t.h) : '#b5d4e6'};--ci:${own ? K.hex(0.48, 0.17, t.h) : '#c5371a'};--ck:#15130f`,
      ],
      [
        '#12100e',
        '#f6f1e8',
        '#c0b7a8',
        '#211d19',
        '#f6f1e83d',
        own ? K.hex(0.76, 0.14, t.h) : '#ff8562',
        '#1c0a04',
        `--cb:${own ? K.hex(0.3, 0.06, t.h) : '#22333f'};--ci:${own ? K.hex(0.76, 0.14, t.h) : '#ff8562'};--ck:#f6f1e8`,
      ],
    ];
  },

  /* graphite, brushed steel and molten metal */
  'cut-steel': (K, t, me) => {
    const hot = me.tone ? K.hex(0.76, 0.16, t.h) : '#ff8a1f';
    const rim = me.tone ? K.hex(0.2, 0.05, t.h) : '#280f00';
    const steel = `--ho:${hot};--ri:${rim};--ct:#f4f6f7;--cs:#c5ccd1`;
    return [
      ['#dfe3e5', '#171a1c', '#495156', '#2b3034', '#171a1c38', hot, rim, steel],
      ['#1a1d20', '#f2f4f5', '#bac1c6', '#2a2f33', '#ffffff2b', hot, rim, steel],
    ];
  },

  /* flat blocks of colour, all with dark words except the first */
  'block-bento': (K, t, me) => {
    const own = !!me.tone;
    const main = own ? K.hex(0.45, 0.15, t.h) : '#1d4ed0';
    const ink = own ? K.hex(0.25, 0.055, t.h) : '#10233f';
    const set = (a: string, b: string, c: string, d: string): string =>
      `--kb:${main};--ki:${ink};--k1:${a};--k2:${b};--k3:${c};--k4:${d}`;
    return [
      [
        '#fbf3e2',
        ink,
        '#4b566a',
        '#fffaf0',
        '#10233f30',
        '#ff7d66',
        ink,
        set('#ff7d66', '#8fd4ab', '#ffd566', '#c4aaf3'),
      ],
      [
        '#0b1424',
        '#f7efdf',
        '#b9c2d0',
        '#18263c',
        '#f7efdf2e',
        '#f57560',
        ink,
        set('#f57560', '#7fc59c', '#f0c556', '#b59ae6'),
      ],
    ];
  },
};
