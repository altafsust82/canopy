/* Drawings of the three styles for writers, trades and care: a cloth-bound book, tools on a wall, river stones. */
import { art } from './art.ts';

/* ---- First edition ---- */
/** A book that stands on the page. The front cover is empty: a picture or two letters go on it. */
export const BOOK = art(
  '0 0 300 366',
  '<defs><linearGradient id="bs7"><stop stop-color="#0006"/><stop offset=".3" stop-color="#fff2"/><stop offset=".8" stop-color="#0000"/><stop offset="1" stop-color="#0005"/></linearGradient><linearGradient id="bp7" y2="1"><stop stop-color="#fffdf6"/><stop offset="1" stop-color="#d8ccb4"/></linearGradient><radialGradient id="bg7"><stop stop-color="#000" stop-opacity=".42"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>' +
    '<ellipse cx="104" cy="332" rx="118" ry="15" fill="url(#bg7)"/><ellipse cx="176" cy="331" rx="100" ry="11" fill="url(#bg7)" transform="rotate(-7 176 331)"/>' +
    /* the ribbon hangs out below */
    '<path fill="var(--rb)" d="M70 322l15-2 9 36-10-6-6 10z"/><path fill="#0003" d="M70 322l15-2 2 9-15 3z"/>' +
    /* back board, pages, spine and front board */
    '<path fill="var(--cl)" d="M22 34L216 10l40 9v6L62 48z"/><path fill="#0003" d="M22 34L216 10l40 9v6L62 48z"/><path fill="url(#bp7)" d="M31 35L214 13l34 7L64 43z"/><g stroke="#0002" stroke-width=".7"><path d="M40 37L223 15M48 39L231 17M56 41L239 18.500"/></g>' +
    '<path fill="var(--cl)" d="M20 38q0-4 4-4l36 9.800v296L24 331q-4-1-4-5z"/><path fill="url(#bs7)" d="M20 38q0-4 4-4l36 9.800v296L24 331q-4-1-4-5z"/><g stroke="var(--gd)" stroke-width="1.500" opacity=".9"><path d="M20 60l40 10M20 64l40 10M20 300l40 9M20 304l40 9"/></g>' +
    '<path fill="var(--cl)" d="M60 43.800L252 20.200q4 0 4 4V312q0 4-4 4.500L60 340z"/>',
  '',
);
/** Three small stars. */
export const STARS = art(
  '0 0 90 16',
  `<g fill="var(--rb)">${[12, 45, 78]
    .map(
      (x) =>
        `<path d="M${x} 1l2 5 5.400.3-4.200 3.400 1.400 5.300-4.600-3-4.600 3 1.400-5.300L${x - 7.4} 6.300 ${x - 2} 6z"/>`,
    )
    .join('')}</g>`,
  'st7',
);
/** The corner of the sheet, turned up. */
export const CURL = art(
  '0 0 150 150',
  '<defs><linearGradient id="cu7" x1=".25" y1=".2" x2=".72" y2=".78"><stop stop-color="var(--bg)"/><stop offset=".34" stop-color="#fff"/><stop offset=".62" stop-color="#e9e2d4"/><stop offset="1" stop-color="#a39a89"/></linearGradient><linearGradient id="cv7" x1=".4" y1=".4" x2="1" y2="1"><stop stop-color="#0007"/><stop offset=".5" stop-color="#0000"/></linearGradient></defs>' +
    '<path fill="var(--un)" d="M150 8C140 62 92 118 6 150h144z"/><path fill="url(#cv7)" d="M150 8C140 62 92 118 6 150h144z"/>' +
    '<path fill="url(#cu7)" d="M150 4C146 40 116 62 70 70 72 104 46 138 2 150 76 138 146 82 150 4z"/>',
  'cl7',
);

/* ---- Pegboard ---- */
const HAMMER =
  '<path d="M2 32C9 14 22 8 36 8h6V4h14v28H42v-5h-5v9H23V25C15 24 8 27 2 32zM24 38h12l3 104a9 9 0 0 1-18 0z"/>';
const SPANNER =
  '<path fill-rule="evenodd" d="M21 4A20 20 0 0 0 20 41l-2 78a14 14 0 1 0 24 0l-2-78A20 20 0 0 0 39 4v20l-9 6-9-6zm9 118a7 7 0 1 0 .1 0z"/>';
