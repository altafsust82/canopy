/* The parts somebody can add to their page: choosing one, filling it in and putting them in order. */
import * as Rules from '../rules.ts';
import type { Bit, Block, BlockKind } from '../types.ts';
import { PART } from '../page/blocks.ts';
import { esc } from './dom.ts';
import { I, since, svg } from './icons.ts';
import { rowOf, type Row } from './nets.ts';
import { phoneOk } from './page.ts';
import { S } from './state.ts';
import { tieHint } from './ties.ts';
import { askList } from './asks.ts';
import { priceHelp } from './mind.ts';
import { heatRow, keepRow, kept, readWords } from './bits.ts';
import { readyFor } from '../forms.ts';
import { CURRENCIES, LENS } from '../reads.ts';
import { fitting, NEED, NEWER, newerLack, newerWords, type Newer } from './extra2.ts';

/** `how`: 1 several lines, 'on' a switch, and the ones that need more than typing. */
export type Field = [
  key: string,
  words: string,
  longest: number,
  example: string,
  how?:
    | 1
    | 'on'
    | 'url'
    | 'when'
    | 'stars'
    | 'file'
    | 'group'
    | 'asks'
    | 'pic'
    | 'photo'
    | 'clock'
    | 'day'
    | [value: string, words: string][],
];

