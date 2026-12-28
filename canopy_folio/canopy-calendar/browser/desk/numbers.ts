/* How it is going. One colour, thin bars, and the numbers written beside them. */
import { DF, E, lang } from '../shared/html.ts';
import { dayName } from './hours.ts';
import type { Desk } from './state.ts';

const compare = (a: number, b: number, days: number): string => {
  const d = Math.round((a - b) * 10) / 10,
    past = days === 365 ? 'the year before' : `the ${days} days before`;
  return !b ? '' : d === 0 ? `Same as ${past}` : `${Math.abs(d)} ${d > 0 ? 'more' : 'fewer'} than ${past}`;
};
/* side by side: name, bar, number */
const lines = (l: [string, number][]): string => {
  const most = Math.max(1, ...l.map((x) => x[1]));
  return `<ul class="cd-hb">${l.map(([k, n]) => `<li><span>${E(k)}</span><i aria-hidden="true"><s style="width:${((n / most) * 100).toFixed(1)}%"></s></i><b>${n}</b></li>`).join('')}</ul>`;
};
/* standing up: the highest and the last carry their number, all of them say it when touched */
const columns = (l: { short: string; long: string; n: number }[], every: boolean): string => {
  const most = Math.max(1, ...l.map((x) => x.n)),
    top = l.findIndex((x) => x.n === most);
  return `<ol class="cd-vb${every ? '' : ' few'}">${l.map((x, i) => `<li tabindex="0" aria-label="${E(x.long)}: ${x.n}"><b${every || i === top || i === l.length - 1 ? '' : ' class="no"'}>${x.n}</b><s style="height:${((x.n / most) * 100).toFixed(1)}%"></s><small${every || i === 0 || i === l.length - 1 || i === top ? '' : ' class="no"'}>${E(x.short)}</small><q>${E(x.long)}: ${x.n}</q></li>`).join('')}</ol>`;
};

export const numbersTab = (K: Desk): string => {
  const { numbers: N, days } = K.S,
    choice = `<div class="cd-tabs cd-in" role="group" aria-label="How far back?">${[
      [30, '30 days'],
      [90, '3 months'],
      [365, 'A year'],
    ]
      .map(([d, t]) => `<button data-days="${d}" aria-pressed="${d === days}">${t}</button>`)
      .join('')}</div>`;
  if (!N) return choice + '<p class="cd-p">Counting…</p>';
  const { now: a, before: b } = N,
    done = a.visits + a.missed,
    small = (v: string, name: string, more: string) =>
      `<div><b>${v}</b><span>${name}</span>${more ? `<small>${more}</small>` : ''}</div>`,
    date = (d: string, o: Intl.DateTimeFormatOptions) =>
      DF(lang, { timeZone: 'UTC', ...o }).format(Date.parse(d));
  if (!done && !a.cancelled)
    return `${choice}<div class="cd-free"><b>Nothing to count yet</b><p>${N.ahead ? `${N.ahead} ${N.ahead === 1 ? 'visit is' : 'visits are'} still ahead. ` : ''}Numbers come once visits have been.</p></div>`;
  return `${choice}<div class="cd-top1"><b>${a.visits}</b><span>${a.visits === 1 ? 'visit' : 'visits'}</span><small>${compare(a.visits, b.visits, days)}</small></div>
  <div class="cd-tiles">${small(String(a.hours), a.hours === 1 ? 'hour worked' : 'hours worked', '')}${small(String(a.people), a.people === 1 ? 'client' : 'clients', a.fresh ? `${a.fresh} new` : '')}${a.money ? small(E(K.cash(a.money)), 'brought in', '') : ''}${small(String(N.ahead), 'still ahead', '')}${small(String(a.missed), 'did not come', a.missed ? Math.round((a.missed / done) * 100) + '% of visits' : '')}${small(String(a.cancelled), 'cancelled', '')}</div>
  <div class="cd-charts"><section class="cd-chart"><h2>${days > 100 ? 'Visits each month' : 'Visits each week'}</h2>${columns(
    N.line.map(([d, n]) => ({
      short: days > 100 ? date(d, { month: 'short' }) : date(d, { day: 'numeric', month: 'short' }),
      long:
        days > 100
          ? date(d, { month: 'long', year: 'numeric' })
          : 'Week of ' + date(d, { day: 'numeric', month: 'long' }),
      n,
    })),
    N.line.length < 7,
  )}</section>
  <section class="cd-chart"><h2>Busiest days</h2>${columns(
    [1, 2, 3, 4, 5, 6, 0].map((i) => ({ short: dayName(i, 'short'), long: dayName(i), n: N.week[i] || 0 })),
    true,
  )}</section>
  ${N.kinds.length > 1 ? `<section class="cd-chart"><h2>By visit</h2>${lines(N.kinds)}</section>` : ''}${N.staff.length > 1 ? `<section class="cd-chart"><h2>By person</h2>${lines(N.staff)}</section>` : ''}${N.from.length ? `<section class="cd-chart"><h2>Where they came from</h2>${lines(N.from)}</section>` : ''}</div>
  <button type="button" class="cd-btn w" data-a="sheet">Download all bookings as a spreadsheet</button>
  <p class="cd-h">Counted here from your bookings. Not sent anywhere.</p>`;
};
