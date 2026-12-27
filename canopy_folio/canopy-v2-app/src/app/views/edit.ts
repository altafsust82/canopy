/* Screen: the page while it is being made. */
import type { Step } from '../types.ts';
import { I, svg } from '../icons.ts';
import { S } from '../state.ts';
import { part, shell, viewNote } from '../sheet.ts';

export const editViews = {
  draft() {
    return shell(
      `<div class="parts" role="group" aria-label="Edit">${[
        ['social', 'Contact'],
        ['about', 'About'],
        ['offer', 'Services'],
        ['extra', 'Extras'],
      ]
        .map(([k, t]) => `<button data-t="${k}" aria-pressed="${S.part === k}">${t}</button>`)
        .join('')}</div><div id="part">${part()}</div>`,
      `<button class="btn" id="eb"></button><p class="note" id="vn" role="status">${viewNote()}</p>`,
      `<button class="ico lkb" data-a="relook" aria-label="Change the look">${svg(I.pal, 22, 1.9)}<b>Look</b></button>`,
    );
  },
} satisfies Partial<Record<Step, () => string>>;
