/* Starting: who is here, and what to show first. */
import type { Like, Who } from './types.ts';
import { AUTH, FAILED } from './events/submit.ts';
import { look } from './pages.ts';
import { FOR, KEY, S, WEB, now, who } from './state.ts';
import { api, keep, quiet, took } from './api.ts';
import { draw } from './draw.ts';
import { fetch1 } from './bring.ts';
import { follow, signed } from './ask.ts';
import { go, load, pick } from './flow.ts';
import { looks } from './page.ts';
import { mark } from './road.ts';
import { moveActs } from './acts/move.ts';
import { say } from './say.ts';
import { tieSaid } from './ties.ts';
import { type Trouble } from './dom.ts';

const auth = new URLSearchParams(location.search).get('auth');

/* back from a network somebody wanted to connect */
const tie = new URLSearchParams(location.search).get('tie');
const tieAt = new URLSearchParams(location.search).get('at') || '';

const wantCode = new URLSearchParams(location.search).has('code');

const wantEdit = wantCode || new URLSearchParams(location.search).has('edit');

const wantPart = new URLSearchParams(location.search).get('edit');

const wantBring = new URLSearchParams(location.search).has('bring');

const bringUrl = (new URLSearchParams(location.search).get('bring') || '').trim().slice(0, 500);

/* a page of Canopy itself that needs an account first */
const wantIn = /^(ideas|programs|pages|join\/[\w-]{22})$/.exec(
  new URLSearchParams(location.search).get('in') || '',
)?.[1];

const seat = new URLSearchParams(location.search).get('seat') || '';

const wantLike = (new URLSearchParams(location.search).get('like') || '').toLowerCase();

try {
  const f =
    new URLSearchParams(location.search).get('follow') ||
    (auth && sessionStorage.getItem('canopy-follow')) ||
    '';
  if (/^[a-z0-9_-]{3,40}$/.test(f)) {
    S.follow = f;
    sessionStorage.setItem('canopy-follow', f);
  } else {
    sessionStorage.removeItem('canopy-follow');
  }
} catch {}

history.replaceState({ step: 'ask' }, '', location.pathname);

if (!who?.page || S.follow || auth || tie) {
  draw();
}

if (wantBring && WEB) {
  go('bring');
  if (bringUrl) {
    fetch1({ url: bringUrl });
  }
}

/* "make a page like this": the same looks and usual services, with nothing of the other person in it */
const like = async (n: string) => {
  let o: Like;
  try {
    o = await api('GET', '/api/like?name=' + encodeURIComponent(n));
  } catch (err) {
    const e = err as Trouble;
    return say(e.message);
  }
  const use = () =>
    Object.assign(S, {
      tone: o.tone,
      font: o.font,
      shade: o.shade,
      round: o.round,
      edge: o.edge,
      room: o.room,
      skin: o.skin,
      top: o.top,
    });
  if (!o.job) {
    use();
    return say('Say what you do, and your page starts with the same look.');
  }
  S.shown = '';
  pick(o.job);
  use();
  S.for = S.job;
  S.on = o.services.slice();
  S.own = [];
  S.seen = o.services.length > 0;
  S.more = false;
  if (!looks().includes(o.look)) {
    S.lk = true;
  }
  S.look = Math.max(0, looks().indexOf(looks().includes(o.look) ? o.look : 'photo'));
  draw();
  say(`Same look as @${o.un}. Now make it yours`);
};

if (/^[a-z0-9_-]{3,40}$/.test(wantLike) && WEB && !who?.page && !now.kept?.job) {
  like(wantLike);
}

/* the private link of a badge. With a page, the badge leads to it at once. Without one, the page starts with what the
   organiser wrote, and the badge follows when it is published. */
const sit = async (v: string): Promise<boolean> => {
  let o: { name: string; job: string; event: string };
  try {
    o = await api('GET', '/api/seat?s=' + encodeURIComponent(v));
    if (S.page?.live) {
      await api('POST', '/api/seat', { seat: v });
      S.job = '';
      go('home');
      say(`Your badge for ${o.event} now leads to your page`);
      return true;
    }
  } catch (e) {
    say((e as Trouble).message);
    return false;
  }
  try {
    localStorage.setItem('canopy-seat', v);
  } catch {}
  if (S.page || now.kept?.job) {
    say(`Publish your page, and your badge for ${o.event} leads to it`);
    return false;
  }
  S.name = o.name;
  S.q = o.job;
  draw();
  say(
    `Hello ${o.name.split(' ')[0]}. ${o.job ? 'Tap the arrow to see your page' : 'Say what you do, and your badge gets a page'}`,
  );
  return true;
};

/* somebody who looked at a person and steps back finds the list of people again, not the start */
const AT = 'canopy-at';
addEventListener('pagehide', () => {
  try {
    if (S.step === 'people') sessionStorage.setItem(AT, S.tab);
    else sessionStorage.removeItem(AT);
  } catch {}
});
const again = () => {
  let at = '';
  try {
    at = sessionStorage.getItem(AT) || '';
    sessionStorage.removeItem(AT);
  } catch {}
  const [how] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  if (!at || how?.type !== 'back_forward') return;
  S.tab = at as typeof S.tab;
  moveActs.people();
};

