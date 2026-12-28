/* Pressing, typing and dragging on the newer screens: parts of the page, checks and messages. */
import type { BlockKind } from '../../types.ts';
import type { Message, Stage } from '../types.ts';
import { openPart, upload1 } from '../acts/extra.ts';
import { again, failed, keep1, openMessage } from '../acts/inbox.ts';
import { acts } from '../acts/index.ts';
import { api, save } from '../api.ts';
import { patch } from '../../page/patch.ts';
import { $, app, el } from '../dom.ts';
import { draw } from '../draw.ts';
import { blockOf, EXTRA } from '../extra.ts';
import { fill, wide } from '../frame.ts';
import { go } from '../flow.ts';
import { notNow } from '../next.ts';
import { say } from '../say.ts';
import { eb, redo } from '../sheet.ts';
import { S } from '../state.ts';
import { rows, type Pile } from '../views/inbox.ts';

const msg = (id?: string): Message | undefined => S.msgs?.find((m) => m.id === id);
/** "won:abc" */
const pair = (v: string): [string, string] => [v.slice(0, v.indexOf(':')), v.slice(v.indexOf(':') + 1)];

/** Where a check or a next step leads. */
const lead = (to: string) => {
  const [a, b] = to.includes(':') ? pair(to) : [to, ''];
  if (a === 'cal' || a === 'code') return acts()[a]();
  S.mode = S.box = '';
  S.blk = '';
  S.part = a === 'link' ? 'social' : a === 'part' ? 'extra' : a;
  if (a === 'offer') S.seen = true;
  go('draft');
  if (a === 'part') openPart(b as BlockKind);
  if (a === 'link') {
    const m = S.more_[+b]!;
    Object.assign(S, { mi: +b, mt: m.t, mu: m.u, ml: m.until || '', mode: 'more' });
    wide(true);
    redo('#mu');
  }
};

app.addEventListener('click', (e) => {
  const b = el(e).closest<HTMLElement>(
    '[data-xk],[data-xr],[data-qs],[data-sr],[data-fx],[data-nn],[data-mo],[data-fl],[data-bd],[data-rd],[data-sg],[data-lt]',
  );
  if (!b) return;
  const d = b.dataset;
  if (d.xk) {
    openPart(d.xk as BlockKind);
  } else if (d.xr) {
    const k = d.xr as BlockKind;
    S.extra = S.extra.filter((x) => x.k !== k);
    S.blk = '';
    redo('#st');
    fill();
    save();
    say(EXTRA[k].name + ' removed. Undo is at the top.');
  } else if (d.qs) {
    S.form!.v.t = d.qs;
    redo('[data-fm=d]');
  } else if (d.sr) {
    S.form!.v.r = S.form!.v.r === d.sr ? '' : d.sr;
    redo(`[data-sr="${d.sr}"]`);
  } else if (d.fx) {
    lead(d.fx);
  } else if (d.nn) {
    notNow(d.nn);
    draw();
    say('Fine. It comes back in two weeks');
  } else if (d.mo) {
    openMessage(d.mo);
  } else if (d.fl) {
    S.mf = d.fl as Pile;
    S.mq = '';
    S.mo = '';
    again(`[data-fl="${d.fl}"]`);
  } else if (d.bd) {
    S.mb = d.bd === '1';
    S.mo = '';
    again(`[data-bd="${d.bd}"]`);
  } else if (d.sg) {
    const [k, id] = pair(d.sg);
    const m = msg(id)!;
    keep1(m, { stage: k as Stage })
      .then(() => {
        again(k === 'won' ? `[data-won="${id}"]` : `[data-sg="${d.sg}"]`);
        say(k === 'won' ? 'Won. Write down what it brought in' : 'Saved');
      })
      .catch(failed);
  } else if (d.lt) {
    const [n, id] = pair(d.lt);
    /* nine in the morning, so it is there when the day starts */
    const t = +n ? new Date(Date.now() + +n * 864e5).setHours(9, 0, 0, 0) : 0;
    keep1(msg(id)!, { later: t })
      .then(() => {
        again('#mdh');
        say(t ? 'Put away. It comes back by itself' : 'It is back');
      })
      .catch(failed);
  } else if (d.rd) {
    const m = msg(S.mo)!;
    const [k, id] = d.rd.includes(':') ? pair(d.rd) : ['', d.rd];
    const box = $(`[data-nt="${CSS.escape(m.id)}"]`)!;
    if (k === 'save') {
      /* saved while writing to Lena: next time it greets the next person */
      const first = m.name.trim().split(/\s+/)[0]!;
      const body = (first.length > 2 ? box.value.replaceAll(first, '{name}') : box.value).trim();
      const no = (t: string, f: HTMLElement) => {
        const line = $('#rnx');
        /* they may be somewhere else by now */
        if (!line || !f.isConnected) return say(t);
        line.textContent = t;
        f.focus();
      };
      if (!body) return no('Write the answer in the box below first.', box);
      const b = el(e).closest<HTMLButtonElement>('button')!;
      b.disabled = true;
      api('POST', '/api/ready', { name: $('#rn')!.value, body })
        .then((o) => {
          S.ready = o.ready;
          S.rn = null;
          m.txt = box.value.replace(/\{name\}/gi, first);
          again();
          say('Kept. Tap it in any message');
        })
        .catch((x) => {
          b.disabled = false;
          no(x.message, x.at === 'body' ? box : $('#rn') || box);
        });
    } else if (k === 'x') {
      api('POST', '/api/ready', { drop: id })
        .then((o) => {
          S.ready = o.ready;
          S.rx = S.rx && !!S.ready.length;
          again();
        })
        .catch(failed);
    } else {
      const r = S.ready.find((x) => x.id === id)!;
      const t = r.body.replace(/\{name\}/gi, m.name.trim().split(/\s+/)[0]!);
      /* what was typed already stays above it */
      const had = box.value.trim();
      box.value = m.txt = had && !had.includes(t) ? had + '\n\n' + t : t;
      box.focus();
      box.setSelectionRange(box.value.length, box.value.length);
    }
  }
});

