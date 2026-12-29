/* Applause under a project or a note: three small buttons with a number. Off until the owner wants it. */
import { L } from './html.ts';
import { mix } from './mix.ts';
import type { Escape, Me } from './types.ts';

const ICON = {
  clap: L(
    'M12 3.500v3M6.500 5.500l1.800 2.300M17.500 5.500l-1.800 2.300M5.500 14.500c0-3 2.500-5 6.500-5s6.500 2 6.500 5-2.500 6-6.500 6-6.500-3-6.500-6z',
    1.9,
  ),
  love: L(
    'M12 20s-7.500-4.600-7.500-10.200A4.300 4.300 0 0 1 12 7.200a4.300 4.300 0 0 1 7.500 2.600C19.500 15.400 12 20 12 20z',
    1.9,
  ),
  spark: L('M12 3.500l2.200 6.300 6.300 2.200-6.300 2.200L12 20.500l-2.200-6.300L3.500 12l6.300-2.200z', 1.9),
};
const NAME = { clap: 'Applause', love: 'I love this', spark: 'This gives me an idea' };
const brief = (n: number): string =>
  n ? n.toLocaleString('en', { notation: 'compact', maximumFractionDigits: 1 }) : '';

export const claps = (E: Escape, me: Me, what: string, real?: boolean): string => {
  if (!me.clap) return '';
  const n = me.claps?.[what] || {};
  return `<div class="clp"${real ? ` data-clap="${E(what)}"` : ''} role="group" aria-label="Reactions">${(
    Object.keys(ICON) as (keyof typeof ICON)[]
  )
    .map((k) => {
      const inner = `${ICON[k]}<span>${brief(n[k] || 0)}</span>`;
      return real
        ? `<button type="button" data-ck="${k}" aria-pressed="false" aria-label="${NAME[k]}${n[k] ? ', ' + n[k] : ''}">${inner}</button>`
        : `<i>${inner}</i>`;
    })
    .join('')}</div>`;
};
export const CLAP_CSS = `.clp{display:flex;gap:8px;margin-top:13px}.fnt .clp>*{display:flex;align-items:center;justify-content:center;gap:6px;min-width:50px;min-height:44px;padding:0 13px;border:0;border-radius:22px;font:inherit;font-size:15.500px;font-style:normal;font-weight:600;color:inherit;background:${mix(9)};cursor:pointer;transition:background .15s,scale .15s}.fnt .clp svg{width:21px;height:21px;margin:0}.clp span:empty{display:none}.fnt .clp [aria-pressed=true]{color:#fff;background:#8f0d3f}.fnt .clp [aria-pressed=true] svg{fill:#ffffff40}.fnt .clp button:active{scale:.94}.fnt .clp :focus-visible{outline:3px solid currentColor;outline-offset:2px}`;
