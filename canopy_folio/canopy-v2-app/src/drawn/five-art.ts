/* Drawings of the five newest styles: gallery lamps, a crest, glass tubes, a running track. Plain shapes in the page's colours. */
import { art } from './art.ts';

const rep = (n: number, f: (i: number) => string): string =>
  Array.from({ length: n }, (_, i) => f(i)).join('');

/* ---- White room ---- */
/** A rail with three lamps and the light they throw on the wall. */
export const LAMPS = art(
  '0 0 390 230',
  '<defs><linearGradient id="wl" x2="0" y2="1"><stop stop-color="var(--gl)" stop-opacity=".95"/><stop offset=".55" stop-color="var(--gl)" stop-opacity=".34"/><stop offset="1" stop-color="var(--gl)" stop-opacity="0"/></linearGradient><linearGradient id="wm"><stop stop-color="#fff"/><stop offset=".5" stop-color="#e4e2de"/><stop offset="1" stop-color="#a9a6a1"/></linearGradient></defs>' +
    '<path fill="var(--rl)" d="M0 0h390v5H0z"/><path fill="var(--ink)" opacity=".5" d="M0 5h390v1.500H0z"/>' +
    [62, 195, 328]
      .map(
        (x) =>
          `<path fill="url(#wl)" d="M${x - 9} 31C${x - 26} 70 ${x - 74} 150 ${x - 92} 230h184C${x + 74} 150 ${x + 26} 70 ${x + 9} 31z"/><path fill="var(--rl)" d="M${x - 2} 6h4v7h-4z"/><rect x="${x - 10}" y="11" width="20" height="21" rx="2.500" fill="url(#wm)"/><ellipse cx="${x}" cy="32" rx="10" ry="2.400" fill="#fffdf4"/>`,
      )
      .join(''),
  'lmp',
);
/** For a page without a picture: three quiet shapes, like a study on paper. */
export const STUDY = art(
  '0 0 240 260',
  '<path fill="var(--s1)" d="M0 0h240v260H0z"/><path fill="var(--s2)" d="M50 34h66v66a66 66 0 0 0-66 66z"/><path fill="var(--s2)" d="M50 226a66 66 0 0 1 66-66v66z" /><path fill="var(--s3)" d="M130 226V146a32 32 0 0 1 64 0v80z"/><circle cx="162" cy="66" r="32" fill="var(--s4)"/>',
  '',
  ' preserveAspectRatio="xMidYMid slice"',
);

/* ---- Academic ---- */
const leaf = 'M0 0C-7-4-9-13-3-22 5-16 6-7 0 0z';
const branch = (side: 1 | -1): string =>
  `<g transform="scale(${side} 1)">` +
  '<path d="M4 60C38 58 62 34 64-6c0-16-4-30-11-42" fill="none" stroke="var(--a)" stroke-width="2"/>' +
  [
    [22, 57, 68],
    [38, 48, 48],
    [51, 35, 32],
    [60, 18, 16],
    [64, 0, 2],
    [63, -18, -10],
    [58, -34, -22],
  ]
    .map(
      ([x, y, r]) =>
        `<path d="${leaf}" transform="translate(${x} ${y}) rotate(${r! + 34})"/><path d="${leaf}" transform="translate(${x} ${y}) rotate(${r! - 38}) scale(.9)"/>`,
    )
    .join('') +
  '</g>';
/** Laurel round an open book. */
export const CREST = art(
  '-90 -66 180 140',
  `<g fill="var(--a)">${branch(1)}${branch(-1)}<path d="M-3 62h6l5 9-8-4-8 4z"/></g>` +
    '<g fill="none" stroke="var(--a)" stroke-width="2.200" stroke-linejoin="round"><circle r="44" stroke-width="1.400"/><path d="M0-12C-10-20-24-21-33-17v32c9-4 23-3 33 5 10-8 24-9 33-5v-32C24-21 10-20 0-12zM0-12v32"/>' +
    `<path stroke-width="1.200" d="${rep(4, (i) => `M-27 ${-9 + i * 6}c8-2 15-1 21 2M27 ${-9 + i * 6}c-8-2-15-1-21 2`)}"/><path d="M-14-26h28M-11-28v-9M-4-28v-9M4-28v-9M11-28v-9M-15-38h30L0-46z" stroke-width="1.600" opacity="0"/></g>`,
  'crs',
);
/** A line with a small flower in its middle. */
export const FLEUR = art(
  '-90 -10 180 20',
  '<path d="M-88 0h72M88 0H16" stroke="var(--a)" stroke-width="1"/><g fill="var(--a)"><path d="M0-9C4-5 4-2 0 1-4-2-4-5 0-9zM0 9C3 6 3 4 0 2-3 4-3 6 0 9z"/><path d="M2 0C6-5 11-4 11 0 11 3 6 4 2 1zM-2 0C-6-5-11-4-11 0-11 3-6 4-2 1z"/></g>',
  'flr2',
);
/** The corner of the frame. */
export const CORNER =
  "<g fill='none' stroke='currentColor' stroke-width='1.300'><path d='M2 30C2 12 12 2 30 2M8 30C8 17 17 8 30 8'/><path d='M12 12c6-1 10 3 9 9-6 1-10-3-9-9z' fill='currentColor' stroke='none'/><circle cx='26' cy='14' r='1.800' fill='currentColor' stroke='none'/><circle cx='14' cy='26' r='1.800' fill='currentColor' stroke='none'/></g>";

