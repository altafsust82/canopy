/* Step 4: the booking itself, at its own private address. Paying for it happens from here too. */
import { E, ask as fetchIt, icon } from '../shared/html.ts';
import { many, t, w } from '../shared/say.ts';
import { PLACE, S, clock, f, inside, price, root, type Ticket } from './state.ts';

const row = (name: string, value: string): string =>
  value ? `<div><dt>${name}</dt><dd>${value}</dd></div>` : '';
const where = (b: Ticket): string => {
  const link = /^https?:\/\/\S+$/i.test(b.where);
  return (
    (b.place in PLACE ? t(PLACE[b.place]) : '') +
    (b.where
      ? `<br>${link ? `<a href="${E(b.where)}" target="_blank" rel="noopener noreferrer">${t('Open the meeting')}</a>` : E(b.where)}`
      : b.room
        ? ', ' + t('in a private video room')
        : '')
  );
};
/** Google keeps no calendar files, so it gets a link of its own. */
const google = (b: Ticket, page: string): string => {
  const at = (x: number) => new Date(x).toISOString().replace(/[-:]|\.\d{3}/g, '');
  return (
    'https://calendar.google.com/calendar/render?' +
    new URLSearchParams({
      action: 'TEMPLATE',
      text: b.with ? t('{what} with {who}', { what: b.kind, who: b.with }) : b.kind,
      dates: at(b.start) + '/' + at(b.end),
      location: b.room || b.where,
      details: t('Change or cancel: {link}', { link: page }),
    })
  );
};
const cost = (b: Ticket): string => {
  if (b.card === 'paid')
    return `${E(price(b.total || b.price))}, ${t('paid by card')}${b.rest ? `<br>${E(price(b.rest))}, ${t('at the visit')}` : ''}${b.given ? `<br>${t('{sum} was given back', { sum: E(price(b.given)) })}` : ''}`;
  if (!b.price) return b.pass ? t('With your pass') : '';
  const sum = E(price(b.price));
  return (
    sum +
    (b.card === 'open' && b.due
      ? ''
      : b.pass
        ? ', ' + t('the rest with your pass')
        : ', ' + t('at the visit'))
  );
};
/** The way to pay by card. The page of the invoice opens beside this one, and this one notices. */
const payBox = (b: Ticket): string => {
  if (b.card !== 'open' || b.status !== 'ok' || !b.pay) return '';
  const more = b.total > (b.dep || b.price) && b.others.length < 2 ? ' ' + t('Tax is included.') : '';
  return `<div class="cc-paybox"><p>${b.due ? `<b>${t('Kept for you until {time}', { time: clock(b.due) })}</b><br>${t('Pay to make it yours.')}` : b.dep ? t('A deposit by card makes it certain. The rest is for the visit.') : t('Pay by card now, or at the visit.')}${more}</p><a class="cc-btn" href="${E(b.pay)}" target="_blank" rel="noopener">${icon.card}${t(b.dep ? w('Pay the deposit, {sum}') : w('Pay {sum}'), { sum: E(price(b.total || b.price)) })}</a><p class="cc-small" role="status"><i class="cc-spin" aria-hidden="true"></i>${t('This page shows it when you have paid.')}</p></div>`;
};

let timer: ReturnType<typeof setTimeout> | undefined;
/** While something is still open, look again now and then. */
const watch = (b: Ticket) => {
  clearTimeout(timer);
  const paying = b.card === 'open' && b.status === 'ok';
  if (b.past || (!paying && b.status !== 'ask')) return;
  const again = () => {
    timer = setTimeout(look, paying ? 5000 : 30000);
  };
  const look = async () => {
    if (S.was !== b || S.type || !root.classList.contains('cc-end')) return;
    if (document.hidden) return again();
    try {
      const o = await fetchIt<Ticket>('GET', `booking?t=${S.key}&id=${b.id}`);
      if (S.was !== b || S.type) return;
      if (o.status !== b.status || o.card !== b.card || o.due !== b.due) return drawTicket(o, paying);
    } catch {
      /* the next look may work */
    }
    again();
  };
  again();
};

