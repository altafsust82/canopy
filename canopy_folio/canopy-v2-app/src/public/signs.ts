/* Applause for a project or a note, prices in the money of the visitor, and which table an order is for. */
import { amount, moneyOf } from '../rules.ts';
import { $$, hit, post, say } from './dom.ts';

/* ---- applause ---- */
const KEEP = 'clap' + location.pathname;
const mine = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(KEEP) || '[]') || [];
  } catch {
    return [];
  }
};
const given = new Set(mine());
const show = (b: HTMLElement, n?: number) => {
  const k = b.closest<HTMLElement>('[data-clap]')!.dataset.clap + '|' + b.dataset.ck;
  b.setAttribute('aria-pressed', String(given.has(k)));
  if (n !== undefined)
    b.querySelector('span')!.textContent = n
      ? n.toLocaleString('en', { notation: 'compact', maximumFractionDigits: 1 })
      : '';
};
$$('[data-ck]').forEach((b) => show(b));
document.addEventListener('click', async (e) => {
  const b = hit(e).closest<HTMLButtonElement>('[data-ck]');
  if (!b || b.disabled) return;
  const what = b.closest<HTMLElement>('[data-clap]')!.dataset.clap!;
  const k = what + '|' + b.dataset.ck;
  const off = given.has(k);
  if (off) given.delete(k);
  else given.add(k);
  show(b);
  b.disabled = true;
  try {
    const o = await post<{ n: number }>('/api/clap', {
      to: location.pathname.split('/')[1],
      what,
      kind: b.dataset.ck,
      off,
    });
    show(b, o.n);
    localStorage.setItem(KEEP, JSON.stringify([...given].slice(-200)));
  } catch (x) {
    if (off) given.add(k);
    else given.delete(k);
    show(b);
    say((x as Error).message);
  } finally {
    b.disabled = false;
  }
});

/* ---- prices in the visitor's own money, as a second line. The owner's price stays the price. ---- */
const from = document.body.dataset.fx || '';
const PRICES = '.pls em,.pkg em,.ypr,.yrw b+b,.pr1';
const pick = (): string => {
  try {
    const kept = localStorage.getItem('money');
    if (kept) return kept;
  } catch {}
  return moneyOf(/-([A-Z]{2})\b/.exec(navigator.language)?.[1] || '');
};
const MOST = [
  'USD',
  'EUR',
  'GBP',
  'CAD',
  'AUD',
  'JPY',
  'CHF',
  'INR',
  'MXN',
  'BRL',
  'SEK',
  'PLN',
  'SGD',
  'ZAR',
];
const convert = async (to: string) => {
  $$('.fxp').forEach((x) => x.remove());
  const l = $$(PRICES).filter((x) => amount(x.textContent) > 0);
  if (!l.length) return;
  let o: { day: string; r: Record<string, number> };
  try {
    o = await (await fetch('/api/rates')).json();
  } catch {
    return;
  }
  const a = o.r?.[from];
  if (!a) return;
  const b = o.r[to];
  if (to !== from && b)
    for (const x of l) {
      const n = (amount(x.textContent) / a) * b;
      const s = document.createElement('small');
      s.className = 'fxp';
      s.textContent =
        'about ' +
        n.toLocaleString(navigator.language, {
          style: 'currency',
          currency: to,
          maximumFractionDigits: n >= 20 || to === 'JPY' ? 0 : 2,
          minimumFractionDigits: 0,
        });
      x.append(s);
    }
  let box = document.querySelector<HTMLElement>('.fxs');
  if (!box) {
    box = document.createElement('label');
    box.className = 'fxs';
    const first = l[0]!.closest('.xs') || l[0]!.parentElement!;
    first.append(box);
  }
  const name = (c: string) =>
    new Intl.DisplayNames([navigator.language, 'en'], { type: 'currency' }).of(c) || c;
  const all = [...new Set([from, to, ...MOST])].filter((c) => o.r[c]);
  box.innerHTML = '<span>Prices in </span><select aria-label="Show prices in"></select><small></small>';
  const s = box.querySelector('select')!;
  for (const c of all) s.add(new Option(name(c), c, false, c === to));
  s.addEventListener('change', () => {
    try {
      localStorage.setItem('money', s.value);
    } catch {}
    void convert(s.value);
  });
  box.querySelector('small')!.textContent =
    to === from
      ? ''
      : `You pay in ${name(from)}. Rates of ${new Date(o.day).toLocaleDateString(navigator.language, { day: 'numeric', month: 'long', timeZone: 'UTC' })}, from the European Central Bank.`;
};
if (from) void convert(pick());
