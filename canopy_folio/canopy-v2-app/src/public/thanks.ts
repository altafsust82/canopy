/* After a tip or a donation the visitor comes back from another website. Canopy cannot see whether anything was paid,
   so it thanks for the thought, once, and claims nothing. */
import { $$, hit } from './dom.ts';

const KEEP = 'tip' + location.pathname;
const PET = 'M0 0C-26 -28 -34 -62 -26 -92C-20 -114 -8 -124 0 -128C8 -124 20 -114 26 -92C34 -62 26 -28 0 0Z';
const petal = (c: string, more = '') => `<path class="${c}" d="${PET}"${more}/>`;
const kept = (v?: string): string => {
  try {
    if (v !== undefined) sessionStorage.setItem(KEEP, v);
    return sessionStorage.getItem(KEEP) || '';
  } catch {
    return '';
  }
};

document.addEventListener('click', (e) => {
  const a = hit(e).closest<HTMLElement>('[data-thx] a');
  if (a) kept(Date.now() + ' ' + $$('[data-thx]').indexOf(a.closest<HTMLElement>('[data-thx]')!));
});
const back = () => {
  if (document.visibilityState !== 'visible') return;
  const [at, n] = kept().split(' ').map(Number);
  /* less than a moment away is a tap by mistake, an hour away is another day */
  if (!at || Date.now() - at < 3000) return;
  kept('');
  const t = $$('[data-thx]')[n!];
  if (!t || Date.now() - at > 36e5) return;
  t.querySelector('.thx')?.remove();
  const p = document.createElement('div');
  p.className = 'thx';
  p.setAttribute('role', 'status');
  p.innerHTML = `<svg viewBox="-170 -150 340 190" aria-hidden="true">${Array.from({ length: 9 }, (_, i) =>
    petal('thx-b', ` style="--a:${-80 + i * 20}deg;--d:${105 + (i % 3) * 22}px;--w:${i * 35}ms"`),
  ).join('')}${petal('thx-l')}${petal('thx-r')}${petal('thx-m')}</svg><b></b><span></span>`;
  p.querySelector('b')!.textContent = 'Thank you';
  const name = t.dataset.thx;
  p.querySelector('span')!.textContent = name ? `for thinking of ${name}.` : 'for the thought.';
  t.append(p);
  p.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
};
document.addEventListener('visibilitychange', back);
addEventListener('focus', back);
addEventListener('pageshow', back);
