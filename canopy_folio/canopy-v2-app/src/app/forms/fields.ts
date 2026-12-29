/* The small forms for offers, hours and other blocks. */
import { FOOD } from '../../page/index.ts';
import { job } from '../../page/library.ts';
import * as Rules from '../../rules.ts';
import type { BlockKind } from '../../types.ts';
import type { FormKind, Message } from '../types.ts';
import { isKind, rowForm } from '../extra.ts';
import { I, svg } from '../icons.ts';
import { S, TABLES } from '../state.ts';
import { api, took } from '../api.ts';
import { draw } from '../draw.ts';
import { esc } from '../dom.ts';
import { picForm } from './pic.ts';
import { rowOf, type Row } from '../nets.ts';

export const waNo = (v: string) => {
  const p = { phone: v, cc: S.page?.draft.cc || S.cc };
  return Rules.phoneOk(p) ? Rules.full(p).replace(/\D/g, '') : '';
};

export const sentIt = (m: Message, on?: boolean) =>
  api('POST', '/api/messages/sent', { id: m.id, on }).then((o) => {
    took(o);
    Object.assign(m, o.now);
    delete m.txt;
    draw();
  });

export const money = (n: number) => Rules.cash(n, S.page?.draft.cc || S.cc);

export const tables = () => FOOD.test(S.job) || TABLES.includes(S.stat);

/* what a person can add about themselves, one small form for all of it */
type Field = [key: string, words: string, longest: number, example: string, big?: 1];

export const FORMS: Record<
  Exclude<FormKind, BlockKind | 'pic'>,
  { h: string; add?: string; list?: string; f: Field[]; max?: number }
> = {
  info: {
    h: 'Details',
    f: [
      ['d', 'What is included?', 300, 'What people get, and how long it takes', 1],
      ['p', 'Price, if you want to show it', 24, 'From 40'],
    ],
  },
  story: {
    h: 'Project',
    add: 'Project',
    list: 'Projects',
    f: [
      ['t', 'Name of the project', 60, 'Kitchen in Leith'],
      ['a', 'What was needed?', 300, '', 1],
      ['b', 'What did you do?', 300, '', 1],
      ['c', 'How did it turn out?', 300, '', 1],
    ],
    max: 6,
  },
  path: {
    h: 'Moment',
    add: 'Timeline',
    list: 'Timeline',
    f: [
      ['y', 'Year or date', 14, '2021'],
      ['t', 'What happened?', 90, 'Opened my own studio'],
    ],
    max: 10,
  },
  badge: { h: 'Badge', add: 'Badge', list: 'Badges', f: [['t', 'Badge', 30, 'Insured']], max: 6 },
};

const BADGE = () => {
  const g = job(S.job)?.group;
  return g === 3
    ? ['Registered', 'Insurance accepted', 'Step-free access', 'Home visits']
    : g! < 2
      ? ['Insured', 'Certified', 'Free quotes', 'Emergency calls']
      : g === 9
        ? ['Vegetarian options', 'Gluten-free options', 'Outdoor seats', 'Takes groups']
        : g === 5
          ? ['Background checked', 'Qualified', 'Online lessons', 'First lesson free']
          : ['Insured', 'Qualified', 'Member of a guild', 'Works worldwide'];
};

