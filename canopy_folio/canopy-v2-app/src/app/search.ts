/* Finding the right job from what someone types. */
import { patch } from '../page/patch.ts';
import { $, norm } from './dom.ts';
import { FIRST, J } from './state.ts';
import { hi, hist } from './undo.ts';
import { svg } from './icons.ts';

export const hb = () => {
  const e = $('.mid');
  if (e) {
    patch(e, mid());
  }
};

export const mid = () =>
  hi > 0 || hist.length > hi + 1
    ? `<button class="ico" data-a="undo" aria-label="Undo"${hi > 0 ? '' : ' disabled'}>${svg('M9 7L4.5 11.500 9 16M5 11.500h9a5 5 0 0 1 0 10h-2', 22, 2.1)}</button><button class="ico" data-a="again" aria-label="Do it again"${hist.length > hi + 1 ? '' : ' disabled'}>${svg('M15 7l4.500 4.500L15 16M19 11.500h-9a5 5 0 0 0 0 10h2', 22, 2.1)}</button>`
    : '';

/* best match first: whole name, start of name, another word for it, start of any word */
export const rank = (q: string): [score: number, name: string][] => {
  q = norm(q);
  if (!q) {
    return [];
  }
  return J.map((j): [number, string] => {
    const l = norm(j.name);
    const w = norm(j.also).split(' ');
    return [
      l === q
        ? 9
        : l.startsWith(q)
          ? 6
          : w.includes(q)
            ? 5
            : l.split(' ').some((x: string) => x.startsWith(q))
              ? 4
              : w.some((x: string) => x.startsWith(q))
                ? 3
                : q.length > 2 && l.includes(q)
                  ? 1
                  : 0,
      j.name,
    ];
  })
    .filter((x) => x[0])
    .sort(
      (a, b) => b[0] - a[0] || +FIRST.includes(b[1]) - +FIRST.includes(a[1]) || a[1].length - b[1].length,
    );
};

export const best = (q: string) => {
  const h = rank(q)[0];
  return h && (h[0] === 9 || (h[0] >= 5 && norm(q).length > 2)) ? h[1] : '';
};

/* the list of countries is slow to make on a phone, so only when a country has to be named */
let lands: Intl.DisplayNames | undefined;
export const land = (c: string): string => {
  try {
    return (lands ??= new Intl.DisplayNames(['en'], { type: 'region' })).of(c) || c;
  } catch {
    return c;
  }
};
