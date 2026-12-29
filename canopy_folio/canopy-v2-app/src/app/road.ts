/* The way through the app: which places there are, what Back does, and how one screen makes room for the next. */
import type { Step } from './types.ts';
import { $, app, calm, phone } from './dom.ts';
import { S } from './state.ts';

/** Where a screen comes from: 1 further in, -1 back, 0 beside the one before. null is without moving. */
export type Way = 1 | -1 | 0 | null;

/** Everything in the menu of a computer. */
const PLACES: Step[] = ['home', 'inbox', 'cal', 'stats', 'people', 'ai', 'code', 'pages', 'me'];
/** The four places in the bar of a phone. Which ones depends on what this page has. */
export const tabs = (): Step[] => {
  const p = S.page;
  return !p?.live
    ? ['home', 'inbox', 'people', 'me']
    : p.cal
      ? ['home', 'inbox', 'cal', 'stats']
      : ['home', 'inbox', 'stats', 'people'];
};
const reading = () => S.step === 'inbox' && !!S.mo;
export const inMenu = (s: Step = S.step) => !!S.user && !!S.page && PLACES.includes(s);
export const inBar = (s: Step = S.step) => inMenu(s) && tabs().includes(s) && !(s === S.step && reading());
/** The name of what is on the screen now. On a phone an open message is a screen of its own. */
export const here = () => S.step + (reading() && phone() ? ':1' : '');
const SHEETS: Step[] = ['draft', 'publish', 'account'];
export const wayTo = (was: Step, to: Step, d: 1 | -1): Way =>
  (phone() ? inBar(was) && inBar(to) : inMenu(was) && inMenu(to)) ||
  (SHEETS.includes(was) && SHEETS.includes(to))
    ? 0
    : d;

/* ---- what Back does ---- */

type Mark = { step?: Step; chg?: boolean; n?: number; from?: Step };
let n = 0;
let from: Step | undefined;
let before: Step | undefined;
export const mark = (how: 'push' | 'replace', step: Step, back = from) => {
  from = back;
  if (how === 'push') n++;
  history[`${how}State`](
    { step, chg: S.chg, n, from: back } satisfies Mark,
    '',
    step === 'ask' ? '#' : '#' + step,
  );
};
/** Going from one place to another does not pile up: Back leads home. */
export const beside = (to: Step) =>
  S.step !== 'home' && to !== 'home' && (phone() ? inBar() && inBar(to) : inMenu() && inMenu(to));
export const fromHome = () => from === 'home' && inMenu();
/** Whether the browser went back or forward. */
export const turned = (s: Mark | null): 1 | -1 => {
  const d = (s?.n || 0) > n ? 1 : -1;
  n = s?.n || 0;
  before = from;
  from = s?.from;
  return d;
};
/** Back closed something that was open on this screen, so the screen itself stays. */
export const stay = () => mark('push', S.step, before);

/* ---- one screen makes room for the next ---- */

let clear: (() => void) | null = null;
/** Puts a new screen over the one before and takes that one away once it is covered. */
export const over = (next: HTMLElement, way: Way) => {
  clear?.();
  $('.boot')?.remove();
  const was = $<HTMLElement>('.scr');
  app.prepend(next);
  if (!was) return;
  if (way === null || calm() || document.hidden || !next.animate) return was.remove();
  was.classList.add('gone');
  was.inert = true;
  was.setAttribute('aria-hidden', 'true');
  /* On a phone the way in comes from the right and covers what was there, and the way back uncovers it. Between places,
     and on a computer, the new one simply appears over the old one. */
  const slide = !!way && phone();
  const [near, far] = way === 1 ? [next, was] : [was, next];
  const at = (x: number) => ({ transform: `translate3d(${x}%,0,0)` });
  const o = { duration: slide ? 320 : 130, easing: slide ? 'cubic-bezier(.32,.72,0,1)' : 'ease-out' };
  const moves = slide
    ? [
        near.animate(way === 1 ? [at(100), at(0)] : [at(0), at(100)], { ...o, fill: 'both' }),
        far.animate(way === 1 ? [at(0), at(-24)] : [at(-24), at(0)], { ...o, fill: 'both' }),
      ]
    : [next.animate([{ opacity: 0 }, { opacity: 1 }], o)];
  if (slide) {
    near.classList.add('slid');
    was.classList.toggle('on', way === -1);
  }
  clear = () => {
    clear = null;
    clearTimeout(late);
    moves.forEach((m) => m.cancel());
    next.classList.remove('slid');
    was.remove();
  };
  const late = setTimeout(() => clear?.(), 700);
  moves[0]!.onfinish = () => clear?.();
};

/** How far down each place was, so going back shows the same spot. */
const spots = new Map<string, number>();
export const leave = () => {
  const s = $<HTMLElement>('.scr');
  const e = s?.querySelector<HTMLElement>('.pub');
  if (s?.dataset.key && e) spots.set(s.dataset.key, e.scrollTop);
};
export const settle = (way: Way) => {
  const y = way === 1 || way === null ? 0 : spots.get(here()) || 0;
  const e = $<HTMLElement>('.scr .pub');
  if (y && e) e.scrollTop = y;
};