const wait = new Map<string, ReturnType<typeof setTimeout>>();
const note = (t: HTMLInputElement) => {
  const m = msg(t.dataset.no);
  if (!m || m.note === t.value.trim()) return;
  clearTimeout(wait.get(m.id));
  keep1(m, { note: t.value })
    .then(() => say('Note saved'))
    .catch(failed);
};
app.addEventListener('input', (e) => {
  const t = el(e);
  if (t.id === 'mq') {
    S.mq = t.value;
    const l = $('#mls');
    if (l) patch(l, rows());
    else if (S.mq.trim()) {
      S.mb = false;
      draw();
      const q = $('#mq')!;
      q.focus();
      q.setSelectionRange(q.value.length, q.value.length);
    }
  } else if (t.id === 'rn') {
    S.rn = t.value;
    $('#rnx')!.textContent = '';
  } else if (t.dataset.no) {
    clearTimeout(wait.get(t.dataset.no));
    wait.set(
      t.dataset.no,
      setTimeout(() => note(t), 1200),
    );
  }
});
app.addEventListener('change', (e) => {
  const t = el(e);
  const d = t.dataset;
  if (d.no) {
    note(t);
  } else if (d.fmb) {
    S.form!.v[d.fmb] = t.checked ? '1' : '';
  } else if (d.fmw) {
    const at = new Date(t.value);
    S.form!.v[d.fmw] = Number.isNaN(+at) ? '' : at.toISOString();
    $('#fx1')!.textContent = '';
  } else if ('fup' in d) {
    upload1(t.files![0]);
  } else if (d.lk) {
    const b = blockOf(d.lk)!;
    if (t.checked) b.lock = true;
    else delete b.lock;
    const y = $('.ctl')!.scrollTop;
    redo(t.checked ? '#pinf' : `[data-lk="${d.lk}"]`);
    $('.ctl')!.scrollTop = y;
    eb();
    fill();
    save();
  }
});

/* the board: a card moves to another column by dragging. In the open message the same steps are buttons. */
let held = '';
app.addEventListener('dragstart', (e) => {
  const c = el(e).closest?.<HTMLElement>('.bc');
  if (!c) return;
  held = c.dataset.mo!;
  c.classList.add('held');
  e.dataTransfer!.effectAllowed = 'move';
  e.dataTransfer!.setData('text/plain', '');
});
app.addEventListener('dragend', () => {
  held = '';
  document.querySelectorAll('.held,.over1').forEach((x) => x.classList.remove('held', 'over1'));
});
app.addEventListener('dragover', (e) => {
  const c = held && el(e).closest<HTMLElement>('[data-col]');
  if (!c) return;
  e.preventDefault();
  document.querySelectorAll('.over1').forEach((x) => x !== c && x.classList.remove('over1'));
  c.classList.add('over1');
});
app.addEventListener('drop', (e) => {
  const c = held && el(e).closest<HTMLElement>('[data-col]');
  const m = msg(held);
  if (!c || !m) return;
  e.preventDefault();
  const k = c.dataset.col as Stage;
  keep1(m, { stage: k })
    .then(() => {
      if (k === 'won') openMessage(m.id);
      else again();
      say(k === 'won' ? 'Won. Write down what it brought in' : 'Moved');
    })
    .catch(failed);
});
app.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && S.step === 'inbox' && S.mo) openMessage('');
});
