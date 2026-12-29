/* Putting the current step on the screen. */
import { $, $$, calm } from './dom.ts';
import { patch } from '../page/patch.ts';
import { QS, paint } from './share/poster.ts';
import { S, now } from './state.ts';
import { count } from './bring.ts';
import { desk, mailbox, warm } from './desk.ts';
import { folk } from './acts/move.ts';
import { letters } from './acts/post.ts';
import { copies } from './acts/copies.ts';
import { rooms } from './acts/rooms.ts';
import { event, events } from './acts/events.ts';
import { fresh } from './api.ts';
import { eb } from './sheet.ts';
import { fill, front } from './frame.ts';
import { idea } from './address.ts';
import { handDraw } from './hand.ts';
import { load } from './flow.ts';
import { lookLinks } from './next.ts';
import { mark, small1 } from './say.ts';
import { nav } from './nav.ts';
import { pagesIn, teamIn } from './pages.ts';
import { here, inBar, inMenu, leave, over, settle, type Way } from './road.ts';
import { hush } from './speak.ts';
import { views } from './views/index.ts';

const slides = new WeakSet<Element>();

/** Numbers that changed while somebody was elsewhere come in quietly. */
export const renew = async () => {
  if (await fresh()) {
    if (S.step === 'home') {
      draw(null);
    } else {
      nav();
    }
  }
};

/** The screen that belongs to where we are. The same screen is only brought up to date. Another one slides over it. */
export const draw = (way: Way = 1) => {
  if (S.step !== 'speak') hush();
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
  const dark = ['done', 'code', 'ai', 'meet'].includes(S.step);
  document.documentElement.classList.toggle('dark', dark && !(S.step === 'code' && S.qs === 3));
  $<HTMLMetaElement>('meta[name=theme-color]')!.content = dark
    ? S.step === 'code'
      ? QS[S.qs]![1]()[0]
      : '#25060f'
    : '#ffffff';
  const key = here();
  const was = $<HTMLElement>('.scr');
  const same = was?.dataset.key === key;
  if (!same) {
    leave();
  }
  const t = document.createElement('template');
  const q = S.step === 'code' && QS[S.qs]![1]();
  t.innerHTML = `<div data-key="${key}"${q ? ` style="--qa:${q[0]};--qb:${q[1]};--qc:${q[2]}"` : ''} class="scr${dark && !(q && S.qs === 3) ? ' dk' : ''}${q && S.qs === 3 ? ' lite' : ''}${inMenu() ? ' nv' : ''}${inBar() ? ' nb' : ''} s-${S.step}${S.step === 'publish' || (S.step === 'account' && S.after === 'publish' && S.job) ? ' s-draft' : ''}${S.step === 'ask' && now.kept?.job && !S.q ? ' has' : ''}">${views()[S.step]()}</div>`;
  const next = t.content.firstElementChild as HTMLElement;
  if (same) {
    was.className = next.className + (was.classList.contains('slid') ? ' slid' : '');
    if (q) {
      was.setAttribute('style', next.getAttribute('style')!);
    }
    patch(was, next.innerHTML);
    if (!S.pub) {
      front();
    }
  } else {
    over(next, way);
  }
  nav();
  fill();
  if (!same) {
    settle(way);
  }
  if (S.step === 'home' && !same) {
    setTimeout(warm, 1200);
    setTimeout(() => {
      if (S.user && !S.people) void folk().catch(() => {});
    }, 900);
  }
  if (S.step === 'cal' && !same) {
    desk();
  }
  if (S.step === 'mailbox' && !same) {
    mailbox();
  }
  if (!same && (S.step === 'auto' || S.step === 'news' || S.step === 'write')) {
    letters();
  }
  if (S.step === 'copies' && !same) {
    copies();
  }
  if (S.step === 'pages' && !same) {
    void pagesIn();
  }
  if (S.step === 'page1' && !same) {
    void teamIn();
  }
  if (S.step === 'rooms' && !same) {
    rooms();
  }
  if (S.step === 'events' && !same) {
    events();
  }
  if (S.step === 'event' && !same) {
    event();
  }
  if (S.step === 'stats' && !same) {
    count();
  }
  if (S.step === 'publish') {
    idea();
    lookLinks();
  }
  if (!same && inMenu()) {
    renew();
  }
  if (S.step === 'code') {
    paint();
  }
  handDraw(!same);
  if (S.step === 'look') {
    const c = $('.looks')!;
    const heard = slides.has(c);
    slides.add(c);
    for (const k of heard ? [] : ['pointerdown', 'wheel', 'touchstart']) {
      c.addEventListener(
        k,
        () => {
          clearTimeout(aim);
          aim = undefined;
        },
        { passive: true },
      );
    }
    const moved = () => {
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
    };
    if (!heard) c.addEventListener('scroll', moved, { passive: true });
    show(S.look, 'auto');
    small1('auto');
  } else if (S.step === 'draft') {
    eb();
  } else if (S.step !== 'ask' && (!same || document.activeElement === document.body)) {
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
