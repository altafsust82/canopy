/* The styles drawn in Figma after the first seven: twenty-four older designs made new, eight new ones, and two that people swipe.
   src/page/styles.ts joins them to the rest. */
import { drawFive } from './five.ts';
import { drawLast } from './last.ts';
import { drawNext } from './next.ts';
import { FIVE, LAST, NEXT, SWIPE, TRIO } from './palettes.ts';
import { drawSwipe } from './swipe.ts';
import { drawTen } from './ten.ts';
import { drawTrio } from './trio.ts';
import type { DrawnId, FiveId, Helpers, LastId, NextId, Page, SwipeId, TrioId } from './types.ts';

export { css } from './css.ts';
export { DARK, FONTS, IDS, PALETTES as V } from './palettes.ts';

const swipes = (id: DrawnId): id is SwipeId => (SWIPE as readonly string[]).includes(id);
const second = (id: DrawnId): id is NextId => (NEXT as readonly string[]).includes(id);
const last = (id: DrawnId): id is LastId => (LAST as readonly string[]).includes(id);
const newest = (id: DrawnId): id is FiveId => (FIVE as readonly string[]).includes(id);
const third = (id: DrawnId): id is TrioId => (TRIO as readonly string[]).includes(id);
export const draw = (id: DrawnId, c: Page, h: Helpers): string => {
  if (swipes(id)) return drawSwipe(id, c, h);
  if (third(id)) return drawTrio(id, c, h);
  if (newest(id)) return drawFive(id, c, h);
  if (last(id)) return drawLast(id, c, h);
  return second(id) ? drawNext(id, c, h) : drawTen(id, c, h);
};