/* the list of accounts comes a moment after the app. A screen that shows a page needs it, so an address that opens one waits. */
const lists = (): Promise<unknown> =>
  globalThis.CanopyProfiles || document.readyState === 'complete'
    ? Promise.resolve()
    : new Promise((ok) => document.addEventListener('DOMContentLoaded', ok, { once: true }));

/* who is here comes inside the page itself, or is asked for. The app is usable before the answer comes. */
if (WEB) {
  Promise.all([
    (!FOR && who) || (api('GET', '/api/me') as Promise<Who>),
    wantEdit || auth || tie || wantIn || seat ? lists() : null,
  ])
    .then(async ([o]) => {
      took(o);
      let n = '';
      try {
        n = sessionStorage.getItem('canopy-after') || '';
        sessionStorage.removeItem('canopy-after');
      } catch {}
      if (tie && o.user) {
        if (o.page) load(o.page.draft);
        S.tieOpen = tie === 'ok' ? tieAt : '';
        go('me');
        document.getElementById('tih')?.scrollIntoView({ block: 'start' });
        return say(tieSaid(tie, tieAt));
      }
      if (auth && auth !== 'ok') {
        if (!Object.hasOwn(AUTH, auth) && auth !== 'linked') {
          return location.replace('/');
        }
        if (o.user) {
          go('me');
          return say(AUTH[auth] || (auth === 'linked' ? 'Connected' : FAILED));
        }
        if (now.kept?.job) {
          load(now.kept);
        }
        S.after = n;
        S.acc = auth === 'exists' ? 'in' : 'up';
        S.word = AUTH[auth] || FAILED;
        return go('account');
      }
      if (wantEdit && o.page) {
        load(
          now.kept?.who === o.user!.id && now.kept!.todo && now.kept.rev === o.page.rev
            ? now.kept
            : o.page.draft,
        );
        if (now.kept?.todo && now.kept.who === o.user!.id) {
          quiet();
        } else {
          keep(false);
        }
        S.step = 'home';
        mark('replace', 'home');
        if (wantCode && o.page.live) {
          return go('code');
        }
        if (wantPart && ['about', 'offer', 'extra'].includes(wantPart)) {
          S.part = wantPart;
        }
        return go('draft');
      }
      if (S.follow && !auth) {
        S.after = 'follow';
        if (o.user) {
          /* only our own pages may start a follow. A link from elsewhere just opens the page. */ if (
            document.referrer.startsWith(location.origin + '/')
          ) {
            return follow();
          }
          const n = S.follow;
          try {
            sessionStorage.removeItem('canopy-follow');
          } catch {}
          return location.replace('/' + n);
        }
        S.acc = 'up';
        S.word = '';
        return go('account');
      }
      if (wantIn && !auth) {
        if (o.user && wantIn === 'pages') {
          if (o.page) load(o.page.draft);
          S.step = o.page ? 'home' : 'ask';
          mark('replace', S.step);
          return go('pages');
        }
        if (o.user) {
          return location.replace('/' + wantIn);
        }
        S.after = wantIn;
        S.acc = 'up';
        S.word = '';
        return go('account');
      }
      if (seat && !auth && (await sit(seat))) {
        return;
      }
      if (!o.user) {
        if (now.kept?.who) {
          localStorage.removeItem(KEY);
          now.kept = null;
          if (S.step === 'ask') {
            draw();
          }
        }
        return;
      }
      if (auth === 'ok') {
        S.after = n;
        if (now.kept?.job) {
          load(now.kept);
        }
        return signed();
      }
      const p = o.page;
      /* no page of their own, but pages of others */
      if (!p && o.cares && S.step === 'ask' && !S.q && !now.kept?.job) {
        S.job = '';
        draw();
        return go('pages');
      }
      if (S.step !== 'ask' || S.q) {
        return;
      }
      if (p && now.kept?.job && !now.kept.who) {
        load(now.kept);
        return go('which');
      }
      if (p) {
        if (now.kept?.who === o.user.id && now.kept.todo && now.kept.rev === p.rev) {
          load(now.kept);
          quiet();
        } else {
          now.kept = { ...p.draft, who: o.user.id, rev: p.rev };
          localStorage.setItem(KEY, JSON.stringify(now.kept));
        }
      } else if (now.kept?.who && now.kept.who !== o.user.id) {
        localStorage.removeItem(KEY);
        now.kept = null;
      }
      S.job = '';
      draw();
      if (p && S.care) {
        let see = false;
        try {
          see = !!sessionStorage.getItem('canopy-see');
          sessionStorage.removeItem('canopy-see');
        } catch {}
        load(p.draft);
        draw(null);
        if (see) return look();
      }
      again();
    })
    .catch(() => {});
}