export type Extra = {
  name: string;
  /** One row of it: "price", "question". */
  one: string;
  icon: string;
  hint: string;
  f: Field[];
};
const at = (k: BlockKind, f: string): number => Rules.BLOCKS[k].f[f]!;
export const EXTRA: Record<BlockKind, Extra> = {
  ...NEWER,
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
      ['u', 'Can people join somewhere else? (optional)', at('pack', 'u'), 'patreon.com/you', 'url'],
      ['b', 'Mark it “Most chosen”', 1, 'Only if it is true.', 'on'],
      ['s', 'Full for now', 1, 'People can put their name on a waiting list.', 'on'],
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
    hint: 'From YouTube, TikTok, Instagram, Vimeo, Loom, Spotify or SoundCloud, or an MP4 file. It loads only when somebody taps it.',
    f: [
      ['u', 'Link to it', at('video', 'u'), 'youtube.com/watch?v=…', 'url'],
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
      ['b', 'Let people leave their name', 1, 'You get a list of who wants to know.', 'on'],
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
  form: {
    name: 'Request form',
    one: 'form',
    icon: 'M6 4.500h12A1.500 1.500 0 0 1 19.500 6v13.500h-15V6A1.500 1.500 0 0 1 6 4.500zM8 9h.01M11 9h5M8 12.500h.01M11 12.500h5M8 16h.01M11 16h3',
    hint: 'A few questions, one at a time. The answers land in your messages.',
    f: [
      ['t', 'Title', at('form', 't'), 'Ask about a date'],
      ['i', 'A few words first (optional)', at('form', 'i'), 'I answer within a day', 1],
      ['q', '', at('form', 'q'), '', 'asks'],
      ['b', 'Let people add photos or a PDF', 1, 'Three at most. Only you can open them.', 'on'],
    ],
  },
  feed: {
    name: 'Latest posts',
    one: 'channel',
    icon: 'M6 18.500h.01M5.500 12a6.500 6.500 0 0 1 6.500 6.500M5.500 6A12.500 12.500 0 0 1 18 18.500',
    hint: 'Your newest videos, episodes or articles, by themselves. Works with YouTube, podcasts, blogs, Bluesky, Mastodon, GitHub, ORCID, Pinterest, Apple Music and Dribbble.',
    f: [
      ['u', 'Address of your channel, blog or podcast', at('feed', 'u'), 'youtube.com/@you', 'url'],
      ['t', 'Name people see (optional)', at('feed', 't'), 'My videos'],
      [
        'b',
        'Most watched first',
        1,
        'The one people watched most in two months goes on top. Works with YouTube, which counts in public.',
        'on',
      ],
    ],
  },
  wall: {
    name: 'Guest book',
    one: 'guest book',
    icon: 'M5 19.500l1-4L15.500 6l3 3L9 18.500zM13.500 8l3 3M4.500 5h6M4.500 9h4',
    hint: 'Visitors leave a short note. Nothing shows before you let it in.',
    f: [['t', 'Title', at('wall', 't'), 'Guest book']],
  },
  num: {
    name: 'Numbers',
    one: 'number',
    icon: 'M9.500 4.500L7.500 19.500M16.500 4.500l-2 15M4.500 9.500h15.500M4 14.500h15.500',
    hint: 'Two or three numbers people remember. Only real ones.',
    f: [
      ['v', 'The number', at('num', 'v'), '250'],
      ['t', 'What it counts', at('num', 't'), 'Weddings since 2016'],
    ],
  },
  high: {
    name: 'Highlights',
    one: 'highlight',
    icon: 'M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
    hint: 'Round pictures that open over the whole screen, one after another.',
    f: [
      ['w', 'Which picture?', at('high', 'w'), '', 'pic'],
      ['t', 'Name', at('high', 't'), 'Weddings'],
      ['d', 'A few words (optional)', at('high', 'd'), 'The day in one picture', 1],
    ],
  },
  note: {
    name: 'Text or code',
    one: 'text',
    icon: 'M5 6h14M5 10.500h14M5 15h9M5 19.500h6',
    hint: 'Anything that needs a paragraph. Code gets a Copy button.',
    f: [
      ['t', 'Title (optional)', at('note', 't'), 'How I work'],
      ['d', 'Text', at('note', 'd'), '', 1],
      ['c', 'This is code', 1, 'Spaces stay as they are.', 'on'],
    ],
  },
  tip: {
    name: 'Tip jar',
    one: 'tip link',
    icon: 'M12 19.500C5 15 3.500 11.500 3.500 9A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 8.500 2c0 2.500-1.500 6-8.500 10.500z',
    hint: 'A thank-you in money, straight to your own account. Canopy never touches it and takes nothing.',
    f: [
      ['u', 'Your payment link', at('tip', 'u'), 'paypal.me/you', 'url'],
      ['a', 'Amounts to offer (optional)', at('tip', 'a'), '5, 10, 20'],
      ['t', 'Title (optional)', at('tip', 't'), 'Buy me a coffee'],
    ],
  },
  news: {
    name: 'Newsletter',
    one: 'sign-up',
    icon: 'M4 6.500h16v11H4zM4.500 7l7.500 6 7.500-6',
    hint: 'Visitors leave their email, and you write to all of them from Messages.',
    f: [
      ['t', 'Title', at('news', 't'), 'News from the studio'],
      ['d', 'What do they get? (optional)', at('news', 'd'), 'New work and free days, about once a month', 1],
      [
        'u',
        'Do you write elsewhere? Show the latest one (optional)',
        at('news', 'u'),
        'you.substack.com',
        'url',
      ],
    ],
  },
  give: {
    name: 'Donations',
    one: 'cause',
    icon: 'M12 12.500C8 10 6.500 8 6.500 6.300A2.800 2.800 0 0 1 12 5a2.800 2.800 0 0 1 5.500 1.300c0 1.700-1.500 3.700-5.500 6.200zM3.500 15.500h3.500l3.500 1.500h4a1.500 1.500 0 0 1 0 3h-3M7 20.500l5 .5 8-4.500',
    hint: 'For a charity or a project: a goal, how far you are, and what a gift does. The money goes straight to your own account.',
    f: [
      ['t', 'What is it for?', at('give', 't'), 'A new roof for the shelter'],
      ['d', 'A few words (optional)', at('give', 'd'), 'Thirty dogs sleep here every night.', 1],
      ['u', 'Your donation link', at('give', 'u'), 'paypal.me/yourcharity', 'url'],
      ['a', 'Amounts to offer (optional)', at('give', 'a'), '10, 25, 50'],
      ['y', 'Link for a monthly gift (optional)', at('give', 'y'), 'donate.stripe.com/…', 'url'],
      ['g', 'Goal (optional)', at('give', 'g'), '10,000'],
      ['r', 'Collected so far', at('give', 'r'), '3,200'],
      ['i', 'What does a gift do? One on each line', at('give', 'i'), '10 feeds one dog for a week', 1],
    ],
  },
  rate: {
    name: 'Ratings elsewhere',
    one: 'rating',
    icon: 'M12 3.800l2.500 5.200 5.700.8-4.100 4 1 5.600-5.100-2.700-5.100 2.700 1-5.600-4.100-4 5.700-.8z',
    hint: 'Your stars on Google, Yelp, Trustpilot or Etsy. Each one links there, so people can check it.',
    f: [
      ['s', 'Where?', at('rate', 's'), 'Google'],
      ['v', 'Stars there now', at('rate', 'v'), '4.8'],
      ['n', 'How many reviews? (optional)', at('rate', 'n'), '132'],
      ['u', 'Link to your reviews', at('rate', 'u'), 'g.page/your-business', 'url'],
    ],
  },
  kit: {
    name: 'Media kit',
    one: 'channel',
    icon: 'M4.500 19.500v-6M9.500 19.500v-10M14.500 19.500v-7M19.500 19.500V5',
    hint: 'For brands: who follows you, and how many. Copy the numbers from each app. The page says from which month they are.',
    f: [
      ['s', 'Which channel?', at('kit', 's'), 'Instagram'],
      ['f', 'Followers', at('kit', 'f'), '12.5k'],
      ['v', 'Usual views of a post (optional)', at('kit', 'v'), '4,000'],
      ['e', 'Engagement in percent (optional)', at('kit', 'e'), '4.2'],
      ['w', 'Who are they? (optional)', at('kit', 'w'), 'Mostly women, 25 to 34, in Canada'],
    ],
  },
};
/** The shelf, by what somebody wants to do. The ones most people want come first. */
const SHELF: [string, BlockKind[]][] = [
  ['Get work', ['form', 'price', 'pack', 'calc', 'area', 'ask', 'place', 'count']],
  [
    'Show what you do',
    [
      'shop',
      'gig',
      'swap',
      'video',
      'feed',
      'high',
      'home',
      'week',
      'demo',
      'num',
      'solid',
      'file',
      'note',
      'kit',
    ],
  ],
  ['Be trusted', ['say', 'rate', 'cred', 'seen', 'edge', 'pals']],
  ['Stay in touch', ['news', 'club', 'wall', 'tip', 'cash', 'give']],
];

export const isKind = (k: string): k is BlockKind => Object.hasOwn(EXTRA, k);
export const blockOf = (k: string): Block | undefined => S.extra.find((b) => b.k === k);
/** What a movable list on the screen stands for. */
export const listOf = (n: string): unknown[] =>
  isKind(n)
    ? blockOf(n)?.l || []
    : (S[n as 'on' | 'more_' | 'story' | 'path' | 'badge' | 'extra'] as unknown[]);

const short = (u = ''): string => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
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
  const isNew = (x: BlockKind): x is Newer => Object.hasOwn(NEWER, x);
  const [a, b] = isNew(k)
    ? newerWords(k, x)
    : {
        price: [x.t, [x.p, x.g].filter(Boolean).join(', ')],
        pack: [
          x.t,
          [x.p, x.s ? 'full, with a waiting list' : x.b ? 'most chosen' : ''].filter(Boolean).join(', '),
        ],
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
        form: [x.t, ((n) => (n === 1 ? '1 question' : n + ' questions'))(Rules.asks(x.q || '').length)],
        feed: [
          x.t || short(x.u),
          ((s) =>
            s
              ? `Not answering${s.good ? ', last list from ' + since(s.good).toLowerCase() : ''}`
              : x.t
                ? short(x.u)
                : '')(S.page?.alive?.stuck?.find((s) => s.u === x.u)),
        ],
        wall: [x.t, ''],
        num: [x.v, x.t],
        high: [x.t, x.d],
        note: [x.t || (x.c ? 'Code' : 'Text'), x.d],
        news: [x.t, x.d],
        give: [x.t, [Rules.tipTo(x.u || '')?.from, x.g ? 'goal ' + x.g : ''].filter(Boolean).join(', ')],
        rate: [x.s, [x.v && x.v + ' stars', x.n && x.n + ' reviews'].filter(Boolean).join(', ')],
        kit: [x.s, [x.f && x.f + ' followers', x.v && x.v + ' views'].filter(Boolean).join(', ')],
        tip: [
          x.t || Rules.tipTo(x.u || '')?.from,
          [Rules.tipTo(x.u || '')?.from, x.a].filter(Boolean).join(', '),
        ],
      }[k as Exclude<BlockKind, Newer>];
  return [a || '', (b || '').slice(0, 60), 0, ''];
};

