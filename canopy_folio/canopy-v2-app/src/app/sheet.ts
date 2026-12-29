/* The editing panel next to the page. */

import { job } from '../page/library.ts';
import * as Rules from '../rules.ts';

import type { Form, FormKind, State } from './types.ts';
import { $, $$, esc, narrow, small } from './dom.ts';
import { BACK, I, svg } from './icons.ts';
import { S, TABLES, WEB } from './state.ts';
import { all, kind, looks, phoneOk } from './page.ts';
import { fill, nameBox, pic, vsw, wide } from './frame.ts';
import { patch } from '../page/patch.ts';
import { formUI, mine3, tables } from './forms/fields.ts';
import { linked, read, rowOf } from './nets.ts';
import { mid } from './search.ts';
import { note1 } from './say.ts';
import { tones } from './tone.ts';
import { lineHelp } from './mind.ts';
import { save } from './api.ts';
import { may } from './pages.ts';
import { social } from './forms/social.ts';
import { blockOf, extraTab, isKind } from './extra.ts';

export const part = () =>
  S.form
    ? formUI()
    : S.part === 'social'
      ? social()
      : S.part === 'about'
        ? about()
        : S.part === 'extra'
          ? extraTab()
          : `<h2 id="st" tabindex="-1">What do you offer?</h2><p class="hint">${job(S.job) ? 'Tap what you do. Only those show on your page.' : 'Add the first thing you offer.'}</p>${chips()}`;

/** How many photos say what is on them. */
const described = (): string => {
  const n = S.work.filter((w) => S.pics[w]?.d).length;
  return S.work.length > 1 && n ? ` ${n} of ${S.work.length} described.` : '';
};
/** The same line, short, warm or bold. Made from what is already there, so nothing is invented. */
const ways = (): string => {
  const l = tones({
    ...{ line: S.line, job: S.job, town: S.town, name: S.name },
    ...{ services: S.seen ? S.on : [], us: kind() === 'business' },
  });
  return S.job && l.length
    ? `<details class="pss tns3"><summary>${svg(I.let, 22, 1.9)}<b>${S.line.trim() ? 'Say it another way' : 'Ideas for this line'}</b></summary>${l.map(([n, t]) => `<button class="sug" data-tw="${esc(t)}"><small>${n}</small>${esc(t)}</button>`).join('')}<p class="hint">Made from your own words. Change anything you like.</p>${lineHelp()}</details>`
    : '';
};
const about = () => {
  const l = job(S.job)?.line;
  return `<h2 id="st" tabindex="-1">${kind() === 'business' ? 'About your business' : 'About you'}</h2><div class="two ab${kind() === 'business' && !S.photo ? ' nologo' : ''}">${pic(true)}${nameBox()}</div>${S.photo ? `<button class="txt adj1" data-pi="-1">Move what shows, or describe it</button>` : ''}<label class="nf hr"><span>One line about your work</span><input id="ln" data-f="line" maxlength="140" autocapitalize="sentences" value="${esc(S.line)}" placeholder="What you do best"></label>${l && !S.line && !/\d/.test(l) ? `<button class="sug" data-a="sug"><small>Example. Tap to use it, then make it yours</small>${esc(l)}</button>` : ''}${ways()}<label class="nf hr"><span>Hours or reply time</span><input data-f="hours" maxlength="60" value="${esc(S.hours)}" placeholder="Mon to Fri, 9 to 5"></label><h3>Status on your page</h3><div class="chips sts" role="group" aria-label="Status">${[['', 'None'], ...(S.page?.cal?.on ? [['auto', 'Open or closed']] : []), ...Object.entries(Rules.STATS).filter(([k]) => !TABLES.includes(k) || tables())].map(([k, t]) => `<button data-st="${k}" aria-pressed="${S.stat === k}">${k ? `<i class="d-${k}"></i>` : ''}<span>${t}</span></button>`).join('')}</div><h3>Photos of your work</h3><div class="wk">${S.work.map((w, i) => `<div><button class="wko" data-pi="${i}" aria-label="${esc(S.pics[w]?.d || 'Photo ' + (i + 1))}. Change what shows"><img alt="" src="${esc(w)}"${S.pics[w]?.at ? ` style="object-position:${S.pics[w].at.split(' ').join('% ')}%"` : ''}>${S.pics[w]?.d ? '<i>ALT</i>' : ''}</button><button data-w="${i}" aria-label="Remove photo ${i + 1}">${svg(I.x, 18, 2.4)}</button></div>`).join('')}${S.work.length < 6 ? `<label>${svg(I.plus, 24, 2.2)}<b>Add${S.work.length ? '' : ' photos'}</b><input type="file" accept="image/*" multiple data-f6 aria-label="Add photos of your work"></label>` : ''}</div>${S.work.length ? `<p class="hint">Tap a photo to say what is on it and what must stay in sight.${described()}</p><label class="tg ms"><span><b>Put my name on these pictures</b><small>${S.user || !WEB ? 'Visitors see the copy with your name. The clean ones stay private.' : 'Your name goes on when you publish.'}</small></span><input type="checkbox" role="switch" data-c="mark"${S.mark ? ' checked' : ''}></label><label class="tg ms"><span><b>Not for AI training</b><small>Each picture carries a label that says so, and training robots that say who they are get nothing. Nobody can stop every copy.</small></span><input type="checkbox" role="switch" data-c="shy"${S.shy ? ' checked' : ''}></label>` : ''}${mine3()}`;
};

