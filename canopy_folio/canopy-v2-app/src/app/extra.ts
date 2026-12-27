/* The parts somebody can add to their page: choosing one, filling it in and putting them in order. */
import * as Rules from '../rules.ts';
import type { Bit, Block, BlockKind } from '../types.ts';
import { PART } from '../page/blocks.ts';
import { esc } from './dom.ts';
import { I, svg } from './icons.ts';
import { rowOf, type Row } from './nets.ts';
import { S } from './state.ts';

/** `how`: 1 several lines, 'on' a switch, and the ones that need more than typing. */
export type Field = [
  key: string,
  words: string,
  longest: number,
  example: string,
  how?: 1 | 'on' | 'url' | 'when' | 'stars' | 'file' | 'group',
];

type Extra = {
  name: string;
  /** One row of it: "price", "question". */
  one: string;
  icon: string;
  hint: string;
  f: Field[];
};
const at = (k: BlockKind, f: string): number => Rules.BLOCKS[k].f[f]!;
export const EXTRA: Record<BlockKind, Extra> = {
  price: {
    name: 'Prices',
    one: 'price',
    icon: 'M4.500 12.500V5.500a1 1 0 0 1 1-1h7l7.500 7.500-8 8zM8.500 8.500h.01',
    hint: 'A menu or price list. Groups become tabs on your page.',
    f: [
      ['t', 'What is it?', at('price', 't'), 'Cut and finish'],
      ['p', 'Price', at('price', 'p'), '40'],
      ['g', 'Group (optional)', at('price', 'g'), 'Cuts', 'group'],
      ['d', 'A few words (optional)', at('price', 'd'), 'With a wash, about an hour'],
      ['n', 'Small label (optional)', at('price', 'n'), 'Vegan'],
    ],
  },
  pack: {
    name: 'Packages',
    one: 'package',
    icon: 'M12 3.500l8 4.300v8.400l-8 4.300-8-4.300V7.800zM4.300 8l7.700 4 7.700-4M12 12v8.300',
    hint: 'Two or three offers to choose between. Each gets an “Ask for this” button.',
    f: [
      ['t', 'Name', at('pack', 't'), 'Half day'],
      ['p', 'Price', at('pack', 'p'), 'From 400'],
      ['d', 'What is included? One on each line', at('pack', 'd'), '4 hours together\n60 photos', 1],
      ['b', 'Mark it “Most chosen”', 1, 'Only if it is true.', 'on'],
    ],
  },
  ask: {
    name: 'Questions',
    one: 'question',
    icon: 'M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17zM9.600 9.700a2.400 2.400 0 1 1 3.500 2.200c-.8.4-1.100.9-1.100 1.700M12 16.600h.01',
    hint: 'Answer what people always ask, before they ask it.',
    f: [
      ['t', 'Question', at('ask', 't'), 'How do I book?'],
      ['d', 'Your answer', at('ask', 'd'), 'Write it the way you would say it', 1],
    ],
  },
  video: {
    name: 'Video',
    one: 'video',
    icon: 'M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17zM10.300 8.800v6.400l5-3.200z',
    hint: 'From YouTube, Vimeo or Loom, or a link to an MP4 file. It loads only when somebody taps it.',
    f: [
      ['u', 'Link to the video', at('video', 'u'), 'youtube.com/watch?v=…', 'url'],
      ['t', 'Title', at('video', 't'), 'See me work'],
    ],
  },
  file: {
    name: 'Files',
    one: 'file',
    icon: 'M7 3.500h7l4 4v13H7zM14 3.500v4h4M9.500 12h5M9.500 15.500h5',
    hint: 'A PDF, or sound as MP3 or M4A. Up to 10 MB each.',
    f: [
      ['f', '', 40, '', 'file'],
      ['t', 'Name people see', at('file', 't'), 'Rate card 2027'],
      ['b', 'Ask for a name and email first', 1, 'It arrives in your messages.', 'on'],
    ],
  },
  say: {
    name: 'Reviews',
    one: 'review',
    icon: 'M5.500 5.500h13A2.500 2.500 0 0 1 21 8v6.500a2.500 2.500 0 0 1-2.500 2.500H12l-5 4v-4H5.500A2.500 2.500 0 0 1 3 14.500V8a2.500 2.500 0 0 1 2.500-2.500zM12 8l1 2 2.200.300-1.600 1.500.4 2.200-2-1-2 1 .4-2.200-1.600-1.500L11 10z',
    hint: 'Only words somebody really said, and only if they are happy with it.',
    f: [
      ['d', 'What did they say?', at('say', 'd'), 'In their own words', 1],
      ['t', 'Who said it?', at('say', 't'), 'Priya S.'],
      ['s', 'Where? (optional)', at('say', 's'), 'Google'],
      ['r', 'Stars they gave (optional)', 1, '', 'stars'],
    ],
  },
  seen: {
    name: 'Seen in',
    one: 'name',
    icon: 'M4 5.500h13v13H6a2 2 0 0 1-2-2zM17 9.500h3v7a2 2 0 0 1-2 2M7 9h7M7 12.500h7M7 15.500h4',
    hint: 'Papers, shows and websites that wrote about you.',
    f: [
      ['t', 'Name', at('seen', 't'), 'The Herald'],
      ['u', 'Link to the story (optional)', at('seen', 'u'), 'theherald.com/story', 'url'],
    ],
  },
  count: {
    name: 'Countdown',
    one: 'date',
    icon: 'M12 5.500a7.500 7.500 0 1 0 0 15 7.500 7.500 0 0 0 0-15zM12 9v4.300l2.700 1.700M9.500 2.800h5',
    hint: 'For a launch, a sale or a date people wait for.',
    f: [
      ['t', 'What is coming?', at('count', 't'), 'Spring collection'],
      ['at', 'When?', at('count', 'at'), '', 'when'],
      ['d', 'What to show afterwards (optional)', at('count', 'd'), 'It is here. See the shop'],
    ],
  },
  place: {
    name: 'Places',
    one: 'place',
    icon: I.pin,
    hint: 'Each place gets a Directions button, with its own hours.',
    f: [
      ['t', 'Name (optional)', at('place', 't'), 'The studio'],
      ['d', 'Address', at('place', 'd'), '12 Mill Lane, Leeds'],
      ['h', 'Hours (optional)', at('place', 'h'), 'Tue to Sat, 10 to 6'],
      ['n', 'Good to know (optional)', at('place', 'n'), 'Parking behind the building'],
    ],
  },
};
/** The order on the shelf: the ones most people want come first. */
const SHELF: BlockKind[] = ['price', 'pack', 'ask', 'video', 'file', 'say', 'seen', 'count', 'place'];

