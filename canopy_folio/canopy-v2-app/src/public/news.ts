/* Signing up for news. The answer is the same for everybody, so nobody can find out who is on a list. */
import type { Refused } from './dom.ts';
import { hit, post } from './dom.ts';
import { me } from './visits.ts';

document.addEventListener('submit', async (e) => {
  const f = hit(e) as HTMLFormElement;
  if (!f.matches('[data-nwf]')) return;
  e.preventDefault();
  const i = f.elements.namedItem('reply') as HTMLInputElement;
  const b = f.querySelector('button')!;
  const s = f.querySelector('small')!;
  if (b.disabled) return;
  if (!i.value.trim()) return i.focus();
  b.disabled = true;
  s.className = '';
  try {
    const o = await post<{ mail?: boolean }>('/api/news', {
      to: me,
      reply: i.value,
      site: (f.elements.namedItem('site') as HTMLInputElement).value,
    });
    const to = i.value.trim();
    f.querySelector('div')!.remove();
    f.querySelector('p')?.remove();
    const p = document.createElement('p');
    p.tabIndex = -1;
    p.textContent = o.mail ? `Look in your inbox: ${to}` : 'Your address is noted.';
    s.textContent = o.mail
      ? 'Tap the button in that email, and you are in. No email after a few minutes? Look in your spam folder.'
      : 'You get one email to confirm it.';
    s.before(p);
    p.focus();
  } catch (x) {
    s.className = 'bad';
    s.textContent = (x as Refused).message;
    i.focus();
  } finally {
    b.disabled = false;
  }
});
