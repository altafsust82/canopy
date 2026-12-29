/* What buttons do: forms, links and blocks. */

import * as Rules from '../../rules.ts';

import { $, $$, norm, type Trouble } from '../dom.ts';
import { FORMS } from '../forms/fields.ts';
import { S, now } from '../state.ts';
import { all, looks, phoneOk } from '../page.ts';
import { api, push, save, took } from '../api.ts';
import { best } from '../search.ts';
import { calmBox, endForm, redo } from '../sheet.ts';
import { draw, show } from '../draw.ts';
import { another, fetch1 } from '../bring.ts';
import { fill, sizer, wide } from '../frame.ts';
import { go, load, pick, take } from '../flow.ts';
import { netName, soc } from '../icons.ts';
import { photo, works } from '../forms/photo.ts';
import { savePic } from '../forms/pic.ts';
import { read, workSite } from '../nets.ts';
import { res } from '../forms/social.ts';
import { say } from '../say.ts';
import { blockOf, isKind } from '../extra.ts';
import { dropRow, saveRow } from './extra.ts';

const blob = (u: string): Blob => {
  const [h, b] = u.split(',');
  return new Blob([Uint8Array.from(atob(b!), (c) => c.charCodeAt(0))], {
    type: h!.slice(5, h!.indexOf(';')),
  });
};

