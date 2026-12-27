/* Clients: nothing to fill in, they come from the bookings. */
import { E, icon } from '../shared/html.ts';
import type { Client, Desk } from './state.ts';

const face = (n: string): string => E((n.match(/[\p{L}\p{N}]/u) || ['?'])[0].toUpperCase());
export const rows = (K: Desk): string => {
  const q = K.S.find.trim().toLowerCase(),
    all = K.S.clients || [],
    l = all.filter((c) => !q || (c.name + ' ' + c.reply + ' ' + c.note).toLowerCase().includes(q)),
    small = (c: Client) =>
      [
        `${c.n} ${c.n === 1 ? 'visit' : 'visits'}`,
        c.next
          ? 'next ' + K.short(c.next)
          : 'last ' +
            K.z({
              ...{ day: 'numeric', month: 'short' },
              ...(K.ymd(c.last).slice(0, 4) === K.ymd(Date.now()).slice(0, 4) ? {} : { year: 'numeric' }),
            }).format(c.last),
      ].join(', ');
  if (!all.length)
    return '<div class="cd-free"><b>No clients yet</b><p>Everybody who books shows here, with their visits and your own notes.</p></div>';
  if (!l.length) return '<p class="cd-p">Nobody matches that.</p>';
  return `<div class="cd-rows">${l
    .slice(0, 200)
    .map(
      (c, i) =>
        `<button data-client="${E(c.person)}"><i class="f${i % 3}" aria-hidden="true">${face(c.name)}</i><span><b>${E(c.name)}</b><small>${small(c)}${c.missed ? `<em>${c.missed} missed</em>` : ''}</small></span>${icon.next}</button>`,
    )
    .join('')}</div>${l.length > 200 ? '<p class="cd-p">Search to see more.</p>' : ''}`;
};
export const clientsTab = (K: Desk): string =>
  K.S.clients
    ? `${K.S.clients.length > 6 ? `<label class="cd-find">${icon.find}<input data-find type="search" aria-label="Find somebody" placeholder="Find somebody" maxlength="60" autocomplete="off" value="${E(K.S.find)}"></label>` : ''}<div id="cd-people">${rows(K)}</div>`
    : '<p class="cd-p">Looking…</p>';
