/* Swipe styles: the tabs follow the card that is showing, and a small photo becomes the big one. */
import { hit } from './dom.ts';

const k = document.querySelector<HTMLElement>('.real .trk');
const nav = document.querySelector<HTMLElement>('.real .tbs');
/** Shows the card that something is on. False when this look has no cards. */
export let card = (e: HTMLElement): boolean => !e;
if (k) {
  const cs = [...k.children] as HTMLElement[];
  const ts = nav ? ([...nav.children] as HTMLElement[]) : [];
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let at = 0;
  let w = 0;
  const at1 = () => Math.min(cs.length - 1, Math.max(0, Math.round(k.scrollLeft / k.clientWidth)));
  const show = () => {
    w = 0;
    const i = at1();
    if (i === at) {
      return;
    }
    at = i;
    ts.forEach((t, j) =>
      j === i ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current'),
    );
    if (nav) {
      nav.dataset.k = cs[i]!.dataset.k;
    }
    ts[i]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };
  const go = (i: number, fast?: boolean) =>
    k.scrollTo({ left: i * k.clientWidth, behavior: fast || calm ? 'instant' : 'smooth' });
  k.addEventListener(
    'scroll',
    () => {
      w = w || requestAnimationFrame(show);
    },
    { passive: true },
  );
  addEventListener('resize', () => go(at, true));
  nav?.addEventListener('click', (e) => {
    const i = ts.indexOf(hit(e).closest('a')!);
    if (i >= 0) {
      e.preventDefault();
      go(i);
    }
  });
  nav?.addEventListener('keydown', (e) => {
    const d = ({ ArrowRight: 1, ArrowLeft: -1 } as Record<string, number>)[e.key];
    if (d) {
      e.preventDefault();
      const i = Math.min(ts.length - 1, Math.max(0, ts.indexOf(document.activeElement as HTMLElement) + d));
      go(i);
      ts[i]!.focus({ preventScroll: true });
    }
  });
  k.addEventListener('click', (e) => {
    const b = hit(e).closest<HTMLElement>('[data-th]');
    if (!b) {
      return;
    }
    const c = b.closest('.bx')!;
    const g = c.querySelector<HTMLImageElement>('[data-big]')!;
    g.src = b.dataset.th!;
    g.alt = g.alt.replace(/\d+$/, String([...b.parentElement!.children].indexOf(b) + 1));
    c.querySelector<HTMLAnchorElement>('.opn')!.href = b.dataset.th!;
    for (const x of b.parentElement!.children) {
      x.setAttribute('aria-pressed', String(x === b));
    }
  });
  card = (e) => {
    const i = cs.findIndex((c) => c.contains(e));
    if (i > 0) {
      go(i, true);
      show();
    }
    return i >= 0;
  };
  /* the address of a card, or of a part inside one */
  const part = document.getElementById(location.hash.slice(1));
  if (part && card(part) && !cs.includes(part)) {
    part.scrollIntoView({ block: 'start', inline: 'nearest' });
  }
}