export const isKind = (k: string): k is BlockKind => Object.hasOwn(EXTRA, k);
export const blockOf = (k: string): Block | undefined => S.extra.find((b) => b.k === k);
/** What a movable list on the screen stands for. */
export const listOf = (n: string): unknown[] =>
  isKind(n)
    ? blockOf(n)?.l || []
    : (S[n as 'on' | 'more_' | 'story' | 'path' | 'badge' | 'extra'] as unknown[]);

/** The words for one row in the list. */
const words = (k: BlockKind, x: Bit): Row => {
  const when = (v?: string) =>
    v
      ? new Date(v).toLocaleString('en-GB', {
          day: 'numeric',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        })
      : '';
  const [a, b] = {
    price: [x.t, [x.p, x.g].filter(Boolean).join(', ')],
    pack: [x.t, [x.p, x.b ? 'most chosen' : ''].filter(Boolean).join(', ')],
    ask: [x.t, x.d],
    video: [x.t || 'Video', Rules.videoOf(x.u || '')?.from],
    file: [
      x.t,
      [x.f?.endsWith('.pdf') ? 'PDF' : 'Sound', x.b ? 'asks for a name first' : '']
        .filter(Boolean)
        .join(', '),
    ],
    say: [x.t, x.d],
    seen: [x.t, x.u ? 'With a link' : ''],
    count: [x.t, when(x.at)],
    place: [x.t || x.d, x.t ? x.d : x.h],
  }[k];
  return [a || '', (b || '').slice(0, 60), 0, ''];
};

export const extraTab = (): string => {
  if (S.blk) return one(S.blk);
  const left = SHELF.filter((k) => !blockOf(k));
  return `<h2 id="st" tabindex="-1">Add to your page</h2><p class="hint">Only what helps. Two or three is plenty.</p>${
    S.extra.length
      ? `<h3>On your page, in this order</h3>${rowOf(
          S.extra.map((b): Row => [
            EXTRA[b.k].name,
            (b.l.length === 1 ? '1 ' + EXTRA[b.k].one : b.l.length + ' ' + EXTRA[b.k].one + 's') +
              (b.lock ? ', behind a code' : ''),
            0,
            '',
            svg(b.lock ? I.lock : EXTRA[b.k].icon, 22, 1.9),
          ]),
          'extra',
        )}<h3>More you can add</h3>`
      : ''
  }<div class="xts">${left
    .map((k) => `<button data-xk="${k}"><i>${svg(EXTRA[k].icon, 27, 1.7)}</i>${EXTRA[k].name}</button>`)
    .join('')}</div>`;
};