/* ---- Tube amp ---- */
const tube = (x: number): string =>
  `<g transform="translate(${x} 0)"><ellipse cx="0" cy="66" rx="58" ry="72" fill="url(#tg)"/><path fill="#5d5a55" d="M-17 128h34v14h-34z"/><path fill="#b9b3a6" d="M-19 124h38v7h-38z"/>` +
  '<path d="M-22 124V46c0-17 9-26 18-29V8h8v9c9 3 18 12 18 29v78z" fill="#ffb24a24" stroke="#f5dcb466" stroke-width="1.500"/>' +
  '<path d="M-22 58V46c0-17 9-26 18-29V8h8v9c9 3 18 12 18 29v12z" fill="#0f0c0a99"/>' +
  '<path fill="#33271a" stroke="#c98a35" stroke-width="1.200" d="M-14 60h28v50h-28z"/><path fill="none" stroke="#ff9a2b" stroke-width="6" stroke-opacity=".5" d="M-7 105V66H7v39"/><path fill="none" stroke="#ffe2a0" stroke-width="2.400" d="M-7 105V66H7v39"/>' +
  '<path d="M-17 118V50c0-10 4-17 9-21" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/></g>';
/** Four glowing tubes. */
export const TUBES = art(
  '0 0 390 142',
  `<defs><radialGradient id="tg"><stop stop-color="#ff9a2b" stop-opacity=".8"/><stop offset="1" stop-color="#ff7a10" stop-opacity="0"/></radialGradient></defs><path fill="#120a05" d="M0 0h390v142H0z"/>${[52, 147, 243, 338].map(tube).join('')}`,
  '',
  ' preserveAspectRatio="xMidYMid slice"',
);
/** Three knobs, each turned a little further. */
export const KNOBS = art(
  '0 0 300 84',
  '<defs><radialGradient id="kn" cx=".38" cy=".3"><stop stop-color="#fffbea"/><stop offset=".7" stop-color="#d8cba6"/><stop offset="1" stop-color="#8f7c4c"/></radialGradient></defs>' +
    [-120, -20, 65]
      .map(
        (r, i) =>
          `<g transform="translate(${50 + i * 80} 42)"><g stroke="#2a1b08" stroke-width="1.800">${rep(11, (k) => `<path d="M0-38v6" transform="rotate(${-150 + k * 30})"/>`)}</g><circle r="27" cy="3" fill="#0005"/><circle r="26" fill="#3a2a12"/><circle r="24" fill="url(#kn)"/><path d="M0-22v15" stroke="#1d1207" stroke-width="3" stroke-linecap="round" transform="rotate(${r})"/></g>`,
      )
      .join('') +
    '<g transform="translate(272 42)"><circle r="17" fill="#3a2a12"/><circle r="14.500" fill="#d8b566"/><circle r="11" fill="var(--jw)"/><circle r="4.500" cx="-3" cy="-4" fill="#fff" opacity=".75"/></g>',
  'kbs',
);
export const LAMP = '<i class="lm9" aria-hidden="true"></i>';

/* ---- Neon lime ---- */
/** The bend of a running track. */
export const TRACK = art(
  '0 0 390 300',
  `<g fill="none" stroke="var(--ln9)" stroke-width="1.500">${rep(4, (i) => `<path d="M-20 ${238 + i * 22}C120 ${206 + i * 20} 240 ${196 + i * 18} 300 ${150 + i * 14}S330 ${40 + i * 6} 420 ${20 - i * 6}"/>`)}</g>` +
    '<path fill="none" stroke="var(--li)" stroke-width="3" stroke-linecap="round" d="M-20 296C130 262 268 254 330 196S352 74 420 46"/>',
  'trk',
  ' preserveAspectRatio="none"',
);
/** Three strokes, like tape on a shoe. */
export const TAPE = art(
  '0 0 46 26',
  '<path fill="var(--li)" d="M12 0h8L8 26H0zM25 0h8L21 26h-8zM38 0h8L34 26h-8z"/>',
  'tp9',
);
