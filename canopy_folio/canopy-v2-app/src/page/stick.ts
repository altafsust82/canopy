/* The stickers themselves, drawn by Canopy: flat colours and a white edge, like something cut out of paper. */
import { sticksOf, WORDY, type Stick } from '../sticks.ts';
import type { Escape, Me } from './types.ts';

const K = '#2b0a16';
const line = (d: string, w = 5) =>
  `<path d="${d}" fill="none" stroke="${K}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const petals = [0, 72, 144, 216, 288]
  .map((a) => `<ellipse cx="50" cy="27" rx="16" ry="20" transform="rotate(${a} 50 50)"/>`)
  .join('');
const rays = [0, 45, 90, 135, 180, 225, 270, 315]
  .map((a) => `<rect x="45" y="6" width="10" height="20" rx="5" transform="rotate(${a} 50 50)"/>`)
  .join('');
/** The outline that is cut out, and what is printed on it. */
const ART: Record<string, [string, string]> = {
  star: [
    '<path fill="#ffc83d" d="M50 10l12.500 26 28.500 3.800-21 19.700 5.200 28.300L50 74.200 24.800 87.800 30 59.500 9 39.800 37.500 36z"/>',
    '',
  ],
  heart: [
    '<path fill="#ff4f6d" d="M50 86C20 66 10 50 10 35a21 21 0 0 1 40-9 21 21 0 0 1 40 9c0 15-10 31-40 51z"/>',
    '<path d="M24 36a10 10 0 0 1 9-10" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>',
  ],
  smile: [
    '<circle fill="#ffd84d" cx="50" cy="50" r="38"/>',
    `<ellipse cx="38" cy="42" rx="4.500" ry="7.500" fill="${K}"/><ellipse cx="62" cy="42" rx="4.500" ry="7.500" fill="${K}"/>${line('M30 58c6 14 34 14 40 0')}`,
  ],
  flower: [`<g fill="#ff8fc0">${petals}</g>`, '<circle cx="50" cy="50" r="13" fill="#ffd84d"/>'],
  bolt: ['<path fill="#ffe14d" d="M58 8L20 56h24l-6 36 42-52H54z"/>', ''],
  spark: [
    '<path fill="#8f7bff" d="M50 6c4 28 16 40 44 44-28 4-40 16-44 44-4-28-16-40-44-44 28-4 40-16 44-44z"/>',
    '',
  ],
  cherry: [
    '<g fill="#e8304a"><circle cx="32" cy="68" r="19"/><circle cx="68" cy="72" r="19"/></g><path fill="#3f9b57" d="M56 20c10-12 24-12 32-8-4 12-18 18-32 8z"/>',
    `${line('M34 50C38 34 46 24 57 19M66 54C66 38 62 28 57 19', 4.5)}<path d="M23 64a9 9 0 0 1 7-7" fill="none" stroke="#fff" stroke-width="4.500" stroke-linecap="round"/>`,
  ],
  eye: [
    '<path fill="#fff" d="M6 50c22-34 66-34 88 0-22 34-66 34-88 0z"/>',
    `<path d="M10 50c20-29 60-29 80 0-20 29-60 29-80 0z" fill="#fff" stroke="${K}" stroke-width="5"/><circle cx="50" cy="50" r="16" fill="#3a8dde"/><circle cx="50" cy="50" r="7.500" fill="${K}"/><circle cx="55" cy="44" r="3.500" fill="#fff"/>`,
  ],
  sun: [`<g fill="#ff9f43">${rays}<circle cx="50" cy="50" r="20"/></g>`, ''],
  swirl: [
    '<circle fill="#4fd1b0" cx="50" cy="50" r="38"/>',
    line('M50 50c0-6 9-6 9 1 0 9-16 10-19-1-3-14 16-22 28-10 14 14 2 37-18 37', 6),
  ],
  leaf: [
    '<path fill="#57b85a" d="M14 84C8 40 34 12 88 12c2 52-26 80-74 72z"/>',
    line('M18 82C34 58 48 44 68 32M40 58l-2-20M52 46l20 2', 4.5),
  ],
  cup: [
    '<path fill="#ff8a5c" d="M16 36h54v28a20 20 0 0 1-20 20H36a20 20 0 0 1-20-20z"/><path d="M70 44h6a11 11 0 0 1 0 22h-6" fill="none" stroke="#ff8a5c" stroke-width="8"/>',
    line('M32 24c-5-7 5-9 0-16M48 24c-5-7 5-9 0-16', 5),
  ],
  moon: ['<path fill="#f6d365" d="M66 10a42 42 0 1 0 24 58A34 34 0 0 1 66 10z"/>', ''],
};
const one = (E: Escape, x: Stick, i: number, edit: boolean): string => {
  const place = `left:${x.x}%;top:${x.y}cqw;--w:${x.s}cqw;--r:${x.r}deg`;
  const own = edit ? ` data-sk="${i}"` : '';
  if (WORDY.includes(x.k)) return `<b class="stk ${x.k}" style="${place}"${own}><span>${E(x.t!)}</span></b>`;
  const [cut, print] = ART[x.k]!;
  return `<svg class="stk" viewBox="-6 -6 112 112" style="${place}"${own}><g stroke="#fff" stroke-width="11" stroke-linejoin="round">${cut}</g>${cut}${print}</svg>`;
};
/** The layer with all stickers of a page. In the editor each can be taken hold of. */
export const sticksHtml = (E: Escape, me: Me, real = false): string => {
  const l = sticksOf(me.stick);
  return l.length || (me.stick !== undefined && !real)
    ? `<div class="stks" aria-hidden="true">${l.map((x, i) => one(E, x, i, !real)).join('')}</div>`
    : '';
};
export const stickPic = (k: string): string =>
  WORDY.includes(k)
    ? `<b class="stk ${k}"><span>${{ tape: 'Hello', burst: 'New', pill: 'Open' }[k]}</span></b>`
    : `<svg class="stk" viewBox="-6 -6 112 112"><g stroke="#fff" stroke-width="11" stroke-linejoin="round">${ART[k]![0]}</g>${ART[k]![0]}${ART[k]![1]}</svg>`;
/** Used on the page and, for the small pictures to choose from, in the editor. */
export const STICK_CSS = `.stk{position:absolute;width:var(--w);height:auto;translate:-50% -50%;rotate:var(--r);overflow:visible;filter:drop-shadow(0 1px 1px #2b0a1638) drop-shadow(0 5px 8px #2b0a1629)}svg.stk.stk{width:var(--w);height:auto;margin:0}b.stk{display:grid;place-items:center;font:700 calc(var(--w)*.2)/1.1 HostG,system-ui,sans-serif;letter-spacing:-.02em;text-align:center;color:#2b0a16}.stk.tape{padding:.5em 1em;background:#ffe9a8;clip-path:polygon(0 0,3% 12%,0 25%,3% 38%,0 50%,3% 62%,0 75%,3% 88%,0 100%,100% 100%,97% 88%,100% 75%,97% 62%,100% 50%,97% 38%,100% 25%,97% 12%,100% 0)}.stk.burst{aspect-ratio:1;color:#fff;background:#f0386b;clip-path:polygon(50% 0,59% 14%,75% 7%,78% 23%,94% 25%,87% 41%,100% 50%,87% 59%,94% 75%,78% 78%,75% 94%,59% 87%,50% 100%,41% 87%,25% 94%,22% 78%,6% 75%,13% 59%,0 50%,13% 41%,6% 25%,22% 22%,25% 7%,41% 14%)}.stk.pill{padding:.55em 1em;border-radius:9em;color:#fff;background:#1f9d63;border:calc(var(--w)*.03) solid #fff}.stk span{display:block;max-width:100%;overflow-wrap:anywhere}`;
export const STICK_LAYER = `.fnt{position:relative}.stks{position:absolute;z-index:4;top:0;left:50%;translate:-50%;width:min(100%,460px);height:0;container-type:inline-size;pointer-events:none}`;
