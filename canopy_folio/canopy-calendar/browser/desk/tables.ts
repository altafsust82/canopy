/* Tables: what stands in the room, and who sits where today. */
import { E, icon } from '../shared/html.ts';
import { opts, type Desk } from './state.ts';

/** One day of one table as a thin bar, with a piece for every party. */
const bar = (K: Desk, id: string, count: number, from: number, to: number): string => {
  const l = K.S.D.next.filter((b) => b.tab === id && b.status !== 'off' && b.start < to && b.end > from),
    /* tables that are alike stand under each other, so two parties never cover one another */
    lanes: number[] = [];
  const parts = l
    .sort((a, b) => a.start - b.start)
    .map((b) => {
      let k = lanes.findIndex((end) => end <= b.start);
      if (k < 0) k = lanes.length;
      lanes[k] = b.end;
      const x = (t: number) => (Math.min(1, Math.max(0, (t - from) / (to - from))) * 100).toFixed(2);
      return `<button data-b="${b.id}" style="left:${x(b.start)}%;right:calc(100% - ${x(b.end)}%);top:calc(100% / ${count} * ${Math.min(k, count - 1)});height:calc(100% / ${count} - 2px)" aria-label="${E(b.name)}, ${b.n}, ${K.clock(b.start)}"><span>${E(b.name.split(' ')[0])}, ${b.n}</span></button>`;
    })
    .join('');
  return `<div class="cd-tday" style="--n:${count}">${parts}</div>`;
};
const today = (K: Desk): string => {
  const { R, D } = K.S,
    d = K.ymd(Date.now()),
    here = D.next.filter((b) => b.tab && b.status !== 'off' && K.ymd(b.start) === d);
  if (!here.length) return '';
  const lo = Math.min(...here.map((b) => b.start)),
    hi = Math.max(...here.map((b) => b.end)),
    from = lo - (lo % 36e5),
    to = hi % 36e5 ? hi - (hi % 36e5) + 36e5 : hi,
    now = Date.now(),
    guests = here.reduce((a, b) => a + b.n, 0);
  return `<h3>Today</h3><p class="cd-h">${here.length} ${here.length === 1 ? 'party' : 'parties'}, ${guests} ${guests === 1 ? 'guest' : 'guests'}. Tap one to open it.</p><div class="cd-tplan"><div class="cd-tkey" aria-hidden="true"><small>${K.clock(from)}</small><small>${K.clock(to)}</small></div>${R.tables
    .map(
      (t) =>
        `<div class="cd-trow"><span><b>${E(t.name)}</b><small>${t.seats} ${t.seats === 1 ? 'seat' : 'seats'}</small></span>${bar(K, t.id, t.count, from, to)}</div>`,
    )
    .join(
      '',
    )}${now > from && now < to ? `<u aria-hidden="true" style="--x:${((now - from) / (to - from)).toFixed(4)}"></u>` : ''}</div>`;
};

const step = (path: string, name: string, n: number, low: number, high: number): string =>
  `<div class="cd-step"><span>${name}</span><button data-step="${path},-1"${n <= low ? ' disabled' : ''} aria-label="${name}: one less">${icon.minus}</button><b>${n}</b><button data-step="${path},1"${n >= high ? ' disabled' : ''} aria-label="${name}: one more">${icon.plus}</button></div>`;

export const tables = (K: Desk): string => {
  const { R } = K.S,
    seats = R.tables.reduce((a, t) => a + t.seats * t.count, 0),
    all = R.tables.reduce((a, t) => a + t.count, 0),
    users = R.types.filter((t) => t.table).map((t) => t.name);
  return `<h2 tabindex="-1">Tables</h2><p class="cd-p">${
    all
      ? `${all} ${all === 1 ? 'table' : 'tables'}, ${seats} ${seats === 1 ? 'seat' : 'seats'}. A party gets the smallest table that fits, so the big ones stay free.`
      : 'People say how many they are, and see only times when a table for them is free.'
  }</p>${today(K)}${R.tables.length ? '<h3>Your room</h3>' : ''}${R.tables
    .map(
      (x, i) =>
        `<div class="cd-k cd-thing cd-table"><label><span>Name</span><input data-r="tables.${i}.name" maxlength="40" value="${E(x.name)}" placeholder="Window table"></label><button data-cut="tables.${i}" aria-label="Remove ${E(x.name || 'this table')}">${icon.x}</button><label class="cd-all"><span>Where does it stand? (optional)</span><input data-r="tables.${i}.area" maxlength="30" value="${E(x.area)}" placeholder="Inside, terrace, bar"></label>${step(`tables.${i}.seats`, 'Seats', x.seats, 1, 40)}${step(`tables.${i}.count`, 'How many like this', x.count, 1, 99)}</div>`,
    )
    .join(
      '',
    )}${R.tables.length < 40 ? `<button class="cd-add" data-new="tables">${icon.plus}${R.tables.length ? 'Add another table' : 'Add your first table'}</button>` : ''}
  ${
    R.tables.some((t) => t.name)
      ? `<h3>Booked by</h3><p class="cd-h">${users.length ? E(users.join(', ')) + '.' : 'No visit uses your tables yet.'} ${users.length ? '' : 'Open a visit under “What people can book” and switch on “Everybody gets a table”.'}</p>${users.length ? '' : `<button class="cd-btn w" data-a="dining">Make a visit called “Table”</button>`}`
      : ''
  }`;
};

/** The table field in the forms of the desk. */
export const tableField = (K: Desk, v: string, any: string): string =>
  K.S.R.tables.length
    ? `<label><span>Table</span><select name="tab">${opts([['', any], ...K.S.R.tables.map((t): [string, string] => [t.id, `${t.name}, ${t.seats} seats${t.area ? ', ' + t.area : ''}`])], v)}</select></label>`
    : '';
