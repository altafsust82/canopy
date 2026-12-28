/* Screen: copies of my page, one for each season or campaign. */
import type { Copy1, Step } from '../types.ts';
import { esc, ini } from '../dom.ts';
import { head, I, since, soon, svg } from '../icons.ts';
import { S, tint } from '../state.ts';

const one = (x: Copy1): string =>
  `<li data-key="${x.id}"><i class="t${tint(x.name)}">${x.photo ? `<img alt="" src="${esc(x.photo)}">` : ini(x.name)}</i><span><b>${esc(x.name)}</b><small>${since(x.at)}${x.auto ? ', kept by itself' : ''}</small></span>${x.same ? '<em>In use</em>' : `<button class="rb w" data-ce="use:${x.id}">Use</button>`}<button class="ico" data-ce="drop:${x.id}" aria-label="Remove ${esc(x.name)}">${svg(I.x, 19, 2.3)}</button></li>`;

export const copyViews = {
  copies: () =>
    `${head()}<main class="pub acc ltq cps"><h1 tabindex="-1">Copies of my page</h1><p class="sub2">One for summer, one for Christmas, one for a campaign. Keep them here and bring one back when you need it.</p><form id="cpf" novalidate><label class="nf"><span>Name of this copy</span><input id="cpn" maxlength="40" autocomplete="off" enterkeyhint="done" placeholder="Christmas"></label><p class="err" id="cpx" role="alert"></p><button class="btn">Keep my page as it is now</button></form>${
      !S.copies
        ? soon('One moment', 2)
        : S.copies.length
          ? `<ul class="cpl">${S.copies.map(one).join('')}</ul><p class="hint">“Use” puts it in your editor. Visitors see it after you publish. The page you have now is kept first.</p>`
          : ''
    }</main>`,
} satisfies Partial<Record<Step, () => string>>;
