/* Pressing and dragging. */

import { assist } from '../acts/assist.ts';
import * as Rules from '../../rules.ts';
import type { Status } from '../../types.ts';
import type { State } from '../types.ts';
import { $, $$, app, el, type Trouble } from '../dom.ts';
import { I, soc, svg } from '../icons.ts';
import { S } from '../state.ts';
import { acts } from '../acts/index.ts';
import { api, enc, keep, push, save, took } from '../api.ts';
import { ask1 } from '../ask.ts';
import { count } from '../bring.ts';
import { draw, show } from '../draw.ts';
import { eb, openForm, redo, setSh, words } from '../sheet.ts';
import { fill, front, own1, pic, wide } from '../frame.ts';
import { paint } from '../share/poster.ts';
import { go, pick } from '../flow.ts';
import { may } from '../pages.ts';
import { res } from '../forms/social.ts';
import { retool } from '../tools.ts';
import { say } from '../say.ts';
import { sentIt, waNo } from '../forms/fields.ts';
import { blockOf, isKind } from '../extra.ts';
import { link } from '../nets.ts';
import { newRow, openPart } from '../acts/extra.ts';
import { picOf } from '../forms/pic.ts';
import { again } from '../acts/inbox.ts';
import { dropKey } from '../locks.ts';
import { dropShort } from '../hand.ts';
import { tieDo } from '../ties.ts';
import { mindDo } from '../mind.ts';

