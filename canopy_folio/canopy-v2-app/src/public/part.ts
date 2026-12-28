/* An address for one part: ?for=bridal-course. The page opens there, and the part lights up once. */
import { card } from './swipe.ts';

const { part, partId } = document.body.dataset;
const same = (t: string | null | undefined) => (t || '').replace(/\s+/g, ' ').trim() === part;

const find = (): HTMLElement | null => {
  if (partId) return document.getElementById(partId);
  const seen = (e: HTMLElement) => !!e.getClientRects().length;
  const folded = [...document.querySelectorAll<HTMLDetailsElement>('main details[data-sx]')].find(
    (e) => e.dataset.sx === part && seen(e),
  );
  if (folded) {
    folded.open = true;
    return folded;
  }
  return (
    [...document.querySelectorAll<HTMLElement>('main [data-about]')].find(
      (e) => e.dataset.about === part && seen(e),
    ) ||
    [...document.querySelectorAll<HTMLElement>('main :is(b,span,p)')]
      .find((e) => same(e.textContent) && seen(e))
      ?.closest<HTMLElement>('a,.sl,.rw,.r,.li1,.dish,.tl,.fn-a,.sv>*,.ls>*') ||
    null
  );
};
if (part || partId) {
  const e = find();
  if (e) {
    /* a whole part starts under the bar at the top; one service gets a line around it for a moment */
    e.classList.add(partId ? 'onto' : 'lit1');
    /* looks with cards next to each other: first the card, then the place in it */
    const on = card(e);
    e.scrollIntoView({
      block: partId ? 'start' : 'center',
      inline: on ? 'nearest' : 'center',
      behavior: 'instant',
    });
    if (!partId) setTimeout(() => e.classList.remove('lit1'), 2600);
  }
}
