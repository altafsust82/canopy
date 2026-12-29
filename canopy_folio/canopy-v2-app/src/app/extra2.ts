/* The second round of parts, as the editor shows them, and which parts suit which work. */
import * as Reads from '../reads.ts';
import { BLOCKS, risky, score } from '../rules.ts';
import type { Bit, BlockKind } from '../types.ts';
import type { Extra } from './extra.ts';

export type Newer =
  | 'home'
  | 'cred'
  | 'week'
  | 'calc'
  | 'area'
  | 'swap'
  | 'demo'
  | 'club'
  | 'pals'
  | 'gig'
  | 'shop'
  | 'cash'
  | 'edge'
  | 'solid';
const at = (k: Newer, f: string): number => BLOCKS[k].f[f]!;
export const NEWER: Record<Newer, Extra> = {
  home: {
    name: 'Homes on a map',
    one: 'home',
    icon: 'M4 11.500L12 4.500l8 7M6.500 10v9.500h11V10M10 19.500v-5h4v5',
    hint: 'Each home gets a pin with its price, a photo and an “Ask for a visit” button. The map is drawn by Canopy, so no map company follows your visitors.',
    f: [
      ['w', 'Photo', 40, '', 'photo'],
      ['t', 'Name or street', at('home', 't'), '18 Alder Row'],
      ['p', 'Price (optional)', at('home', 'p'), '745,000'],
      [
        'g',
        'Where is it? Paste a map link',
        at('home', 'g'),
        'From Google Maps, Apple Maps or OpenStreetMap',
        'url',
      ],
      ['a', 'Neighbourhood (optional)', at('home', 'a'), 'Riverside, near the school'],
      ['d', 'A few words (optional)', at('home', 'd'), '3 bedrooms, garden to the west, 142 m²', 1],
      [
        's',
        'Is it free?',
        5,
        '',
        [
          ['', 'Free'],
          ['offer', 'Under offer'],
          ['sold', 'Sold'],
          ['let', 'Taken'],
        ],
      ],
      ['u', 'Link with all the details (optional)', at('home', 'u'), 'your-listing.com/18-alder-row', 'url'],
    ],
  },
  cred: {
    name: 'Licences',
    one: 'licence',
    icon: 'M12 3l7.500 2.700v5.800c0 4.600-3.200 7.800-7.500 9.500-4.300-1.700-7.500-4.900-7.500-9.500V5.700zM8.500 11.800l2.500 2.500 4.500-4.800',
    hint: 'For work that needs a licence: who gave it, its number, until when, and where people can check it.',
    f: [
      ['t', 'What is it?', at('cred', 't'), 'Licensed electrician'],
      ['i', 'Who gave it? (optional)', at('cred', 'i'), 'Electrical Safety Authority'],
      ['n', 'Its number (optional)', at('cred', 'n'), '7012345'],
      ['e', 'Valid until (optional)', 10, '', 'day'],
      ['u', 'Where can people check it? (optional)', at('cred', 'u'), 'findacontractor.ca/…', 'url'],
    ],
  },
  week: {
    name: 'Course',
    one: 'lesson',
    icon: 'M4 6.500c3-1.300 5.500-1.300 8 .5 2.500-1.800 5-1.800 8-.5v12c-3-1.300-5.500-1.300-8 .5-2.500-1.800-5-1.800-8-.5zM12 7v12',
    hint: 'What people learn, week by week. Each lesson opens to show more.',
    f: [
      ['t', 'Name of the lesson', at('week', 't'), 'Centring the clay'],
      ['m', 'When or how long? (optional)', at('week', 'm'), 'Week 1, two hours'],
      ['d', 'What happens? (optional)', at('week', 'd'), 'You learn to centre, open and lift.', 1],
      ['u', 'A video or page for it (optional)', at('week', 'u'), 'yoursite.com/lesson-1', 'url'],
    ],
  },
  calc: {
    name: 'First price',
    one: 'question',
    icon: 'M6.500 3.500h11A1.500 1.500 0 0 1 19 5v14a1.500 1.500 0 0 1-1.500 1.500h-11A1.500 1.500 0 0 1 5 19V5a1.500 1.500 0 0 1 1.500-1.500zM8.500 7.500h7M8.500 12h.01M12 12h.01M15.500 12h.01M8.500 16h.01M12 16h.01M15.500 16h.01',
    hint: 'Visitors tap a few answers and see a rough price. Then they send it to you and ask for a quote.',
    f: [
      ['t', 'Your question', at('calc', 't'), 'What do you need?'],
      [
        'o',
        'The answers with what each adds. One on each line',
        at('calc', 'o'),
        'A logo = 500 to 900\nA website = 2,000 to 4,000\nNot sure yet',
        1,
      ],
      ['b', 'People can choose more than one', 1, 'Each choice adds to the price.', 'on'],
    ],
  },
  area: {
    name: 'Where you work',
    one: 'area',
    icon: 'M12 20.500c4.200-4.500 6.300-7.800 6.300-10.500a6.300 6.300 0 0 0-12.600 0c0 2.700 2.100 6 6.300 10.500zM9.500 10l1.800 1.800 3.200-3.400',
    hint: 'People type their postcode or town and see at once if you come to them. Nothing they type is sent anywhere.',
    f: [
      ['d', 'Your postcodes and towns, with commas', at('area', 'd'), 'M5V, M6*, Etobicoke, 90001-90099', 1],
      [
        'y',
        'What to say when you do (optional)',
        at('area', 'y'),
        'Yes, we work there. Most visits are within two days.',
      ],
      ['n', 'What to say when you do not (optional)', at('area', 'n'), 'That is a little far. Ask anyway.'],
    ],
  },
  swap: {
    name: 'Before and after',
    one: 'pair',
    icon: 'M4 5.500h16v13H4zM12 3.500v17M8.500 10L6.500 12l2 2M15.500 10l2 2-2 2',
    hint: 'Two photos of the same thing. People slide between them.',
    f: [
      ['a', 'The photo before', 40, '', 'photo'],
      ['b', 'The photo after', 40, '', 'photo'],
      ['t', 'What is it? (optional)', at('swap', 't'), 'Kitchen in Leeds, three weeks'],
    ],
  },
  demo: {
    name: 'Something to try',
    one: 'demo',
    icon: 'M8.500 8L4.500 12l4 4M15.500 8l4 4-4 4M13.500 5.500l-3 13',
    hint: 'A prototype or a small game that runs in your page. From Figma, CodePen, Sketchfab, CodeSandbox or Observable, or your own HTML.',
    f: [
      ['t', 'Name', at('demo', 't'), 'Turn the vase'],
      ['u', 'Link to it', at('demo', 'u'), 'codepen.io/you/pen/…', 'url'],
      ['h', 'Or your own HTML', at('demo', 'h'), '<canvas></canvas><script>…</script>', 1],
    ],
  },
  club: {
    name: 'Groups and chats',
    one: 'group',
    icon: 'M8.500 11.500a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16.500 12.500a2.500 2.500 0 1 0 0-5M3 18.500c.4-3 2.500-4.500 5.500-4.500s5.100 1.500 5.500 4.500M16.500 14.500c2.400 0 4 1.200 4.500 3.500',
    hint: 'An invitation to Discord, Telegram, Signal, WhatsApp, Slack, Skool, Reddit and others. For Discord the page also shows how many people are there.',
    f: [
      ['u', 'Invitation link', at('club', 'u'), 'discord.gg/yourgroup', 'url'],
      ['t', 'Words on it (optional)', at('club', 't'), 'The potters’ table'],
      ['d', 'What happens there? (optional)', at('club', 'd'), 'Questions, photos and a call each month'],
    ],
  },
  pals: {
    name: 'People you recommend',
    one: 'person',
    icon: 'M9 11.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM3 19.500c.5-3.500 2.800-5 6-5s5.500 1.500 6 5M18 8.500v6M15 11.500h6',
    hint: 'Other people with a Canopy page. Their name and photo keep themselves up to date.',
    f: [
      ['h', 'Their @name', at('pals', 'h'), '@ana-clay'],
      ['d', 'Why? (optional)', at('pals', 'd'), 'Makes the bowls I photograph'],
    ],
  },
  gig: {
    name: 'Dates',
    one: 'date',
    icon: 'M5.500 6h13A1.500 1.500 0 0 1 20 7.500v11a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 18.500v-11A1.500 1.500 0 0 1 5.500 6zM4 10.500h16M8.500 3.500v4M15.500 3.500v4M12 13l.8 1.700 1.900.2-1.400 1.300.4 1.800-1.700-.9-1.700.9.4-1.800-1.400-1.300 1.900-.2z',
    hint: 'Concerts, workshops, openings and talks. A date that is over moves to “Earlier dates” by itself.',
    f: [
      ['t', 'What is it?', at('gig', 't'), 'Wheel throwing for beginners'],
      ['at', 'When? The time at that place', 24, '', 'clock'],
      ['p', 'Where? (optional)', at('gig', 'p'), 'Mill Lane Studio, Leeds'],
      ['d', 'A few words (optional)', at('gig', 'd'), 'Clay and tea included', 1],
      ['u', 'Link for tickets (optional)', at('gig', 'u'), 'eventbrite.com/e/…', 'url'],
      ['b', 'Let people say “I am coming”', 1, 'You get their names. The page shows only how many.', 'on'],
      ['n', 'How many places? (optional)', at('gig', 'n'), '20'],
    ],
  },
  shop: {
    name: 'Shop',
    one: 'thing',
    icon: 'M5.500 8.500h13l1 11.500h-15zM8.500 8.500V7a3.500 3.500 0 0 1 7 0v1.500',
    hint: 'Things you sell or recommend, with a photo and a price. Each one leads to the shop where people pay. Canopy takes nothing.',
    f: [
      ['w', 'Photo', 40, '', 'photo'],
      ['t', 'What is it?', at('shop', 't'), 'Moss bowl'],
      ['p', 'Price (optional)', at('shop', 'p'), '48'],
      ['g', 'Group (optional)', at('shop', 'g'), 'Bowls', 'group'],
      ['d', 'A few words (optional)', at('shop', 'd'), 'Stoneware, 18 cm'],
      ['u', 'Where can people buy it? (optional)', at('shop', 'u'), 'etsy.com/listing/…', 'url'],
      ['s', 'Sold out', 1, 'It stays on the page, without a link.', 'on'],
      ['f', 'I earn from this link', 1, 'The page then says so. Many countries ask for that.', 'on'],
    ],
  },
  cash: {
    name: 'Direct payment',
    one: 'way to pay',
    icon: 'M3.500 7h17v10.500h-17zM12 14.500a2.300 2.300 0 1 0 0-4.600 2.300 2.300 0 0 0 0 4.600zM6.500 10h.01M17.500 14.500h.01',
    hint: 'A bank transfer, UPI, Pix or Interac. The money goes straight to you, and Canopy never sees it. Everybody who opens your page can read what you put here, so use a code if it is only for customers.',
    f: [
      [
        'k',
        'Which way?',
        8,
        '',
        (Object.keys(Reads.PAYS) as Reads.PayKind[]).map((k) => [k, Reads.PAYS[k].name]),
      ],
      ['v', 'Where does the money go?', at('cash', 'v'), 'Your UPI ID, Pix key, IBAN or email'],
      ['n', 'Name on the account (optional)', at('cash', 'n'), 'Ana Reyes'],
      [
        'd',
        'What should they write with it? (optional)',
        at('cash', 'd'),
        'Your name and the day of your visit',
      ],
    ],
  },
  edge: {
    name: 'Strengths',
    one: 'strength',
    icon: 'M12 3.500l8 5.800-3 9.400H7L4 9.300zM12 8l3.800 2.800-1.400 4.500H9.600l-1.400-4.500z',
    hint: 'Your own scores from 0 to 10, drawn as a web from three on. The page says that they are yours.',
    f: [
      ['t', 'What is it?', at('edge', 't'), 'Fast answers'],
      ['v', 'How strong are you there, from 0 to 10?', at('edge', 'v'), '9'],
      ['w', 'What is usual elsewhere? (optional)', at('edge', 'w'), '6'],
    ],
  },
  solid: {
    name: '3D models',
    one: '3D model',
    icon: 'M12 3.200l7.800 4.400v8.800L12 20.800l-7.800-4.400V7.600zM4.400 7.800L12 12l7.600-4.200M12 12v8.600',
    hint: 'A piece people can turn around: pottery, a product, a building. A GLB file of up to 10 MB. It loads only when somebody taps it.',
    f: [
      ['f', '', 40, '', 'file'],
      ['t', 'Name people see', at('solid', 't'), 'Moon jar'],
      ['w', 'Picture to show first (optional)', 40, '', 'photo'],
      ['d', 'A few words (optional)', at('solid', 'd'), 'Stoneware, 32 cm', 1],
    ],
  },
};

