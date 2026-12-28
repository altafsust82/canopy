/* Starting: who is here, and what to show first. */
import type { Like, Who } from './types.ts';
import { AUTH, FAILED } from './events/submit.ts';
import { KEY, S, WEB, now, who } from './state.ts';
import { api, keep, quiet, took } from './api.ts';
import { draw } from './draw.ts';
import { fetch1 } from './bring.ts';
import { follow, signed } from './ask.ts';
import { go, load, pick } from './flow.ts';
import { looks } from './page.ts';
import { mark } from './road.ts';
import { moveActs } from './acts/move.ts';
import { say } from './say.ts';
import { type Trouble } from './dom.ts';

const auth = new URLSearchParams(location.search).get('auth');

const wantCode = new URLSearchParams(location.search).has('code');

const wantEdit = wantCode || new URLSearchParams(location.search).has('edit');

const wantPart = new URLSearchParams(location.search).get('edit');

const wantBring = new URLSearchParams(location.search).has('bring');

const bringUrl = (new URLSearchParams(location.search).get('bring') || '').trim().slice(0, 500);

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

if (!who?.page || S.follow || auth) {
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

/* who is here comes inside the page itself, or is asked for. The app is usable before the answer comes. */
if (WEB) {
  (who ? Promise.resolve(who) : (api('GET', '/api/me') as Promise<Who>))
    .then((o) => {
      took(o);
      let n = '';
      try {
        n = sessionStorage.getItem('canopy-after') || '';
        sessionStorage.removeItem('canopy-after');
      } catch {}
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
      again();
    })
    .catch(() => {});
}
