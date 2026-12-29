/* Typing, pasting and choosing. */
import { CC, cssWrong } from '../../rules.ts';

import { $, $$, app, el, norm, type Trouble } from '../dom.ts';
import { S } from '../state.ts';
import { tieHint } from '../ties.ts';
import { acts } from '../acts/index.ts';
import { api, save, took } from '../api.ts';
import { face1 } from '../acts/extra.ts';
import { assist } from '../acts/assist.ts';
import { close, pick, take } from '../flow.ts';
import { eb, endForm, redo } from '../sheet.ts';
import { fetch1, archive, cards, cv } from '../bring.ts';
import { draw } from '../draw.ts';
import { fill, opts, stageOf, wide } from '../frame.ts';
import { logo } from '../colours.ts';
import { retool } from '../tools.ts';
import { head, read } from '../nets.ts';
import { hlink, idea } from '../address.ts';
import { marks, photo, works } from '../forms/photo.ts';
import { money } from '../forms/fields.ts';
import { rank } from '../search.ts';
import { res } from '../forms/social.ts';
import { say } from '../say.ts';
import { shift } from '../order.ts';
import { soc } from '../icons.ts';
import { pinHint } from '../extra.ts';

const tint = (c: string) => {
  S.tone = c;
  retool();
  fill();
};

/* bringing a page over: the list only shows what was really found */
addEventListener('paste', (e) => {
  if (el(e).id === 'bp') {
    const h = e.clipboardData?.getData('text/html') || '';
    setTimeout(() => {
      S.bh = /<a\b/i.test(h) && h.length < 3e6 ? h : '';
      S.bt = S.bp = $('#bp')?.value || '';
    });
  }
});

let cssT: ReturnType<typeof setTimeout> | undefined;
let tT: ReturnType<typeof setTimeout> | undefined;

app.addEventListener('input', (e) => {
  const t = el(e);
  if (t.id === 'ocs') {
    clearTimeout(cssT);
    cssT = setTimeout(() => {
      S.css = t.value;
      $('#ocx')!.textContent = cssWrong(S.css);
      save();
      fill();
    }, 350);
    return;
  }
  if (t.dataset.nt) {
    S.msgs!.find((x) => x.id === t.dataset.nt)!.txt = t.value;
    return;
  }
  if (t.dataset.fm) {
    S.form!.v[t.dataset.fm] = t.value;
    $('#fx1')!.textContent = '';
    const tin = t.dataset.fm === 'u' && $('#tin');
    if (tin) tin.innerHTML = tieHint(t.value);
    return;
  }
  if (t.id === 'w') {
    S.q = t.value;
    S.hit = -1;
    $('#err')!.textContent = '';
    const has = !!S.q.trim();
    const h = $('#hits');
    h!.innerHTML = has ? opts() : '';
    h!.hidden = !has;
    h!.scrollTop = 0;
    t.setAttribute('aria-expanded', String(has));
    t.removeAttribute('aria-activedescendant');
    $('.scr')!.classList.toggle('typing', has);
    clearTimeout(tT);
    tT = setTimeout(() => {
      const r = norm(S.q).length > 1 && rank(S.q)[0]?.[1];
      const n = r || '';
      if (n === S.job) {
        return;
      }
      S.job = n;
      const g = $('.stage');
      if (g) {
        g.innerHTML = stageOf();
        fill();
      }
    }, 220);
  } else if (t.id === 'sb') {
    const was = !!S.box.trim();
    const wasT = read(S.box).t;
    S.box = t.value;
    const r = read(S.box);
    if (r.t === 'name' && !S.picks.length && soc(S.mode)) {
      S.picks = [S.mode];
    }
    if (r.t !== 'name' && !soc(S.mode)) {
      S.picks = [];
    }
    wide(true);
    if (was !== !!S.box.trim()) {
      const p = t.selectionStart;
      redo('#sb');
      try {
        $('#sb')!.setSelectionRange(p, p);
      } catch {}
    } else {
      if (wasT !== r.t) {
        $('#st')!.textContent = head();
      }
      $('#res')!.innerHTML = res();
      eb();
    }
    if ((e as InputEvent).inputType === 'insertFromPaste' && ['link', 'email'].includes(r.t)) {
      take(r);
    }
  } else if (t.id === 'tel') {
    S.phone = t.value;
    $('#te')!.textContent = '';
    const p = S.phone.trim();
    if (/^\+|^00/.test(p)) {
      const d = p.replace(/^00|\D/g, '');
      const c = Object.keys(CC)
        .filter((k) => d.startsWith(String(CC[k])))
        .sort((a, b) => String(CC[b]).length - String(CC[a]).length)[0];
      if (c && CC[c] !== CC[S.cc]) {
        S.cc = c;
        $('#cc')!.value = c;
        $('.cc b')!.textContent = '+' + CC[c];
      }
    }
    eb();
    clearTimeout(tT);
    tT = setTimeout(() => {
      fill();
      save();
    }, 120);
  } else if (t.id === 'mt' || t.id === 'mu' || t.id === 'ml') {
    S[t.id] = t.value;
    $('#mx')!.textContent = '';
  } else if (t.id === 'bp' || t.id === 'bt2') {
    S.bp = t.value;
    $('#bx')!.textContent = '';
  } else if (t.id === 'bg') {
    S.bg = t.value;
    $('#bx2')!.textContent = '';
  } else if (t.id === 'bu') {
    S.bu = t.value;
    $('#bx')!.textContent = '';
  } else if (t.id === 'hn') {
    S.handle = t.value.trim().replace(/^@/, '').toLowerCase().replace(/\s+/g, '-');
    $('#en')!.textContent = '';
    $('#hl')!.innerHTML = hlink();
  } else if (t.dataset.f) {
    const f = t.dataset.f;
    S[f as 'name'] = t.value;
    if ($('#en')) {
      $('#en')!.textContent = '';
    }
    if (f === 'pin' && $('#pinh')) {
      $('#pinh')!.textContent = pinHint();
    }
    if (f === 'line') {
      $('.sug')?.remove();
    }
    clearTimeout(tT);
    tT = setTimeout(
      () => {
        fill();
        if (S.step !== 'look') {
          save();
        }
        if (f === 'name') {
          idea();
        }
      },
      f === 'name' ? 160 : 90,
    );
  }
});