const clock = (v?: string): string =>
  v && Date.parse(v)
    ? new Date(v).toLocaleString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'UTC',
      })
    : '';
/** The two lines for a row in the editor's list. */
export const newerWords = (k: Newer, x: Bit): [string | undefined, string | undefined] =>
  ({
    home: [
      x.t,
      [x.p, x.g ? '' : 'not on the map', x.s === 'offer' ? 'under offer' : x.s === 'let' ? 'taken' : x.s]
        .filter(Boolean)
        .join(', '),
    ],
    cred: [x.t, [x.i, x.e && 'until ' + x.e].filter(Boolean).join(', ')],
    week: [x.t, x.m || x.d],
    calc: [x.t, Reads.choices(x.o).length + ' answers'],
    area: [(x.d || '').slice(0, 60), ''],
    swap: [x.t || 'Two photos', ''],
    demo: [x.t, Reads.demoOf(x.u)?.from || 'Your own HTML'],
    club: [x.t || Reads.groupOf(x.u), x.t ? Reads.groupOf(x.u) : x.d],
    pals: ['@' + x.h, x.d],
    gig: [x.t, [clock(x.at), x.p].filter(Boolean).join(', ')],
    shop: [x.t, [x.p, x.g, x.s && 'sold out', x.f && 'paid link'].filter(Boolean).join(', ')],
    cash: [Reads.PAYS[x.k as Reads.PayKind]?.name, x.v],
    edge: [x.t, `${x.v} of 10${x.w ? ', usually ' + x.w : ''}`],
    solid: [x.t, x.d],
  })[k] as [string | undefined, string | undefined];

