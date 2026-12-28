/* What the owner sees after a practice booking: the client's page, the messages, and what is not part of it. */
import { E, icon } from '../shared/html.ts';
import { S, find, price, root, top, type Ticket } from './state.ts';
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

export const drawTried = (o: Ticket & { tried: Tried }): void => {
  const x = o.tried;
  drawTicket(o, true);
  /* nothing was kept, so there is nothing to change, cancel or add to a calendar */
  S.was = null;
  S.draw = () => drawTried(o);
  const card = find('.cc-tick')!;
  while (card.nextSibling) card.nextSibling.remove();
  const facts = card.querySelector('dl')!;
  while (facts.nextSibling) facts.nextSibling.remove();
  find('h1')!.textContent = 'It works';
  const lead =
    find('.cc-lead') || find('h1')!.insertAdjacentElement('afterend', document.createElement('p'))!;
  lead.className = 'cc-lead';
  lead.textContent = 'Your client gets a page with this. Nothing was saved, so the time is still free.';
  root.insertAdjacentHTML(
    'beforeend',
    `${x.open ? '' : part(icon.clock, 'Booking is still off', 'Only you can open this page. Switch booking on in Settings when you are ready.')}${
      x.sum
        ? part(
            icon.card,
            'Paying',
            `Here your client pays ${E(price(x.sum))} by card in Invoice Optic${x.must ? ', before the time is theirs' : ', or at the visit'}. Practice stops before that step. To test it, book as a client and pay yourself.`,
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
