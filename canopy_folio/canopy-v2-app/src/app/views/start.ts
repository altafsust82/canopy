/* Screens: the question, the jobs and the looks. */
import type { Step } from '../types.ts';
import { BACK, I, LOGO, svg } from '../icons.ts';
import { G, J, S, WEB, now } from '../state.ts';
import { esc } from '../dom.ts';
import { looks, page } from '../page.ts';
import { lv, tbar, tool } from '../tools.ts';
import { sizer, stageOf, vsw } from '../frame.ts';

export const startViews = {
  ask() {
    return `<header class="bar">${LOGO()}${S.user ? `<button class="txt" data-a="me">My account${S.page?.unread ? `<i class="dotn" aria-label="${S.page.unread} new messages">${S.page.unread > 99 ? '99+' : S.page.unread}</i>` : ''}</button>` : `<button class="txt" data-a="signin">Sign in</button>`}</header>
<div class="stage" aria-hidden="true">${stageOf()}</div>
<main class="ask"><h1 id="q">What do you do?</h1><p class="sub">See your finished page in seconds.</p>
<div class="field"><input id="w" role="combobox" aria-labelledby="q" aria-expanded="false" aria-controls="hits" aria-autocomplete="list" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="go" maxlength="40" placeholder="Baker, plumber" value="${esc(S.q)}"><button class="go" data-a="go" aria-label="Show my page">${svg(I.go, 26, 2.2)}</button></div>
<p class="err" id="err" role="alert"></p>${now.kept?.job && !S.q ? `<button class="wait" data-a="resume"><span><b>${S.page?.live ? 'Your page is online' : 'Your page is waiting'}</b>${esc(now.kept.name || now.kept.job)}${S.page?.live ? (S.page.changed ? ', with changes to publish' : '') : ', private draft'}</span>${svg(I.go)}</button>` : ''}<div class="tap">${['Influencer', 'Baker'].map((n) => `<button data-j="${n}">${n}</button>`).join('')}<button data-a="jobs">All ${J.length} jobs</button></div><ul class="hits" id="hits" role="listbox" aria-label="Jobs" hidden></ul>${WEB && !S.chg ? `<div class="brs2"><button class="txt bro" data-a="speak">Say it instead</button><button class="txt bro" data-a="bring">Bring a page over</button></div>` : ''}<p class="eg">Example pages with sample people</p></main>`;
  },
  jobs() {
    return `<header class="bar">${BACK}<span></span></header><main class="list"><h1 tabindex="-1">All jobs</h1>${[
      12, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11,
    ]
      .map((i) => {
        const g = G[i];
        const l = J.filter((j) => j.group === i);
        const on = S.group === i;
        return `<h2><button data-g="${i}" aria-expanded="${on}">${esc(g)}<span>${l.length}</span></button></h2>${on ? `<ul>${l.map((j) => `<li><button data-j="${esc(j.name)}">${esc(j.name)}</button></li>`).join('')}</ul>` : ''}`;
      })
      .join('')}<button class="txt" data-a="back">Not here? Type it instead</button></main>`;
  },
  look() {
    const L = looks();
    return `<header class="bar">${BACK}${vsw()}<span class="sp"></span></header>
<div class="looks${S.lk ? ' all' : ''}${S.fit ? ' fit' : ''}">${L.map((id, i) => lv(page(id, S.job, '', i, 'div', `data-l="${i}" tabindex="0" role="region" aria-label="Look ${i + 1} of ${L.length}${i === S.look ? ', chosen' : ''}" data-on="${i === S.look}"`))).join('')}</div>
<button class="siz" data-a="fit">${sizer()}</button>
<div class="side"><h1 class="wide">Pick a look</h1>${tbar()}<div id="tool">${tool()}</div><button class="btn" data-a="keep">Use this look</button></div>`;
  },
} satisfies Partial<Record<Step, () => string>>;
