/* The menu: a bar under the thumb on a phone, a column at the side on a computer. It is one list for both, so it stays
   where it is while the screens change. */
import type { Step } from './types.ts';
import { app, esc, ini } from './dom.ts';
import { I, LOGO, svg } from './icons.ts';
import { S } from './state.ts';
import { inBar, inMenu, tabs } from './road.ts';
import { patch } from '../page/patch.ts';
import { may, strip } from './pages.ts';

const HOUSE =
  'M4.500 11L12 4.500 19.500 11v7a1.800 1.800 0 0 1-1.800 1.800H6.300A1.800 1.800 0 0 1 4.500 18zM9.800 19.500v-5.200h4.400v5.200';
const ITEMS: [Step, string, string][] = [
  ['home', 'Home', HOUSE],
  ['inbox', 'Messages', I.chat],
  ['cal', 'Calendar', I.cal],
  ['stats', 'Visitors', I.bars],
  ['people', 'People', I.two],
  ['ai', 'AI assistants', I.spark],
  ['code', 'QR code', I.qr],
];

const menu = (): string => {
  const p = S.page!;
  const t = tabs();
  const has = (k: Step) =>
    (may.run() || k === 'home' || k === 'stats') &&
    (k === 'cal' ? p.live && !!p.cal : k === 'stats' || k === 'ai' || k === 'code' ? p.live : true);
  const news = (k: Step) => (k === 'inbox' ? p.unread : k === 'cal' ? p.cal?.news : 0) || 0;
  const here = (k: Step) => (S.step === k ? ' aria-current="page"' : '');
  const spot = (k: Step) => {
    const i = t.indexOf(k);
    return i < 0 ? '' : ` class="tb" style="--o:${i < 2 ? i : i + 1}"`;
  };
  const n = S.name || S.job;
  return `${LOGO()}<button class="nve" data-a="resume"${may.edit() ? '' : ' hidden'}><i>${svg(I.pen, 23, 2)}</i><span>Edit<s> my page</s></span></button><button class="fdb" data-a="find"><i>${svg('M10.500 4.500a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM15 15l5 5', 22, 2)}</i><span>Search</span><kbd>${/Mac|iP/.test(navigator.platform) ? '⌘' : 'Ctrl'} K</kbd></button>${ITEMS.filter(
    ([k]) => has(k),
  )
    .map(([k, w, d]) => {
      const c = news(k);
      return `<button data-a="${k}"${spot(k)}${here(k)}><i>${svg(d, 24, 1.9)}</i><span>${w}</span>${c ? `<em aria-label="${c} new">${c > 99 ? '99+' : c}</em>` : ''}</button>`;
    })
    .join(
      '',
    )}${S.care || S.cares ? `<button data-a="pages"${here('pages')}><i>${svg(I.grid, 24, 1.9)}</i><span>Your pages</span></button>` : ''}<button data-a="me"${S.care ? ' hidden' : ''}${spot('me').replace('class="', 'class="acc1 ') || ' class="acc1"'}${here('me')}><i>${S.photo ? `<img alt="" src="${esc(S.photo)}">` : `<b>${ini(n)}</b>`}</i><span><b>${esc(n)}</b><small>Account</small></span></button>`;
};

export const nav = () => {
  strip();
  const on = inMenu();
  let e = app.querySelector<HTMLElement>('.nav');
  app.classList.toggle('nv', on);
  app.classList.toggle('nb', inBar());
  if (!on) return;
  if (!e) {
    e = document.createElement('nav');
    e.className = 'nav';
    e.setAttribute('aria-label', 'Menu');
    app.append(e);
  }
  e.classList.toggle('few', !may.run());
  patch(e, menu());
};
