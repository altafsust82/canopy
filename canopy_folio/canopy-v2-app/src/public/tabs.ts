/* Tabs, "more", share and save contact. */
import { $$, hit, say } from './dom.ts';

const pick = (b: HTMLElement) => {
  $$('[data-fn][role=tab]').forEach((t) => {
    const on = t === b;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
  });
  $$('[data-fc]').forEach((c) => (c.hidden = c.dataset.flc !== b.dataset.fn));
};
document.addEventListener('click', async (e) => {
  const b = hit(e).closest('button');
  if (!b) {
    return;
  }
  const d = b.dataset;
  if (b.matches('[role=tab]')) {
    pick(b);
  } else if ('fni' in d) {
    const h = $$('.fn-i[hidden]');
    h.forEach((i) => (i.hidden = false));
    b.remove();
    h[0]?.focus();
  } else if ('fnm' in d) {
    const x = b.previousElementSibling as HTMLElement;
    x.hidden = false;
    b.remove();
    (x.firstElementChild as HTMLElement | null)?.focus?.();
  } else if ('share' in d) {
    const url = location.href.split('#')[0]!;
    try {
      if (navigator.share) {
        await navigator.share({ title: d.who, url });
      } else {
        await navigator.clipboard.writeText(url);
        say('Link copied');
      }
    } catch (x) {
      if ((x as Error).name !== 'AbortError') {
        say('Copy the address from the top of your browser.');
      }
    }
  } else if ('vcf' in d) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([d.vcf!], { type: 'text/vcard' }));
    a.download =
      (document.querySelector('h1,.pubp h2')?.textContent.trim() || 'contact').replace(/[\\/:*?"<>|]/g, '') +
      '.vcf';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
});
document.addEventListener('keydown', (e) => {
  if (!hit(e).matches?.('[role=tab]') || !/^Arrow(Left|Right)$/.test(e.key)) {
    return;
  }
  const t = $$('[data-fn][role=tab]');
  const n = t[(t.indexOf(hit(e)) + (e.key === 'ArrowRight' ? 1 : -1) + t.length) % t.length]!;
  pick(n);
  n.focus();
});
