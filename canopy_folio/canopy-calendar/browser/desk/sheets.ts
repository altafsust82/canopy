/* What opens over the desk: one booking, a class, a new booking, blocked time, another time, a client. */
import { E, addDays, icon } from '../shared/html.ts';
import { reminder, staffName } from './bookings.ts';
import { tableField } from './tables.ts';
import {
  PLACE,
  len,
  opts,
  reach,
  tell,
  told,
  type Client,
  type Desk,
  type Visit,
  type Waiting,
} from './state.ts';

const shut = `<form method="dialog"><button class="cd-x" aria-label="Close">${icon.x}</button></form>`;
const head = (small: string, big: string): string =>
  `${shut}<p class="cd-when">${small}</p><h2 id="cd-dn" tabindex="-1">${big}</h2>`;
const row = (name: string, v: string): string => (v ? `<div><dt>${name}</dt><dd>${v}</dd></div>` : '');

/** The money came in after the time was given to somebody else. */
export const lost = (b: Visit): boolean => b.status === 'off' && b.card === 'paid' && !!b.due;
export const card = (K: Desk, b: Visit): string => {
  const now = Date.now(),
    ahead = b.end > now,
    all = [...K.S.D.next, ...K.S.D.past],
    series = b.series
      ? all.filter((x) => x.series === b.series && x.status !== 'off' && x.start >= b.start).length
      : 0,
    when = `${E(K.title(b.start))}<br>${K.clock(b.start)} to ${K.clock(b.end)}`;
  if (!b.kind)
    return `${head(when, E(b.name))}<p>Nobody can book this time${b.staff ? ' with ' + E(staffName(K, b.staff)) : ''}.</p><div class="cd-ac"><button data-no="${b.id}">Remove block</button></div>`;
  const acts =
      b.status === 'off'
        ? reach(b.reply)
        : b.status === 'ask'
          ? `<button class="yes" data-yes="${b.id}">Say yes</button><button data-no="${b.id}">Say no</button>`
          : `${b.room && ahead ? `<a href="${E(b.room)}" target="_blank">Video room</a>` : ''}${reach(b.reply)}${ahead ? `<button data-shift="${b.id}">Change time</button>` : ''}`,
    remind =
      b.status === 'ok' && b.start > now && b.reply
        ? `<p class="cd-h">${
            b.told
              ? 'Reminder sent ' + K.short(b.told) + '. Send it again:'
              : told(K, b.reply) && (K.S.D.reach.first || K.S.D.reach.second)
                ? 'A reminder leaves by itself. You can also send one from your phone:'
                : 'Send a reminder from your phone:'
          }</p><div class="cd-ac cd-soft">${tell(b.reply, reminder(K, b), b.id)}</div>`
        : '',
    came =
      b.status === 'ok' && b.start < now
        ? `<div class="cd-tabs" role="group" aria-label="Did they come?"><button data-mark="${b.id},came" aria-pressed="${b.mark === 'came'}">They came</button><button data-mark="${b.id},missed" aria-pressed="${b.mark === 'missed'}">Did not come</button></div><label class="cd-f"><span>What did this visit bring in? Only you see it</span><input data-paid="${b.id}" inputmode="decimal" maxlength="14" placeholder="0" value="${b.paid || ''}"></label>${K.opt.review && b.end < now && b.mark !== 'missed' && b.reply ? `<div class="cd-ac cd-soft" data-rv><button data-review="${b.id}">Ask for a review</button></div>` : ''}`
        : '';
  return `${head(when, E(b.name))}<dl>${row('Visit', E([b.kind, ...b.extras].join(', ')) + ', ' + PLACE[b.place].toLowerCase())}${b.n > 1 ? row('People', String(b.n)) : ''}${row('With', E(staffName(K, b.staff)))}${row('Address', E(b.addr))}${row('Contact', E(b.reply))}${b.price || b.pass || b.gift ? row('Price', [b.price ? E(K.price(b.price)) : '', b.pass ? 'with a pass' : '', b.gift ? E(K.price(b.gift)) + ' by gift card' : ''].filter(Boolean).join(', ')) : ''}${b.table ? row('Table', E(b.table)) : ''}${b.card === 'paid' ? row('Card', `${E(K.price(b.paid + b.back || b.total))} paid${b.dep ? ` as a deposit, ${E(K.price(Math.round((b.price - b.dep) * 100) / 100))} at the visit` : ''}${b.back ? `<br>${E(K.price(b.back))} given back` : ''}`) : b.card === 'open' && b.status === 'ok' ? row('Card', `not paid yet${b.due ? `, kept until ${K.clock(b.due)}` : ''}`) : ''}${b.answers.map(([q, a], i) => row(i ? '&nbsp;' : 'Asked', `<small>${E(q)}</small>${E(a)}`)).join('')}${row('Came from', E([b.via, b.camp].filter(Boolean).join(', ')))}${row('Prepared', b.helper ? 'with ' + E(b.helper) : '')}${row('Code', E(b.code))}${row('Note', E(b.note))}${series > 1 ? row('Repeats', `${series} dates from here`) : ''}${b.status === 'off' ? row('Status', 'Cancelled') : ''}</dl>
  ${lost(b) ? `<p class="cd-warn">${icon.card}<span><b>Paid, but the time was gone</b>${b.back ? 'You gave money back.' : 'Give the money back, or offer another time.'}</span></p>` : ''}${acts ? `<div class="cd-ac">${acts}</div>` : ''}${b.card === 'paid' && K.S.D.pay ? `<div class="cd-ac cd-soft">${b.receipt ? `<a href="${E(b.receipt)}" target="_blank" rel="noopener">Receipt</a>` : ''}<button data-refund="${b.id}">Give money back</button></div>` : ''}${came}${remind}
  <div class="cd-mini">${b.person ? `<button data-client="${E(b.person)}">All visits of ${E(b.name.split(' ')[0])}</button>` : ''}${ahead && b.status === 'ok' ? `<button data-no="${b.id}">Cancel visit</button>${series > 1 ? `<button data-no="${b.id}" data-every="1">Cancel all ${series}</button>` : ''}` : ''}</div>`;
};