const PLIERS =
  '<path d="M28 3C19 16 16 32 22 48h16c6-16 3-32-6-45v32h-4z"/><path fill="none" stroke="currentColor" stroke-width="10.500" stroke-linecap="round" d="M25 58C7 84 9 112 15 144M35 58c18 26 16 54 10 86"/><circle cx="30" cy="54" r="12"/><circle cx="30" cy="54" r="4.200" fill="var(--hole)"/>';
const DRIVER =
  '<path d="M25 2h10l1 9-3 4v55h-6V15l-3-4zM22 70h16l2 9v9H20v-9zM18 90h24v46q0 12-12 12T18 136z"/><path d="M25 96v40M30 96v42M35 96v40" stroke="var(--hole)" stroke-width="2.400" stroke-linecap="round"/>';
const BRUSH =
  '<path d="M26 4h8l2 54h-12zM12 60h36v16H12zM12 80h36c0 22-3 42-6 64l-5-8-5 12-6-12-6 10-4-10C14 118 12 100 12 80z"/>';
const SAW =
  '<path d="M20 2h22l3 100H16l-5-7 5-7-5-7 5-7-5-7 5-7-5-7 5-7-5-7 5-7-5-7 6-7-5-7zM14 106h33v30q0 12-12 12H26q-12 0-12-12zm9 9v18h14v-18z" fill-rule="evenodd"/>';
/** One tool in a square, for a row. */
export const TOOLS = [DRIVER, PLIERS, SPANNER, HAMMER, BRUSH, SAW].map(
  (t) =>
    `<i class="to7" aria-hidden="true"><svg viewBox="-46 -1 152 152"><g fill="currentColor" transform="rotate(42 30 75)">${t}</g></svg></i>`,
);
const hook = (x: number, y: number): string =>
  `<g transform="translate(${x} ${y})"><circle r="7.500" cy="1" fill="#0006"/><circle r="6.500" fill="url(#hk7)"/><path d="M2.500 3v17" stroke="#0006" stroke-width="6" stroke-linecap="round"/><path d="M0 0v18" stroke="url(#hl7)" stroke-width="5.500" stroke-linecap="round"/></g>`;
const METAL =
  '<defs><radialGradient id="hk7" cx=".35" cy=".3"><stop stop-color="#fff"/><stop offset=".6" stop-color="#b9c2ca"/><stop offset="1" stop-color="#5d6973"/></radialGradient><linearGradient id="hl7" gradientUnits="userSpaceOnUse" x1="-3" x2="3"><stop stop-color="#eef2f5"/><stop offset="1" stop-color="#76828c"/></linearGradient></defs>';
/** The two hooks that hold the picture. */
export const HOOKS = art('0 0 350 44', METAL + hook(38, 12) + hook(312, 12), 'hk7');
/** For a page without a picture: a tape measure pulled out, and four tools below it. */
export const BENCH = art(
  '0 0 350 262',
  METAL +
    '<g filter="drop-shadow(0 6px 5px #0007)"><path fill="var(--am)" d="M60 24h278v28H60z"/><path fill="#ffffff40" d="M60 24h278v6H60z"/>' +
    `<path stroke="#1d2a35" stroke-width="1.500" d="${Array.from({ length: 34 }, (_, i) => `M${72 + i * 7.8} 24v${i % 5 ? 7 : 14}`).join('')}"/>` +
    '<path fill="#c4ccd3" d="M334 20h11v42l-5 3-6-4z"/><circle cx="339.500" cy="30" r="1.800" fill="#4a5762"/><circle cx="339.500" cy="44" r="1.800" fill="#4a5762"/>' +
    '<path fill="var(--am)" d="M4 22Q4 2 24 2h26q22 0 22 22v36H12q-8 0-8-8z"/><path fill="#ffffff38" d="M4 22Q4 2 24 2h26q22 0 22 22v2Q70 9 50 9H24Q6 9 4 26z"/><circle cx="37" cy="31" r="20" fill="#1d2a35"/><circle cx="37" cy="31" r="14" fill="#31424f"/><path fill="#1d2a35" d="M58 52h16v8H58z"/></g>' +
    `<g fill="#f6f3ea" color="#f6f3ea" filter="drop-shadow(3px 7px 4px #0008)">${[
      HAMMER,
      SPANNER,
      PLIERS,
      DRIVER,
    ]
      .map((t, i) => `<g transform="translate(${14 + i * 88} 104)">${t}</g>`)
      .join('')}</g>` +
    [44, 132, 220, 308].map((x) => hook(x, 88)).join(''),
  'bn7',
);