app.addEventListener('click', (e) => {
  const p = el(e).closest<HTMLElement>('[data-idp]');
  if (p) {
    try {
      sessionStorage.setItem('canopy-after', S.after || '');
    } catch {}
    if (S.user) {
      push()
        .catch(() => {})
        .finally(() => (location.href = '/auth/' + p.dataset.idp));
    } else {
      location.href = '/auth/' + p.dataset.idp;
    }
    return;
  }
  const ti = el(e).closest<HTMLElement>('[data-ti]');
  if (ti) return void tieDo(ti.dataset.ti!, ti);
  const mi = el(e).closest<HTMLButtonElement>('[data-mi]');
  if (mi) return void mindDo(mi.dataset.mi!, mi);
  const b = el(e).closest<HTMLElement>(
    '[data-bd],[data-t],[data-s],[data-k],[data-j],[data-a],[data-g],[data-l],[data-d],[data-m],[data-x],[data-pk],[data-o],[data-w],[data-pi],[data-pd],[data-tw],[data-pt],[data-un],[data-del],[data-q],[data-tn],[data-fn2],[data-tl],[data-vw],[data-st],[data-star],[data-mx],[data-edit],[data-bu],[data-dy],[data-ask1],[data-may],[data-cp],[data-sh1],[data-ok1],[data-sh],[data-fa],[data-fe2],[data-bs],[data-pw],[data-fe],[data-tb],[data-sn],[data-nd],[data-hot],[data-pkd],[data-shd]',
  );
  if (!b) {
    return;
  }
  const d = b.dataset;
  if (d.pkd) {
    void dropKey(d.pkd);
    return;
  }
  if (d.shd) {
    void dropShort(d.shd);
    return;
  }
  if (d.sn) {
    const m = S.msgs!.find((x) => x.id === d.sn)!;
    sentIt(m, !m.sent)
      .then(() => {
        $(`[data-sn="${m.id}"]`)?.focus({ preventScroll: true });
        say(m.sent ? 'Canopy reminds you if they go quiet' : 'Not answered yet');
      })
      .catch((x: Trouble) => say(x.message));
    return;
  }
  if (d.nd) {
    const [k, id] = d.nd.split(':');
    const m = S.msgs!.find((x) => x.id === id)!;
    const t = $(`[data-nt="${id}"]`)!
      .value.trim()
      .replace(/\{name\}/gi, m.name.trim().split(/\s+/)[0]!);
    const e = enc(t);
    if (!t) {
      return $(`[data-nt="${id}"]`)!.focus();
    }
    const then = () =>
      sentIt(m, true)
        .then(() =>
          say(
            k === 'copy'
              ? 'Copied. Paste it where you talk to them'
              : 'Marked as answered. Did not send it? Tap “I answered” to undo',
          ),
        )
        .catch((x: Trouble) => say(x.message));
    if (k === 'copy') {
      navigator.clipboard?.writeText(t).then(then, () => say('Press and hold the text to copy it.'));
    } else {
      if (k === 'wa') {
        window.open('https://wa.me/' + waNo(m.reply) + '?text=' + e, '_blank', 'noopener');
      } else {
        location.href =
          k === 'sms'
            ? 'sms:' + m.reply.replace(/[^+\d]/g, '') + '?&body=' + e
            : 'mailto:' +
              encodeURIComponent(m.reply).replace(/%40/g, '@') +
              '?subject=' +
              encodeURIComponent(m.sent ? 'Following up' : 'Your message on my page') +
              '&body=' +
              e;
      }
      then();
    }
    return;
  }
  if (d.vw) {
    const on = d.vw === 'pub';
    /* somebody who only looks has nothing to go back to but the start */
    if (!on && !may.edit()) return go('home');
    if (on === S.pub) {
      return;
    }
    S.pub = on;
    front();
    if (!on) {
      $('[data-vw=pub]')?.focus({ preventScroll: true });
    }
  } else if (d.tl) {
    if (S.tool === d.tl) {
      return;
    }
    S.tool = d.tl as State['tool'];
    $$('.tbr [data-tl]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.tl === d.tl)));
    retool(d.tl === 'you' && b.matches('.txt') ? '#pn' : '');
    fill();
    show(S.look, 'auto');
  } else if (d.sh) {
    const [k, v] = d.sh.split(':');
    S[k as 'shade'] = v || '';
    $$(`[data-sh^="${k}:"]`).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    fill();
  } else if (d.fa) {
    if (isKind(d.fa)) {
      newRow(d.fa);
    } else {
      openForm(d.fa as 'story', -1, {});
    }
  } else if (d.fe2) {
    const [k, at] = d.fe2.split(':') as ['on' | 'story' | 'path' | 'badge', string];
    const i = +at;
    if ((k as string) === 'extra') {
      return openPart(S.extra[i]!.k);
    }
    if (isKind(k)) {
      return openForm(k, i, blockOf(k)!.l[i]);
    }
    if (k === 'on') {
      openForm('info', S.on[i]!, S.info[S.on[i]!]);
    } else {
      openForm(k, i, k === 'badge' ? { t: S.badge[i] } : S[k][i]);
    }
  } else if (d.bs) {
    S.form!.v.t = d.bs;
    acts().form1();
  } else if (d.pw) {
    const w = S.work[+d.pw];
    S.form!.v.w = S.form!.v.w === w ? '' : w;
    $$('[data-pw]').forEach((x) =>
      x.setAttribute('aria-pressed', String(S.form!.v.w === S.work[+x.dataset.pw!])),
    );
  } else if (d.fe !== undefined) {
    S.feel = d.fe;
    $$('[data-fe]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  } else if (d.air !== undefined) {
    api('POST', '/api/air', d.air ? { url: link(d.air), hours: 2 } : { off: true })
      .then((o) => {
        took(o);
        draw();
        say(d.air ? 'Your page says you are live' : 'Stopped');
      })
      .catch((x: Trouble) => say(x.message));
  } else if (d.tb !== undefined) {
    api('POST', '/api/assist', { stat: d.tb })
      .then((o) => {
        took(o);
        S.stat = o.page.draft.stat;
        keep(false);
        draw();
        $(`[data-tb="${d.tb}"]`)?.focus();
        say(d.tb ? Rules.STATS[d.tb as Status] : 'Hidden');
      })
      .catch((x: Trouble) => say(x.message));
  } else if (d.t) {
    if (d.t === S.part && !S.form) {
      return;
    }
    S.form = null;
    wide(false);
    if (S.sh === 'low') {
      setSh('');
    }
    S.part = d.t;
    S.blk = '';
    S.mode = S.box = '';
    S.picks = [];
    if (d.t === 'offer' && !S.seen) {
      S.seen = true;
      save();
    }
    $$('[data-t]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    redo();
    fill();
  } else if (d.m) {
    S.mode = d.m;
    S.box = d.m === 'city' ? S.town : '';
    if (d.m === 'more') {
      S.mi = -1;
      S.mt = S.mu = S.ml = '';
      wide(true);
      return redo('#mu');
    }
    S.picks = soc(d.m) ? [d.m] : [];
    S.nets = false;
    if (d.m !== 'phone') {
      wide(true);
    }
    redo(d.m === 'phone' ? '#tel' : '#sb');
  } else if (d.x) {
    const k = d.x;
    if (k === 'phone') {
      S.phone = '';
      S.call = S.wa = false;
    } else if (k === 'email') {
      S.email = '';
      S.mail = false;
    } else if (k === 'city') {
      S.town = '';
    } else {
      delete S.links[k];
    }
    redo('#st');
    fill();
    save();
  } else if (d.pk) {
    const i = S.picks.indexOf(d.pk);
    if (i < 0) {
      S.picks.push(d.pk);
    } else {
      S.picks.splice(i, 1);
    }
    $('#res')!.innerHTML = res();
    $(`[data-pk="${d.pk}"]`)?.focus();
    eb();
  } else if (d.o) {
    if (d.o === 'none') {
      S.call = S.wa = false;
    } else {
      S[d.o as 'call'] = !S[d.o as 'call'];
    }
    const y = $('.ctl')!.scrollTop;
    redo(`[data-o="${d.o}"]`);
    $('.ctl')!.scrollTop = y;
    fill();
    save();
  } else if ('tn' in d) {
    S.tone = d.tn!;
    retool(`[data-tn="${d.tn}"]`);
    fill();
  } else if ('fn2' in d) {
    S.font = d.fn2!;
    retool(`[data-fn2="${d.fn2}"]`);
    fill();
  } else if ('st' in d) {
    S.stat = d.st!;
    $$('[data-st]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    fill();
    save();
  } else if (d.star !== undefined) {
    const on = S.star !== d.star;
    S.star = on ? d.star : '';
    const y = $('.ctl')!.scrollTop;
    redo(`[data-star="${CSS.escape(d.star)}"]`);
    $('.ctl')!.scrollTop = y;
    fill();
    save();
    say(on ? 'It now comes first, in gold' : 'No highlight');
  } else if (d.mx !== undefined) {
    const m = S.more_.splice(+d.mx, 1)[0]!;
    if (S.star === m.t) {
      S.star = '';
    }
    redo('#st');
    fill();
    save();
    say('Link removed. Undo is at the top.');
  } else if (d.edit !== undefined) {
    const m = S.more_[+d.edit]!;
    S.mi = +d.edit;
    S.mt = m.t;
    S.mu = m.u;
    S.ml = m.until || '';
    S.mode = 'more';
    wide(true);
    redo('#mt');
  } else if (d.hot !== undefined) {
    S.hot = d.hot === '1';
    draw();
    $(`[data-hot="${d.hot}"]`)?.focus();
  } else if (d.bd !== undefined) {
    S.bus.splice(+d.bd, 1);
    draw();
    $('#bu')?.focus();
  } else if (d.bu !== undefined) {
    const i = $('#bu');
    i!.value = d.bu;
    i!.placeholder = (
      {
        Linktree: 'linktr.ee/you',
        'Your website': 'yourname.com',
        GitHub: 'github.com/you',
        ORCID: 'orcid.org/0000-0000-0000-0000',
        'Apple Music': 'music.apple.com/us/artist/you/123456789',
        Dribbble: 'dribbble.com/you',
      } as Record<string, string>
    )[b.textContent]!;
    i!.focus();
  } else if (d.dy) {
    S.days = +d.dy;
    $$('[data-dy]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    count();
  } else if (d.may) {
    void assist({ ai: d.may !== 'none', less: d.may === 'less' });
  } else if (d.ask1) {
    ask1(b as HTMLButtonElement);
  } else if (d.cp) {
    navigator.clipboard?.writeText(d.cp).then(
      () => (b.textContent = 'Copied'),
      () => say('Press and hold the address to copy it.'),
    );
  } else if (d.sh1) {
    navigator.share({ url: d.sh1 }).catch(() => {});
  } else if (d.ok1) {
    const m = S.msgs!.find((x) => x.id === d.ok1)!;
    api('POST', '/api/messages/done', { id: m.id, done: !m.done })
      .then((o) => {
        took(o);
        m.done = m.done ? 0 : 1;
        again();
        $(`[data-ok1="${m.id}"]`)?.focus();
      })
      .catch((e: Trouble) => say(e.message));
  } else if (d.pi) {
    openForm('pic', +d.pi, S.pics[picOf(+d.pi)]);
  } else if (d.pd) {
    S.form!.v.d = d.pd;
    redo('[data-fm=d]');
  } else if (d.tw) {
    S.line = d.tw;
    redo('#ln');
    fill();
    save();
    say('Changed. Undo is at the top.');
  } else if (d.w) {
    delete S.pics[S.work[+d.w]!];
    S.work.splice(+d.w, 1);
    redo('[data-f6]');
    fill();
    save();
  } else if (d.pt) {
    S.tab = d.pt as State['tab'];
    draw();
    $(`[data-pt="${d.pt}"]`)?.focus();
  } else if (d.q) {
    S.qs = +d.q;
    $$('[data-q]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    paint();
  } else if (d.un) {
    const f = S.tab === 'following';
    if (
      !confirm(
        f ? 'Stop following @' + d.un + '?' : 'Remove @' + d.un + ' from your followers? They are not told.',
      )
    ) {
      return;
    }
    (f
      ? api('POST', '/api/follow', { name: d.un, on: false })
      : api('POST', '/api/follower/remove', { name: d.un })
    )
      .then(async () => {
        const [me, l] = await Promise.all([api('GET', '/api/me'), api('GET', '/api/people')]);
        took(me);
        S.people = l;
        draw();
      })
      .catch((e: Trouble) => say(e.message));
  } else if (d.del) {
    if (!confirm('Delete this message? It cannot be brought back.')) {
      return;
    }
    api('POST', '/api/messages/delete', { id: d.del })
      .then((o) => {
        took(o);
        S.msgs = S.msgs!.filter((m) => m.id !== d.del);
        S.mo = '';
        draw();
        say('Message deleted');
      })
      .catch((e: Trouble) => say(e.message));
  } else if (d.s) {
    const i = S.on.indexOf(d.s);
    if (i < 0) {
      S.on.push(d.s);
    } else {
      S.on.splice(i, 1);
    }
    b.setAttribute('aria-pressed', String(i < 0));
    b.firstElementChild!.outerHTML = svg(i < 0 ? I.ok : I.plus, 18, 2.6);
    fill();
    save();
  } else if (d.k) {
    S.kind = d.k as State['kind'];
    $('.nl')!.textContent = words().name;
    $$('[data-k]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    $('#tool .note')!.textContent = words().note;
    $('.pic')!.outerHTML = pic(own1());
    $('.two')!.classList.toggle('nologo', d.k === 'business' && !S.photo);
    fill();
  } else if (d.j) {
    pick(d.j);
  } else if (d.a) {
    acts()[d.a as keyof ReturnType<typeof acts>]();
  } else if (d.g) {
    S.group = S.group === +d.g ? -1 : +d.g;
    const y = $('.list')!.scrollTop;
    draw();
    $('.list')!.scrollTop = y;
    const n = $(`[data-g="${d.g}"]`);
    n!.focus({ preventScroll: true });
    if (S.group >= 0) {
      const l = $('.list');
      l!.scrollTop += n!.getBoundingClientRect().top - l!.getBoundingClientRect().top - 6;
    }
  } else {
    const n = +d.l!;
    /* a second tap on a small page opens it at full size */ if (
      S.fit &&
      n === S.look &&
      !b.matches('button')
    ) {
      return acts().fit();
    }
    if (b.matches('.lth') || S.fit || n !== S.look) {
      show(n);
    }
  }
});

/* the sheet: drag its handle, or tap it for small, tall and back. The tap that ends a drag does not count. */
const dragged = new WeakSet<HTMLElement>();

app.addEventListener('pointerdown', (e) => {
  const h = el(e).closest<HTMLElement>('.hdl');
  if (!h) {
    return;
  }
  const sh = h.parentElement!;
  const H = sh.parentElement!.clientHeight;
  const y0 = e.clientY;
  const h0 = sh.offsetHeight;
  let m = false;
  h.setPointerCapture(e.pointerId);
  const mv = (x: { clientY: number }) => {
    const dy = y0 - x.clientY;
    if (Math.abs(dy) > 6) {
      m = true;
    }
    if (m) {
      sh.classList.remove('low');
      sh.classList.add('drag');
      sh.style.height = Math.max(96, Math.min(H - 80, h0 + dy)) + 'px';
    }
  };
  const up = () => {
    h.removeEventListener('pointermove', mv);
    sh.classList.remove('drag');
    if (m) {
      dragged.add(h);
    } else {
      dragged.delete(h);
    }
    if (m) {
      const f = sh.offsetHeight / H;
      setSh(f < 0.26 ? 'low' : Math.min(0.9, f));
    }
  };
  h.addEventListener('pointermove', mv);
  h.addEventListener('pointerup', up, { once: true });
  h.addEventListener('pointercancel', up, { once: true });
});

app.addEventListener('click', (e) => {
  const h = el(e).closest<HTMLElement>('.hdl');
  if (!h) {
    return;
  }
  if (dragged.delete(h)) {
    return;
  }
  setSh(S.sh === '' ? 'low' : S.sh === 'low' ? 0.9 : '');
});

app.addEventListener('keydown', (e) => {
  const p = el(e).closest?.<HTMLElement>('.looks .page');
  if (p && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    p.click();
  } else if (e.key === 'Escape' && S.pub) {
    S.pub = false;
    front();
    $('[data-vw=pub]')?.focus({ preventScroll: true });
  }
});