/** One part: its rows, and who may see it. */
const one = (k: BlockKind): string => {
  const e = EXTRA[k];
  const b = blockOf(k);
  const n = b?.l.length || 0;
  const url = S.page?.live && S.page.url;
  return `<h2 id="st" tabindex="-1">${e.name}</h2><p class="hint">${e.hint}</p>${
    n
      ? rowOf(
          b!.l.map((x) => words(k, x)),
          k,
        )
      : ''
  }${
    n < Rules.BLOCKS[k].max
      ? `<button class="adx" data-fa="${k}">${svg(I.plus, 20, 2.4)}${n ? 'Add another' : 'Add ' + (/^[aeiou]/.test(e.one) ? 'an ' : 'a ') + e.one}</button>`
      : `<p class="hint">That is the most this part can hold.</p>`
  }${
    k === 'price' && n < 40
      ? `<details class="pss"><summary>${svg(I.paste, 22, 1.9)}<b>Paste a whole list</b></summary><p class="hint">One on each line, with the price at the end. A line on its own becomes a group.</p><textarea id="pp" rows="6" maxlength="8000" aria-label="Your price list" placeholder="CUTS&#10;Dry cut 30&#10;Cut and finish 45"></textarea><p class="err" id="ppx" role="alert"></p><button class="btn w" data-a="pastep">Sort them for me</button></details>`
      : ''
  }${
    n
      ? `<label class="tg ms"><span><b>Only for people with a code</b><small>Others see that it is there, and nothing in it.</small></span><input type="checkbox" role="switch" data-lk="${k}"${b!.lock ? ' checked' : ''}></label>${
          b!.lock
            ? `<label class="nf hr"><span>The code</span><input id="pinf" data-f="pin" maxlength="20" autocapitalize="off" autocomplete="off" spellcheck="false" value="${esc(S.pin)}" placeholder="lemon 42"></label><p class="hint" id="pinh">${pinHint()}</p>`
            : ''
        }${
          url && !S.page!.changed
            ? `<div class="cpy2"><code>${esc(url.replace(/^https?:\/\//, ''))}#${PART[k]}</code><button data-cp="${esc(url)}#${PART[k]}">Copy</button></div><p class="hint">This link opens your page right at this part.</p>`
            : ''
        }<button class="txt rmv" data-xr="${k}">Remove this part</button>`
      : ''
  }`;
};
export const pinHint = (): string =>
  Rules.pinOk(S.pin)
    ? 'Give this code to the people you choose. It opens every private part of your page.'
    : 'Four letters or numbers at least. It opens every private part of your page.';

const local = (v?: string): string => {
  const t = Date.parse(v || '');
  return t ? new Date(t - new Date(t).getTimezoneOffset() * 6e4).toISOString().slice(0, 16) : '';
};
const groups = (): string[] => [
  ...new Set((blockOf('price')?.l || []).map((x) => x.g || '').filter(Boolean)),
];
const QUESTIONS = [
  'How do I book?',
  'How much does it cost?',
  'Where are you?',
  'How soon can you start?',
  'What should I bring?',
  'Can I change or cancel?',
  'How do I pay?',
];

