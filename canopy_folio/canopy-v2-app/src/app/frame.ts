/* Showing that page inside the app, at the right size. */
import { IDS, draw as drawPage, hue } from '../page/index.ts';
import { job } from '../page/library.ts';
import { patch } from '../page/patch.ts';
import * as Rules from '../rules.ts';
import { $, $$, calm, el, esc, kids, narrow, norm } from './dom.ts';
import { BACK, I, svg } from './icons.ts';
import { HOME, J, S } from './state.ts';
import { about1, kind, looks, nth, page, phoneOk } from './page.ts';
import { face } from './forms/photo.ts';
import { linked } from './nets.ts';
import { newer } from './tools.ts';
import { hueName, ownColours } from './colours.ts';
import { rank } from './search.ts';
import { say } from './say.ts';
import { see, ticks, words } from './sheet.ts';

/* the older designs are a large file, so they come only when one is about to be seen */
let dT: Promise<unknown> | null = null;

const designs = () =>
  (dT ||= new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = document.body.dataset.designs || 'build/designs.js';
    s.onload = ok;
    s.onerror = () => {
      dT = null;
      s.remove();
      no(Error('no designs'));
    };
    document.head.append(s);
  }));

/* once there is something of your own, every look shows your page and not the example */
export const own1 = () =>
  !!(
    S.page ||
    linked().length ||
    S.more_.length ||
    S.work.length ||
    S.line ||
    S.story.length ||
    S.extra.length ||
    (S.seen && S.on.length) ||
    ((S.call || S.wa) && phoneOk())
  );

/** What each preview shows, so it is drawn again only when something changed. */
const drawn = new WeakMap<Element, { id: string; sign: string; back: string }>();

export const fill = (only?: boolean) => {
  if (!globalThis.CanopyProfiles) {
    return;
  }
  const fit = S.step === 'look' && S.fit;
  $$('[data-p]').forEach((h) => {
    const [id = '', j = ''] = h.dataset.p!.split('|');
    const st = h.closest<HTMLElement>('.looks .page');
    if (only && h.dataset.ok) {
      return;
    }
    /* with every look open, the ones far away wait until they are near */ if (
      st &&
      S.lk &&
      !fit &&
      Math.abs(+h.dataset.n! - S.look) > 2
    ) {
      delete h.dataset.ok;
      return;
    }
    if (!CanopyProfiles.D && id !== 'photo' && !IDS.includes(id)) {
      h.closest<HTMLElement>('.page')!.classList.add('wait');
      designs().catch(() => say('Some designs did not load. Check your connection.'));
      return;
    }
    h.closest<HTMLElement>('.page')!.classList.remove('wait');
    h.dataset.ok = '1';
    const live = h.dataset.live === '1';
    const v = h.closest<HTMLElement>('.pv') || st;
    const me = about1(j, live);
    const o = {
      n: nth(j, id),
      card: !!h.dataset.card,
      min: v && !(st && fit) ? Math.ceil((v.clientHeight * 390) / v.clientWidth) : 0,
    };
    /* a page that would come out the same is not drawn again */
    const sign = JSON.stringify([id, j, me, o, matchMedia('(prefers-color-scheme:dark)').matches]);
    let had = drawn.get(h);
    if (had?.sign !== sign) {
      h.dataset.look = had?.id || '';
      had = { id, sign, back: drawPage(h, id, j, me, { ...o, put: patch }).colors[0]! };
      drawn.set(h, had);
    }
    h.dataset.look = id;
    h.closest<HTMLElement>('.page')!.style.setProperty('--pb', had.back);
  });
  if (S.step === 'look') {
    fitted();
  }
  if (S.step === 'draft') {
    ticks();
  }
  if ($('.s-draft')) {
    see();
  }
  if (S.pub && !only) {
    front();
  }
};

/* whole pages next to each other: each one gets the width at which it fits */
const fitted = () => {
  const c = $('.looks')!;
  c.classList.toggle('fit', S.fit);
  const cs = getComputedStyle(c);
  const H = c.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  const lo = narrow() ? 84 : 132;
  const hi = narrow() ? 150 : 300;
  $$('.looks .page').forEach((p) => {
    if (!S.fit) {
      p.style.removeProperty('--w');
      return;
    }
    const z = p.firstElementChild!.getBoundingClientRect();
    const n = (z.height * 390) / z.width;
    p.style.setProperty('--w', Math.round(Math.min(hi, Math.max(lo, (H * 390) / n))) + 'px');
  });
};