/* the one button under the sheet always says what it will do next */
export const ticks = () => {
  const f: Record<string, unknown> = {
    social: linked().length || phoneOk() || S.email || S.town,
    about: S.line.trim() || S.hours.trim() || S.work.length || S.photo,
    offer: S.seen && S.on.length,
    extra: S.extra.length,
  };
  $$('[data-t]').forEach((b) => b.classList.toggle('has1', !!f[b.dataset.t!]));
};

/* on a phone the sheet covers most of the page: keep the name in sight until the person scrolls by hand */
export const see = () => {
  const v = $('.s-draft .pv');
  const h = $('.s-draft .sheet');
  const r = v?.querySelector<HTMLElement>('[data-p]')?.shadowRoot;
  if (!v || !h || !r) {
    return;
  }
  /* the part being filled in, or else the name */
  const at = S.part === 'extra' && S.blk && r.querySelector<HTMLElement>(`[data-k="${S.blk}"]`);
  if (at) {
    v.scrollTop += at.getBoundingClientRect().top - v.getBoundingClientRect().top - 14;
    return;
  }
  if (v.dataset.own || !small() || innerWidth > innerHeight) {
    return;
  }
  const n = r.querySelector<HTMLElement>('.nm,.id h2,.id h1,.fnt h1,.fnt h2');
  if (!n) {
    return;
  }
  const top = v.getBoundingClientRect().top;
  const b = n.getBoundingClientRect();
  const y = v.scrollTop - top;
  /* the whole name shows; when there is no room for more, it starts just under the edge */ v.scrollTop =
    Math.max(0, Math.min(b.bottom + y - (h.offsetTop - v.offsetTop) + 44, b.top + y - 18));
};

export const eb = () => {
  const b = $('#eb');
  if (!b) {
    return;
  }
  const same = S.page?.live && !S.page.changed;
  let t = same
    ? 'See my page'
    : S.care && !may.yes()
      ? 'Ask for a yes'
      : S.page?.live
        ? 'Review and publish changes'
        : 'Continue to publish';
  let a = same ? 'seepg' : 'publish';
  let w = false;
  ticks();
  if (S.form?.k === 'file' && !S.user) {
    t = 'Go back';
    a = 'back';
    w = true;
  } else if (S.form) {
    t = 'Save';
    a = 'form1';
  } else if (S.part === 'extra' && S.blk) {
    t = 'Done';
    a = 'xdone';
  } else if (S.part === 'social') {
    const r = read(S.box);
    if (S.mode === 'prove') {
      t = 'Check now';
      a = 'prove1';
    } else if (S.mode === 'more') {
      t = S.mi < 0 ? 'Add this link' : 'Save link';
      a = 'link1';
    } else if (S.mode === 'phone') {
      t = S.phone.trim() ? 'Continue' : 'Skip for now';
      a = S.phone.trim() ? 'tel' : 'cancel';
      w = !S.phone.trim();
    } else if (r.t === 'name') {
      t = S.picks.length ? `Add ${S.picks.length}` : 'Tap where you use it';
      a = 'names';
      w = !S.picks.length;
    } else if (['link', 'email', 'city'].includes(r.t)) {
      t = 'Add this';
      a = 'add1';
    } else if (r.t === 'phone') {
      t = 'Continue';
      a = 'add1';
    } else if (r.t) {
      t = 'Clear';
      a = 'clear';
      w = true;
    } else if (S.mode) {
      t = 'Go back';
      a = 'cancel';
      w = true;
    } else if (!linked().length && !phoneOk() && !S.email) {
      t = 'Skip for now';
      w = true;
    }
  }
  b.textContent = t;
  b.dataset.a = a;
  b.classList.toggle('w', w);
};

