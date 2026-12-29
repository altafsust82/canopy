/* Pressing, typing and dragging on the newer screens: parts of the page, checks and messages. */
import type { BlockKind } from '../../types.ts';
import type { Message, Stage } from '../types.ts';
import { csv, openPart, paperList, photo1, upload1 } from '../acts/extra.ts';
import { tieShow } from '../ties.ts';
import { whenOf } from '../../reads.ts';
import { again, failed, keep1, openMessage, story } from '../acts/inbox.ts';
import { askMove, askNeed, askOpen, askType } from '../asks.ts';
import { READY } from '../../forms.ts';
import { byeOf, dayWords, risky } from '../../rules.ts';
import type { Crowd } from '../types.ts';
import type { Bye } from '../../types.ts';
import { acts } from '../acts/index.ts';
import { api, save, took } from '../api.ts';
import { patch } from '../../page/patch.ts';
import { $, app, el, type Trouble } from '../dom.ts';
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
  if (a === 'cal' || a === 'code' || a === 'inbox' || a === 'notes') return acts()[a]();
  if (a === 'publish') return acts().publish();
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
    '[data-xk],[data-xr],[data-qs],[data-sr],[data-fx],[data-nn],[data-mo],[data-fl],[data-bd],[data-rd],[data-sg],[data-lt],[data-rf],[data-aqo],[data-aqm],[data-wp],[data-cw],[data-tell],[data-qp],[data-tag],[data-hold],[data-askr],[data-pcl],[data-deal],[data-same]',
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
  } else if (d.rf !== undefined) {
    const r = READY.find((x) => x.k === d.rf);
    Object.assign(
      S.form!.v,
      r
        ? { k: r.k, t: r.t, i: r.i || '', q: r.q, b: r.files ? '1' : '' }
        : { q: 's! What do you need?', t: '' },
    );
    redo('[data-fm=t]');
    $('.ctl')!.scrollTop = 0;
  } else if (d.aqo) {
    redo(askOpen(S.form!, d.aqo));
  } else if (d.aqm) {
    askMove(S.form!, d.aqm);
    redo(`[data-aqm="${d.aqm}"]`);
  } else if (d.wp) {
    S.form!.v.w = S.work[+d.wp];
    $('#fx1')!.textContent = '';
    redo(`[data-wp="${d.wp}"]`);
  } else if (d.qp) {
    S.qp = d.qp as BlockKind;
    go('code');
  } else if (d.tell) {
    /* the link itself opens their mail or messages */
    const x = S.crowd!.joins.find((y) => y.id === d.tell)!;
    api('POST', '/api/joins', { told: x.id })
      .then((o) => {
        took(o);
        x.told = Date.now();
        draw();
      })
      .catch(failed);
  } else if (d.cw) {
    crowdDo(...pair(d.cw));
  } else if (d.tag !== undefined) {
    tagDo(d.tag);
  } else if (d.hold) {
    hold(msg(d.hold)!, b as HTMLButtonElement);
  } else if (d.deal) {
    S.dealTo = msg(d.deal)!;
    go('cal');
  } else if (d.same) {
    const i = d.same.indexOf(':');
    void story(S.mo, { yes: d.same.slice(0, i) === 'yes', with: d.same.slice(i + 1) });
  } else if (d.pcl) {
    const [k, i] = d.pcl.split(':') as [string, string];
    sayParcel(msg(i)!, k, b);
  } else if (d.askr) {
    askReview(msg(d.askr)!);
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

/** Shows, hides, answers or deletes something others wrote. */
const crowdDo = (what: string, id: string): void => {
  const c = S.crowd!;
  if (/drop$/.test(what) && !confirm('Delete this? It cannot be brought back.')) return;
  const k: keyof Crowd = what[0] === 'n' ? 'notes' : what[0] === 'r' ? 'reviews' : 'joins';
  const on = /show$/.test(what);
  const answer = what === 'nans' ? $(`[data-na="${id}"]`)!.value : undefined;
  const o =
    k === 'joins'
      ? { drop: id }
      : /drop$/.test(what)
        ? { id, drop: true }
        : what === 'nans'
          ? { id, answer }
          : { id, show: on };
  api('POST', '/api/' + k, o)
    .then((x) => {
      took(x);
      const l = c[k] as { id: string; shown?: number; answer?: string }[];
      if (/drop$/.test(what)) (c as Record<keyof Crowd, unknown[]>)[k] = l.filter((y) => y.id !== id);
      else {
        const y = l.find((z) => z.id === id)!;
        if (answer !== undefined) y.answer = answer.trim();
        else y.shown = on ? 1 : 0;
      }
      draw();
      say(
        /drop$/.test(what)
          ? 'Deleted'
          : answer !== undefined
            ? 'Answer saved'
            : on
              ? 'It shows on your page now'
              : 'Taken off your page',
      );
    })
    .catch(failed);
};
/** "x:wedding" takes a tag away, "f:wedding" shows only those messages. */
const tagDo = (v: string): void => {
  const [how, t] = pair(v);
  if (how === 'f') {
    S.mt1 = S.mt1 === t ? '' : t;
    return again(`[data-tag="${CSS.escape(v)}"]`);
  }
  tags(msg(S.mo)!, (l) => l.filter((x) => x !== t));
};
const tags = (m: Message, f: (l: string[]) => string[]): void => {
  const l = f(m.tags.split('\n').filter(Boolean));
  api('POST', '/api/messages/tags', { id: m.id, tags: l })
    .then(() => {
      m.tags = l.join('\n');
      again('#tgn');
    })
    .catch(failed);
};
/** Keeps a day free in the calendar while they talk. */
const hold = (m: Message, b: HTMLButtonElement): void => {
  const [y = 0, mo = 0, d = 0] = m.day.split('-').map(Number);
  b.disabled = true;
  /* a calendar is made quietly the first time. Online booking stays off. */
  api('POST', '/api/cal/begin', { tz: Intl.DateTimeFormat().resolvedOptions().timeZone })
    .then(() =>
      api('POST', '/api/cal/block', {
        start: +new Date(y, mo - 1, d),
        end: +new Date(y, mo - 1, d + 1),
        note: 'Held for ' + m.name,
      }),
    )
    .then(() => {
      m.busy = true;
      m.held = true;
      again();
      say(dayWords(m.day) + ' is held');
    })
    .catch((x) => {
      b.disabled = false;
      failed(x);
    });
};
/** Where the order is. Saved at once; the words with the link are only written, the owner sends them. */
const sayParcel = (m: Message, k: string, b: HTMLElement): void => {
  const first = m.name.trim().split(/\s+/)[0];
  const words: Record<string, string> = {
    make: 'I am working on your order',
    way: 'your order is on its way',
    pick: 'your order is ready to collect',
    done: 'your order should be with you now',
  };
  if (k === 'say') {
    m.txt = `Hi ${first}, ${words[m.parcel!.state]}. You can always see the newest word here: ${m.parcel!.link}`;
    again(`[data-nt="${CSS.escape(m.id)}"]`);
    $<HTMLElement>('.md .ans')?.scrollIntoView({ block: 'center' });
    return say('Ready to send. Change the words if you like');
  }
  b.setAttribute('aria-busy', 'true');
  api('POST', '/api/parcel', {
    id: m.id,
    state: k === 'free' || k === 'shut' ? m.parcel!.state : k,
    url: $('#pcu')!.value.trim(),
    note: $('#pcn')!.value.trim(),
    file: $('#pcf')!.value.trim(),
    free: k === 'free' || (k !== 'shut' && !!m.parcel?.free),
  })
    .then((o) => {
      m.parcel = o.parcel;
      again();
      say('Saved. Their link shows it now');
    })
    .catch((x: Trouble) => {
      b.removeAttribute('aria-busy');
      const e = $('#pcx');
      if (e) e.textContent = x.message;
    });
};
/** Writes the words with a link that only this customer can use. The owner sends it. */
const askReview = (m: Message): void => {
  api('POST', '/api/reviews/ask', { id: m.id })
    .then(({ link }) => {
      const first = m.name.trim().split(/\s+/)[0];
      m.txt = `Hi ${first}, thank you for choosing me. Would you write a few words about it? It takes a minute: ${link}`;
      m.asked ||= 1;
      again(`[data-nt="${CSS.escape(m.id)}"]`);
      $<HTMLElement>('.md .ans')?.scrollIntoView({ block: 'center' });
      say('Ready to send. Change the words if you like');
    })
    .catch(failed);
};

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
  } else if (t.dataset.aq) {
    /* a list to choose from sends this too, and is handled when it changes */
    if (t.tagName !== 'SELECT') askType(S.form!, t.dataset.aq, t.value);
    $('#fx1')!.textContent = '';
  } else if (t.dataset.by) {
    const k = t.dataset.by as keyof Bye;
    S.bye = { ...S.bye, [k]: t.value };
    if (!t.value) delete S.bye[k];
    const bad = S.bye.u?.trim() && risky(S.bye.u);
    $('#byx')!.textContent = k === 'u' && bad ? bad : '';
    if (!bad || byeOf(S.bye).u) save();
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
  } else if (d.aqn) {
    askNeed(S.form!, +d.aqn, t.checked);
  } else if (d.aq && t.tagName === 'SELECT') {
    askType(S.form!, d.aq, t.value);
    redo(`[data-aq="${d.aq}"]`);
  } else if (d.fmb) {
    S.form!.v[d.fmb] = t.checked ? '1' : '';
  } else if (d.fmw) {
    const at = new Date(t.value);
    S.form!.v[d.fmw] = Number.isNaN(+at) ? '' : at.toISOString();
    $('#fx1')!.textContent = '';
  } else if (d.fmc) {
    /* a clock at the place itself: kept as it was typed */
    S.form!.v[d.fmc] = t.value ? t.value + (t.type === 'date' ? '' : 'Z') : '';
    $('#fx1')!.textContent = '';
  } else if (d.fph) {
    photo1(t.files![0], d.fph);
  } else if ('fup' in d) {
    upload1(t.files![0]);
  } else if (d.tis) {
    void tieShow(d.tis, t.checked, t);
  } else if ('mpl' in d) {
    void paperList(t as unknown as HTMLInputElement);
  } else if (d.csv) {
    void csv(d.csv as 'price', t.files![0]);
  } else if ('fx1' in d) {
    S.fx = t.value;
    save();
    fill();
  } else if ('byg' in d) {
    S.bye = { ...S.bye, g: '1' };
    if (!t.checked) delete S.bye.g;
    save();
  } else if (d.ow) {
    const b = blockOf(d.ow)!;
    if (t.checked) b.own = true;
    else delete b.own;
    fill();
    save();
  } else if (d.wn) {
    const b = blockOf(S.blk)!;
    const w = whenOf({ ...b.when, [d.wn]: t.value });
    if (w) b.when = w;
    else delete b.when;
    if (d.wn === 'z' && t.value && !w?.z) say('The last day is before the first');
    const y = $('.ctl')!.scrollTop;
    redo(`[data-wn="${d.wn}"]`);
    $('.ctl')!.scrollTop = y;
    save();
  } else if (d.sy) {
    const b = blockOf(d.sy)!;
    if (t.value.trim()) b.say = t.value.trim();
    else delete b.say;
    save();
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
  if (e.key === 'Enter' && el(e).id === 'tgn') {
    e.preventDefault();
    const t = el(e).value.replace(/\s+/g, ' ').trim().slice(0, 24);
    if (t) tags(msg(S.mo)!, (l) => [...new Set([...l, t])].slice(0, 6));
    return;
  }
  if (e.key === 'Enter' && el(e).dataset?.aq && el(e).tagName === 'INPUT') {
    e.preventDefault();
    redo(askOpen(S.form!, el(e).dataset.aq!.split(':')[0]!));
    return;
  }
  if (e.key === 'Escape' && S.step === 'inbox' && S.mo) openMessage('');
});

/* two pages say it differently: the other words take the place of the first ones */
app.addEventListener('click', (e) => {
  const b = el(e).closest<HTMLElement>('[data-alt]');
  const g = S.got;
  if (!b || !g?.alts) return;
  const [k, i] = b.dataset.alt!.split(':') as ['name', string];
  const l = g.alts[k]!;
  const x = l[+i];
  if (!x) return;
  l[+i] = { v: g[k] || '', i: g.from?.[k] ?? 0 };
  g[k] = x.v;
  if (g.from) g.from[k] = x.i;
  delete S.drop[k];
  draw(null);
});
