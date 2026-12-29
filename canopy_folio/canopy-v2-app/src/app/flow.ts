/* Moving from step to step. */
import { CC } from '../rules.ts';

import { job } from '../page/library.ts';
import type { Saved, Step } from './types.ts';
import { $ } from './dom.ts';
import { S } from './state.ts';
import { calmBox, redo } from './sheet.ts';
import { draw } from './draw.ts';
import { fill, wide } from './frame.ts';
import { link, type Read, url } from './nets.ts';
import { looks, ready } from './page.ts';
import { netName } from './icons.ts';
import { save } from './api.ts';
import { beside, mark, wayTo } from './road.ts';
import { say } from './say.ts';

export const go = (step: Step) => {
  const way = wayTo(S.step, step, 1);
  const how = step === S.step || beside(step) ? 'replace' : 'push';
  const back = how === 'push' ? S.step : undefined;
  $('#say')!.textContent = '';
  S.pub = false;
  if (step !== S.step) {
    S.sh = '';
  }
  S.step = step;
  mark(how, step, back);
  draw(way);
};

export const pick = (n: string, feel = '', five = false) => {
  S.tool = 'looks';
  S.pub = false;
  if (S.user && S.page && !S.shown) {
    load(S.page.draft);
    S.photo = S.page.draft.photo;
    S.for = '';
  }
  n = n.trim();
  n = n.charAt(0).toUpperCase() + n.slice(1);
  if (n !== S.shown) {
    S.kind = '';
  }
  S.shown = n;
  S.job = n;
  S.q = n;
  S.look = 0;
  S.lk = false;
  S.five = five;
  S.feel = feel;
  if (S.brought) {
    /* what they brought shows on every look, not only after choosing one */
    S.for = '';
    ready();
  }
  go('look');
};

export const close = () => {
  S.hit = -1;
  const h = $('#hits');
  const w = $('#w');
  if (!h) {
    return;
  }
  h.hidden = true;
  w!.setAttribute('aria-expanded', 'false');
  w!.removeAttribute('aria-activedescendant');
  $('.scr')!.classList.remove('typing');
};

export const take = (r: Read) => {
  if (r.t === 'link' && r.n === 'web' && S.links.web && url('web', r.v) !== link('web')) {
    S.box = '';
    S.mode = 'more';
    S.mi = -1;
    S.mu = r.v;
    S.ml = '';
    S.mt = '';
    wide(true);
    redo('#mt');
    return;
  }
  if (r.t === 'link') {
    S.links[r.n] = r.v;
    say(netName(r.n) + ' added');
  } else if (r.t === 'email') {
    S.email = r.v;
    S.mail = false;
    say('Email saved as private');
  } else if (r.t === 'city') {
    S.town = r.v.charAt(0).toUpperCase() + r.v.slice(1);
    say('City added');
  } else if (r.t === 'phone') {
    S.phone = r.v;
    if (r.wa) {
      S.wa = true;
    }
    S.box = '';
    S.mode = 'phone';
    wide(false);
    redo('#st');
    fill();
    save();
    return;
  }
  calmBox();
};

export const load = (d?: Partial<Saved> | null) => {
  if (!d) {
    return;
  }
  const r = d.reach || '';
  Object.assign(S, {
    job: d.job,
    q: d.job,
    shown: d.job,
    kind: d.about || '',
    name: d.name || '',
    town: d.town || '',
    photo: d.photo || '',
    for: d.job,
    own: d.own || [],
    on: d.services || [],
    links: { ...d.links },
    part: 'social',
    seen: !!d.services,
    list: !!d.list,
    view: 'draft',
    more: false,
    mode: '',
    box: '',
    picks: [],
    nets: false,
    cc: d.cc && CC[d.cc] ? d.cc : S.cc,
    phone: d.phone || (r.includes('@') ? '' : r),
    call: d.call ?? (!!d.show && !r.includes('@')),
    wa: !!d.wa,
    email: d.email || (r.includes('@') ? r : ''),
    mail: d.mail ?? (!!d.show && r.includes('@')),
    line: d.line || '',
    hours: d.hours || '',
    work: [...(d.work || [])],
    msg: d.msg !== false,
    handle: '',
    more_: [...(d.more || [])],
    star: d.star || '',
    tone: d.tone || '',
    font: d.font || '',
    stat: d.stat || '',
    info: { ...d.info },
    story: [...(d.story || [])],
    path: [...(d.path || [])],
    badge: [...(d.badge || [])],
    shade: d.shade || '',
    round: d.round || '',
    edge: d.edge || '',
    room: d.room || '',
    skin: d.skin || '',
    top: d.top || '',
    pics: { ...d.pics },
    order: !!d.order,
    hand: !!d.hand,
    clap: !!d.clap,
    fx: d.fx || '',
    map: !!d.map,
    fast: !!d.fast,
    pace: d.pace || '',
    mood: d.mood || '',
    stick: d.stick || '',
    face: d.face || '',
    css: d.css || '',
    foot: d.foot,
    extra: (d.extra || []).map((b) => ({ ...b, l: b.l.map((x) => ({ ...x })) })),
    pin: d.pin || '',
    bye: { ...d.bye },
    ban: d.ban || '',
    blk: '',
    form: null,
    feel: '',
    ai: d.ai !== false,
    shy: !!d.shy,
    adult: !!d.adult,
    less: !!d.less,
    hint: d.hint || '',
    terms: { ...d.terms },
    mute: [...(d.mute || [])],
    mark: !!d.mark,
    marked: { ...d.marked },
    markBy: d.markBy || '',
  });
  if (S.links.whatsapp) {
    if (!S.phone) {
      S.phone = S.links.whatsapp;
      S.wa = true;
    }
    delete S.links.whatsapp;
  }
  S.lk = false;
  const look = d.look || '';
  S.lk = !looks().includes(look);
  S.look = Math.max(0, looks().indexOf(looks().includes(look) ? look : 'photo'));
  if (!d.services) {
    S.on = [];
    S.more = !job(S.job);
  }
};

/* then the real page opens, with a card that only its owner sees */
export const landed = (o: {
  first?: boolean;
  more?: boolean;
  moved?: boolean;
  pro?: boolean;
  link?: number;
}) => {
  try {
    sessionStorage.setItem('canopy-live', JSON.stringify(o));
  } catch {}
  location.href = '/' + S.page!.slug;
};
