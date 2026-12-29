/* Screen: copies of my page, one for each season or campaign. */
import type { Copy1, Step } from '../types.ts';
import { esc, ini } from '../dom.ts';
import { head, I, since, soon, svg } from '../icons.ts';
import { S, tint } from '../state.ts';

/* what changed when this page was published */
const and = (l: string[]): string =>
  l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l.at(-1) : l[0] || '';
const past = (x: Copy1): string =>
  `<li data-key="${x.id}"><i class="t${tint(x.look)}">${x.photo ? `<img alt="" src="${esc(x.photo)}">` : ini(x.job)}</i><span><b>${since(x.at)}</b><small>${x.new?.[0] === 'first' ? 'The first one kept' : x.new?.length ? 'New: ' + and(x.new) : 'Small changes'}</small></span>${x.same ? '<em>In use</em>' : `<button class="rb w" data-ce="use:${x.id}">Go back</button>`}</li>`;
const one = (x: Copy1): string =>
  `<li data-key="${x.id}"><i class="t${tint(x.name)}">${x.photo ? `<img alt="" src="${esc(x.photo)}">` : ini(x.name)}</i><span><b>${esc(x.name)}</b><small>${since(x.at)}${x.auto ? ', kept by itself' : ''}</small></span>${x.same ? '<em>In use</em>' : `<button class="rb w" data-ce="use:${x.id}">Use</button>`}<button class="ico" data-ce="drop:${x.id}" aria-label="Remove ${esc(x.name)}">${svg(I.x, 19, 2.3)}</button></li>`;

export const copyViews = {
  copies: () =>
    `${head()}<main class="pub acc ltq cps"><h1 tabindex="-1">Copies and versions</h1><p class="sub2">One for summer, one for Christmas, one for a campaign. Keep them here and bring one back when you need it.</p><form id="cpf" novalidate><label class="nf"><span>Name of this copy</span><input id="cpn" maxlength="40" autocomplete="off" enterkeyhint="done" placeholder="Christmas"></label><p class="err" id="cpx" role="alert"></p><button class="btn">Keep my page as it is now</button></form>${
      !S.copies
        ? soon('One moment', 2)
        : S.copies.length
          ? `<ul class="cpl">${S.copies
              .filter((x) => !x.past)
              .map(one)
              .join('')}</ul>${
              S.copies.some((x) => x.past)
                ? `<h2>What you published</h2><p class="hint">Canopy keeps the last 20 by itself.</p><ul class="cpl">${S.copies
                    .filter((x) => x.past)
                    .map(past)
                    .join('')}</ul>`
                : ''
            }<p class="hint">“Use” puts it in your editor. Visitors see it after you publish. The page you have now is kept first.</p>`
          : ''
    }</main>`,
} satisfies Partial<Record<Step, () => string>>;
