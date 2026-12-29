/* Settings: one short list, and a page behind each line. */
import { E, icon, lang } from '../shared/html.ts';
import { bars, daysOff } from './hours.ts';
import { card, gifts, messages } from './money.ts';
import { codes, polls, rooms, signIn, signals } from './more.ts';
import { payments, proposals } from './pays.ts';
import { tables } from './tables.ts';
import { area, line, opts, pick, toggle, withOwn, type Desk } from './state.ts';
import { visitList, visitPage } from './visits.ts';

const HOW: Record<string, string[]> = {
  Google: [
    'On a computer, open Google Calendar, then Settings.',
    'Choose your calendar on the left, then Integrate calendar.',
    'Copy “Secret address in iCal format”.',
  ],
  Outlook: [
    'On outlook.com, open Settings, then Calendar, then Shared calendars.',
    'Under Publish a calendar, choose yours and “Can view when I’m busy”.',
    'Publish, then copy the ICS link.',
  ],
  Apple: [
    'In iPhone Calendar, tap Calendars, then the (i) beside yours.',
    'Switch on Public Calendar, then tap Share Link.',
    'Copy the link. Anyone who has it can read that calendar.',
  ],
};
type Pairs = [number, string][];
const HOURS: Pairs = [
  [0, 'None'],
  [1, '1 hour'],
  [2, '2 hours'],
  [4, '4 hours'],
  [12, '12 hours'],
  [24, '1 day'],
  [48, '2 days'],
  [168, '1 week'],
];
const AHEAD: Pairs = [
  [7, '1 week'],
  [14, '2 weeks'],
  [30, '1 month'],
  [60, '2 months'],
  [90, '3 months'],
  [180, '6 months'],
  [365, '1 year'],
];
const few = (word: string, l: number[]): Pairs => [
  [0, 'No limit'],
  ...l.map((n): [number, string] => [n, `${n} ${n === 1 ? word : word + 's'}`]),
];
const hours = (n: number) => n + ' hours';
const nameOf = (l: Pairs, n: number, f: (n: number) => string) => l.find((x) => x[0] === n)?.[1] || f(n);
const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;