/** Four that suit this work are in sight. The rest is behind four plain words, so nobody has to read thirty names. */
const shelf = (): string => {
  const tiles = (l: BlockKind[]) =>
    `<div class="xts">${l.map((k) => `<button data-xk="${k}"><i>${svg(EXTRA[k].icon, 27, 1.7)}</i>${EXTRA[k].name}</button>`).join('')}</div>`;
  const best = fitting(S.job).filter((k) => !blockOf(k));
  return `${best.length ? `<h3>Good for your work</h3><div class="xtb">${best.map((k) => `<button data-xk="${k}"><i>${svg(EXTRA[k].icon, 25, 1.8)}</i><span><b>${EXTRA[k].name}</b><small>${EXTRA[k].hint.split('. ')[0]!.replace(/\.$/, '')}.</small></span></button>`).join('')}</div>` : ''}<h3>Everything you can add</h3>${SHELF.map(
    ([t, l]) => {
      const left = l.filter((k) => !blockOf(k));
      return left.length
        ? `<details class="pss xsh"><summary><b>${t}</b><small>${left.length}</small>${svg('M6 9.500l6 6 6-6', 20, 2.2)}</summary>${tiles(left)}</details>`
        : '';
    },
  ).join('')}`;
};

export const extraTab = (): string => {
  if (S.blk) return one(S.blk);
  return `<h2 id="st" tabindex="-1">Add to your page</h2><p class="hint">Only what helps. Two or three is plenty.</p>${
    S.extra.length
      ? `<h3>On your page, in this order</h3>${rowOf(
          S.extra.map((b): Row => [
            EXTRA[b.k].name,
            (b.l.length === 1 ? '1 ' + EXTRA[b.k].one : b.l.length + ' ' + EXTRA[b.k].one + 's') +
              (b.lock ? ', behind a code' : '') +
              readWords(b.k),
            0,
            '',
            svg(b.lock ? I.lock : EXTRA[b.k].icon, 22, 1.9),
          ]),
          'extra',
        )}${heatRow()}`
      : ''
  }${kept()}${shelf()}${lenses()}`;
};

