/* What can be booked: a short form while starting, and a full page for each visit later. */
import type { Visit } from '../../src/types.ts';
import { E, icon } from '../shared/html.ts';
import { PLACE, area, len, line, newId, opts, pick, toggle, withOwn, type Desk } from './state.ts';

const LEN = [15, 20, 30, 45, 60, 90, 120, 180, 240];
const lengths = (m: number) =>
  withOwn(
    LEN.map((x) => [x, len(x)]),
    m,
    len,
  );
export const newVisit = (place: Visit['place']): Visit => ({
  ...{ id: newId(), name: '', mins: 60, place, about: '', price: 0, seats: 1, gap: null },
  ...{ hidden: false, repeat: false, asks: [], extras: [], staff: [], needs: [], months: [] },
  ...{ table: false, pick: false },
});

/** Where people come to, or how they meet. Asked only when a visit needs it. */
const meet = (K: Desk): string => {
  const { R } = K.S,
    here = R.types.some((t) => t.place === 'here'),
    online = R.types.some((t) => t.place === 'online'),
    own = online && !R.video;
  return `${online ? toggle('video', 'Make a video room for online visits', 'Each booking gets its own private link. Nothing to install.', R.video, 'data-draw') : ''}${here || own ? `${line('where', here ? (own ? 'Your address, or the meeting link' : 'Your address') : 'Your own meeting link', R.where, 'maxlength="160"')}<p class="cd-h">Only shown after somebody books.</p>` : ''}`;
};

export const kinds = (K: Desk): string => {
  const { R } = K.S;
  return `<div class="cd-ks">${R.types
    .map(
      (t, i) =>
        `<div class="cd-k"><label><span>Name</span><input data-r="types.${i}.name" maxlength="60" value="${E(t.name)}"></label>${R.types.length > 1 ? `<button data-cut="types.${i}" aria-label="Remove ${E(t.name)}">${icon.x}</button>` : ''}<label><span>Takes</span><select data-r="types.${i}.mins" data-as="n">${opts(lengths(t.mins), t.mins)}</select></label><label><span>Where</span><select data-r="types.${i}.place" data-draw>${opts(Object.entries(PLACE), t.place)}</select></label></div>`,
    )
    .join(
      '',
    )}</div>${R.types.length < 12 ? `<button class="cd-add" data-a="kind">${icon.plus}Add another visit</button>` : ''}${meet(K)}`;
};

export const visitList = (K: Desk): string => {
  const { R } = K.S;
  return `<h2 tabindex="-1">What people can book</h2><div class="cd-rows">${R.types
    .map((t, i) => {
      const facts = [
        len(t.mins),
        PLACE[t.place].toLowerCase(),
        t.pick ? 'they choose the price' : t.price ? K.price(t.price) : '',
        t.table
          ? `tables for up to ${Math.max(1, ...R.tables.map((x) => x.seats))}`
          : t.seats > 1
            ? `up to ${t.seats} people`
            : '',
        t.months?.length ? monthWords(t.months) : '',
        t.hidden ? 'hidden' : '',
      ].filter(Boolean);
      return `<button data-sub="visit:${i}"><span><b>${E(t.name) || 'No name yet'}</b><small>${E(facts.join(', '))}</small></span>${icon.next}</button>`;
    })
    .join(
      '',
    )}</div>${R.types.length < 12 ? `<button class="cd-add" data-a="kind">${icon.plus}Add another visit</button>` : ''}${meet(K)}${way(K)}`;
};

