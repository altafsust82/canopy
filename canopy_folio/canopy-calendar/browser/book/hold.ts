/* The chosen time is kept while the visitor fills in the form. The page says until when. */
import { Fault, ask, icon } from '../shared/html.ts';
import { t as word } from '../shared/say.ts';
import { S, clock, find, moving, root, url } from './state.ts';

let timer: ReturnType<typeof setTimeout> | undefined;
const words = (): string => {
  const { until } = S.hold;
  if (until > Date.now()) return word('Held for you until {time}', { time: clock(until) });
  return until ? word('No longer held. You can still book it while it is free.') : '';
};
/** One line under the chosen time. It has its place from the start, so nothing jumps. */
export const heldLine = (): string => {
  if (moving() || root.dataset.try !== undefined) return '';
  clearTimeout(timer);
  const ms = S.hold.until - Date.now();
  if (ms > 0) timer = setTimeout(() => show(), ms + 50);
  return `<p class="cc-held${S.hold.until > Date.now() ? ' on' : ''}" role="status">${icon.lock}<span>${words()}</span></p>`;
};
const show = () => {
  const e = find('.cc-held');
  if (e) e.outerHTML = heldLine();
};
/** Asks to keep the chosen time. gone is called when somebody else has it. */
export const hold = async (gone: (words: string) => unknown): Promise<void> => {
  if (moving() || root.dataset.try !== undefined || !S.type) return;
  const { time, hold: old } = S;
  S.hold = { key: old.key, until: 0 };
  try {
    const o = await ask<{ key: string; until: number }>('POST', 'hold', {
      ...{ who: S.who, type: S.type.id, start: time, n: S.n, staff: S.staff, extras: S.extras },
      ...{ area: S.area, hold: old.key },
      ...(S.info?.once ? { once: url.get('o') } : {}),
    });
    /* they chose another time while this was on its way */
    if (S.time !== time) return;
    S.hold = o;
    show();
  } catch (e) {
    if (S.time === time && (e as Fault).at === 'start') gone((e as Error).message);
  }
};
