/* Draws one page inside a shadow root, so its styles never touch the app. The app uses this for previews and the server
   for published pages, so both always agree. */
import { FONTS } from '../drawn/index.ts';
import { job } from './library.ts';
import { drawOlder } from './older.ts';
import { drawPhoto } from './photo.ts';
import { draw as drawStyle, IDS } from './styles.ts';
import type { Drawn, Me, Options } from './types.ts';

/* booking is the main button when the job's own words ask for a time: "Book a visit", "Check my date" */
const TIMED = /\b(book|visit|hour|session|lesson|class|date|dates|viewing|table|call)\b/i;

export const draw = (host: HTMLElement, id: string, name: string, me: Me = {}, opt: Options = {}): Drawn => {
  if (me.book) me = { ...me, bookMain: TIMED.test(job(name)?.button || '') };
  if (id === 'photo') return drawPhoto(host, name, me, opt);
  return (IDS.includes(id) ? drawStyle : drawOlder)(host, id, name, me, opt);
};

/** Whether a page needs more lettering than Host Grotesk. */
export const needsFonts = (l: { look: string; font?: string }): boolean =>
  ['trade', 'linen', 'menu', ...(FONTS as readonly string[])].includes(l.look) || !!l.font;

export { first, FOOD } from './choose.ts';
export { hex, hue, pair, ratio } from './colour.ts';
export { E, enc } from './html.ts';
export { job } from './library.ts';
export { person, wayTo } from './person.ts';
export { DARK } from './shade.ts';
export { back, IDS } from './styles.ts';