/* ---- River stones ---- */
/** Three stones on raked sand, with a low sun. */
export const CAIRN = art(
  '0 0 390 330',
  '<defs><linearGradient id="r17" x2=".4" y2="1"><stop stop-color="var(--s1)"/><stop offset="1" stop-color="var(--s2)"/></linearGradient><linearGradient id="r27" x2=".4" y2="1"><stop stop-color="var(--s3)"/><stop offset="1" stop-color="var(--s4)"/></linearGradient></defs>' +
    '<circle cx="292" cy="78" r="44" fill="var(--sn)"/>' +
    `<g fill="none" stroke="var(--rk)" stroke-width="2" stroke-linecap="round">${[0, 1, 2, 3, 4]
      .map(
        (i) =>
          `<path d="M${188 - 118 - i * 26} ${258 + i * 3}C${70 - i * 26} ${226 - i * 8} ${306 + i * 26} ${226 - i * 8} ${306 + i * 26} ${258 + i * 3}S${70 - i * 26} ${296 + i * 13} ${70 - i * 26} ${258 + i * 3}z" opacity="${1 - i * 0.14}"/>`,
      )
      .join('')}</g>` +
    '<ellipse cx="190" cy="272" rx="112" ry="12" fill="#2c3a2822"/>' +
    '<path fill="url(#r17)" d="M86 236c0-28 48-42 106-42s104 16 104 42-44 38-106 38S86 262 86 236z"/><path fill="url(#r27)" d="M112 164c4-24 44-34 84-32s80 14 78 38-42 30-84 29-82-12-78-35z"/><path fill="url(#r17)" d="M144 108c2-18 28-28 54-27s46 13 44 30-26 24-52 23-48-8-46-26z"/>' +
    '<g fill="none" stroke="#fff" stroke-opacity=".34" stroke-width="5" stroke-linecap="round"><path d="M112 224c12-12 40-17 66-18M136 158c10-8 28-11 44-12M162 100c6-5 16-7 25-7"/></g>',
  'cr7',
);
/** Hills at the foot of the page. */
export const HILLS = art(
  '0 0 390 150',
  '<path fill="var(--h1)" d="M0 34C70 14 120 52 190 50S320 4 390 22v128H0z"/><path fill="var(--h2)" d="M0 74c70-18 130 26 200 20S330 44 390 52v98H0z"/><path fill="var(--h3)" d="M0 104c90-22 160 22 240 24s110-14 150-20v42H0z"/>',
  'hi7',
  ' preserveAspectRatio="none"',
);
const line = (d: string): string =>
  `<svg class="li7" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
/** Quiet drawings for the rows: a cup, two chairs, a leaf, a window, a wave, a lamp. */
export const QUIET = [
  '<path d="M8 20h27v10a11 11 0 0 1-11 11h-5A11 11 0 0 1 8 30zM35 23h3a5 5 0 0 1 0 11h-4M18 14c-3-4 3-5 0-9M26 14c-3-4 3-5 0-9"/>',
  '<path d="M5 25L3 11q0-4 4-4h2q3 0 4 4l2 14M4 25h15q2 0 2 3H7q-3 0-3-3zM7 28v13M19 28v13M43 25l2-14q0-4-4-4h-2q-3 0-4 4l-2 14M44 25H29q-2 0-2 3h14q3 0 3-3zM41 28v13M29 28v13"/>',
  '<path d="M12 36C6 20 18 8 40 8c1 22-10 34-28 28zM7 42C14 32 22 24 31 17M19 28v-9M24 23v-8"/>',
  '<path d="M11 40V21a13 13 0 0 1 26 0v19M7 40h34M24 8v32M11 25h26"/>',
  '<path d="M5 18c6-6 12-6 19 0s13 6 19 0M5 27c6-6 12-6 19 0s13 6 19 0M5 36c6-6 12-6 19 0s13 6 19 0"/>',
  '<path d="M16 8h16l6 17H10zM24 25v15M15 40h18M31 25v6"/>',
].map(line);
