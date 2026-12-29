/* Back, resizing and scrolling. */
import { $, el, narrow } from '../dom.ts';
import { S, now } from '../state.ts';
import { acts } from '../acts/index.ts';
import { close, load } from '../flow.ts';
import { draw, renew, show } from '../draw.ts';
import { fill, front, opts } from '../frame.ts';
import { kind } from '../page.ts';
import { redo } from '../sheet.ts';
import { save } from '../api.ts';
import { inMenu, stay, turned, wayTo } from '../road.ts';

for (const x of ['wheel', 'touchmove']) {
  document.addEventListener(
    x,
    (e) => {
      const v = el(e).closest?.<HTMLElement>('.pv');
      if (v) {
        v.dataset.own = '1';
      }
    },
    { passive: true },
  );
}

document.addEventListener('pointerdown', (e) => {
  if (S.step === 'ask' && !el(e).closest<HTMLElement>('.ask')) {
    close();
  }
});

addEventListener('popstate', (e) => {
  const d = turned(e.state);
  const was = S.step;
  /* Back closes what is open first */ if (S.pub) {
    S.pub = false;
    stay();
    return front();
  }
  if (
    S.form ||
    (S.step === 'inbox' && S.mo) ||
    (S.step === 'draft' && S.part === 'social' && (S.mode || S.box)) ||
    (S.step === 'draft' && S.part === 'extra' && S.blk)
  ) {
    stay();
    return acts().back();
  }
  S.step = e.state?.step || 'ask';
  S.chg = !!e.state?.chg;
  if (
    (![
      'ask',
      'home',
      'jobs',
      'account',
      'me',
      'bring',
      'speak',
      'bringing',
      'keep',
      'stats',
      'ai',
      'inbox',
      'people',
      'code',
      'meet',
      'rename',
      'cal',
      'auto',
      'news',
      'write',
      'mailbox',
      'copies',
      'rooms',
      'events',
      'event',
    ].includes(S.step) &&
      !S.job) ||
    (S.user && ['account', 'which'].includes(S.step)) ||
    (!S.user &&
      [
        ...['me', 'which', 'rename', 'inbox', 'people', 'code', 'meet', 'cal', 'stats', 'ai'],
        ...['auto', 'news', 'write', 'mailbox', 'copies', 'rooms', 'events', 'event', 'pages', 'page1'],
      ].includes(S.step)) ||
    (['bringing', 'keep'].includes(S.step) && !S.got) ||
    (['code', 'meet', 'rename', 'cal', 'ai', 'events', 'event'].includes(S.step) && !S.page?.live)
  ) {
    S.step = 'ask';
  }
  if (S.step === 'ask' && S.page && !S.chg) {
    S.step = 'home';
  }
  if (S.step === 'page1' && !S.pgo) S.step = 'pages';
  S.mode = S.box = '';
  S.form = null;
  S.blk = '';
  S.mo = '';
  S.picks = [];
  /* Back from the looks without choosing: the old look returns, a new name or photo stays */ if (
    S.was &&
    !['look', 'ask', 'jobs'].includes(S.step)
  ) {
    const w = S.was;
    const same = S.job === w.job;
    const n = { name: S.name, photo: S.photo, about: kind() };
    const p = S.part;
    S.was = null;
    load(same ? { ...w, ...n } : w);
    S.part = p;
    if (same && (['name', 'photo', 'about'] as const).some((k) => n[k] !== w[k])) {
      save();
    }
  }
  /* some browsers slide the old screen away themselves while a finger swipes back */
  draw(
    (e as PopStateEvent & { hasUAVisualTransition?: boolean }).hasUAVisualTransition
      ? null
      : wayTo(was, S.step, d),
  );
});

/* a page the browser kept in memory may be out of date */
addEventListener('pageshow', (e) => {
  if (e.persisted && (S.user || ['publish', 'account'].includes(S.step))) {
    location.reload();
  }
});

/* coming back to the app after a while */
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && inMenu()) {
    renew();
  }
});

addEventListener('canopy-ready', () => {
  fill();
  if (S.step === 'draft') {
    redo();
  }
  const h = $('#hits');
  if (h && !h.hidden) {
    h.innerHTML = opts();
  }
});

/* keep the button above the phone keyboard */
const vv = window.visualViewport;

vv?.addEventListener('resize', () =>
  document.documentElement.style.setProperty('--vh', vv!.scale > 1.01 ? '100dvh' : vv!.height + 'px'),
);

/* the window can change size at any moment: keep the preview filled and the chosen look in the middle */
let tR: ReturnType<typeof setTimeout> | undefined;

addEventListener('resize', () => {
  now.still = true;
  clearTimeout(tR);
  tR = setTimeout(() => {
    setTimeout(() => (now.still = false), 250);
    if ($('.pv,.looks,.pubv')) {
      fill();
    }
    if (S.step === 'look') {
      show(S.look, 'auto');
    }
    if (!narrow()) {
      $('.s-draft.typing')?.classList.remove('typing');
    }
  }, 120);
});