/** Everybody in one class. */
export const group = (K: Desk, b: Visit): string => {
  const l = K.S.D.next.filter((x) => x.type === b.type && x.start === b.start && x.staff === b.staff),
    seats = K.S.R.types.find((t) => t.id === b.type)?.seats || 1;
  return `${head(`${E(K.title(b.start))}<br>${K.clock(b.start)} to ${K.clock(b.end)}${b.staff ? ', ' + E(staffName(K, b.staff)) : ''}`, E(b.kind))}<p>${l.reduce((s, x) => s + x.n, 0)} of ${seats} places taken.</p><div class="cd-rows">${l.map((x) => `<button data-b="${x.id}"><span><b>${E(x.name)}</b><small>${[x.n > 1 ? x.n + ' people' : '', x.status === 'ask' ? 'waiting for your answer' : '', x.mark === 'came' ? 'came' : x.mark === 'missed' ? 'did not come' : '', x.note ? E(x.note) : ''].filter(Boolean).join(', ') || E(x.reply)}</small></span>${icon.next}</button>`).join('')}</div>${b.start > Date.now() ? `<button class="cd-add" data-addto="${b.id}">${icon.plus}Add somebody</button>` : ''}`;
};

const field = (n: string, label: string, v: string, rest: string): string =>
  `<label><span>${label}</span><input name="${n}" value="${E(v)}" ${rest}></label>`;
const staffField = (K: Desk, v: string, any: string): string =>
  K.S.R.staff.length
    ? `<label><span>${any ? 'With' : 'Who?'}</span><select name="staff">${opts([...(any ? [['', any] as [string, string]] : []), ...K.S.R.staff.map((p) => [p.id, p.name] as [string, string])], v)}</select></label>`
    : '';
const foot = (words: string): string =>
  `<p class="cd-err" role="alert"></p><button class="cd-btn">${words}</button>`;

export type Start = {
  type?: string;
  day?: string;
  time?: string;
  name?: string;
  reply?: string;
  staff?: string;
  n?: number;
  wait?: string;
};
export const adding = (K: Desk, o: Start = {}): string => {
  const { R } = K.S,
    today = K.ymd(Date.now()),
    t = R.types.find((x) => x.id === o.type) || R.types[0]!;
  return `${head('You write it in yourself', 'Add a booking')}<form data-f="add" class="cd-form"${o.wait ? ` data-wait="${o.wait}"` : ''}>
  <label><span>Visit</span><select name="type">${opts(
    R.types.map((x) => [x.id, x.name]),
    t.id,
  )}</select></label>
  <div class="cd-2">${field('d', 'Day', o.day || (K.S.day >= today ? K.S.day : today), `type="date" min="${addDays(today, -30)}"`)}${field('a', 'Time', o.time || '10:00', 'type="time"')}</div>
  ${field('name', 'Name', o.name || '', 'maxlength="60" autocomplete="off"')}${field('reply', 'Email or phone (optional)', o.reply || '', 'maxlength="120" autocomplete="off" autocapitalize="off"')}
  ${K.S.R.tables.length ? `<div class="cd-2">${field('n', 'People', String(o.n || 2), 'inputmode="numeric" maxlength="3"')}${tableField(K, '', 'The one that fits')}</div>` : ''}${staffField(K, o.staff || '', 'Whoever is free')}
  <details class="cd-opt"><summary>More</summary><div class="cd-2">${field('mins', 'Minutes', String(t.mins), 'inputmode="numeric" maxlength="4"')}${K.S.R.tables.length ? '' : field('n', 'People', String(o.n || 1), 'inputmode="numeric" maxlength="3"')}</div>
  <div class="cd-2"><label><span>Repeat</span><select name="weeks">${opts(
    [
      [0, 'Just once'],
      [1, 'Every week'],
      [2, 'Every 2 weeks'],
      [4, 'Every 4 weeks'],
    ],
    0,
  )}</select></label><label><span>How many times</span><select name="times">${opts(
    Array.from({ length: 11 }, (_, i) => [i + 2, String(i + 2)]),
    4,
  )}</select></label></div>${field('addr', 'Address, if you go to them', '', 'maxlength="160"')}${field('note', 'Note', '', 'maxlength="500"')}</details>${foot('Add this booking')}</form>`;
};
/** After adding: the client's own private link, shown once. */
export const added = (url: string): string =>
  `${head('It is in your calendar', 'Added')}<p>Send them this private link if they should be able to change or cancel it. You see it only once.</p><div class="cd-feed"><code>${E(url)}</code><button data-a="copy">Copy</button></div>`;