export const NEED: Record<Newer, Record<string, string>> = {
  home: { t: 'Give it a name.' },
  cred: { t: 'Say what it is.' },
  week: { t: 'Give the lesson a name.' },
  calc: { t: 'Write the question.', o: 'Write at least two answers.' },
  area: { d: 'Write at least one postcode or town.' },
  swap: { a: 'Choose the photo before.', b: 'Choose the photo after.' },
  demo: { t: 'Give it a name.' },
  club: { u: 'Paste the invitation.' },
  pals: { h: 'Write their @name.' },
  gig: { t: 'Say what it is.', at: 'Choose the day and time.' },
  shop: { t: 'Say what it is.' },
  cash: { k: 'Choose which way.', v: 'Write where the money goes.' },
  edge: { t: 'Say what it is.', v: 'Give it a score from 0 to 10.' },
  solid: { f: 'Choose a 3D file first.', t: 'Give it a name.' },
};
/** What is wrong with a row, and at which field. */
export const newerLack = (k: Newer, v: Bit): [string, string] | null => {
  if (k === 'home' && v.g && !Reads.geo(v.g))
    return [
      'g',
      'There is no place in that link. Open the map, put a pin on the home, and copy the address from the top of the page. Two numbers such as 43.65, -79.38 work too.',
    ];
  if (k === 'edge' && !score(v.v)) return ['v', 'Write a number from 0 to 10.'];
  if (k === 'edge' && v.w && !score(v.w)) return ['w', 'Write a number from 0 to 10, or leave it empty.'];
  if (k === 'calc' && Reads.choices(v.o).length < 2)
    return ['o', 'Write at least two answers, one on each line.'];
  if (k === 'calc' && !Reads.choices(v.o).some((c) => c.hi))
    return ['o', 'Give at least one answer an amount: A logo = 500 to 900.'];
  if (k === 'demo') {
    if (!v.u && !v.h) return ['u', 'Paste a link, or your own HTML below.'];
    if (v.u && !Reads.demoOf(v.u))
      return [
        'u',
        'Use a link from Figma, CodePen, Sketchfab, CodeSandbox or Observable. Or paste your own HTML below.',
      ];
  }
  if (k === 'club' && !Reads.groupOf(v.u))
    return [
      'u',
      'Use an invitation to Discord, Telegram, Signal, WhatsApp, Slack, Skool, Circle, Patreon, Reddit, Facebook, LINE or Matrix.',
    ];
  if (k === 'gig' && v.n && !/^[1-9]\d{0,4}$/.test(v.n)) return ['n', 'Write how many places as a number.'];
  if (k === 'gig' && v.n && !v.b) return ['n', 'Turn on “I am coming” too, so the places can be counted.'];
  if (k === 'cash' && !Reads.payTo(v.k!, v.v))
    return [
      'v',
      {
        upi: 'That is not a UPI ID. It looks like yourname@okbank.',
        pix: 'That is not a Pix key. Use an email, a phone with +55, a CPF, a CNPJ or a random key.',
        iban: 'That IBAN has a mistake in it. Check each number.',
        interac: 'Write the email or phone that gets the transfer.',
        other: 'Write a little more.',
      }[v.k as Reads.PayKind],
    ];
  if (v.u) {
    const bad = risky(v.u);
    if (bad) return ['u', bad];
  }
  return null;
};

