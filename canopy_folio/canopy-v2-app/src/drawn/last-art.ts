/* Drawings of the last four. The sparks were drawn in Figma; the rest are plain shapes. */
import { art } from './art.ts';

/** A brass paper clip. */
export const CLIP = art(
  '0 0 30 78',
  '<path d="M22 22v36a8 8 0 0 1-16 0V14a10 10 0 0 1 20 0v46" fill="none" stroke="#5d4417" stroke-width="4.6" stroke-linecap="round"/><path d="M22 22v36a8 8 0 0 1-16 0V14a10 10 0 0 1 20 0v46" fill="none" stroke="#c79a4b" stroke-width="3" stroke-linecap="round"/><path d="M6.600 50V14a9.400 9.400 0 0 1 9-9.400" fill="none" stroke="#f6dea2" stroke-width="1" stroke-linecap="round"/>',
  'clp',
);

const ray = (to: string, w: number): string => {
  const [x, y] = to.split(' ').map(Number) as [number, number];
  const [cx, cy] = [360, 288];
  const d = Math.hypot(x - cx, y - cy);
  const [ox, oy] = [((y - cy) / d) * w, ((cx - x) / d) * w];
  const [sx, sy] = [cx + ((x - cx) / d) * 20, cy + ((y - cy) / d) * 20];
  const p = (n: number): string => n.toFixed(0);
  return `M${p(sx + ox)} ${p(sy + oy)}L${x} ${y}L${p(sx - ox)} ${p(sy - oy)}zM${x - 2.5} ${y}a2.500 2.500 0 1 0 5 0a2.500 2.500 0 1 0-5 0`;
};
const HOT = [
  '105 259',
  '129 219',
  '105 170',
  '177 167',
  '165 103',
  '223 112',
  '253 70',
  '312 101',
  '373 133',
];
const PALE = [
  '161 282',
  '189 254',
  '163 209',
  '216 208',
  '215 163',
  '258 153',
  '285 143',
  '331 139',
  '355 189',
];
/** A torch cutting a steel plate. */
export const SPARKS = art(
  '0 0 720 440',
  '<path fill="#14181b" d="M0 0h720v440H0z"/><circle cx="360" cy="298" r="190" fill="var(--ho)" opacity=".09"/><circle cx="360" cy="298" r="100" fill="var(--ho)" opacity=".13"/>' +
    '<path fill="#a1adb4" d="M0 297h720v14H0z"/><path fill="#64727c" d="M0 311h720v34H0z"/><path fill="#3e4b54" d="M0 345h720v9H0z"/><path fill="#0d1012" d="M0 354h720v86H0z"/>' +
    `<path fill="var(--ho)" d="${HOT.map((x) => ray(x, 1.7)).join('')}"/><path fill="#ffe3a0" d="${PALE.map((x) => ray(x, 1.1)).join('')}"/>` +
    '<path fill="#35414a" d="M680-71L456 153l-36 36 36 36L756-75z"/><path fill="#4b5963" d="M680-71L420 189l13 13L706-71z"/><path fill="#253039" d="M756-71L456 225l-9-9L734-71z"/>' +
    '<path fill="#bf904c" d="M420 183l42 42-24 24-42-42z"/><path fill="#e2b76c" d="M420 183l12 12-24 24-12-12z"/><path fill="#8c6638" d="M452 215l10 10-24 24-10-10z"/>' +
    '<path fill="#7f8a90" d="M400 215l30 30-48 40-12-12z"/><path fill="#46535c" d="M416 231l14 14-48 40-6-6z"/><path fill="#d5a15a" d="M370 271l14 14-16 15-11-11z"/>' +
    '<circle cx="360" cy="298" r="24" fill="#9c451e"/><circle cx="360" cy="298" r="18" fill="var(--ho)"/><path fill="#fff8dc" d="M360 278l4 13 10-6-5 10 12 3-13 4 5 10-9-5-4 12-4-13-10 6 5-10-13-4 14-4-6-10 10 6z"/>',
  '',
  ' preserveAspectRatio="xMidYMid slice"',
);

const petal = 'M50 50C28 44 14 28 12 12 28 14 44 28 50 50z';
const turn = (d: string, n: number, by: number): string =>
  Array.from({ length: n }, (_, i) => `<path d="${d}" transform="rotate(${i * by} 50 50)"/>`).join('');
const arcs = [96, 72, 48, 24]
  .map((r, i) => `<circle cx="0" cy="100" r="${r}"${i % 2 ? ' fill="var(--pc)"' : ''}/>`)
  .join('');
/** One big shape for each block: a quarter of a circle, petals, a rainbow, a sun. */
export const SHAPES = [
  art('0 0 100 100', '<circle cx="0" cy="100" r="92"/>', 'geo'),
  art('0 0 100 100', turn(petal, 4, 90), 'geo gi'),
  art('0 0 100 100', arcs, 'geo'),
  art('0 0 100 100', turn('M50 50l-3-46h6z', 18, 20) + '<circle cx="50" cy="50" r="21"/>', 'geo'),
];

/* quarters of a circle on a grid: each letter says which corner it grows from */
const corner: Record<string, string> = {
  a: 'M0 0h50A50 50 0 0 1 0 50z',
  b: 'M50 0v50A50 50 0 0 1 0 0z',
  c: 'M50 50H0A50 50 0 0 1 50 0z',
  d: 'M0 50V0A50 50 0 0 1 50 50z',
};
const quarters = (rows: string[]): string =>
  rows
    .flatMap((row, y) =>
      [...row].map(
        (k, x) =>
          `<path fill="${(x + y) % 2 ? 'var(--ki)' : 'var(--k3)'}" d="M${x * 50} ${y * 50}h50v50h-50z"/><path fill="${(x + y) % 2 ? 'var(--k3)' : 'var(--ki)'}" transform="translate(${x * 50} ${y * 50})" d="${corner[k]}"/>`,
      ),
    )
    .join('');
export const QUARTERS = art('0 0 200 200', quarters(['cdcd', 'baba', 'dcdc', 'abab']));
/** For a page without any picture: a wide pattern in all its colours. */
export const PATTERN = art(
  '0 0 400 200',
  '<path fill="var(--k1)" d="M0 0h100v100H0z"/><circle cx="50" cy="50" r="36" fill="#fff6e4"/><path fill="var(--k3)" d="M100 0h100v100H100z"/><path fill="var(--ki)" d="M100 0h100a100 100 0 0 1-100 100z"/><path fill="var(--k2)" d="M200 0h100v100H200z"/><path fill="#fff6e4" d="M200 100a50 50 0 0 1 100 0zM200 50a50 50 0 0 1 100 0z"/><path fill="var(--ki)" d="M300 0h100v100H300z"/>' +
    `<g fill="var(--k1)" transform="translate(300)">${turn(petal, 4, 90)}</g>` +
    '<path fill="var(--k4)" d="M0 100h100v100H0z"/><path fill="var(--ki)" d="M0 200a100 100 0 0 1 100-100v100z"/><path fill="#fff6e4" d="M100 100h100v100H100z"/><path fill="var(--kb)" d="M100 100h100v25H100zM100 150h100v25H100z"/><path fill="var(--k1)" d="M200 100h100v100H200z"/>' +
    `<g fill="#fff6e4" transform="translate(200 100)">${turn('M50 50l-3-44h6z', 18, 20)}<circle cx="50" cy="50" r="20"/></g>` +
    '<path fill="var(--k3)" d="M300 100h100v100H300z"/><path fill="var(--kb)" d="M400 100v100H300a100 100 0 0 1 100-100z"/>',
);