/** One question that leads people to the right visit, and to the right person. */
const way = (K: Desk): string => {
  const { R } = K.S;
  if (R.types.length < 2) return '';
  const r = R.route;
  return `<details class="cd-opt"${r.ask || r.l.length ? ' open' : ''}><summary>Ask a question first</summary><p class="cd-h">For people who do not know what to book. Each answer opens the right visit. A hidden visit can be an answer too.</p>${line('route.ask', 'Your question', r.ask, 'maxlength="120" placeholder="What do you need help with?"')}${r.l
    .map(
      (x, i) =>
        `<div class="cd-k cd-x3"><label><span>Answer</span><input data-r="route.l.${i}.say" maxlength="60" value="${E(x.say)}" placeholder="My first visit"></label><button data-cut="route.l.${i}" aria-label="Remove ${E(x.say || 'this answer')}">${icon.x}</button>${pick(
          `route.l.${i}.type`,
          'Opens',
          R.types.map((t) => [t.id, t.name || 'No name yet']),
          x.type,
        )}${R.staff.length ? pick(`route.l.${i}.staff`, 'With', [['', 'Anybody'], ...R.staff.map((s): [string, string] => [s.id, s.name])], x.staff) : ''}</div>`,
    )
    .join(
      '',
    )}${r.l.length < 8 ? `<button class="cd-add" data-a="way">${icon.plus}Add an answer</button>` : ''}</details>`;
};

const MONTHS = 'January February March April May June July August September October November December'.split(
  ' ',
);
/** "May to September", or the months one by one. A season can go over the new year. */
const monthWords = (l: number[]): string => {
  const at = l.findIndex((m) => !l.includes(m === 1 ? 12 : m - 1)),
    run = l.map((_, i) => ((l[at]! - 1 + i) % 12) + 1),
    name = (m: number) => MONTHS[m - 1]!;
  return l.length > 2 && run.every((m) => l.includes(m))
    ? `${name(run[0]!)} to ${name(run.at(-1)!)}`
    : l.map((m) => (l.length > 3 ? name(m).slice(0, 3) : name(m))).join(', ');
};

const GAPS: [number, string][] = [
  [0, 'None'],
  [5, '5 minutes'],
  [10, '10 minutes'],
  [15, '15 minutes'],
  [30, '30 minutes'],
  [60, '1 hour'],
];
const ASKS: [string, string][] = [
  ['text', 'They write an answer'],
  ['choice', 'They choose one'],
  ['tick', 'They tick a box'],
];