app.addEventListener('change', (e) => {
  const wn = el(e).dataset.won;
  if (wn) {
    api('POST', '/api/messages/won', { id: wn, sum: el(e).value })
      .then((o) => {
        const m = S.msgs!.find((x) => x.id === wn)!;
        took(o);
        m.won = o.won;
        el(e).value = o.won ? money(o.won) : '';
        say(o.won ? 'Added to your earnings' : 'Cleared');
      })
      .catch((x: Trouble) => say(x.message));
    return;
  }
  const c = el(e).dataset.c;
  if (c === 'mark' && el(e).checked && !S.name.trim()) {
    el(e).checked = false;
    say('Add your name first');
    return $('#pn')?.focus();
  }
  if (c) {
    S[c as 'msg'] = el(e).checked;
    save();
    if (c === 'adult') {
      draw();
    } else if (c !== 'list') {
      fill();
    }
    if (c === 'mark' && S.mark && S.user) {
      marks()
        .then(() => say('Your name is on your pictures'))
        .catch((x: Trouble) => say(x.message));
    }
  }
  if (el(e).id === 'cc') {
    S.cc = el(e).value;
    $('.cc b')!.textContent = '+' + CC[S.cc];
    fill();
    save();
  }
  if ('f2' in el(e).dataset) {
    photo(el(e).files![0]);
  }
  if ('f6' in el(e).dataset) {
    works([...el(e).files!]);
  }
  if ('lg' in el(e).dataset) {
    void logo(el(e).files![0]).then((c) => {
      if (c) tint(c);
    });
  }
  if ('anyc' in el(e).dataset) {
    tint(el(e).value);
  }
  if ('f9' in el(e).dataset) {
    void face1(el(e).files![0]);
  }
  if ('f8' in el(e).dataset) {
    const l = [...el(e).files!];
    if (l.length) {
      cards(l);
    }
  }
  if ('f7' in el(e).dataset) {
    const f = el(e).files![0];
    if (f && /\.(pdf|docx)$/i.test(f.name)) {
      cv(f);
    } else if (f && /\.zip$/i.test(f.name) && f.size < 2.1e9) {
      const old = () =>
        f.size > 3.5e6
          ? ($('#bx')!.textContent = 'No page and no business was found in that file.')
          : f.arrayBuffer().then((b) => {
              let s = '';
              for (const x of new Uint8Array(b)) {
                s += String.fromCharCode(x);
              }
              fetch1({ file: btoa(s), zip: true });
            });
      $('#bx')!.textContent = 'Looking inside the file…';
      archive(f).then(
        (go) => (go ? go() : old()),
        () => ($('#bx')!.textContent = 'That ZIP file could not be opened.'),
      );
    } else if (f) {
      if (f.size > 3.5e6) {
        $('#bx')!.textContent = 'That file is too large.';
      } else {
        f.text().then((t) => fetch1({ file: t, paste: /\.txt$/i.test(f.name) }));
      }
    }
  }
  const si = el(e).dataset.si;
  if (si && S.sites?.[+si]) S.sites[+si]!.on = el(e).checked;
  const kp = el(e).dataset.kp;
  if (kp) {
    if (el(e).checked) {
      delete S.drop[kp];
    } else {
      S.drop[kp] = 1;
    }
  }
  const as = el(e).dataset.as;
  if (as) {
    assist({ [as]: el(e).checked }, () => (el(e).checked = !el(e).checked));
  }
  if (el(e).dataset.mu1) {
    const off = [...document.querySelectorAll<HTMLInputElement>('[data-mu1]')].filter((x) => !x.checked);
    assist({ mute: off.map((x) => x.dataset.mu1!) }, () => (el(e).checked = !el(e).checked));
  }
});

