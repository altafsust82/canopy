/* Step 4: the booking itself, at its own private address. */
import { E, icon } from '../shared/html.ts';
import { PLACE, S, clock, f, inside, price, root, type Ticket } from './state.ts';

const row = (name: string, value: string): string =>
  value ? `<div><dt>${name}</dt><dd>${value}</dd></div>` : '';
const where = (b: Ticket): string => {
  const link = /^https?:\/\/\S+$/i.test(b.where);
  return (
    E(PLACE[b.place] || '') +
    (b.where
      ? `<br>${link ? `<a href="${E(b.where)}" target="_blank" rel="noopener noreferrer">Open the meeting</a>` : E(b.where)}`
      : b.room
        ? ', in a private video room'
        : '')
  );
};
/** Google keeps no calendar files, so it gets a link of its own. */
const google = (b: Ticket, page: string): string => {
  const at = (t: number) => new Date(t).toISOString().replace(/[-:]|\.\d{3}/g, '');
  return (
    'https://calendar.google.com/calendar/render?' +
    new URLSearchParams({
      action: 'TEMPLATE',
      text: b.kind + (b.with ? ' with ' + b.with : ''),
      dates: at(b.start) + '/' + at(b.end),
      location: b.room || b.where,
      details: 'Change or cancel: ' + page,
    })
  );
};

export const drawTicket = (b: Ticket, fresh = false): void => {
  root.className = 'cc-end';
  S.was = b;
  S.type = null;
  const off = b.status === 'off',
    ask = b.status === 'ask',
    live = !off && !b.past,
    page = location.origin + '/cal/b/' + S.key,
    ahead = b.others.filter((x) => x.status !== 'off' && x.start > Date.now()).length,
    title = off
      ? 'This booking is cancelled'
      : ask
        ? 'You asked for this time'
        : b.past
          ? 'This visit has been'
          : fresh
            ? 'You’re booked'
            : 'Your booking',
    room =
      b.room && !off && !ask && Date.now() < b.end + 36e5
        ? `<a class="cc-btn" href="${E(b.room)}"${inside ? ' target="_blank"' : ''}>${icon.film}Open the video room</a>`
        : '';
  root.innerHTML = `<h1 tabindex="-1">${title}</h1>${ask ? `<p class="cc-lead">${E(b.with || 'They')} still has to say yes. This page shows the answer.</p>` : ''}${fresh && !ask && b.thanks ? `<p class="cc-lead">${E(b.thanks)}</p>` : ''}
  <div class="cc-tick${off ? ' cc-off' : ''}"><div class="cc-t1"><i>${off ? icon.x : ask ? icon.clock : icon.ok}</i><p class="cc-big">${f({ weekday: 'short' }).format(b.start)} ${f({ day: 'numeric' }).format(b.start)}<br>${clock(b.start)}</p><p class="cc-hour">${f({ month: 'long', year: 'numeric' }).format(b.start)}, until ${clock(b.end)}</p></div>
  <div class="cc-t2"><dl>${row('What', E([b.kind, ...b.extras].join(', ')))}${row('With', E([b.staff, b.with].filter(Boolean).join(', ')))}${row('Where', where(b))}${b.n > 1 ? row('For', b.n + ' people') : ''}${b.price || b.pass ? row('Price', b.price ? E(price(b.price)) + (b.pass ? ', the rest with your pass' : ', at the visit') : 'With your pass') : ''}${row('Code', E(b.code))}</dl>
  ${b.others.length > 1 ? `<div class="cc-all" role="group" aria-label="All dates">${b.others.map((x) => `<button data-one="${x.id}" aria-pressed="${x.id === b.id}"${x.status === 'off' ? ' class="no"' : ''}>${f({ day: 'numeric', month: 'short' }).format(x.start)}${x.status === 'off' ? '<small>cancelled</small>' : ''}</button>`).join('')}</div>` : ''}
  ${room}${live ? `<a class="cc-btn${room ? ' cc-w' : ''}" href="/cal/b/${S.key}.ics" download>${icon.date}Add to my calendar</a><p class="cc-small">Your phone then reminds you the day before.</p><div class="cc-pair"><a class="cc-btn cc-w" href="${E(google(b, page))}" target="_blank" rel="noopener noreferrer">Google</a><button class="cc-btn cc-w" data-a="copy" data-u="${E(page)}">${icon.link}<span>Copy link</span></button></div>` : ''}</div></div>
  ${fresh && b.link ? `<a class="cc-btn cc-w cc-nx" href="${E(b.link)}" target="_blank" rel="noopener noreferrer">What to do next</a>` : ''}
  ${
    off
      ? b.back && !inside
        ? `<a class="cc-btn cc-w" href="${E(b.back)}">Back to ${E(b.with || 'the page')}</a>`
        : ''
      : !live
        ? ''
        : b.fixed
          ? `<p class="cc-lead">It is too close to the visit to change it here. Please contact ${E(b.with || 'them')}.</p>`
          : `<p class="cc-lead">${inside ? `<a href="${E(page)}" target="_blank">Open this booking on its own page</a> and keep it.` : '<b>Keep this page.</b>'} It is the only way to change or cancel${b.late ? `, until ${b.late} ${b.late === 1 ? 'hour' : 'hours'} before` : ''}.</p><div class="cc-row">${b.on ? '<button data-a="move">Change the time</button>' : ''}<button data-a="cancel">Cancel ${b.others.length > 1 ? 'this date' : 'it'}</button>${ahead > 1 ? '<button data-a="cancelall">Cancel all dates</button>' : ''}</div>`
  }<p class="cc-err" role="alert"></p>`;
};
