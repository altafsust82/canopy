/* The colours of the five newest styles. */
import type { FiveId, Palettes } from './types.ts';

export const FIVE_PALETTES: Record<FiveId, Palettes> = {
  /* a white wall by day, the same room in the evening */
  'white-room': (K, t, me) => {
    const own = !!me.tone;
    const study = own
      ? `--s1:${K.hex(0.86, 0.03, t.h)};--s2:${K.hex(0.4, 0.1, t.h)};--s3:${K.hex(0.62, 0.09, t.h + 0.5)};--s4:${K.hex(0.74, 0.1, t.h - 0.6)}`
      : '--s1:#d9cdbd;--s2:#25282b;--s3:#7d8b91;--s4:#b4532f';
    const dot = own ? K.hex(0.55, 0.19, t.h) : '#c8281c';
    return [
      [
        '#f1efeb',
        '#1b1b1a',
        '#57544f',
        '#fdfcfa',
        '#1b1b1a33',
        '#1b1b1a',
        '#ffffff',
        `${study};--gl:#ffffff;--rl:#c3c0ba;--fl:#bdb7ae;--rd9:${dot};--fk:#1b1b1a;--mt:#fdfcfa`,
      ],
      [
        '#26282b',
        '#f4f1ea',
        '#c2beb5',
        '#34373b',
        '#f4f1ea38',
        '#f4f1ea',
        '#1b1b1a',
        `${study};--gl:#ffe6b8;--rl:#5c6066;--fl:#17181a;--rd9:${dot};--fk:#0d0e0f;--mt:#f3efe6`,
      ],
    ];
  },

  /* one loud colour, black and paper */
  'swiss-poster': (K, t, me) => {
    const loud = me.tone ? K.hex(0.83, 0.16, t.h) : '#f7e600';
    const more = `--ye:${loud};--yi:#111111`;
    return [
      ['#f6f4ec', '#111111', '#55524a', '#e9e6da', '#11111140', '#111111', '#ffffff', more],
      ['#121212', '#f6f4ec', '#c4c0b4', '#242424', '#f6f4ec3d', loud, '#111111', more],
    ];
  },

  /* parchment and oxblood, or a library at night */
  parchment: (K, t, me) => {
    const own = !!me.tone;
    return [
      [
        '#f1e8d6',
        '#2a1d16',
        '#5e4a3c',
        '#f9f2e3',
        '#2a1d1640',
        own ? K.hex(0.36, 0.1, t.h) : '#6b1420',
        '#fdf3e0',
        '--pg9:#e7dbc4',
      ],
      [
        '#1e1713',
        '#f3e7cf',
        '#cbb99c',
        '#2b211b',
        '#f3e7cf38',
        own ? K.hex(0.8, 0.09, t.h) : '#e3a49a',
        '#2b0d10',
        '--pg9:#17110e',
      ],
    ];
  },

  /* black tolex and gold, or the pale one from the fifties */
  'tube-amp': (K, t, me) => {
    const jewel = me.tone ? K.hex(0.62, 0.2, t.h) : '#f0321e';
    const lamp = me.tone ? K.hex(0.82, 0.15, t.h) : '#ffb52e';
    const more = `--jw:${jewel};--lm:${lamp};--ct:#f3e3bd;--cs:#d3bf93;--gd:#c79a45`;
    return [
      [
        '#e6dabd',
        '#2b1c0d',
        '#5f4a2f',
        '#1b1511',
        '#2b1c0d3d',
        '#1b1511',
        '#f6e6c0',
        `${more};--g9:#b79c62;--g8:#a3874c`,
      ],
      [
        '#161310',
        '#f3e3bd',
        '#cdb98e',
        '#0f0c0a',
        '#f3e3bd30',
        '#e0b75f',
        '#1d1206',
        `${more};--g9:#2f2618;--g8:#1b160f`,
      ],
    ];
  },

  /* a running track at night, or in the morning */
  'neon-lime': (K, t, me) => {
    const lime = me.tone ? K.hex(0.88, 0.19, t.h) : '#b9f52a';
    const more = `--li:${lime};--ct:#f5f7f0;--cs:#c2c8b8`;
    return [
      [
        '#eef0e8',
        '#10130c',
        '#4d5346',
        '#1a1d17',
        '#10130c33',
        '#10130c',
        '#f5f7f0',
        `${more};--ln9:#10130c26`,
      ],
      ['#0c0f0d', '#f5f7f0', '#bac1b1', '#1b1f1b', '#f5f7f030', lime, '#0c0f05', `${more};--ln9:#ffffff24`],
    ];
  },
};