/* public view: the page as a visitor gets it, over the whole window. Links that would call or book only say so. */
export const front = () => {
  let e = $<HTMLElement>('.pubv');
  const sc = $('.scr')!;
  if (!S.pub) {
    if (e) {
      e.remove();
      kids(sc).forEach((x) => (x.inert = false));
    }
    return;
  }
  if (!e) {
    e = document.createElement('div');
    e.className = 'pubv';
    e.dataset.keep = '';
    e.innerHTML = `<div class="pvb">${BACK.replace('data-a="back"', 'data-vw="edit"').replace('Back', 'Back to editing')}${vsw()}<span class="sp"></span></div><div class="pvs" tabindex="0" role="region" aria-label="Your page as visitors see it"><div class="page"><div data-look=""></div></div></div>`;
    sc.append(e);
    const h = e.querySelector<HTMLElement>('[data-look]');
    const root = h!.attachShadow({ mode: 'open' });
    root.addEventListener('click', (ev) => tried(ev, root));
    root.addEventListener('submit', (ev) => {
      ev.preventDefault();
      say('Visitors type your code here');
    });
    e.querySelector<HTMLElement>('[data-vw=pub]')!.focus({ preventScroll: true });
  }
  kids(sc).forEach((x) => (x.inert = x !== e));
  const h = e.querySelector<HTMLElement>('[data-look]')!;
  const id = looks()[S.look]!;
  const live = S.step !== 'look' || own1();
  if (!CanopyProfiles.D && id !== 'photo' && !IDS.includes(id)) {
    designs().catch(() => say('This design did not load. Check your connection.'));
    return;
  }
  const k = h.shadowRoot!.querySelector<HTMLElement>('.trk')?.scrollLeft || 0;
  const o = drawPage(h, id, S.job, about1(S.job, live), {
    n: nth(S.job, id),
    real: true,
    min: 0,
    put: patch,
    top: '<div class="ptop"></div>',
  });
  const root = h.shadowRoot;
  root!.querySelectorAll<HTMLElement>('.w').forEach((w) => (w.inert = false));
  const x = document.createElement('style');
  x.textContent =
    '.ptop{position:absolute}.fw{padding-top:66px}.w,.pf,.fw,.fnt{width:100%!important;max-width:none!important}.w,.pf,.fw{display:flex;flex-direction:column;flex:1}.w{min-height:var(--full,100svh)}.fnt{flex:1}a.fn-cta{display:flex!important;align-items:center;justify-content:center;text-decoration:none}';
  root!.append(x);
  e.style.setProperty('--pb', o.colors[0]!);
  const t = root!.querySelector<HTMLElement>('.trk');
  if (t) {
    t.scrollLeft = k;
    t.onscroll = () => {
      const i = Math.round(t.scrollLeft / t.clientWidth);
      const n = root!.querySelector<HTMLElement>('.tbs');
      if (!n) {
        return;
      }
      kids(n).forEach((a, q) =>
        q === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'),
      );
      n.dataset.k = kids(t)[i]?.dataset.k;
    };
  }
};

const tried = (ev: Event, root: ShadowRoot) => {
  const a = el(ev).closest<HTMLElement>('a,button');
  if (!a) {
    return;
  }
  const u = a.getAttribute('href') || '';
  const d = a.dataset;
  if (/^#c-/.test(u)) {
    ev.preventDefault();
    const t = root.querySelector<HTMLElement>('.trk');
    const i = kids(a.parentElement).indexOf(a);
    return t!.scrollTo({ left: i * t!.clientWidth, behavior: calm() ? 'instant' : 'smooth' });
  }
  if (d.th) {
    const c = a.closest<HTMLElement>('.bx');
    c!.querySelector<HTMLImageElement>('[data-big]')!.src = d.th;
    c!.querySelector<HTMLAnchorElement>('.opn')!.href = d.th;
    return kids(a.parentElement).forEach((x) => x.setAttribute('aria-pressed', String(x === a)));
  }
  if ('fn' in d) {
    root
      .querySelectorAll<HTMLElement>('[data-fn][role=tab]')
      .forEach((t: HTMLElement) => t.setAttribute('aria-selected', String(t === a)));
    return root
      .querySelectorAll<HTMLElement>('[data-fc]')
      .forEach((c: HTMLElement) => (c.hidden = c.dataset.fc !== d.fn));
  }
  if ('fni' in d) {
    root.querySelectorAll<HTMLElement>('.fn-i[hidden]').forEach((x: HTMLElement) => (x.hidden = false));
    return a.remove();
  }
  if ('fnm' in d) {
    (a.previousElementSibling as HTMLElement).hidden = false;
    return a.remove();
  }
  if (S.step === 'look' && !own1()) {
    ev.preventDefault();
    return say('An example for now. Yours comes next.');
  }
  const t =
    'video' in d
      ? 'Your video plays here'
      : 'file' in d
        ? 'Visitors give their name here first'
        : u === '#message'
          ? 'Visitors write to you here'
          : /\/book(\?|$)/.test(u)
            ? 'Visitors pick a time here'
            : /^tel:/.test(u)
              ? 'Visitors call you here'
              : /^mailto:/.test(u)
                ? 'Visitors email you here'
                : 'vcf' in d
                  ? 'Visitors save your contact here'
                  : '';
  if (t) {
    ev.preventDefault();
    say(t);
  }
};

export const vsw = () =>
  `<div class="seg vsw" role="group" aria-label="View">${[
    ['edit', 'Edit'],
    ['pub', 'Public view'],
  ]
    .map(([k, t]) => `<button data-vw="${k}" aria-pressed="${(k === 'pub') === S.pub}">${t}</button>`)
    .join('')}</div>`;