export const blocking = (K: Desk): string => {
  const today = K.ymd(Date.now());
  return `${head('Nobody can book it', 'Block time')}<form data-f="block" class="cd-form">${field('d', 'Day', K.S.day >= today ? K.S.day : today, `type="date" min="${today}"`)}<div class="cd-2">${field('a', 'From', '12:00', 'type="time"')}${field('b', 'Until', '13:00', 'type="time"')}</div>${staffField(K, '', 'Everybody')}${field('n', 'What for? Only you see this', '', 'maxlength="60" placeholder="Lunch"')}${foot('Block this time')}</form>`;
};
export const shifting = (K: Desk, b: Visit): string => {
  const time = new Date(b.start + K.offset(b.start)).toISOString().slice(11, 16);
  return `${head('Now: ' + E(K.title(b.start)) + ', ' + K.clock(b.start), 'Change the time')}<form data-f="shift" data-id="${b.id}" class="cd-form"><div class="cd-2">${field('d', 'Day', K.ymd(b.start), 'type="date"')}${field('a', 'Time', time, 'type="time"')}</div>${b.tab ? tableField(K, b.tab, 'Another that fits') : staffField(K, b.staff, '')}<p class="cd-h">${told(K, b.reply) ? E(b.name) + ' gets a message with the new time.' : E(b.name) + ' is not told automatically. Please let them know.'}</p>${foot('Move it')}</form>`;
};
export const waitStart = (K: Desk, w: Waiting): Start => ({
  ...{ type: w.type, day: K.ymd(w.free), name: w.name, reply: w.reply, staff: w.staff, n: w.n, wait: w.id },
  time: new Date(w.free + K.offset(w.free)).toISOString().slice(11, 16),
});

/** One client: how to reach them, a private note, and every visit. */
export const client = (K: Desk, c: Client, l: Visit[] | null): string => {
  const facts = [
    `${c.n} ${c.n === 1 ? 'visit' : 'visits'}`,
    c.missed ? `${c.missed} missed` : '',
    c.off ? `${c.off} cancelled` : '',
    c.paid ? `${K.cash(c.paid)} brought in` : '',
  ].filter(Boolean);
  return `${head(E(facts.join(', ')), E(c.name))}<dl>${row('Contact', E(c.reply))}</dl><div class="cd-ac">${reach(c.reply)}<button data-again="${E(c.person)}">Book again</button>${K.S.D.pay ? `<button data-deal="${E(c.person)}">Proposal</button>` : ''}</div>
  <label class="cd-f"><span>Private note. Only you see it</span><textarea data-note="${E(c.person)}" rows="3" maxlength="1000" placeholder="Likes the window seat">${E(c.note)}</textarea></label>
  <h3>Visits</h3>${l ? `<div class="cd-tl">${l.map((b) => `<button class="cd-old${b.start > Date.now() && b.status !== 'off' ? ' on' : ''}" data-b="${b.id}"><b>${K.z({ day: 'numeric', month: 'short', year: 'numeric' }).format(b.start)}, ${K.clock(b.start)}</b>${E(b.kind)}, ${len((b.end - b.start) / 6e4)}${b.status === 'off' ? ', cancelled' : b.mark === 'missed' ? ', did not come' : ''}${b.card === 'paid' ? ', paid by card' : ''}${b.back ? ', ' + E(K.price(b.back)) + ' given back' : ''}</button>`).join('')}</div>` : '<p class="cd-p">Looking…</p>'}
  <div class="cd-mini"><button data-forget="${E(c.person)}">Forget this client</button></div>`;
};