/** What only one kind of part has: the words after a request, and what the guest book never shows. */
const more1 = (k: BlockKind): string => {
  const box = (f: string, words: string, v: string, n: number, ph: string, more = '') =>
    `<label class="nf hr"><span>${words}</span><input data-by="${f}" maxlength="${n}" value="${esc(v)}" placeholder="${ph}"${more}></label>`;
  if (k === 'form')
    return `<details class="pss"${S.bye.d || S.bye.t ? ' open' : ''}><summary>${svg(I.chat, 22, 1.9)}<b>What people see after they send</b></summary>${box('d', 'Your words (optional)', S.bye.d || '', 300, 'Thank you. I answer within a day.')}${box('t', 'Words on a button (optional)', S.bye.t || '', 40, 'See my work')}${box('u', 'Where the button leads', S.bye.u || '', 300, 'yoursite.com/work', ' inputmode="url" autocapitalize="off" autocomplete="off" spellcheck="false"')}<label class="tg ms"><span><b>Take them there by themselves</b><small>After a few seconds, so they can read your words first.</small></span><input type="checkbox" role="switch" data-byg${S.bye.g ? ' checked' : ''}></label><p class="err" id="byx" role="alert"></p></details>`;
  if (k === 'wall') {
    const w = S.page?.wait || 0;
    return `<button class="adx sol" data-a="notes">${svg(I.chat, 20, 2)}${w ? `Read what is waiting (${w})` : 'Read all notes'}</button><label class="nf hr"><span>Words that are never allowed (optional)</span><input data-f="ban" maxlength="600" value="${esc(S.ban)}" placeholder="With commas between them"></label>`;
  }
  if (k === 'price')
    return `<label class="tg ms"><span><b>People can order from it</b><small>They tap what they want and send it to you ${S.wa && phoneOk() ? 'on WhatsApp' : 'as a message'}. Nothing is sold before you answer.</small></span><input type="checkbox" role="switch" data-c="order"${S.order ? ' checked' : ''}></label>${moneys()}${S.page?.live && S.order ? `<a class="adx sol" href="/${esc(S.page.slug)}/tables" target="_blank">${svg('M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2.500v2.500H14zM18 18h2v2h-2z', 20, 2)}Codes for your tables</a>` : ''}`;
  if (k === 'shop' || k === 'home' || k === 'pack') return moneys() + (k === 'pack' ? listed(k) : '');
  if (k === 'note')
    return `<label class="tg ms"><span><b>People can applaud</b><small>Three small buttons under your notes and projects. Only the number is kept.</small></span><input type="checkbox" role="switch" data-c="clap"${S.clap ? ' checked' : ''}></label>`;
  if (k === 'news')
    return `<button class="adx sol" data-a="news">${svg(I.two, 20, 2)}See who signed up</button>`;
  return listed(k);
};
const listed = (k: BlockKind): string =>
  blockOf(k)!.l.some((x) => (k === 'pack' && x.s) || ((k === 'count' || k === 'gig') && x.b))
    ? `<button class="adx sol" data-a="lists">${svg(I.two, 20, 2)}See who is on the list</button>`
    : '';