/** Projects somebody shows on their own website already. */
const fromSite = (): string => {
  const l = S.sites;
  return `<details class="pss"${l ? ' open' : ''}><summary>${svg(I.paste, 22, 1.9)}<b>Already on your website?</b></summary>${
    l
      ? `<div class="kps">${l.map((x, i) => `<label class="kp"><i>${svg(I.link, 22, 1.9)}</i><span><b>${esc(x.t)}</b>${x.b ? `<small>${esc(x.b.length > 110 ? x.b.slice(0, 108) + '…' : x.b)}</small>` : ''}</span><input type="checkbox" data-si="${i}"${x.on ? ' checked' : ''}><u>${svg(I.ok, 15, 3)}</u></label>`).join('')}</div><button class="btn w" data-a="sitein">Add the ticked ones</button><p class="hint">Your page holds six projects. Each one links to the full story on your website.</p>`
      : `<label class="nf"><span>Your website</span><input id="siu" inputmode="url" autocapitalize="off" autocomplete="off" spellcheck="false" maxlength="400" placeholder="yoursite.com/work"></label><button class="btn w" data-a="sitelook">Look for projects</button><p class="hint">Canopy reads the pages about your work, and only where your website lets programs in.</p>`
  }<p class="err" id="six" role="alert"></p></details>`;
};
export const formUI = () => {
  const F = S.form!;
  if (isKind(F.k)) {
    return rowForm(F.k);
  }
  if (F.k === 'pic') return picForm();
  const c = FORMS[F.k];
  return `<h2 id="st" tabindex="-1">${F.k === 'info' ? esc(F.i) : F.i < 0 ? 'Add a ' + c.h.toLowerCase() : 'Change this ' + c.h.toLowerCase()}</h2>${
    F.k === 'badge'
      ? `<div class="chips">${BADGE()
          .filter((t) => !S.badge.includes(t))
          .map((t) => `<button data-bs="${esc(t)}">${svg(I.plus, 18, 2.6)}<span>${esc(t)}</span></button>`)
          .join('')}</div><p class="hint">Only add what is true. Visitors rely on it.</p>`
      : ''
  }${c.f.map(([k, t, n, ph, big]) => `<label class="nf hr"><span>${t}</span>${big ? `<textarea data-fm="${k}" rows="2" maxlength="${n}" placeholder="${ph}">${esc(F.v[k] || '')}</textarea>` : `<input data-fm="${k}" maxlength="${n}" placeholder="${k === 'p' ? 'From ' + money(40) : ph}" value="${esc(F.v[k] || '')}">`}</label>`).join('')}${F.k === 'story' && S.work.length ? `<h3>Picture</h3><div class="wk pk1">${S.work.map((w, i) => `<button data-pw="${i}" aria-pressed="${F.v.w === w}" aria-label="Work photo ${i + 1}"><img alt="" src="${esc(w)}"></button>`).join('')}</div>` : F.k === 'story' ? `<p class="hint">Add photos of your work first to show one here.</p>` : ''}<p class="err" id="fx1" role="alert"></p>${F.k === 'story' && F.i < 0 && S.user && S.story.length < 6 ? fromSite() : ''}${(F.k !== 'info' && F.i >= 0) || (F.k === 'info' && S.info[F.i]) ? `<button class="txt rmv" data-a="formx">Remove</button>` : ''}`;
};

export const mine3 = () =>
  `<h3>More about you</h3>${(['story', 'path', 'badge'] as const)
    .map((k) =>
      S[k].length
        ? `<h4>${FORMS[k].list}</h4>` +
          rowOf(
            k === 'badge'
              ? S.badge.map((x): Row => [x, '', 0, ''])
              : k === 'path'
                ? S.path.map((x): Row => [x.t, x.y || '', 0, ''])
                : S.story.map((x): Row => [x.t, '', 0, '']),
            k,
          )
        : '',
    )
    .join('')}<div class="plus">${(['story', 'path', 'badge'] as const)
    .filter((k) => S[k].length < FORMS[k].max!)
    .map((k) => `<button data-fa="${k}">${svg(I.plus, 17, 2.6)}${FORMS[k].add}</button>`)
    .join(
      '',
    )}</div><label class="tg ms"><span><b>Made by people, not AI</b><small>A badge on your page, in your own words: nothing you show was made by AI. Switch it on only when that is true.</small></span><input type="checkbox" role="switch" data-c="hand"${S.hand ? ' checked' : ''}></label><label class="tg ms"><span><b>A map of your world</b><small>Your work, people and places in one picture that turns. Canopy finds the links by itself. It needs at least four things.</small></span><input type="checkbox" role="switch" data-c="map"${S.map ? ' checked' : ''}></label>${S.map && S.page?.live && !S.page.changed ? `<a class="adx sol" href="/${esc(S.page.slug)}/map" target="_blank">See your map</a>` : ''}`;