/** The small form for one row. */
export const rowForm = (k: BlockKind): string => {
  const F = S.form!;
  const v = F.v;
  const e = EXTRA[k];
  const had = new Set((blockOf('ask')?.l || []).map((x) => x.t));
  const box = ([key, title, n, ph, how]: Field): string => {
    const val = esc(v[key] || '');
    if (how === 'on')
      return `<label class="tg ms"><span><b>${title}</b><small>${ph}</small></span><input type="checkbox" role="switch" data-fmb="${key}"${v[key] ? ' checked' : ''}></label>`;
    if (how === 'when')
      return `<label class="nf hr"><span>${title}</span><input type="datetime-local" data-fmw="${key}" value="${local(v[key])}"></label>`;
    if (how === 'stars')
      return `<fieldset class="sts5"><legend>${title}</legend>${[1, 2, 3, 4, 5].map((i) => `<button type="button" data-sr="${i}" aria-pressed="${v.r === String(i)}" class="${+(v.r || 0) >= i ? 'on' : ''}" aria-label="${i} ${i === 1 ? 'star' : 'stars'}">${svg(I.star, 30, 1.7)}</button>`).join('')}</fieldset>`;
    if (how === 'file')
      return v.f
        ? `<div class="gotf">${svg(e.icon, 26, 1.8)}<span><b>${v.f.endsWith('.pdf') ? 'PDF' : 'Sound'} saved</b><small>${(+(v.n || 0) / 1e6).toFixed(1)} MB</small></span><label class="vis">Change<input type="file" accept=".pdf,.mp3,.m4a,application/pdf,audio/mpeg,audio/mp4" data-fup aria-label="Choose another file"></label></div>`
        : S.user
          ? `<label class="fil" id="fup">${svg('M12 15V4M7.500 8.500L12 4l4.500 4.500M5 19.500h14', 22, 1.9)}<b>Choose a file</b><input type="file" accept=".pdf,.mp3,.m4a,application/pdf,audio/mpeg,audio/mp4" data-fup aria-label="Choose a PDF or a sound file"></label>`
          : `<div class="win"><p><b>Files need your account</b><small>They are kept there, so they work on every device. Continue to publish makes one. Then come back here.</small></p></div>`;
    const input = `<input data-fm="${key}" maxlength="${n}" placeholder="${esc(ph)}" value="${val}"${how === 'url' ? ' inputmode="url" autocapitalize="off" autocomplete="off" spellcheck="false"' : ''}${how === 'group' ? ' list="grl"' : ''}>`;
    return `<label class="nf hr"><span>${title}</span>${how === 1 ? `<textarea data-fm="${key}" rows="3" maxlength="${n}" placeholder="${esc(ph)}">${val}</textarea>` : input}</label>${
      how === 'group'
        ? `<datalist id="grl">${groups()
            .map((g) => `<option value="${esc(g)}">`)
            .join('')}</datalist>`
        : ''
    }`;
  };
  return `<h2 id="st" tabindex="-1">${(F.i as number) < 0 ? 'Add ' + (/^[aeiou]/.test(e.one) ? 'an ' : 'a ') : 'Change this '}${e.one}</h2>${
    k === 'ask' && (F.i as number) < 0 && !v.t
      ? `<div class="chips">${QUESTIONS.filter((q) => !had.has(q))
          .slice(0, 5)
          .map((q) => `<button data-qs="${esc(q)}">${svg(I.plus, 18, 2.6)}<span>${esc(q)}</span></button>`)
          .join('')}</div>`
      : ''
  }${(k === 'file' && !S.user ? e.f.slice(0, 1) : e.f).map(box).join('')}<p class="err" id="fx1" role="alert"></p>${(F.i as number) >= 0 ? `<button class="txt rmv" data-a="formx">Remove</button>` : ''}`;
};

/** What is still missing, in plain words, and the field it is about. */
export const lacking = (k: BlockKind, v: Bit): [string, string] | null => {
  const no: Partial<Record<BlockKind, Record<string, string>>> = {
    price: { t: 'Say what it is.' },
    pack: { t: 'Give it a name.' },
    ask: { t: 'Write the question.', d: 'Write your answer.' },
    video: { u: 'Paste the link to the video.' },
    file: { f: 'Choose a file first.', t: 'Give the file a name.' },
    say: { d: 'Write what they said.', t: 'Say who said it. A first name is enough.' },
    seen: { t: 'Write the name.' },
    count: { t: 'Say what is coming.', at: 'Choose the day and time.' },
    place: { d: 'Write the address.' },
  };
  for (const f of Rules.BLOCKS[k].need) {
    if (!v[f]) return [f, no[k]?.[f] || 'Something is missing.'];
  }
  if (k === 'video' && !Rules.videoOf(v.u!))
    return ['u', 'Use a link to one video on YouTube, Vimeo or Loom, or to an MP4 file.'];
  if (k === 'seen' && v.u) {
    const bad = Rules.risky(v.u);
    if (bad) return ['u', bad];
  }
  if (k === 'count' && Date.parse(v.at!) < Date.now()) return ['at', 'Choose a day that is still to come.'];
  return null;
};
