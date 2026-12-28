/* The page where a customer writes a review. The link in their message is the only way in, and it works once. */
import { E } from './sheet.ts';

const f = document.getElementById('rvf') as HTMLFormElement | null;
if (f) {
  const me = f.querySelector<HTMLElement>('.me')!;
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const d = new FormData(f);
    const b = f.querySelector<HTMLButtonElement>('.b')!;
    b.disabled = true;
    me.textContent = '';
    try {
      const r = await fetch('/api/review', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          code: f.dataset.code,
          stars: +(d.get('stars') || 0),
          body: d.get('body'),
          name: d.get('name'),
        }),
      });
      const o = (await r.json()) as { error?: string; at?: string };
      if (!r.ok) {
        me.textContent = o.error || 'That did not work. Try again.';
        f.querySelector<HTMLElement>(`[name="${o.at}"]`)?.focus();
        return;
      }
      f.innerHTML = `<h1 tabindex="-1">Thank you</h1><p>${E(f.dataset.name!)} reads it first, then it can show on the page.</p><a class="b" href="/${E(f.dataset.slug!)}">Back to the page</a>`;
      f.querySelector('h1')!.focus();
    } catch {
      me.textContent = 'You are offline. Your words are still here.';
    } finally {
      b.disabled = false;
    }
  });
}