app.addEventListener(
  'toggle',
  (e) => {
    const box = e.target as HTMLDetailsElement;
    if (box.classList.contains('tms')) S.tmo = box.open;
    else if (box.classList.contains('see')) S.seeing = box.open;
  },
  true,
);
app.addEventListener('focusin', (e) => {
  if (['sb', 'tel', 'mt', 'mu', 'ae', 'ap'].includes(el(e).id) && $('.sheet')) {
    wide(true);
  }
});

app.addEventListener('focusout', (e) => {
  if (el(e).id === 'sb' && !S.box && !S.mode) {
    setTimeout(() => {
      if (!S.box && !S.mode && document.activeElement?.id !== 'sb') {
        wide(false);
      }
    }, 160);
  }
});

app.addEventListener('keydown', (e) => {
  const id = el(e).id;
  if (el(e).dataset?.fe2 && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    return el(e).click();
  }
  if (e.key === 'Enter' && el(e).dataset?.fm && el(e).tagName === 'INPUT') {
    e.preventDefault();
    return acts().form1();
  }
  if (e.key === 'Escape' && S.form) {
    return endForm();
  }
  if (el(e).dataset?.grip !== undefined && /^Arrow(Up|Down)$/.test(e.key)) {
    e.preventDefault();
    return shift(el(e), e.key === 'ArrowUp' ? -1 : 1);
  }
  if (e.key === 'Enter' && id === 'mt') {
    e.preventDefault();
    return acts().link1();
  }
  if (e.key === 'Enter' && ['sb', 'tel', 'ad'].includes(id)) {
    e.preventDefault();
    if (id === 'ad') {
      acts().add();
    } else if (id === 'tel') {
      acts()[S.phone.trim() ? 'tel' : 'cancel']();
    } else {
      const r = read(S.box);
      if (r.t === 'name') {
        acts().names();
      } else {
        acts().add1();
      }
    }
    return;
  }
  if (e.key === 'Escape' && id === 'sb') {
    return acts().cancel();
  }
  if (id !== 'w') {
    return;
  }
  const l = $$('#hits [role=option]');
  if (e.key === 'Enter') {
    e.preventDefault();
    if (S.hit >= 0 && l[S.hit]) {
      pick(l[S.hit]!.dataset.j!);
    } else {
      acts().go();
    }
  } else if (e.key === 'Escape') {
    close();
  } else if (/^Arrow(Up|Down)$/.test(e.key) && l.length && !$('#hits')!.hidden) {
    e.preventDefault();
    S.hit =
      (S.hit + (e.key === 'ArrowDown' ? 1 : -1) + l.length + (S.hit < 0 && e.key === 'ArrowUp' ? 1 : 0)) %
      l.length;
    l.forEach((o, i) => o.setAttribute('aria-selected', String(i === S.hit)));
    l[S.hit]!.scrollIntoView({ block: 'nearest' });
    el(e).setAttribute('aria-activedescendant', 'o' + S.hit);
  }
});