/** Which parts work best for which job, the best first. Plain rules, no guessing. */
const FIT: [RegExp, BlockKind[]][] = [
  [/real estate|realtor|property|estate agent|letting|landlord/i, ['home', 'form', 'say', 'area']],
  [/teacher|tutor|coach|professor|instructor|educator|trainer/i, ['week', 'pack', 'form', 'say']],
  [
    /electric|plumb|roof|hvac|contractor|builder|carpent|handy|clean|garden|landscap|paint(?:er|ing) and|mover|locksmith|mason|tiler|floor/i,
    ['area', 'calc', 'cred', 'swap'],
  ],
  [
    /lawyer|attorney|notary|account|tax|doctor|dentist|therap|psycholog|nurse|physio|vet|clinic|architect/i,
    ['cred', 'ask', 'form', 'place'],
  ],
  [/music|dj|band|singer|comed|actor|dancer|speaker|theat/i, ['gig', 'video', 'file', 'form']],
  [/restaurant|cafe|café|chef|bakery|baker|bar|food|cater/i, ['price', 'place', 'gig', 'rate']],
  [/hair|barber|nail|beauty|makeup|spa|tattoo|lash|skin|massage/i, ['price', 'swap', 'say', 'place']],
  [/influenc|creator|youtub|stream|blog|podcast|model/i, ['kit', 'shop', 'feed', 'club']],
  [
    /potter|ceramic|jewel|maker|craft|shop|store|florist|fashion|illustrat|print/i,
    ['shop', 'gig', 'news', 'say'],
  ],
  [/develop|software|engineer|game|data|ux|product/i, ['demo', 'feed', 'file', 'cred']],
  [/design|agency|studio|brand|market|web|consult/i, ['calc', 'form', 'pack', 'say']],
  [/photo|film|video|wedding|event|plan/i, ['pack', 'form', 'swap', 'say']],
  [/artist|gallery|sculpt|paint/i, ['shop', 'gig', 'seen', 'news']],
  [/charity|non.?profit|church|shelter|volunteer/i, ['give', 'gig', 'news', 'num']],
];
export const fitting = (job: string): BlockKind[] =>
  FIT.find((x) => x[0].test(job))?.[1] || ['form', 'ask', 'say', 'price'];