/** The owner says which money the prices are in. Only then can they show in another. */
const moneys = (): string =>
  `<label class="nf hr"><span>Also show prices in the visitor’s own money</span><select data-fx1><option value="">No, only as I wrote them</option>${[...new Set([Rules.moneyOf(S.cc), ...CURRENCIES])].map((c) => `<option value="${c}"${S.fx === c ? ' selected' : ''}>Yes, mine are in ${c}</option>`).join('')}</select></label>`;
/** The whole list at once: from a page they have, or from a file. */
const listIn = (k: BlockKind): string =>
  `<details class="pss"><summary>${svg(I.paste, 22, 1.9)}<b>${k === 'gig' ? 'Bring your dates' : 'Bring a list you have'}</b></summary>${
    k === 'price' || !S.user
      ? ''
      : `<label class="nf"><span>${k === 'gig' ? 'The page with your events' : 'Your shop'}</span><input id="gou" inputmode="url" autocapitalize="off" autocomplete="off" spellcheck="false" maxlength="400" placeholder="${k === 'gig' ? 'eventbrite.com/o/you' : 'yourshop.com'}"></label><button class="btn w" data-a="goods">${k === 'gig' ? 'Look for dates' : 'Look for products'}</button><p class="hint">${k === 'gig' ? 'Works with Eventbrite, Luma, Songkick and most ticket pages.' : 'Works with Shopify and most shops. Etsy does not let programs in: use its file below.'}</p>`
  }${k === 'price' ? priceHelp() : ''}<label class="fil">${svg('M12 15V4M7.500 8.500L12 4l4.500 4.500M5 19.500h14', 22, 1.9)}<b>Choose a file</b><input type="file" accept=".csv,.tsv,.txt,text/csv" data-csv="${k}" aria-label="Choose a list saved as CSV"></label><p class="hint">A list saved as CSV: from Excel, Google Sheets, ${k === 'shop' ? 'Shopify or Etsy' : k === 'gig' ? 'or your ticket site' : 'or your till'}. With names on top, such as ${k === 'gig' ? 'Event, Date, Time, Place' : 'Name, Price, Description, Group'}.</p><p class="err" id="gox" role="alert"></p></details>`;

