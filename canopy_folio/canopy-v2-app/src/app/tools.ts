/* The bar with colour, letters and shape. */
import type { Message } from './types.ts';

import { patch } from '../page/patch.ts';
import { $, esc } from './dom.ts';
import { cssWrong } from '../rules.ts';
import { I, seg, svg } from './icons.ts';
import { S } from './state.ts';
import { kind, looks, page } from './page.ts';
import { letters, nameBox, own1, pic, tones } from './frame.ts';
import { words } from './sheet.ts';
import { stickers } from './stick.ts';

export const lv = (h: string) => (own1() ? h.replace('data-look', 'data-live="1" data-look') : h);

const TOOLS = [
  ['looks', 'Looks', I.grid],
  ['tone', 'Colour', I.drop],
  ['font', 'Letters', I.let],
  ['shape', 'Shape', I.shape],
  ['you', 'You', I.you],
];

export const tool = () =>
  ({
    looks: () => {
      const L = looks();
      return `<div class="lts2" role="group" aria-label="Looks">${L.map((id, i) => lv(page(id, S.job, 'lth', i, 'button', `data-l="${i}" aria-pressed="${i === S.look}" aria-label="Look ${i + 1} of ${L.length}"`, '1'))).join('')}${S.lk ? '' : `<button class="mor" data-a="mol">${svg(I.plus, 22, 2.2)}<span>More</span></button>`}</div>${S.name.trim() ? '' : `<div class="nml">${nameBox()}</div>`}`;
    },
    tone: tones,
    font: letters,
    shape: shapes,
    you: () =>
      `${seg(
        'This page is about',
        [
          ['person', 'Me'],
          ['business', 'Business'],
          ['both', 'Both'],
        ],
        kind(),
        'k',
      )}<div class="two${kind() === 'business' && !S.photo ? ' nologo' : ''}">${pic(own1())}${nameBox()}</div><p class="note">${words().note}</p>${S.page ? `<button class="txt mol" data-a="chg">Change my work</button>` : ''}`,
  })[S.tool]();

export const tbar = () =>
  `<div class="tbr" role="group" aria-label="Change">${TOOLS.map(([k, t, i]) => `<button data-tl="${k}" aria-pressed="${S.tool === k}">${svg(i, 23, 1.8)}<span>${t}</span></button>`).join('')}</div>`;

export const retool = (f?: string) => {
  const e = $('#tool');
  const x = e!.querySelector<HTMLElement>('.tns,.lts2')?.scrollLeft || 0;
  patch(e!, tool());
  const y = e!.querySelector<HTMLElement>('.tns,.lts2');
  if (y) {
    y.scrollLeft = x;
  }
  if (f) {
    $(f)?.focus({ preventScroll: true });
  }
};

const SHAPES: [
  key: 'shade' | 'round' | 'edge' | 'room' | 'skin' | 'top' | 'pace' | 'mood',
  words: string,
  choices: [string, string][],
][] = [
  [
    'shade',
    'Light',
    [
      ['', 'As is'],
      ['light', 'Light'],
      ['dark', 'Dark'],
      ['auto', 'Auto'],
    ],
  ],
  [
    'top',
    'Top',
    [
      ['', 'As is'],
      ['split', 'Split'],
      ['poster', 'Poster'],
      ['card', 'Card'],
      ['rail', 'Side'],
    ],
  ],
  [
    'skin',
    'Cards',
    [
      ['', 'As is'],
      ['matte', 'Matte'],
      ['glass', 'Glass'],
      ['paper', 'Paper'],
      ['wire', 'Lines'],
    ],
  ],
  [
    'round',
    'Corners',
    [
      ['', 'As is'],
      ['square', 'Square'],
      ['soft', 'Soft'],
      ['round', 'Round'],
    ],
  ],
  [
    'edge',
    'Edges',
    [
      ['', 'None'],
      ['thin', 'Thin'],
      ['bold', 'Bold'],
    ],
  ],
  [
    'room',
    'Spacing',
    [
      ['', 'Normal'],
      ['tight', 'Tight'],
      ['airy', 'Airy'],
    ],
  ],
  [
    'pace',
    'Moves',
    [
      ['still', 'Still'],
      ['', 'A little'],
      ['lively', 'Lively'],
    ],
  ],
  [
    'mood',
    'Over it',
    [
      ['', 'None'],
      ['grain', 'Grain'],
      ['drift', 'Glow'],
      ['dust', 'Dust'],
      ['foil', 'Shine'],
    ],
  ],
];

const shapes = () =>
  `<div class="adj">${SHAPES.filter(([k]) => k !== 'top' || looks()[S.look] === 'photo')
    .map(
      ([k, t, l]) =>
        `<div class="ajr"><h2>${t}</h2><div class="seg" role="group" aria-label="${t}">${l.map(([v, n]) => `<button data-sh="${k}:${v}" aria-pressed="${S[k] === v}">${n}</button>`).join('')}</div></div>`,
    )
    .join('')}<p class="hint">${
    looks()[S.look] === 'photo' && ['split', 'poster'].includes(S.top) && !S.photo && !S.work.length
      ? 'This top needs a photo. Add one under “You”.'
      : 'Auto is light or dark to match each visitor’s phone.'
  }</p>${stickers()}<details class="pss css1"${S.css ? ' open' : ''}><summary>${svg('M8.500 8L4.500 12l4 4M15.500 8l4 4-4 4', 22, 2)}<b>Your own style rules</b></summary><p class="hint">For designers: CSS that counts only inside your page. </p><p class="err" id="ocx" role="alert">${esc(cssWrong(S.css))}</p><textarea id="ocs" rows="5" maxlength="6000" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Your own CSS" placeholder="h1 { letter-spacing: -.06em }">${esc(S.css)}</textarea></details></div>`;

/* a reminder with the words ready. The owner reads it, changes it and sends it from their own phone or email. */
export const nudge = (m: Message) => {
  const me = (S.name || S.page?.draft.name || '').trim();
  const n = m.name.trim().split(/\s+/)[0];
  const x = m.about ? ` with ${m.about.toLowerCase()}` : '';
  return m.nudged
    ? `Hi ${n}, it is ${me} again. I will leave this with you. If you still need help${x}, just reply and I will pick it up.`
    : `Hi ${n}, it is ${me}. Do you still need help${x}? I am happy to answer any questions, or to find a time that suits you.`;
};