const PICTURE: Record<string, string> = {
  ...{ reach: icon.bell, card: icon.card, gifts: icon.gift, pays: icon.receipt, deals: icon.sign },
  tables: icon.table,
  ...{ visits: icon.date, rules: icon.shield, words: icon.words, team: icon.people, passes: icon.pass },
  ...{ once: icon.link, site: icon.site, links: icon.sync, feed: icon.clock },
  ...{ rooms: icon.door, codes: icon.cut, polls: icon.poll, hooks: icon.bolt },
};
type Row = [page: string, name: string, now: string];
const menu = (K: Desk): string => {
  const { D, R } = K.S,
    open = D.polls.filter((p) => !p.done).length;
  const groups: [string, Row[]][] = [
    [
      'Your visits',
      [
        ['visits', 'What people can book', plural(R.types.length, 'visit')],
        [
          'rules',
          'Booking rules',
          `${R.notice ? nameOf(HOURS, R.notice, hours) : 'no'} notice, ${nameOf(AHEAD, R.ahead, (n) => n + ' days')} ahead`,
        ],
        [
          'words',
          'What people read and accept',
          R.policy ? 'Rules and thank-you words' : 'Cancellation rules, thank-you words',
        ],
        ['team', 'Team', R.staff.length ? plural(R.staff.length, 'person', 'people') : 'Only you'],
        [
          'rooms',
          'Rooms and equipment',
          R.things.length ? R.things.map((x) => x.name).join(', ') : 'Things your visits share',
        ],
        [
          'tables',
          'Tables',
          R.tables.length
            ? plural(
                R.tables.reduce((a, x) => a + x.count, 0),
                'table',
              )
            : 'For restaurants and cafés',
        ],
      ],
    ],
    [
      'Offers and links',
      [
        [
          'passes',
          'Passes',
          D.passes.length ? plural(D.passes.length, 'pass', 'passes') : 'Ten visits with one code',
        ],
        ['codes', 'Discount codes', D.codes.length ? plural(D.codes.length, 'code') : 'Like SPRING10'],
        [
          'once',
          'Link for one booking',
          D.once.length ? plural(D.once.length, 'open link') : 'Works once, then stops',
        ],
        ['polls', 'Meeting polls', open ? plural(open, 'open poll') : 'Find a time with a group'],
      ],
    ],
    [
      'Messages and money',
      [
        [
          'reach',
          'Messages and reminders',
          D.reach.err
            ? 'The last one was not sent'
            : [D.reach.mail !== 'off' ? 'Email' : '', D.reach.text !== 'off' ? 'texts' : '']
                .filter(Boolean)
                .join(' and ') +
              (D.reach.mail === 'off' && D.reach.text === 'off' ? 'Off. You send them yourself' : ' on'),
        ],
        ['card', 'Card payments', D.pay ? D.pay.err || 'Connected' : 'Through Invoice Optic'],
        ...(D.pay
          ? ([
              ['pays', 'Payments', 'What came in, receipts, money back'],
              ['deals', 'Proposals', 'A price they can sign'],
            ] as Row[])
          : []),
        ['gifts', 'Gift cards', D.gifts.length ? plural(D.gifts.length, 'card') : 'A code with money on it'],
      ],
    ],
    [
      'Works with',
      [
        ['site', 'Put it on your website', 'Copy one line'],
        [
          'links',
          'Your other calendars',
          D.links.length ? D.links.map((l) => l.name).join('; ') : 'Google, Outlook or Apple',
        ],
        ['feed', 'See bookings in your own calendar', 'A private address'],
        [
          'hooks',
          'Signals to other software',
          D.hooks.length
            ? plural(D.hooks.length, 'address', 'addresses')
            : 'Slack, Teams, Zapier or your own',
        ],
      ],
    ],
  ];
  let n = 0;
  return `${groups.map(([name, rows]) => `<h3>${name}</h3><div class="cd-rows cd-menu">${rows.map(([k, t, s]) => `<button data-sub="${k}"><i class="t${n++ % 3}" aria-hidden="true">${PICTURE[k]}</i><span><b>${t}</b><small>${E(s)}</small></span>${icon.next}</button>`).join('')}</div>`).join('')}<h3>Before you share it</h3><div class="cd-rows cd-menu"><a class="cd-try" href="${E(K.link)}?try=1" target="_blank" rel="noopener"><i class="t1" aria-hidden="true">${icon.ok}</i><span><b>Practise a booking</b><small>See what your client sees. Nothing is saved or sent.</small></span>${icon.next}</a></div>${toggle('on', 'Booking is on', 'Switch off to stop new bookings. Existing ones stay.', R.on, 'data-draw="all"')}`;
};

const MONEY =
  'USD CAD EUR GBP AUD NZD CHF SEK NOK DKK PLN CZK HUF RON BGN TRY AED SAR QAR INR PKR BDT LKR NPR SGD MYR IDR PHP THB VND HKD TWD JPY KRW CNY ZAR NGN KES GHS EGP MAD TND ILS BRL MXN ARS CLP COP PEN UYU'.split(
    ' ',
  );