export const formActs = {
  form1() {
    const F = S.form!;
    if (isKind(F.k)) {
      return saveRow(F.k);
    }
    if (F.k === 'pic') {
      savePic();
      say('Saved');
      return endForm();
    }
    const c = FORMS[F.k];
    const v: Record<string, string> = {};
    for (const [k] of c.f) {
      v[k] = (F.v[k] || '').replace(/[^\S\n]+/g, ' ').trim();
    }
    if (F.k === 'info') {
      if (v.d || v.p) {
        S.info[F.i] = v;
      } else {
        delete S.info[F.i];
      }
    } else {
      if (!v.t) {
        $('#fx1')!.textContent =
          F.k === 'path'
            ? 'Say what happened.'
            : F.k === 'badge'
              ? 'Write the badge.'
              : 'Give the project a name.';
        return $('[data-fm=t]')!.focus();
      }
      if (F.k === 'badge' && S.badge.some((x, i) => x === v.t && i !== F.i)) {
        $('#fx1')!.textContent = 'You already have this badge.';
        return;
      }
      const l = S[F.k] as (string | object)[];
      const x = F.k === 'badge' ? v.t : F.k === 'story' ? { ...v, w: F.v.w || '' } : v;
      if (F.i < 0) {
        l.push(x);
      } else {
        l[F.i] = x;
      }
    }
    say('Saved');
    endForm();
  },
  formx() {
    const F = S.form!;
    if (F.k === 'info') {
      delete S.info[F.i];
    } else if (isKind(F.k)) {
      dropRow(F.k, F.i);
    } else if (F.k !== 'pic') {
      S[F.k].splice(F.i, 1);
    }
    say('Removed. Undo is at the top.');
    endForm();
  },
  worksite() {
    const d = workSite();
    S.links.web = d;
    redo('#st');
    fill();
    save();
    say(d + ' added');
  },
  async prove() {
    S.mode = 'prove';
    S.code = '';
    redo('#st');
    try {
      await push();
      const o = await api('POST', '/api/prove', {});
      S.code = o.code;
      if (S.mode === 'prove') {
        redo('#st');
      }
    } catch (err) {
      const e = err as Trouble;
      S.mode = '';
      redo();
      say(e.message);
    }
  },
  async prove1() {
    const b = $('#eb');
    b!.disabled = true;
    b!.textContent = 'Checking…';
    try {
      took(await api('POST', '/api/prove', { check: true }));
      S.mode = '';
      redo('#st');
      fill();
      say('Your website is verified');
    } catch (err) {
      const e = err as Trouble;
      redo();
      $('#px1')!.textContent = e.message;
    } finally {
      b!.disabled = false;
    }
  },
  add() {
    const i = $('#ad');
    const v = i!.value.replace(/\s+/g, ' ').trim();
    if (!v) {
      i!.focus();
      return;
    }
    const t = v.charAt(0).toUpperCase() + v.slice(1);
    const same = all().find((x) => norm(x) === norm(t));
    if (!same) {
      if (S.own.length >= 8) {
        say('Eight of your own is the most for now.');
        return;
      }
      S.own.push(t);
    }
    if (!S.on.includes(same || t)) {
      S.on.push(same || t);
    }
    redo('#ad');
    fill();
    save();
  },
  add1() {
    const r = read(S.box);
    if (['link', 'email', 'city', 'phone'].includes(r.t)) {
      take(r);
    }
  },
  names() {
    if (!S.picks.length) {
      return say('Tap at least one place.');
    }
    const v = '@' + S.box.trim().replace(/^@/, '');
    S.picks.forEach((n) => (S.links[n] = v));
    const n = S.picks.length;
    say(n === 1 ? netName(S.picks[0]!) + ' added' : n + ' places added');
    calmBox();
  },
  tel() {
    if (!phoneOk()) {
      $('#te')!.textContent = 'Check this number. Some digits look missing or extra.';
      $('#tel')!.focus();
      return;
    }
    say(S.call || S.wa ? 'Number added' : 'Number saved as private');
    calmBox();
  },
  mail() {
    S.mail = !S.mail;
    $('#res')!.innerHTML = res();
    $('[data-a=mail]')!.focus();
    fill();
    save();
  },
  more() {
    S.more = true;
    redo();
    $('.chips [aria-pressed=false]')?.focus();
  },
  mol() {
    const l = looks().length;
    S.lk = true;
    draw();
    show(l);
  },
  nets() {
    S.nets = true;
    $('#res')!.innerHTML = res();
    $$('[data-pk]')[6]?.focus();
  },
  cancel() {
    if (S.mode === 'phone' && !phoneOk()) {
      S.phone = '';
      S.call = S.wa = false;
    }
    calmBox();
  },
  clear() {
    S.box = '';
    S.picks = [];
    S.nets = false;
    redo('#sb');
  },
  async paste() {
    try {
      const t = (await navigator.clipboard.readText()).trim().slice(0, 200);
      if (!t) {
        return say('There is nothing to paste yet.');
      }
      S.box = t;
      const r = read(t);
      if (['link', 'email', 'phone'].includes(r.t)) {
        take(r);
      } else {
        S.picks = soc(S.mode) ? [S.mode] : [];
        wide(true);
        redo();
      }
    } catch {
      say('Press and hold in the box to paste.');
      $('#sb')!.focus();
    }
  },
  link1() {
    const t = S.mt.replace(/\s+/g, ' ').trim();
    const u = S.mu.trim();
    const x = $('#mx');
    const bad = u ? Rules.risky(u) : 'Paste the address.';
    if (bad) {
      x!.textContent = bad;
      return $('#mu')!.focus();
    }
    if (!t) {
      x!.textContent = 'Say what the button should say.';
      return $('#mt')!.focus();
    }
    if (S.more_.some((m, i) => m.t === t && i !== S.mi) || S.on.includes(t)) {
      x!.textContent = 'You already have something with this name.';
      return $('#mt')!.focus();
    }
    if (S.ml && Rules.over(S.ml)) {
      x!.textContent = 'That day has passed. Choose a later one, or leave it empty.';
      return $('#ml')!.focus();
    }
    const m = { t, u: /^https?:\/\//i.test(u) ? u : 'https://' + u, ...(S.ml ? { until: S.ml } : {}) };
    if (S.mi < 0) {
      S.more_.push(m);
    } else {
      if (S.star === S.more_[S.mi]!.t) {
        S.star = t;
      }
      S.more_[S.mi] = m;
    }
    say(S.mi < 0 ? 'Link added' : 'Link saved');
    calmBox();
  },
  oldg() {
    const t = S.bg.trim();
    if (t.length < 2) {
      $('#bx2')!.textContent = 'Type the name of your old site first.';
      return $('#bg')!.focus();
    }
    fetch1({ google: t });
  },
  speak() {
    S.word = '';
    go('speak');
  },
  bring() {
    S.word = '';
    S.bk = '';
    S.bus = [];
    S.pastes = false;
    go('bring');
  },
  plusone() {
    const i = $('#bu')!;
    if (!i.value.trim()) {
      $('#bx')!.textContent = 'Paste a link first.';
      return i.focus();
    }
    if (!another(i.value)) {
      $('#bx')!.textContent = 'That does not look like a link, or it is already in the list.';
      return i.focus();
    }
    S.bu = '';
    S.word = '';
    i.value = '';
    draw();
    $('#bu')?.focus();
  },
  sort() {
    const t = S.bp.trim();
    if (t.length < 4) {
      $('#bx')!.textContent = 'Paste your links first.';
      return $('#bp')!.focus();
    }
    fetch1({ file: S.bh && S.bt === S.bp ? S.bh : t, paste: true });
  },
  made() {
    const g = S.got;
    const k = (x: string) => !S.drop[x];
    const j = $('#kj')!.value.trim();
    if (!j) {
      $('#kx')!.textContent = 'Say what you do, so Canopy can choose good looks.';
      return $('#kj')!.focus();
    }
    if (S.user && S.page && !S.shown) {
      load(S.page.draft);
    }
    const n = best(j) || j;
    Object.assign(S, {
      name: (k('name') && g!.name) || S.name,
      line: (k('line') && g!.line) || '',
      links: Object.fromEntries(Object.entries(g!.nets).filter(([x]) => k('n:' + x))),
      more_: g!.more
        .filter((m, i) => k('m:' + i))
        .filter((m, i, a) => a.findIndex((z) => z.t === m.t) === i)
        .slice(0, 12),
      email: (k('mail') && g!.mail) || S.email,
      mail: false,
      phone: (k('tel') && g!.tel) || S.phone,
      call: false,
      wa: false,
      star: '',
    });
    if (k('town') && g!.town) {
      S.town = g!.town;
    }
    if (k('hours') && g!.hours) {
      S.hours = g!.hours;
    }
    if (g!.path?.length) {
      S.path = g!.path.filter((_, i) => k('p:' + i));
    }
    if (g!.story?.length) {
      S.story = g!.story.filter((_, i) => k('y:' + i));
    }
    if (g!.badge?.length) {
      S.badge = g!.badge.filter((_, i) => k('b:' + i));
    }
    /* a list that keeps itself up to date goes to the "Latest" part of the page */
    for (const x of (g!.feeds || []).filter((_, i) => k('f:' + i))) {
      let b = blockOf('feed');
      if (!b) S.extra.push((b = { k: 'feed', l: [] }));
      if (b.l.length < 6 && !b.l.some((y) => y.u === x.u)) b.l.push({ u: x.u, t: x.t });
      S.posts[x.u] = x.posts;
    }
    /* what customers said on Google, and the stars there */
    const said = (g!.said || []).filter((_, i) => k('v:' + i));
    if (said.length) {
      let b = blockOf('say');
      if (!b) S.extra.push((b = { k: 'say', l: [] }));
      for (const x of said)
        if (b.l.length < 8 && !b.l.some((y) => y.d === x.d))
          b.l.push({ d: x.d, t: x.t, s: x.s, r: String(x.r) });
    }
    const nums = (g!.nums || []).filter((_, i) => k('q:' + i));
    if (nums.length) {
      let b = blockOf('num');
      if (!b) S.extra.push((b = { k: 'num', l: [] }));
      const same = (t: string) => t.split(',')[0];
      b.l = [...nums, ...b.l.filter((y) => !nums.some((x) => same(x.t) === same(y.t!)))].slice(0, 4);
    }
    if (g!.mates && k('mates')) {
      let b = blockOf('note');
      if (!b) S.extra.push((b = { k: 'note', l: [] }));
      b.l = [
        ...b.l.filter((y) => y.t !== 'Often writes with'),
        { t: 'Often writes with', d: g!.mates },
      ].slice(-4);
    }
    if (g!.score && k('v:s')) {
      let b = blockOf('rate');
      if (!b) S.extra.push((b = { k: 'rate', l: [] }));
      b.l = [g!.score, ...b.l.filter((y) => y.s !== 'Google')].slice(0, 4);
    }
    const own = (g!.own || []).filter((_, i) => k('s:' + i));
    const pics = (g!.pics || []).map((u, i) => ({ u, n: g!.names?.[i] || '' })).filter((_, i) => k('i:' + i));
    const fe = S.feel;
    const go2 = async () => {
      if (pics.length) {
        S.work = [];
        /* what a picture is called there is offered as its description */
        await works(
          await Promise.all(pics.map(async (x) => new File([await blob(x.u)], `${x.n || 'photo'}.jpg`))),
        );
      }
      /* the services of the page start again with what they really do */
      S.brought = own.length ? own : null;
      S.for = own.length ? '' : S.for;
      pick(n, fe, !!g!.cv);
    };
    if (k('photo') && g!.photo) {
      photo(blob(g!.photo)).then(go2);
    } else {
      go2();
    }
  },
  fit() {
    S.fit = !S.fit;
    now.still = true;
    $('.siz')!.innerHTML = sizer();
    $('.looks')!.classList.toggle('fit', S.fit);
    $$('.looks .page').forEach((p) => (p.scrollTop = 0));
    fill();
    show(S.look, 'auto');
    setTimeout(() => (now.still = false), 250);
  },
};
