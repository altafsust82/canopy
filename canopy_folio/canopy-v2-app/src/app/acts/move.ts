/* What buttons do: moving around. */
import { job } from '../../page/library.ts';
import { $, calm, type Trouble } from '../dom.ts';
import { askYes, may } from '../pages.ts';
import { KEY, S, WEB, now } from '../state.ts';
import { acts } from './index.ts';
import { after } from '../ask.ts';
import { api, keep, pack, push, save, took } from '../api.ts';
import { best } from '../search.ts';
import { draw } from '../draw.ts';
import { endForm, redo } from '../sheet.ts';
import { fill } from '../frame.ts';
import { go, load, pick } from '../flow.ts';
import { openMessage } from './inbox.ts';
import { ready } from '../page.ts';
import { fromHome } from '../road.ts';
import { say } from '../say.ts';
import { step } from '../undo.ts';
import { finder } from '../find.ts';

/** Who follows whom, and what they wrote. Home asks for it early, so the screen is there at once. */
export const folk = async (): Promise<void> => {
  [S.people, S.crowd] = await Promise.all([
    api('GET', '/api/people'),
    S.page ? api('GET', '/api/more') : null,
  ]);
};
export const moveActs = {
  go() {
    const t = S.q.trim();
    if (!t) {
      $('#err')!.textContent = 'Type your work, or tap one below.';
      $('#w')!.focus();
      return;
    }
    pick(best(t) || t);
  },
  jobs() {
    S.group = -1;
    go('jobs');
  },
  undo() {
    step(-1);
  },
  find() {
    finder();
  },
  seepg() {
    location.href = '/' + S.page!.slug;
  },
  again() {
    step(1);
  },
  home() {
    S.chg = false;
    if (S.step === 'home') {
      $<HTMLElement>('.hom')?.scrollTo({ top: 0, behavior: calm() ? 'instant' : 'smooth' });
      return;
    }
    if (fromHome()) {
      /* what is open would close first and keep us here */
      S.mo = '';
      S.form = null;
      return history.back();
    }
    go('home');
  },
  cal() {
    go('cal');
  },
  relook() {
    S.was = pack();
    S.tool = 'looks';
    go('look');
  },
  chg() {
    S.chg = true;
    S.q = '';
    go('ask');
  },
  back(): void {
    if (S.form) {
      return endForm();
    }
    if (S.step === 'inbox' && S.mo) {
      return openMessage('');
    }
    if (S.step === 'draft' && S.part === 'extra' && S.blk) {
      acts().xdone();
      return;
    }
    if (S.step === 'draft' && S.part === 'social' && (S.mode || S.box)) {
      acts().cancel();
      return;
    }
    if (history.length > 1 && history.state) {
      history.back();
    } else {
      go('ask');
    }
  },
  signin() {
    if (!WEB) {
      return say('Start Canopy and open localhost:4321 to sign in.');
    }
    S.after = '';
    S.acc = 'in';
    S.word = '';
    go('account');
  },
  me() {
    go('me');
  },
  flip() {
    S.login = $('#ae')!.value;
    S.acc = S.acc === 'up' ? 'in' : 'up';
    S.word = '';
    draw();
  },
  peek() {
    const p = $('#ap');
    const b = $('[data-a=peek]');
    const on = p!.type === 'password';
    p!.type = on ? 'text' : 'password';
    b!.textContent = on ? 'Hide' : 'Show';
    b!.setAttribute('aria-pressed', String(on));
    p!.focus();
  },
  old() {
    load(S.page!.draft);
    keep(false);
    S.after = '';
    go('draft');
  },
  new() {
    S.force = true;
    after();
  },
  async others() {
    try {
      took(await api('POST', '/api/signout/others', {}));
      draw();
      say('The others were signed out');
    } catch (err) {
      const e = err as Trouble;
      say(e.message);
    }
  },
  async out() {
    try {
      await push();
    } catch {
      if (!confirm('Your last changes are not saved to your account yet. Sign out anyway?')) {
        return;
      }
    }
    try {
      await api('POST', '/api/signout', {});
      localStorage.removeItem(KEY);
      location.href = '/';
    } catch (err) {
      const e = err as Trouble;
      say(e.message);
    }
  },
  resume() {
    load(now.kept?.job ? now.kept : S.page!.draft);
    go('draft');
  },
  sug() {
    S.line = job(S.job)!.line;
    redo('#ln');
    fill();
    save();
  },
  async inbox() {
    const was = S.step;
    Object.assign(S, { mo: '', mq: '', mf: 'ask', mt1: '', rn: null, rx: false });
    if (was !== 'inbox') {
      go('inbox');
    } else {
      draw(-1);
    }
    try {
      const o = await api('GET', '/api/messages');
      S.msgs = o.messages;
      S.ready = o.ready || [];
      if (S.step === 'inbox') {
        draw();
      }
      if (o.messages.some((m: { read: any }) => !m.read)) {
        took(await api('POST', '/api/messages/read', { to: o.messages[0].at }));
      }
    } catch (err) {
      const e = err as Trouble;
      say(e.message);
    }
  },
  notes() {
    S.tab = 'notes';
    moveActs.people();
  },
  lists() {
    S.tab = 'lists';
    moveActs.people();
  },
  async people() {
    go('people');
    try {
      await folk();
      if (S.step === 'people') {
        draw();
      }
    } catch (err) {
      const e = err as Trouble;
      say(e.message);
    }
  },
  code() {
    S.qp = '';
    go('code');
  },
  keep() {
    S.pub = false;
    S.was = null;
    ready();
    save();
    go('draft');
  },
  publish() {
    if (!may.yes()) return void askYes();
    save();
    go('publish');
  },
  edit() {
    go('draft');
  },
  next() {
    S.part = 'about';
    S.mode = S.box = '';
    go('draft');
  },
  stats() {
    go('stats');
  },
  ai() {
    S.chat = [];
    S.seeing = false;
    go('ai');
    api('GET', '/api/calls')
      .then((o) => {
        S.calls = o.calls;
        S.sees = o.sees || null;
        if (S.step === 'ai' && !S.chat.length) {
          draw();
        }
      })
      .catch(() => {});
  },
  flip2() {
    const e = $('.flp');
    const b = $('.trn');
    const on = e!.classList.toggle('on');
    b!.setAttribute('aria-pressed', String(on));
  },
  rename() {
    go('rename');
  },
  async off() {
    if (
      !confirm('Take your page offline? The link stops working until you publish again. Your draft stays.')
    ) {
      return;
    }
    try {
      took(await api('POST', '/api/unpublish', {}));
      keep(false);
      draw();
      say('Your page is offline');
    } catch (err) {
      const e = err as Trouble;
      say(e.message);
    }
  },
};
