/* Newest posts: show only one account or one tag, and open the page at one post (#post-…). */
import { $$, hit, say } from './dom.ts';

document.addEventListener('click', (e) => {
  const link = hit(e).closest<HTMLElement>('[data-pl]');
  if (link)
    return void navigator.clipboard
      .writeText(location.href.split('#')[0]! + '#post-' + link.dataset.pl)
      .then(() => say('Link copied'))
      .catch(() => {
        location.hash = 'post-' + link.dataset.pl;
        say('Copy the address from the top of your browser.');
      });
  const b = hit(e).closest<HTMLElement>('[data-pf]');
  const part = b?.closest('section');
  if (!b || !part) return;
  const on = b.getAttribute('aria-pressed') !== 'true';
  for (const x of part.querySelectorAll('[data-pf]')) x.setAttribute('aria-pressed', String(x === b && on));
  const [how, what] = [b.dataset.pf!.slice(0, 1), b.dataset.pf!.slice(2)];
  /* everything that fits is shown, also what waits behind "More posts" */
  const more = part.querySelector<HTMLDetailsElement>('.pmo');
  if (more) more.open = on;
  for (const p of part.querySelectorAll<HTMLElement>('[data-post]'))
    p.hidden = on && (how === 'n' ? p.dataset.n !== what : !(p.dataset.g || '').split(' ').includes(what));
});

const open = (): void => {
  if (!/^#post-[a-z0-9]{1,8}$/.test(location.hash)) return;
  const p = document.getElementById(location.hash.slice(1));
  if (!p) return;
  const d = p.closest('details');
  if (d) d.open = true;
  const there = () => p.scrollIntoView({ block: 'center', behavior: 'instant' });
  there();
  /* pictures above can still push it away */
  if (document.readyState !== 'complete')
    addEventListener('load', () => setTimeout(there, 60), { once: true });
  p.classList.add('lit1');
  setTimeout(() => p.classList.remove('lit1'), 2600);
};
if ($$('[data-post]').length) {
  open();
  addEventListener('hashchange', open);
}