/** Draws the panel again. An answer that arrives after someone has moved on has nothing to draw. */
export const redo = (f?: string) => {
  const p = $('#part');
  if (!p) {
    return;
  }
  /* the same panel is brought up to date. Another one starts fresh. */
  const k = [S.part, S.form?.k, S.form?.i, S.mode, S.blk].join();
  if (p.dataset.now === k) {
    patch(p, part());
  } else {
    p.innerHTML = part();
    p.dataset.now = k;
  }
  eb();
  see();
  if (f) {
    $(f)?.focus({ preventScroll: true });
  }
};

export const openForm = (
  ...[k, i, v]:
    [k: 'info', i: string, v?: Form['v']] | [k: Exclude<FormKind, 'info'>, i: number, v?: Form['v']]
) => {
  S.form = { k, i, v: { ...v } } as Form;
  S.sites = null;
  wide(narrow());
  redo();
  $('.ctl')!.scrollTop = 0;
  $('#st')?.focus({ preventScroll: true });
};

export const endForm = () => {
  const F = S.form;
  S.form = null;
  if (F && isKind(F.k) && !blockOf(F.k)) {
    S.blk = '';
  }
  wide(false);
  redo('#st');
  fill();
  save();
};

export const calmBox = () => {
  S.mode = '';
  S.box = '';
  S.picks = [];
  S.nets = false;
  wide(false);
  redo('#st');
  fill();
  save();
};

/* edit, publish and sign-up share one frame: my page, and a sheet in front that can be dragged */
export const shell = (x: string, end: string, right = '<span class="sp"></span>') =>
  `<header class="bar over">${BACK}${vsw()}${right}</header>${pv(true)}<div class="mid">${mid()}</div><section class="sheet${S.sh === 'low' ? ' low' : ''}"${sized()}><button class="hdl" aria-label="Make this panel smaller or bigger"><i></i></button><div class="ctl">${x}</div>${end ? `<div class="end">${end}</div>` : ''}</section>`;

const sized = () => (S.sh && S.sh !== 'low' ? ` style="height:${S.sh * 100}%"` : '');

export const setSh = (v: State['sh']) => {
  S.sh = v;
  const e = $('.sheet');
  if (!e) {
    return;
  }
  e.classList.toggle('low', v === 'low');
  if (v && v !== 'low') {
    e.style.height = v * 100 + '%';
  } else {
    e.removeAttribute('style');
  }
  see();
};

const pv = (live: boolean) =>
  `<div class="pv" tabindex="0" role="region" aria-label="Your page"><div class="page"><div class="z"><div data-look="" data-n="${S.look}" data-live="${live ? 1 : 0}" data-p="${esc(looks()[S.look] + '|' + S.job)}"></div></div></div></div>`;

export const viewNote = () =>
  note1 ||
  `${svg(S.page?.live ? I.eye : I.lock, 17)}${S.page?.live ? (S.page.changed ? 'Visitors do not see these changes yet.' : `Your page is online. <button class="lkw" data-a="publish">Who can see it</button>`) : 'Private draft. Only you can see it.'}`;

const chips = () => {
  const a = all();
  const l = S.more ? a : a.filter((t, i) => S.on.includes(t) || (job(S.job) && i < 5) || S.own.includes(t));
  return `<div class="chips">${l.map((t) => `<button data-s="${esc(t)}" aria-pressed="${S.on.includes(t)}">${svg(S.on.includes(t) ? I.ok : I.plus, 18, 2.6)}<span>${esc(t)}</span></button>`).join('')}${S.more ? '' : `<button class="mo" data-a="more">More</button>`}</div>${S.more ? `<div class="in"><input id="ad" maxlength="40" aria-label="Add your own" placeholder="Add your own" enterkeyhint="done"><button class="pst" data-a="add">Add</button></div>` : ''}${
    S.on.length
      ? `<h3>On your page, in this order</h3>${rowOf(
          S.on.map((t, i) => [
            t,
            S.info[t]
              ? [S.info[t].p, S.info[t].d].filter(Boolean).join(', ').slice(0, 60)
              : 'Tap to add a price or details',
            S.star === t ? 2 : 1,
            '',
          ]),
          'on',
        )}`
      : ''
  }`;
};

export const words = () => {
  const b = kind() === 'business';
  return {
    name: b ? 'Business name' : kind() === 'both' ? 'Name' : 'Your name',
    add: b ? (S.photo ? 'Change logo' : 'Add logo') : S.photo ? 'Change photo' : 'Add photo',
    note: S.photo || b ? 'Example pictures for now.' : 'Example person and pictures for now.',
  };
};
