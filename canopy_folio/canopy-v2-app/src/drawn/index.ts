/* The styles drawn in Figma after the first seven: twenty older designs made new, and two that people swipe.
   src/page/styles.ts joins them to the rest. */
import { drawLast } from './last.ts';
import { drawNext } from './next.ts';
import { LAST, NEXT, SWIPE } from './palettes.ts';
import { drawSwipe } from './swipe.ts';
import { drawTen } from './ten.ts';
import type { DrawnId, Helpers, LastId, NextId, Page, SwipeId } from './types.ts';

export { css } from './css.ts';
export { DARK, FONTS, IDS, PALETTES as V } from './palettes.ts';

const swipes = (id: DrawnId): id is SwipeId => (SWIPE as readonly string[]).includes(id);
const second = (id: DrawnId): id is NextId => (NEXT as readonly string[]).includes(id);
const last = (id: DrawnId): id is LastId => (LAST as readonly string[]).includes(id);
export const draw = (id: DrawnId, c: Page, h: Helpers): string => {
  if (swipes(id)) return drawSwipe(id, c, h);
  if (last(id)) return drawLast(id, c, h);
  return second(id) ? drawNext(id, c, h) : drawTen(id, c, h);
};