const rules = (K: Desk): string => {
  const { R } = K.S,
    names = new Intl.DisplayNames(lang, { type: 'currency' });
  return `<h2 tabindex="-1">Booking rules</h2>
  ${toggle('ask', 'Ask me first', 'You say yes to each booking.', R.ask)}
  ${toggle('wait', 'Waiting list', 'When nothing suits, people can leave their name and dates.', R.wait)}
  <h3>When</h3>
  ${pick('notice', 'Shortest notice', withOwn(HOURS, R.notice, hours), R.notice, 'data-as="n"')}
  ${pick(
    'ahead',
    'How far ahead can they book?',
    withOwn(AHEAD, R.ahead, (n) => n + ' days'),
    R.ahead,
    'data-as="n"',
  )}
  ${pick(
    'late',
    'They can change or cancel until',
    withOwn(
      [[0, 'The visit starts'], ...HOURS.slice(1).map(([h, t]): [number, string] => [h, t + ' before'])],
      R.late,
      (h) => h + ' hours before',
    ),
    R.late,
    'data-as="n"',
  )}
  <h3>Room between visits</h3>
  ${pick(
    'gap',
    'Free time around each visit',
    withOwn(
      [
        [0, 'None'],
        [10, '10 minutes'],
        [15, '15 minutes'],
        [30, '30 minutes'],
        [60, '1 hour'],
      ],
      R.gap,
      (h) => h + ' minutes',
    ),
    R.gap,
    'data-as="n"',
  )}
  ${pick(
    'every',
    'Offer a start time every',
    withOwn(
      [
        [0, 'Automatic'],
        [5, '5 minutes'],
        [10, '10 minutes'],
        [15, '15 minutes'],
        [20, '20 minutes'],
        [30, '30 minutes'],
        [60, 'Hour'],
      ],
      R.every,
      (h) => h + ' minutes',
    ),
    R.every,
    'data-as="n"',
  )}
  <h3>Limits</h3><p class="cd-p">${R.staff.length ? 'The first two count for each person in the team.' : 'So your week never gets too full.'}</p>
  <div class="cd-2">${pick(
    'dayMax',
    'Most in a day',
    withOwn(few('visit', [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20]), R.dayMax, (n) => n + ' visits'),
    R.dayMax,
    'data-as="n"',
  )}${pick(
    'weekMax',
    'Most in a week',
    withOwn(few('visit', [1, 2, 3, 5, 8, 10, 15, 20, 25, 30, 40, 50]), R.weekMax, (n) => n + ' visits'),
    R.weekMax,
    'data-as="n"',
  )}</div>
  ${pick(
    'each',
    'Most open bookings for one visitor',
    withOwn(few('booking', [1, 2, 3, 5, 10]), R.each, (n) => n + ' bookings'),
    R.each,
    'data-as="n"',
  )}
  <h3>Prices</h3>${pick(
    'money',
    'Currency',
    [...new Set([R.money, ...MONEY])].map((c) => [c, `${c}, ${names.of(c) || c}`]),
    R.money,
  )}`;
};
const words = (K: Desk): string => {
  const { R } = K.S;
  return `<h2 tabindex="-1">What people read and accept</h2>${area('policy', 'Your rules. They tick a box before booking', R.policy, 600, 4)}<p class="cd-h">For example: “Please cancel a day before. A missed visit is charged.” Leave empty to ask nothing.</p>${area('thanks', 'Words after booking', R.thanks, 300, 3)}${line('link', 'A page to send them to next (optional)', R.link, 'inputmode="url" autocapitalize="off" maxlength="400" placeholder="https://"')}<p class="cd-h">For example a form to fill in, or how to find you.</p>`;
};
const team = (K: Desk): string => {
  const { R } = K.S;
  return `<h2 tabindex="-1">Team</h2><p class="cd-p">Visitors can choose a person, or anyone. Everybody has their own free times. Add yourself too.</p>${R.staff.length ? `<div class="cd-rows">${R.staff.map((p, i) => `<button data-sub="person:${i}"><span><b>${E(p.name) || 'No name yet'}</b><small>${p.hours ? 'Own hours' : 'Same hours as the calendar'}${p.off.length ? ', ' + plural(p.off.length, 'time') + ' off' : ''}</small></span>${icon.next}</button>`).join('')}</div>` : ''}${R.staff.length < 12 ? `<button class="cd-add" data-a="person">${icon.plus}Add a person</button>` : ''}<p class="cd-h">Tap somebody to give them a desk of their own, with only their own visits.</p>`;
};
const person = (K: Desk, i: number): string => {
  const p = K.S.R.staff[i];
  if (!p) return team(K);
  return `<h2 tabindex="-1">${E(p.name) || 'New person'}</h2>${line(`staff.${i}.name`, 'Name', p.name, 'maxlength="40"')}${toggle(`staff.${i}.own`, 'Their own hours', 'Off means the same hours as the calendar.', !!p.hours, 'data-own')}${p.hours ? bars(K) : ''}<h2>Days off</h2>${daysOff(K, p.off, `staff.${i}.off`)}${signIn(K, p.id, p.name)}<button class="cd-add" data-cut="staff.${i}" data-back="team" data-sure="Remove ${E(p.name || 'this person')} from the team?">${icon.x}Remove from the team</button>`;
};
const passes = (K: Desk): string => {
  const { D, R } = K.S,
    kind = (t: string) => R.types.find((x) => x.id === t)?.name || 'any visit';
  return `<h2 tabindex="-1">Passes</h2><p class="cd-p">Somebody pays you for ten visits. You give them a code, and each booking with it counts down. The money stays between you.</p>${D.passes
    .map(
      (p) =>
        `<div class="cd-pass${p.left ? '' : ' done'}"><span><b>${E(p.name)}</b><small>${E(kind(p.type))}${p.until ? ', until ' + K.dateText(p.until) : ''}</small><code>${p.code.slice(0, 5)} ${p.code.slice(5)}</code></span><em aria-label="${p.left} of ${p.total} left">${p.left}<small>of ${p.total}</small></em><button data-unpass="${p.id}" aria-label="Remove the pass of ${E(p.name)}">${icon.x}</button></div>`,
    )
    .join(
      '',
    )}<form data-f="pass" class="cd-form"><h3>New pass</h3><label><span>Who is it for?</span><input name="name" maxlength="60" autocomplete="off"></label><div class="cd-2"><label><span>Visits</span><input name="total" inputmode="numeric" maxlength="3" value="10"></label><label><span>Until (optional)</span><input name="until" type="date" min="${K.ymd(Date.now())}"></label></div><label><span>For</span><select name="type">${opts([['', 'Any visit'], ...R.types.map((t) => [t.id, t.name] as [string, string])], '')}</select></label><p class="cd-err" role="alert"></p><button class="cd-btn w">Make the pass</button></form>`;
};
const once = (K: Desk): string => {
  const { D, R } = K.S;
  return `<h2 tabindex="-1">Link for one booking</h2><p class="cd-p">Send it to one person. After one booking it stops working. It also works for hidden visits.</p>${
    D.made
      ? `<div class="cd-feed"><code>${E(K.link)}?o=${D.made}</code><button data-a="copy">Copy</button></div><p class="cd-h">Copy it now. It is shown only once.</p>`
      : ''
  }${D.once.map((o) => `<div class="cd-off"><span><b>${E(o.note || R.types.find((t) => t.id === o.type)?.name || 'Visit')}</b><small>${o.note ? E(R.types.find((t) => t.id === o.type)?.name || '') + ', ' : ''}until ${K.short(o.until)}</small></span><button data-unonce="${o.id}" aria-label="Stop this link">${icon.x}</button></div>`).join('')}<form data-f="once" class="cd-form"><label><span>Visit</span><select name="type">${opts(
    R.types.map((t) => [t.id, t.name]),
    '',
  )}</select></label><div class="cd-2"><label><span>Works for</span><select name="days">${opts(
    [
      [1, '1 day'],
      [7, '1 week'],
      [30, '1 month'],
    ],
    7,
  )}</select></label><label><span>For whom? Only you see it</span><input name="note" maxlength="60" autocomplete="off"></label></div><p class="cd-err" role="alert"></p><button class="cd-btn w">Make a link</button></form>`;
};
const site = (K: Desk): string => {
  const code = `<iframe src="${K.link}?embed" title="Book a time" loading="lazy" style="width:100%;height:760px;border:0;border-radius:24px"></iframe>`;
  return `<h2 tabindex="-1">Put it on your website</h2><p class="cd-p">Paste this where the calendar should be. It works in WordPress, Squarespace, Wix and plain pages. In their editors, look for “HTML” or “Embed”.</p><div class="cd-feed"><code>${E(code)}</code><button data-a="copy">Copy</button></div><h3>Or only the link</h3><div class="cd-feed"><code>${E(K.link)}</code><button data-a="copy">Copy</button></div><h3>Straight to one visit</h3>${K.S.R.types
    .filter((t) => !t.hidden)
    .map(
      (t) =>
        `<p class="cd-h">${E(t.name)}</p><div class="cd-feed"><code>${E(K.link)}?v=${t.id}</code><button data-a="copy">Copy</button></div>`,
    )
    .join('')}`;
};
const links = (K: Desk): string => {
  const { D, R, how, linking } = K.S,
    who = (id: string) => R.staff.find((p) => p.id === id)?.name;
  const adding = `<form data-f="link" class="cd-lf"><p class="cd-q">Which calendar?</p><div class="cd-tabs" role="group" aria-label="Which calendar?">${Object.keys(
    HOW,
  )
    .map((k) => `<button type="button" data-how="${k}" aria-pressed="${how === k}">${k}</button>`)
    .join('')}</div><ol>${(HOW[how] || []).map((s) => `<li>${s}</li>`).join('')}</ol>${
    R.staff.length
      ? `<label class="cd-f"><span>Whose calendar is it?</span><select name="staff">${opts([['', 'Everybody'], ...R.staff.map((p) => [p.id, p.name] as [string, string])], '')}</select></label>`
      : ''
  }<label class="cd-f"><span>Paste the address here</span><input name="u" inputmode="url" autocapitalize="off" autocomplete="off" spellcheck="false" maxlength="900"></label><p class="cd-err" role="alert"></p><button class="cd-btn">Add this calendar</button></form>`;
  return `<h2 tabindex="-1">Your other calendars</h2><p class="cd-p">When you are busy there, nobody can book you here. Canopy keeps only the times, never what they are for.</p>${D.links
    .map(
      (x) =>
        `<div class="cd-lk${x.err ? ' bad' : ''}"><i aria-hidden="true"></i><span><b>${E(x.name)}</b><small>${x.err ? E(x.err) : 'Checked ' + K.z({ weekday: 'short', hour: 'numeric', minute: '2-digit' }).format(x.ok)}${who(x.staff) ? ', only for ' + E(who(x.staff)) : ''}</small></span><button data-lx="${x.id}" aria-label="Remove ${E(x.name)}">${icon.x}</button></div>`,
    )
    .join(
      '',
    )}${linking ? adding : D.links.length < 12 ? `<button class="cd-add" data-a="addcal">${icon.plus}${D.links.length ? 'Add another calendar' : 'Add a calendar'}</button>` : ''}`;
};
const feed = (K: Desk): string =>
  `<h2 tabindex="-1">See bookings in your own calendar</h2><p class="cd-p">Add this private address to Google, Apple or Outlook as a calendar subscription. Anyone who has it can read your bookings.</p><div class="cd-feed"><code>${E(location.origin)}/cal/feed/${K.S.D.feed}.ics</code><button data-a="copy">Copy</button></div><button class="cd-add" data-a="feed">Make a new address</button>`;

const PAGES: Record<string, (K: Desk, i: number) => string> = {
  ...{ visits: visitList, visit: visitPage, rules, words, team, person, passes, once, site, links, feed },
  ...{ tables, pays: payments, deals: proposals },
  ...{ rooms, codes, polls, hooks: signals, reach: (K) => messages(K), card, gifts },
};
export const settings = (K: Desk): string => {
  const [k = '', i = '0'] = K.S.sub.split(':'),
    f = PAGES[k];
  if (!f) return menu(K);
  const back = k === 'visit' ? 'visits' : k === 'person' ? 'team' : '';
  return `<button class="cd-bk" data-sub="${back}">${icon.prev}${back === 'visits' ? 'What people can book' : back === 'team' ? 'Team' : 'Settings'}</button>${f(K, +i)}`;
};