export const drawTicket = (b: Ticket, fresh = false): void => {
  root.className = 'cc-end';
  S.was = b;
  S.type = null;
  S.draw = () => drawTicket(b, fresh);
  const off = b.status === 'off',
    ask = b.status === 'ask',
    hold = !off && !ask && !!b.due,
    late = off && b.card !== 'paid' && !!b.due && b.due <= Date.now(),
    lost = off && b.card === 'paid' && !!b.due,
    live = !off && !b.past && !hold,
    page = location.origin + '/cal/b/' + S.key,
    ahead = b.others.filter((x) => x.status !== 'off' && x.start > Date.now()).length,
    who = E(b.with),
    title = late
      ? t('The time ran out')
      : lost
        ? t('Someone else got this time')
        : off
          ? t('This booking is cancelled')
          : ask
            ? t('You asked for this time')
            : b.past
              ? t('This visit has been')
              : hold
                ? t('One step left')
                : fresh
                  ? t('You’re booked')
                  : t('Your booking'),
    lead = late
      ? t('It was not paid in time, so other people can book it again. You were not charged.')
      : lost
        ? t('Your payment came after the time was given away. {who} can see this and will pay you back.', {
            who,
          })
        : ask
          ? t('{who} still has to say yes. This page shows the answer.', { who })
          : fresh && !hold && b.thanks
            ? E(b.thanks)
            : '',
    room =
      b.room && !off && !ask && !hold && Date.now() < b.end + 36e5
        ? `<a class="cc-btn" href="${E(b.room)}"${inside ? ' target="_blank"' : ''}>${icon.film}${t('Open the video room')}</a>`
        : '',
    again =
      (late || lost) && b.book && !inside
        ? `<a class="cc-btn" href="${E(b.book)}">${t('Choose another time')}</a>`
        : '';
  root.innerHTML = `<h1 tabindex="-1">${title}</h1>${lead ? `<p class="cc-lead">${lead}</p>` : ''}
  <div class="cc-tick${off ? ' cc-off' : ''}"><div class="cc-t1"><i>${off ? icon.x : ask || hold ? icon.clock : icon.ok}</i><p class="cc-big">${f({ weekday: 'short' }).format(b.start)} ${f({ day: 'numeric' }).format(b.start)}<br>${clock(b.start)}</p><p class="cc-hour">${t('{day}, until {time}', { day: f({ month: 'long', year: 'numeric' }).format(b.start), time: clock(b.end) })}</p></div>
  <div class="cc-t2"><dl>${row(t('What'), E([b.kind, ...b.extras].join(', ')))}${row(t('With'), E([b.staff, b.with].filter(Boolean).join(', ')))}${row(t('Where'), where(b))}${b.n > 1 ? row(t('For'), t('{n} people', { n: b.n })) : ''}${b.table ? row(t('Table'), E(b.table)) : ''}${row(t('Price'), cost(b))}${b.gift ? row(t('Gift card'), E(price(b.gift))) : ''}${row(t('Code'), E(b.code))}</dl>
  ${b.others.length > 1 ? `<div class="cc-all" role="group" aria-label="${t('All dates')}">${b.others.map((x) => `<button data-one="${x.id}" aria-pressed="${x.id === b.id}"${x.status === 'off' ? ' class="no"' : ''}>${f({ day: 'numeric', month: 'short' }).format(x.start)}${x.status === 'off' ? `<small>${t('cancelled')}</small>` : ''}</button>`).join('')}</div>` : ''}
  ${b.receipt ? `<a class="cc-btn cc-w cc-rcpt" href="${E(b.receipt)}" target="_blank" rel="noopener">${icon.card}${t('Open the receipt')}</a>` : ''}
  ${payBox(b)}${room}${live ? `<a class="cc-btn${room || b.card === 'open' ? ' cc-w' : ''}" href="/cal/b/${S.key}.ics" download>${icon.date}${t('Add to my calendar')}</a><p class="cc-small">${t('Your phone then reminds you the day before.')}</p><div class="cc-pair"><a class="cc-btn cc-w" href="${E(google(b, page))}" target="_blank" rel="noopener noreferrer">Google</a><button class="cc-btn cc-w" data-a="copy" data-u="${E(page)}">${icon.link}<span>${t('Copy link')}</span></button></div>` : ''}</div></div>
  ${again}${fresh && !hold && b.link ? `<a class="cc-btn cc-w cc-nx" href="${E(b.link)}" target="_blank" rel="noopener noreferrer">${t('What to do next')}</a>` : ''}
  ${
    off
      ? b.back && !inside
        ? `<a class="cc-btn cc-w" href="${E(b.back)}">${t('Back to {who}', { who })}</a>`
        : ''
      : b.past
        ? ''
        : hold
          ? `<div class="cc-row"><button data-a="cancel">${t('Let this time go')}</button></div>`
          : b.fixed
            ? `<p class="cc-lead">${t('It is too close to the visit to change it here. Please contact {who}.', { who })}</p>`
            : `<p class="cc-lead">${inside ? `<a href="${E(page)}" target="_blank">${t('Open this booking on its own page and keep it.')}</a>` : `<b>${t('Keep this page.')}</b>`} ${b.late ? many(b.late, 'It is the only way to change or cancel, until {n} hour before.', 'It is the only way to change or cancel, until {n} hours before.') : t('It is the only way to change or cancel.')}</p><div class="cc-row">${b.on ? `<button data-a="move">${t('Change the time')}</button>` : ''}<button data-a="cancel">${b.others.length > 1 ? t('Cancel this date') : t('Cancel it')}</button>${ahead > 1 ? `<button data-a="cancelall">${t('Cancel all dates')}</button>` : ''}</div>`
  }<p class="cc-err" role="alert"></p>`;
  watch(b);
};
