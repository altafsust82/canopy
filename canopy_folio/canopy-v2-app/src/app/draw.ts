/* Putting the current step on the screen. */
import { $, $$, app, calm } from './dom.ts';
import { QS, paint } from './share/poster.ts';
import { S, now } from './state.ts';
import { count } from './bring.ts';
import { desk } from './desk.ts';
import { eb } from './sheet.ts';
import { fill } from './frame.ts';
import { idea } from './address.ts';
import { load } from './flow.ts';
import { lookLinks } from './next.ts';
import { mark, small1 } from './say.ts';
import { views } from './views/index.ts';

export const draw = () => {
  if (S.step === 'ask' && S.page && !S.chg) {
    S.step = 'home';
  }
  if (S.step === 'home') {
    if (!S.page) {
      S.step = 'ask';
    } else /* home always shows the saved page, never a look somebody only tried */ {
      load(now.kept?.job && (!now.kept.who || now.kept.who === S.user?.id) ? now.kept : S.page.draft);
    }
  }
  const dark = ['done', 'code', 'ai'].includes(S.step);
  document.documentElement.classList.toggle('dark', dark);
  $<HTMLMetaElement>('meta[name=theme-color]')!.content = dark
    ? S.step === 'code'
      ? QS[S.qs]![1]()[0]
      : '#25060f'
    : '#ffffff';
  app.innerHTML = `<div class="scr s-${S.step}${S.step === 'publish' || (S.step === 'account' && S.after === 'publish' && S.job) ? ' s-draft' : ''}${S.step === 'ask' && now.kept?.job && !S.q ? ' has' : ''}">${views()[S.step]()}</div>`;
  fill();
  if (S.step === 'cal') {
    desk();
  }
  if (S.step === 'stats' && !S.num) {
    count();
  }
  if (S.step === 'publish') {
    idea();
    lookLinks();
  }
  if (S.step === 'code') {
    paint();
  }
  if (S.step === 'look') {
    const c = $('.looks')!;
    for (const k of ['pointerdown', 'wheel', 'touchstart']) {
      c.addEventListener(
        k,
        () => {
          clearTimeout(aim);
          aim = undefined;
        },
        { passive: true },
      );
    }
    c.addEventListener(
      'scroll',
      () => {
        if (now.still || aim || S.fit) {
          return;
        }
        const m = c.scrollLeft + c.clientWidth / 2;
        let b = 0;
        let d = 1e9;
        $$('.looks .page').forEach((p, i) => {
          const q = Math.abs(p.offsetLeft - c.offsetLeft + p.offsetWidth / 2 - m);
          if (q < d) {
            d = q;
            b = i;
          }
        });
        mark(b);
      },
      { passive: true },
    );
    show(S.look, 'auto');
    small1('auto');
  } else if (S.step === 'draft') {
    eb();
  } else if (S.step !== 'ask') {
    $('h1')?.focus({ preventScroll: true });
  }
};

/* while the pages slide to a chosen look, the ones going past are not chosen */
let aim: ReturnType<typeof setTimeout> | undefined;

export const show = (n: number, b?: ScrollBehavior) => {
  mark(n);
  clearTimeout(aim);
  aim = setTimeout(() => (aim = undefined), 900);
  const c = $('.looks')!;
  const p = $$('.looks .page')[n];
  c.scrollTo({
    left: p!.offsetLeft - c.offsetLeft - (c.clientWidth - p!.offsetWidth) / 2,
    behavior: b || (calm() ? 'auto' : 'smooth'),
  });
};
