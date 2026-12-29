/* What the owner sees after a practice booking: the client's page, the messages, and what is not part of it. */
import { E, Fault, ask, icon } from '../shared/html.ts';
import { S, find, price, root, say, top, type Ticket } from './state.ts';
import { drawTicket } from './ticket.ts';

type Letter = {
  title: string;
  hello: string;
  lead: string;
  rows: [string, string][];
  foot: string[];
  short: string;
};
export type Tried = {
  open: boolean;
  /** What the client would be asked to pay by card, and whether they must before it counts. */
  sum: number;
  must: boolean;
  /** How many percent that is. */
  part: number;
  by: '' | 'mail' | 'text';
  client: Letter;
  own: Letter | null;
};
const letter = (m: Letter, short: boolean): string =>
  short
    ? `<div class="cc-let"><p>${E(m.short)}</p></div>`
    : `<div class="cc-let"><b>${E(m.title)}</b>${m.hello ? `<p>${E(m.hello)}</p>` : ''}${m.lead ? `<p>${E(m.lead)}</p>` : ''}<dl>${m.rows
        .map(([k, v]) => `<div><dt>${E(k)}</dt><dd>${E(v).replace(/\n/g, '<br>')}</dd></div>`)
        .join('')}</dl>${m.foot.map((x) => `<small>${E(x)}</small>`).join('')}</div>`;
const part = (picture: string, title: string, words: string, more = ''): string =>
  `<section class="cc-then"><h2><i aria-hidden="true">${picture}</i>${title}</h2>${words ? `<p>${words}</p>` : ''}${more}</section>`;

/* the practice payment is on another page, so this one is remembered until they come back */
const KEEP = 'cc-tried';
export const tryPay = async (b: HTMLButtonElement, o: Ticket & { tried: Tried }): Promise<void> => {
  b.disabled = true;
  try {
    sessionStorage.setItem(KEEP, JSON.stringify(o));
    const { link } = await ask<{ link: string }>('POST', 'trypay', {
      ...{ sum: o.price, what: o.kind, back: location.pathname + '?try=1' },
    });
    location.assign(link);
  } catch (e) {
    b.disabled = false;
    say((e as Fault).message);
  }
};
/** Back from the practice payment. */
export const backFromPay = (how: string | null): boolean => {
  if (!how) return false;
  history.replaceState(null, '', location.pathname + '?try=1');
  try {
    const o = JSON.parse(sessionStorage.getItem(KEEP) || '') as Ticket & { tried: Tried };
    S.gift = o.money;
    drawTried(o, how === 'paid' ? 'paid' : 'stopped');
    return true;
  } catch {
    return false;
  }
};

export const drawTried = (o: Ticket & { tried: Tried }, paid: '' | 'paid' | 'stopped' = ''): void => {
  const x = o.tried;
  drawTicket(o, true);
  /* nothing was kept, so there is nothing to change, cancel or add to a calendar */
  S.was = null;
  S.draw = () => drawTried(o, paid);
  S.tried = o;
  const card = find('.cc-tick')!;
  while (card.nextSibling) card.nextSibling.remove();
  const facts = card.querySelector('dl')!;
  while (facts.nextSibling) facts.nextSibling.remove();
  find('h1')!.textContent = paid === 'paid' ? 'Practice paid' : 'It works';
  const lead =
    find('.cc-lead') || find('h1')!.insertAdjacentElement('afterend', document.createElement('p'))!;
  lead.className = 'cc-lead';
  lead.textContent = 'Your client gets a page with this. Nothing was saved, so the time is still free.';
  root.insertAdjacentHTML(
    'beforeend',
    `${x.open ? '' : part(icon.clock, 'Booking is still off', 'Only you can open this page. Switch booking on in Settings when you are ready.')}${
      x.sum && paid === 'paid'
        ? part(
            icon.ok,
            `${E(price(x.sum))} paid with a practice card`,
            `Your client now sees “You’re booked” with a receipt${x.part < 100 ? `, and pays the other ${E(price(Math.round((o.price - x.sum) * 100) / 100))} at the visit` : ''}. For you the visit is marked as paid. No money moved.`,
          )
        : x.sum
          ? part(
              icon.card,
              x.part < 100 ? 'Paying a deposit' : 'Paying',
              `Here your client pays ${E(price(x.sum))} by card in Invoice Optic${x.must ? ', before the time is theirs' : ', or everything at the visit'}.${paid === 'stopped' ? ' You stopped before paying. A client who stops can still pay from their booking page.' : ' Walk through that page too: a practice card is filled in, and nothing is charged.'}`,
              '<p class="cc-err" role="alert"></p><button class="cc-btn cc-w" data-a="trypay">Practise the payment</button>',
            )
          : o.price
            ? part(icon.card, 'Paying', `Your client pays ${E(price(o.price))} at the visit.`)
            : ''
    }${
      x.by
        ? part(
            icon.bell,
            x.by === 'mail' ? 'Your client gets this email' : 'Your client gets this text',
            '',
            letter(x.client, x.by === 'text'),
          )
        : part(
            icon.bell,
            'Your client gets no message',
            'To send one, open Settings, “Messages and reminders”, and switch it on.',
          )
    }${
      x.own
        ? part(icon.people, 'You get this email', '', letter(x.own, false))
        : part(
            icon.people,
            'You see it in your calendar',
            'To get an email as well, add your address in “Messages and reminders”.',
          )
    }<button class="cc-btn" data-a="retry">Practise once more</button>`,
  );
  top();
};
