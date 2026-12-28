/* The owner's photos of their work, over the whole screen: arrows, swipe, and a second tap comes closer. */
import { hit } from './dom.ts';
import { about, E } from './sheet.ts';

const list = about().w || [];
const path = (i: HTMLImageElement) => {
  const u = i.getAttribute('src') || '';
  return list.indexOf(u);
};
/* only pictures that do nothing else when they are tapped */
const mine = (i: HTMLImageElement) => path(i) >= 0 && !i.closest('a,button,dialog,label,summary');
const X = (d: string) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const show = (from: HTMLElement, first: number) => {
  let i = first;
  const n = about().n;
  const d = document.createElement('dialog');
  d.className = 'lbx';
  d.setAttribute('aria-label', 'Photos of ' + n);
  d.innerHTML = `<div class="lbt" tabindex="0">${list.map((u, k) => `<figure><img src="${E(u)}" alt="${E(about().d?.[k] || `Photo ${k + 1} of ${list.length}, ${n}`)}"${Math.abs(k - i) > 1 ? ' loading="lazy"' : ''} draggable="false"></figure>`).join('')}</div><p class="lbn" role="status"></p><button class="lbx1" data-lb="x" aria-label="Close">${X('M7 7l10 10M17 7L7 17')}</button>${list.length > 1 ? `<button class="lbp" data-lb="-1" aria-label="Photo before">${X('M15 5l-7 7 7 7')}</button><button class="lbf" data-lb="1" aria-label="Next photo">${X('M9 5l7 7-7 7')}</button>` : ''}`;
  const t = d.querySelector<HTMLElement>('.lbt')!;
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const tell = () => {
    d.querySelector('.lbn')!.textContent = `${i + 1} of ${list.length}`;
    d.querySelector<HTMLButtonElement>('.lbp')?.toggleAttribute('disabled', !i);
    d.querySelector<HTMLButtonElement>('.lbf')?.toggleAttribute('disabled', i === list.length - 1);
  };
  const near = (on: boolean, e?: MouseEvent) => {
    t.querySelectorAll('.big').forEach((x) => x.classList.remove('big'));
    const f = t.children[i] as HTMLElement;
    if (!on) return;
    f.classList.add('big');
    if (e) {
      const r = f.getBoundingClientRect();
      f.scrollLeft = (f.scrollWidth - f.clientWidth) * ((e.clientX - r.left) / r.width);
      f.scrollTop = (f.scrollHeight - f.clientHeight) * ((e.clientY - r.top) / r.height);
    }
  };
  const go = (k: number, how: ScrollBehavior = calm ? 'auto' : 'smooth') => {
    const to = Math.max(0, Math.min(list.length - 1, k));
    if (to !== i) near(false);
    i = to;
    t.scrollTo({ left: i * t.clientWidth, behavior: how });
    tell();
  };
  let w: ReturnType<typeof setTimeout> | undefined;
  t.addEventListener('scroll', () => {
    clearTimeout(w);
    /* only when it has come to rest: on its way it passes the photos in between */
    w = setTimeout(() => {
      const k = Math.round(t.scrollLeft / t.clientWidth);
      if (k !== i && Math.abs(t.scrollLeft - k * t.clientWidth) < 3) {
        near(false);
        i = k;
        tell();
      }
    }, 90);
  });
  d.addEventListener('click', (e) => {
    const b = hit(e).closest<HTMLElement>('[data-lb]');
    if (b?.dataset.lb === 'x') return d.close();
    if (b) return go(i + +b.dataset.lb!);
    if (hit(e).tagName !== 'IMG') return d.close();
    near(!(t.children[i] as HTMLElement).classList.contains('big'), e);
  });
  d.addEventListener('keydown', (e) => {
    const k = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: list.length - 1 }[e.key];
    if (k !== undefined) {
      e.preventDefault();
      go(k);
    } else if (e.key === 'Enter' && e.target === t) {
      near(!(t.children[i] as HTMLElement).classList.contains('big'));
    }
  });
  const wide = () => go(i, 'auto');
  addEventListener('resize', wide);
  d.addEventListener('close', () => {
    removeEventListener('resize', wide);
    d.remove();
    from.focus({ preventScroll: true });
  });
  document.body.append(d);
  d.showModal();
  go(i, 'auto');
  t.focus();
};

if (list.length) {
  for (const i of document.querySelectorAll<HTMLImageElement>('main img')) {
    if (!mine(i)) continue;
    i.tabIndex = 0;
    i.setAttribute('role', 'button');
    i.setAttribute('aria-label', 'Open photo ' + (path(i) + 1) + ' larger');
    i.classList.add('opn');
  }
  document.addEventListener('click', (e) => {
    const i = hit(e) as HTMLImageElement;
    const a = hit(e).closest<HTMLAnchorElement>('main a[target=_blank]');
    const k = a ? list.indexOf(a.getAttribute('href')!) : -1;
    const m = e as MouseEvent;
    if (a && k >= 0 && !m.ctrlKey && !m.metaKey && !m.shiftKey) {
      e.preventDefault();
      show(a, k);
    } else if (i.tagName === 'IMG' && i.classList.contains('opn')) {
      show(i, path(i));
    }
  });
  document.addEventListener('keydown', (e) => {
    const i = hit(e) as HTMLImageElement;
    if ((e.key === 'Enter' || e.key === ' ') && i.classList?.contains('opn')) {
      e.preventDefault();
      show(i, path(i));
    }
  });
}