const thumb = (n: string) => {
  const j = job(n);
  const p = j && globalThis.CanopyProfiles?.PEOPLE.find((x) => x.id === j.person);
  const g = p && ((j.photo != null && p.g[j.photo]) || p.g[0]);
  return j
    ? `profiles/img/${j.kind === 'business' && g?.[0] ? g[0] : (j.face || 'camila-reyemar') + '-face'}.webp`
    : '';
};

export const opts = () => {
  const h = rank(S.q)
    .slice(0, 7)
    .map((x) => x[1]);
  const same = J.some((j) => norm(j.name) === norm(S.q));
  return (
    h
      .map(
        (n, i) =>
          `<li role="option" id="o${i}" aria-selected="${S.hit === i}" data-j="${esc(n)}"><img alt="" src="${thumb(n)}"><span><b>${esc(n)}</b><small>${esc((job(n)!.offers || []).slice(0, 2).join(', '))}</small></span></li>`,
      )
      .join('') +
    (same
      ? ''
      : `<li role="option" class="own" id="o${h.length}" aria-selected="${S.hit === h.length}" data-j="${esc(S.q.trim())}">Use “${esc(S.q.trim())}”</li>`)
  );
};

export const pic = (mine: boolean) =>
  `<label class="pic"><input type="file" accept="image/*" data-f2 aria-label="${words().add}"><i>${S.photo || (kind() !== 'business' && !mine) ? `<img alt="" src="${S.photo || face()}">` : `<img alt="" hidden><b class="cm">${svg(I.cam, 25, 1.8)}</b>`}</i><u>${svg(I.cam, 15, 2)}</u></label>`;

export const nameBox = () =>
  `<label class="nf"><span class="nl">${words().name}</span><input data-f="name" id="pn" autocomplete="name" maxlength="40" value="${esc(S.name)}" placeholder="Type it here"></label>`;

export const stageOf = () =>
  S.job
    ? (
        [
          ['photo', S.job, 'a', 1],
          [looks()[2]!, S.job, 'b', 2],
          ['photo', S.job, 'm', 0],
        ] as [string, string, string, number][]
      )
        .map(([id, j, c, n], i) => page(i ? id : looks()[1]!, j, c, i ? n : 1, 'div', '', i === 2 ? '1' : ''))
        .join('')
    : HOME.map(([c, j], i) => page('photo', j, c, i === 2 ? 0 : 1, 'div', '', '1')).join('');

const TN: Record<string, string> = {
  berry: 'Berry',
  plum: 'Plum',
  indigo: 'Indigo',
  blue: 'Blue',
  teal: 'Teal',
  forest: 'Forest',
  amber: 'Amber',
  ink: 'Ink',
};

const FN: Record<string, string> = { '': 'Simple', serif: 'Classic', poster: 'Bold', mono: 'Typed' };

/* colour and lettering work on the photo page and the full styles. The older designs bring their own. */
const no4 = (t: string) =>
  `<p class="hint cen">This design brings its own ${t}. The looks at the start of the list can change it.</p>`;

/** Colours from their own pictures, from a logo, or any other. */
const mine = () => {
  void ownColours();
  const l = [...new Set([...(S.tone.startsWith('#') ? [S.tone] : []), ...(S.pals || [])])];
  return `${l.map((c) => `<button data-tn="${c}" aria-pressed="${S.tone === c}" aria-label="${hueName(c)}, from your pictures"><i style="background:${hue('', c).c};--g:${hue('', c).g1}" class="own"></i><span>${hueName(c)}</span></button>`).join('')}<label class="tnl"><input type="file" accept="image/*" data-lg aria-label="Colours from your logo"><i>${svg(I.img, 19, 2)}</i><span>Logo</span></label><label class="tnl"><input type="color" data-anyc value="${S.tone.startsWith('#') ? S.tone : '#b3124f'}" aria-label="Any colour"><i class="wh"></i><span>Any</span></label>`;
};

export const tones = () =>
  !newer()
    ? no4('colours')
    : `<div class="tns" role="group" aria-label="Colour"><button data-tn="" aria-pressed="${!S.tone}" aria-label="Colour that suits the job"><i class="any"></i><span>Suits you</span></button>${Rules.TONES.map((k) => `<button data-tn="${k}" aria-pressed="${S.tone === k}"><i class="t-${k}"></i><span>${TN[k]}</span></button>`).join('')}${mine()}</div><p class="note tnn">Words stay easy to read in every colour.</p>`;

export const letters = () =>
  !newer()
    ? no4('lettering')
    : `<div class="lts" role="group" aria-label="Lettering">${Object.entries(FN)
        .map(
          ([k, t]) =>
            `<button data-fn2="${k}" aria-pressed="${S.font === k}"><b class="f-${k || 'plain'}">Aa</b><span>${t}</span></button>`,
        )
        .join('')}</div>`;

export const sizer = () => `${svg(I.fit, 18, 2.2)}<span>${S.fit ? 'Full size' : 'Whole page'}</span>`;

export const wide = (on: boolean) => {
  $('.scr')!.classList.toggle('typing', !!on && narrow());
};
