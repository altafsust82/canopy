/* Somebody who stops halfway finds their words again. They stay on this device for a week and go nowhere: the owner sees
   nothing before it is sent. A name, an email or a phone number is never kept. */
import { $$, hit } from './dom.ts';
import { about, E, to } from './sheet.ts';

type Half = { form: string; got: string[]; i: number; at: number };
const KEEP = 'half-' + to;
export const half = (): Half | null => {
  try {
    const v = JSON.parse(localStorage.getItem(KEEP) || 'null') as Half | null;
    if (v && Date.now() - v.at < 7 * 864e5 && Array.isArray(v.got)) return v;
    localStorage.removeItem(KEEP);
  } catch {}
  return null;
};
/** form is '' for a plain message. Nothing written: nothing is kept. */
export const keepHalf = (form: string, got: string[], i = 0): void => {
  try {
    if (got.some((x) => x.trim().length > 1))
      localStorage.setItem(KEEP, JSON.stringify({ form, got, i, at: Date.now() } satisfies Half));
    else if (half()?.form === form) localStorage.removeItem(KEEP);
  } catch {}
};
export const forget = (): void => {
  try {
    localStorage.removeItem(KEEP);
  } catch {}
  document.querySelector('.hlf')?.remove();
};

const v = to && !location.hash && !location.search.includes('meet=') ? half() : null;
/** Where it goes on: the button of that form, or the message. */
const way = v
  ? v.form
    ? $$('a[data-form]').find((x) => x.dataset.form === v.form)
    : document.querySelector<HTMLElement>('a[href="#message"]')
  : null;
if (v && way) {
  const b = document.createElement('div');
  b.className = 'hlf';
  b.setAttribute('role', 'region');
  b.setAttribute('aria-label', 'Go on where you stopped');
  b.innerHTML = `<p><b>${v.form ? E(v.form) : 'Your message to ' + E(about().n || 'this page')}</b>You were writing this. Only you can see it.</p><div><button type="button" class="b" data-on>Go on</button><button type="button" data-off>Delete it</button></div>`;
  document.body.append(b);
  b.addEventListener('click', (e) => {
    const x = hit(e).closest('button');
    if (!x) return;
    if ('off' in x.dataset) forget();
    else {
      b.remove();
      way.click();
    }
  });
  /* it makes room as soon as they open anything themselves */
  document.addEventListener(
    'click',
    (e) => !b.contains(e.target as Node) && hit(e).closest('a,button') && b.remove(),
  );
}
