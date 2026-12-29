/* An order from the price list. It is only a message: written here, sent by the visitor on WhatsApp or through the page.
   Nothing is sold and nothing is paid on this page. */
import { hit } from './dom.ts';
import { about, E } from './sheet.ts';

const START = 'I would like to order';
const list = document.querySelector<HTMLElement>('[data-order]');
const rows = list ? [...list.querySelectorAll<HTMLElement>('[data-od]')] : [];
/** "from £12.50" is £ and 12.50. Without one clear number there is no sum. */
const price = (t = ''): { a: string; n: number; b: string } | null => {
  const m = /^(?:from|about|ab|desde|dès)?\s*([^\d\s]{0,4})\s*(\d[\d.,]*)\s*([^\d\s]{0,4})$/i.exec(t.trim());
  if (!m) return null;
  const s = m[2]!;
  const n = /[.,]\d{1,2}$/.test(s)
    ? Number(s.slice(0, -3).replace(/[.,]/g, '') + s.slice(-3).replace(',', '.'))
    : Number(s.replace(/[.,]/g, ''));
  return n > 0 ? { a: m[1]!, n, b: m[3]! } : null;
};

if (list && rows.length) {
  const many = rows.map(() => 0);
  const bar = document.createElement('div');
  bar.className = 'odb';
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', 'Your order');
  bar.hidden = true;
  bar.innerHTML = `<p role="status"><b></b><span></span></p><a class="b" rel="noopener">Send the order</a><small>Nothing is ordered until ${E(about().n)} answers.</small>`;
  (document.querySelector('main') || document.body).append(bar);

  const total = (): string => {
    let all = 0;
    let first: { a: string; b: string } | undefined;
    for (const [i, r] of rows.entries()) {
      if (!many[i]) continue;
      const p = price(r.dataset.pr);
      if (!p || (first && (first.a !== p.a || first.b !== p.b))) return '';
      first ??= p;
      all += p.n * many[i]!;
    }
    return first
      ? first.a +
          all.toLocaleString('en', { minimumFractionDigits: all % 1 ? 2 : 0, maximumFractionDigits: 2 }) +
          (first.b ? ' ' + first.b : '')
      : '';
  };
  const words = (): string => {
    const l = rows.flatMap((r, i) =>
      many[i] ? [`${many[i]} x ${r.dataset.od}${r.dataset.pr ? ` (${r.dataset.pr})` : ''}`] : [],
    );
    const t = total();
    const at = document.body.dataset.table;
    return [START + (at ? ` at table ${at}:` : ':'), ...l, ...(t ? ['About ' + t + ' in all'] : [])]
      .join('\n')
      .slice(0, 900);
  };
  const go = bar.querySelector('a')!;
  const wa = list.dataset.order!;
  const fill = () => {
    const n = many.reduce((a, b) => a + b, 0);
    bar.hidden = !n;
    document.body.classList.toggle('odg', !!n);
    if (!n) return;
    const t = total();
    bar.querySelector('b')!.textContent = n === 1 ? '1 thing' : n + ' things';
    bar.querySelector('span')!.textContent = t ? 'about ' + t : '';
    if (wa) {
      go.href = wa + '?text=' + encodeURIComponent(words());
      go.target = '_blank';
    } else {
      go.href = '#message';
      go.dataset.about = document.body.dataset.table
        ? 'An order for table ' + document.body.dataset.table
        : 'An order';
    }
  };
  /* the words are in place before the message opens */
  go.addEventListener('click', () => {
    if (wa) return;
    const f = document.querySelector<HTMLTextAreaElement>('#message textarea[name=body]');
    if (f && (!f.value.trim() || f.value.startsWith(START))) f.value = words();
  });
  list.addEventListener('click', (e) => {
    const b = hit(e).closest<HTMLElement>('[data-on]');
    if (!b) return;
    const r = b.closest<HTMLElement>('[data-od]')!;
    const i = rows.indexOf(r);
    many[i] = Math.max(0, Math.min(99, many[i]! + Number(b.dataset.on)));
    const less = r.querySelector<HTMLElement>('[data-on="-1"]')!;
    const o = r.querySelector('output')!;
    less.hidden = o.hidden = !many[i];
    o.textContent = String(many[i]);
    if (!many[i]) r.querySelector<HTMLElement>('[data-on="1"]')!.focus();
    fill();
  });
}