/** Less used, so it is folded up: an address of its own, days, countries, one link, and words for assistants. */
const options = (k: BlockKind, b: Block): string => {
  const w = b.when || {};
  const url = S.page?.live ? S.page.url : '';
  const set = [b.own, b.when, b.say].some(Boolean);
  return `<details class="pss opx" data-opx${set ? ' open' : ''}><summary>${svg(I.eye, 22, 1.9)}<b>When it shows, and to whom</b></summary>${
    b.lock
      ? ''
      : `<label class="tg ms"><span><b>Its own page</b><small>Your page shows one line that opens ${esc(url.replace(/^https?:\/\//, '') || 'your page')}/${PART[k]}</small></span><input type="checkbox" role="switch" data-ow="${k}"${b.own ? ' checked' : ''}></label>`
  }<div class="two2"><label class="nf hr"><span>From this day</span><input type="date" data-wn="a" value="${w.a || ''}"></label><label class="nf hr"><span>Until this day</span><input type="date" data-wn="z" value="${w.z || ''}"></label></div><label class="nf hr"><span>Only in these countries (optional)</span><input data-wn="l" maxlength="60" autocapitalize="characters" autocomplete="off" value="${esc(w.l || '')}" placeholder="CA, US"></label><label class="nf hr"><span>Only through a link with this word (optional)</span><input data-wn="q" maxlength="20" autocapitalize="off" autocomplete="off" spellcheck="false" value="${esc(w.q || '')}" placeholder="wedding"></label>${
    w.q && url
      ? `<div class="cpy2"><code>${esc(url.replace(/^https?:\/\//, ''))}?to=${esc(w.q)}</code><button data-cp="${esc(url)}?to=${esc(w.q)}">Copy</button></div>`
      : ''
  }<p class="hint">The country is a good guess, not a lock. For something private, use a code.</p><label class="nf hr"><span>Words only assistants see (optional)</span><input data-sy="${k}" maxlength="200" value="${esc(b.say || '')}" placeholder="${k === 'price' ? 'Prices are without tax' : 'What they should know about this part'}"></label></details>`;
};
/** The same page in another order, for somebody who looks for something else. */
const lenses = (): string =>
  S.page?.live && S.extra.length > 1
    ? `<details class="pss xsh"><summary><b>One page, different people</b>${svg('M6 9.500l6 6 6-6', 20, 2.2)}</summary><p class="hint">The same page in another order. Give each group its own link.</p>${Object.entries(
        LENS,
      )
        .map(
          ([k, x]) =>
            `<div class="cpy2"><code><b>${x.name}</b>${x.hint}</code><button data-cp="${esc(S.page!.url)}?lens=${k}" aria-label="Copy the link for ${x.name.toLowerCase()}">Copy</button></div>`,
        )
        .join('')}</details>`
    : '';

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
  }${k === 'say' && n < 8 ? PASTE() : ''}${['price', 'shop', 'gig'].includes(k) && n < Rules.BLOCKS[k].max ? listIn(k) : ''}${n ? more1(k) : ''}${
    n
      ? `<label class="tg ms"><span><b>Only for people with a code</b><small>Others see that it is there, and nothing in it.</small></span><input type="checkbox" role="switch" data-lk="${k}"${b!.lock ? ' checked' : ''}></label>${
          b!.lock
            ? `<label class="nf hr"><span>The code</span><input id="pinf" data-f="pin" maxlength="20" autocapitalize="off" autocomplete="off" spellcheck="false" value="${esc(S.pin)}" placeholder="lemon 42"></label><p class="hint" id="pinh">${pinHint()}</p>`
            : ''
        }${
          url && !S.page!.changed
            ? `<div class="cpy2"><code>${esc(url.replace(/^https?:\/\//, ''))}#${PART[k]}</code><button data-cp="${esc(url)}#${PART[k]}">Copy</button><button data-qp="${k}">QR code</button></div><p class="hint">Opens your page right at this part.</p>`
            : ''
        }${options(k, b!)}${keepRow(k)}<button class="txt rmv" data-xr="${k}">Remove this part</button>`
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
  ...new Set(
    (blockOf(S.form?.k === 'shop' ? 'shop' : 'price')?.l || []).map((x) => x.g || '').filter(Boolean),
  ),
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
/** Reviews that somebody already has on another site. */
const PASTE = (): string =>
  `<details class="pss"><summary>${svg(I.paste, 22, 1.9)}<b>Paste reviews from another place</b></summary><p class="hint">Copy them from Google, Etsy or Facebook, with an empty line between two reviews.</p><textarea id="rp" rows="6" maxlength="8000" aria-label="Your reviews" placeholder="Ann Lee&#10;★★★★★&#10;The best cut I ever had."></textarea><label class="nf hr"><span>Where are they from?</span><input id="rps" maxlength="30" placeholder="Google"></label><p class="err" id="rpx" role="alert"></p><button class="btn w" data-a="pasterev">Sort them for me</button></details>`;

export const rowForm = (k: BlockKind): string => {
  const F = S.form!;
  const v = F.v;
  const e = EXTRA[k];
  const had = new Set((blockOf('ask')?.l || []).map((x) => x.t));
  const box = ([key, title, n, ph, how]: Field): string => {
    const val = esc(v[key] || '');
    if (how === 'on')
      return `<label class="tg ms"><span><b>${title}</b><small>${ph}</small></span><input type="checkbox" role="switch" data-fmb="${key}"${v[key] ? ' checked' : ''}></label>`;
    if (Array.isArray(how))
      return `<label class="nf hr"><span>${title}</span><select data-fm="${key}">${how.map(([x, y]) => `<option value="${x}"${(v[key] || how[0]![0]) === x ? ' selected' : ''}>${y}</option>`).join('')}</select></label>`;
    if (how === 'clock')
      return `<label class="nf hr"><span>${title}</span><input type="datetime-local" data-fmc="${key}" value="${(v[key] || '').slice(0, 16)}"></label>`;
    if (how === 'day')
      return `<label class="nf hr"><span>${title}</span><input type="date" data-fmc="${key}" value="${v[key] || ''}"></label>`;
    if (how === 'photo')
      return v[key]
        ? `<div class="gotf gop"><img alt="" src="${val}"><span><b>${title}</b><small>Saved</small></span><label class="vis">Change<input type="file" accept="image/*" data-fph="${key}" aria-label="${title}: choose another"></label></div>`
        : `<label class="fil">${svg('M12 15V4M7.500 8.500L12 4l4.500 4.500M5 19.500h14', 22, 1.9)}<b>${title}</b><input type="file" accept="image/*" data-fph="${key}" aria-label="${title}"></label>`;
    if (how === 'when')
      return `<label class="nf hr"><span>${title}</span><input type="datetime-local" data-fmw="${key}" value="${local(v[key])}"></label>`;
    if (how === 'asks') return askList(F);
    if (how === 'pic')
      return S.work.length
        ? `<h3>${title}</h3><div class="wk pk1">${S.work.map((w, i) => `<button type="button" data-wp="${i}" aria-pressed="${v.w === w}" aria-label="Work photo ${i + 1}"><img alt="" src="${esc(w)}"></button>`).join('')}</div>`
        : `<div class="win"><p><b>Add photos of your work first</b><small>Highlights show the photos you already have under “About”.</small></p></div>`;
    if (how === 'stars')
      return `<fieldset class="sts5"><legend>${title}</legend>${[1, 2, 3, 4, 5].map((i) => `<button type="button" data-sr="${i}" aria-pressed="${v.r === String(i)}" class="${+(v.r || 0) >= i ? 'on' : ''}" aria-label="${i} ${i === 1 ? 'star' : 'stars'}">${svg(I.star, 30, 1.7)}</button>`).join('')}</fieldset>`;
    if (how === 'file')
      return v.f
        ? `<div class="gotf">${svg(e.icon, 26, 1.8)}<span><b>${v.f.endsWith('.pdf') ? 'PDF' : v.f.endsWith('.glb') ? '3D model' : 'Sound'} saved</b><small>${(+(v.n || 0) / 1e6).toFixed(1)} MB</small></span><label class="vis">Change<input type="file" accept="${takes(k)}" data-fup aria-label="Choose another file"></label></div>`
        : S.user
          ? `<label class="fil" id="fup">${svg('M12 15V4M7.500 8.500L12 4l4.500 4.500M5 19.500h14', 22, 1.9)}<b>Choose a ${k === 'solid' ? '3D ' : ''}file</b><input type="file" accept="${takes(k)}" data-fup aria-label="Choose a ${k === 'solid' ? 'GLB file' : 'PDF or a sound file'}"></label>`
          : `<div class="win"><p><b>Files need your account</b><small>They are kept there, so they work on every device. Continue to publish makes one. Then come back here.</small></p></div>`;
    const input = `<input data-fm="${key}" maxlength="${n}" placeholder="${esc(ph)}" value="${val}"${how === 'url' ? ' inputmode="url" autocapitalize="off" autocomplete="off" spellcheck="false"' : ''}${how === 'group' ? ' list="grl"' : ''}>`;
    return `<label class="nf hr"><span>${title}</span>${how === 1 ? `<textarea data-fm="${key}" rows="3" maxlength="${n}" placeholder="${esc(ph)}">${val}</textarea>` : input}</label>${key === 'u' && S.form?.k === 'feed' ? `<div id="tin">${tieHint(v.u || '')}</div>` : ''}${
      how === 'group'
        ? `<datalist id="grl">${groups()
            .map((g) => `<option value="${esc(g)}">`)
            .join('')}</datalist>`
        : ''
    }`;
  };
  if (k === 'form' && !v.q)
    return `<h2 id="st" tabindex="-1">What do people ask you for?</h2><p class="hint">Start with a ready form. You can change every question.</p><div class="rfs">${readyFor(
      S.job,
    )
      .map(
        (r, i) =>
          `<button data-rf="${r.k}"${i ? '' : ' class="best1"'}><b>${r.name}</b><small>${r.hint}</small>${i ? '' : '<em>Good for your work</em>'}</button>`,
      )
      .join(
        '',
      )}<button data-rf=""><b>Start empty</b><small>Write your own questions.</small></button></div><p class="err" id="fx1" role="alert"></p>`;
  return `<h2 id="st" tabindex="-1">${(F.i as number) < 0 ? 'Add ' + (/^[aeiou]/.test(e.one) ? 'an ' : 'a ') : 'Change this '}${e.one}</h2>${
    k === 'ask' && (F.i as number) < 0 && !v.t
      ? `<div class="chips">${QUESTIONS.filter((q) => !had.has(q))
          .slice(0, 5)
          .map((q) => `<button data-qs="${esc(q)}">${svg(I.plus, 18, 2.6)}<span>${esc(q)}</span></button>`)
          .join('')}</div>`
      : ''
  }${k === 'say' && (F.i as number) < 0 && !blockOf('say') && !v.d ? PASTE() : ''}${((k === 'file' || k === 'solid') && !S.user ? e.f.slice(0, 1) : k === 'high' && !S.work.length ? e.f.slice(0, 1) : e.f).map(box).join('')}<p class="err" id="fx1" role="alert"></p>${(F.i as number) >= 0 ? `<button class="txt rmv" data-a="formx">Remove</button>` : ''}`;
};

const takes = (k: BlockKind): string =>
  k === 'solid' ? '.glb,model/gltf-binary' : '.pdf,.mp3,.m4a,application/pdf,audio/mpeg,audio/mp4';

/** What is still missing, in plain words, and the field it is about. */
export const lacking = (k: BlockKind, v: Bit): [string, string] | null => {
  const no: Partial<Record<BlockKind, Record<string, string>>> = {
    ...NEED,
    price: { t: 'Say what it is.' },
    pack: { t: 'Give it a name.' },
    ask: { t: 'Write the question.', d: 'Write your answer.' },
    video: { u: 'Paste the link to the video.' },
    file: { f: 'Choose a file first.', t: 'Give the file a name.' },
    say: { d: 'Write what they said.', t: 'Say who said it. A first name is enough.' },
    seen: { t: 'Write the name.' },
    count: { t: 'Say what is coming.', at: 'Choose the day and time.' },
    place: { d: 'Write the address.' },
    form: { t: 'Give the form a title.', q: 'Add at least one question.' },
    feed: { u: 'Paste the address of your channel, blog or podcast.' },
    wall: { t: 'Give it a title.' },
    num: { v: 'Write the number.', t: 'Say what it counts.' },
    high: { w: 'Choose a picture.', t: 'Give it a short name.' },
    note: { d: 'Write the text.' },
    tip: { u: 'Paste your payment link.' },
    news: { t: 'Give it a title.' },
    give: { t: 'Say what it is for.', u: 'Paste your donation link.' },
    rate: {
      s: 'Say where the stars are from.',
      v: 'Write the stars, such as 4.8.',
      u: 'Paste the link, so people can check it.',
    },
    kit: { s: 'Say which channel it is.', f: 'Write how many people follow you there.' },
  };
  for (const f of Rules.BLOCKS[k].need) {
    if (!v[f]) return [f, no[k]?.[f] || 'Something is missing.'];
  }
  if (Object.hasOwn(NEWER, k)) return newerLack(k as Newer, v);
  if (k === 'video' && !Rules.videoOf(v.u!))
    return [
      'u',
      'Use a link to one video, post or song on YouTube, Vimeo, Loom, TikTok, Instagram, Spotify or SoundCloud, or to an MP4 file.',
    ];
  if (k === 'tip' && !Rules.tipTo(v.u!))
    return [
      'u',
      'Use your own link from PayPal, Cash App, Venmo, Monzo, Revolut, Ko-fi, Buy Me a Coffee, Stripe, Patreon, Liberapay, Wise or GitHub Sponsors.',
    ];
  if (k === 'give') {
    const list =
      'Use a link from PayPal, Stripe, GoFundMe, JustGiving, Donorbox, Givebutter, CanadaHelps, Every.org, betterplace.org, Open Collective or Patreon.';
    if (!Rules.tipTo(v.u!)) return ['u', list];
    if (v.y && !Rules.tipTo(v.y)) return ['y', list];
    if (v.g && !Rules.amount(v.g)) return ['g', 'Write the goal as a number.'];
    if (v.r && !v.g) return ['g', 'Write the goal too, so people see how far you are.'];
  }
  if (k === 'rate') {
    if (!Rules.stars(v.v)) return ['v', 'Stars go from 1 to 5, such as 4.8.'];
    if (v.n && !Rules.crowd(v.n)) return ['n', 'Write how many as a number.'];
    const bad = Rules.risky(v.u!);
    if (bad) return ['u', bad];
  }
  if (k === 'kit') {
    if (!Rules.crowd(v.f)) return ['f', 'Write a number, such as 12.5k or 12,500.'];
    if (v.v && !Rules.crowd(v.v)) return ['v', 'Write a number, such as 4,000.'];
    if (v.e && !/^\d{1,2}([.,]\d{1,2})?\s?%?$/.test(v.e)) return ['e', 'Write it in percent, such as 4.2.'];
  }
  if (k === 'num' && !/\d/.test(v.v!)) return ['v', 'There is no number in this yet.'];
  if (k === 'form' && (blockOf('form')?.l || []).some((x, i) => x.t === v.t && i !== S.form?.i))
    return ['t', 'You already have a form with this title.'];
  if ((k === 'seen' || k === 'feed') && v.u) {
    const bad = Rules.risky(v.u);
    if (bad) return ['u', bad];
  }
  if (k === 'count' && Date.parse(v.at!) < Date.now()) return ['at', 'Choose a day that is still to come.'];
  return null;
};
