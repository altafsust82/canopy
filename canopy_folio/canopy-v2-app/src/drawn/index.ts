/* The twelve styles drawn in Figma after the first seven: ten older designs made new, and two that people swipe.
   src/page/styles.ts joins them to the rest. */
import { SWIPE } from './palettes.ts';
import { drawSwipe } from './swipe.ts';
import { drawTen } from './ten.ts';
import type { DrawnId, Helpers, Page, SwipeId } from './types.ts';

export { css } from './css.ts';
export { DARK, FONTS, IDS, PALETTES as V } from './palettes.ts';

const swipes = (id: DrawnId): id is SwipeId => (SWIPE as readonly string[]).includes(id);
export const draw = (id: DrawnId, c: Page, h: Helpers): string =>
  swipes(id) ? drawSwipe(id, c, h) : drawTen(id, c, h);