export const visitPage = (K: Desk, i: number): string => {
  const { R } = K.S,
    t = R.types[i];
  if (!t) return visitList(K);
  const p = `types.${i}.`,
    more =
      t.gap !== null ||
      t.hidden ||
      t.repeat ||
      t.staff.length > 0 ||
      t.needs.length > 0 ||
      !!t.months?.length ||
      t.asks.length > 0 ||
      t.extras.length > 0;
  const extras = `<h2>Extras people can add</h2>${t.extras
    .map(
      (x, k) =>
        `<div class="cd-k cd-x3"><label><span>Name</span><input data-r="${p}extras.${k}.name" maxlength="60" value="${E(x.name)}" placeholder="Wash and dry"></label><button data-cut="${p}extras.${k}" aria-label="Remove ${E(x.name || 'this extra')}">${icon.x}</button><label><span>Extra minutes</span><input data-r="${p}extras.${k}.mins" data-as="n" inputmode="numeric" maxlength="3" value="${x.mins || ''}" placeholder="0"></label><label><span>Extra price</span><input data-r="${p}extras.${k}.price" data-as="m" inputmode="decimal" maxlength="10" value="${x.price || ''}" placeholder="0"></label></div>`,
    )
    .join(
      '',
    )}${t.extras.length < 10 ? `<button class="cd-add" data-new="${p}extras">${icon.plus}Add an extra</button>` : ''}`;
  const asks = `<h2>Questions before the visit</h2>${t.asks
    .map(
      (q, k) =>
        `<div class="cd-k cd-x3"><label><span>Question</span><input data-r="${p}asks.${k}.ask" maxlength="160" value="${E(q.ask)}" placeholder="Any allergies?"></label><button data-cut="${p}asks.${k}" aria-label="Remove this question">${icon.x}</button><label class="cd-all"><span>How do they answer?</span><select data-r="${p}asks.${k}.kind" data-draw>${opts(ASKS, q.kind)}</select></label>${q.kind === 'choice' ? `<label class="cd-all"><span>Choices, with a comma between them</span><input data-r="${p}asks.${k}.options" data-as="l" maxlength="700" value="${E(q.options.join(', '))}" placeholder="Morning, Afternoon"></label>` : ''}<div class="cd-all">${toggle(`${p}asks.${k}.must`, q.kind === 'tick' ? 'They have to tick it' : 'They have to answer', '', q.must)}</div></div>`,
    )
    .join(
      '',
    )}${t.asks.length < 8 ? `<button class="cd-add" data-new="${p}asks">${icon.plus}Add a question</button>${t.asks.some((q) => /allerg/i.test(q.ask)) ? '' : `<button class="cd-add" data-food="${p}asks">${icon.plus}Ask about allergies and diet</button>`}` : ''}`;
  const team =
    R.staff.length && !t.table
      ? `<h2>Who does this visit?</h2><div class="cd-ticks">${R.staff.map((s) => `<label><input type="checkbox" data-has="${p}staff" value="${s.id}"${!t.staff.length || t.staff.includes(s.id) ? ' checked' : ''}><span>${E(s.name)}</span></label>`).join('')}</div>`
      : '';
  const some = t.months?.length ? t.months : null,
    season = `<h2>In which months?</h2><div class="cd-ticks cd-mon">${MONTHS.map((m, k) => `<label><input type="checkbox" data-mon="${p}months" value="${k + 1}"${!some || some.includes(k + 1) ? ' checked' : ''}><span>${m}</span></label>`).join('')}</div>`;
  const needs = R.things.length
    ? `<h2>What does it need?</h2><div class="cd-ticks">${R.things.map((s) => `<label><input type="checkbox" data-need="${p}needs" value="${s.id}"${t.needs.includes(s.id) ? ' checked' : ''}><span>${E(s.name)}</span></label>`).join('')}</div>`
    : '';
  return `<h2 tabindex="-1">${E(t.name) || 'New visit'}</h2>
  ${line(p + 'name', 'Name', t.name, 'maxlength="60"')}${area(p + 'about', 'What is it? (optional)', t.about, 240)}
  <div class="cd-2">${pick(p + 'mins', 'Takes', lengths(t.mins), t.mins, 'data-as="n"')}${pick(p + 'place', 'Where', Object.entries(PLACE), t.place, 'data-draw')}</div>
  <div class="cd-2">${line(p + 'price', t.pick ? 'The least they pay' : 'Price, if you want to show it', t.price ? String(t.price) : '', 'data-as="m" inputmode="decimal" maxlength="10" placeholder="0"')}${t.table ? '' : line(p + 'seats', 'People at the same time', String(t.seats), 'data-as="n" data-low="1" inputmode="numeric" maxlength="3"')}</div>
  <p class="cd-h">${t.table ? 'The price is for each person.' : t.seats > 1 ? `Up to ${t.seats} people can take the same time, like a class.` : 'More than 1 makes it a class.'} ${K.S.D.pay ? 'It can be paid by card.' : 'Prices are shown, not charged.'}</p>
  ${toggle(p + 'pick', 'They choose what to pay', t.price ? `From ${E(K.price(t.price))} up.` : 'Any amount, also nothing.', t.pick, 'data-draw')}
  ${R.tables.length ? toggle(p + 'table', 'Everybody gets a table', 'People say how many they are, and see times with a free table.', t.table, 'data-draw="all"') : ''}
  <details class="cd-opt"${more ? ' open' : ''}><summary>More options</summary>
  ${pick(p + 'gap', 'Free time around it', [['', 'The same as my other visits'], ...withOwn(GAPS, t.gap ?? 0, (h) => h + ' minutes')], t.gap ?? '', 'data-as="n0"')}
  ${toggle(p + 'repeat', 'People can repeat it', 'Every week, or every 2 or 4 weeks, up to 12 times.', t.repeat)}
  ${toggle(p + 'hidden', 'Hide it from my booking page', 'Only people with the link can book it.', t.hidden, 'data-draw')}
  ${t.hidden ? `<div class="cd-feed"><code>${E(K.link)}?v=${t.id}</code><button data-a="copy">Copy</button></div>` : ''}
  ${season}${team}${needs}${extras}${asks}</details>
  ${R.types.length > 1 ? `<button class="cd-add" data-cut="types.${i}" data-back="visits" data-sure="Remove this visit? Bookings people already made stay.">${icon.x}Remove this visit</button>` : ''}`;
};
