/* Report a page. */
import { hit, post, say } from './dom.ts';

const rp = document.getElementById('report') as HTMLDialogElement | null;
export const rb = document.querySelector<HTMLElement>('[data-report]');
if (rp && rb) {
  const f = rp.querySelector('form')!;
  const field = (k: string) => f.elements.namedItem(k) as HTMLInputElement;
  const er = f.querySelector('.me')!;
  rb.addEventListener('click', () => {
    rp.showModal();
    rp.querySelector('h2')!.focus();
  });
  rp.addEventListener('click', (e) => {
    if (e.target === rp || hit(e).closest('.mx')) {
      rp.close();
    }
  });
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await post('/api/report', {
        name: rb.dataset.report,
        why: field('why').value,
        note: field('note').value,
      });
      rp.close();
      f.reset();
      say('Thank you. Your report was sent.');
    } catch (x) {
      er.textContent = (x as Error).message;
    }
  });
}
