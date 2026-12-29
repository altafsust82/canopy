/* The bookings: what needs an answer, what is next, the week, one day hour by hour. */
import { E, addDays, icon } from '../shared/html.ts';
import { hm, len, mm, reach, tell, told, type Desk, type Visit } from './state.ts';

const PETAL =
  'M-7 -52C-33.6 -106 -56 -150 -56 -206A56 56 0 0 1 56 -206C56 -150 33.6 -106 7 -52A8 8 0 0 1 -7 -52Z';
const FLOWER = `<svg class="cd-fl" viewBox="0 0 400 300" aria-hidden="true"><defs><linearGradient id="f1" x2="0" y2="1"><stop stop-color="#ff8fb0"/><stop offset="1" stop-color="#e0246a"/></linearGradient><linearGradient id="f2" x2="0" y2="1"><stop stop-color="#d9558c"/><stop offset="1" stop-color="#7a0e3c"/></linearGradient><linearGradient id="f3" x2="0" y2="1"><stop stop-color="#ffd3a0"/><stop offset="1" stop-color="#ff9d52"/></linearGradient></defs><g transform="translate(200 288)"><path transform="rotate(-41)" d="${PETAL}" fill="url(#f2)"/><path transform="rotate(41)" d="${PETAL}" fill="url(#f3)"/><path d="${PETAL}" fill="url(#f1)"/></g></svg>`;

const noon = (K: Desk, d: string) => K.moment(d, '12:00');
const openOn = (K: Desk, d: string): [number, number][] => {
  const { R } = K.S;
  if (R.off.some((o) => d >= o.from && d <= o.to)) return [];
  const l =
    R.special.find((s) => s.date === d)?.spans || R.hours[new Date(d + 'T00:00:00Z').getUTCDay()] || [];
  return l.map((r) => [mm(r[0]), mm(r[1])]);
};
const hue = (K: Desk, b: Visit): number =>
  b.kind
    ? Math.max(
        0,
        K.S.R.types.findIndex((t) => t.id === b.type || t.name === b.kind),
      ) % 4
    : 9;
export const staffName = (K: Desk, id: string): string => K.S.R.staff.find((p) => p.id === id)?.name || '';
const people = (b: Visit): string => (b.n > 1 ? `, ${b.n} people` : '');

/** One block in the day. A class is one block with everybody in it. */
type Block = { l: Visit[]; a: number; e: number; col: number; cols: number };
const blocks = (K: Desk, l: Visit[], at: (t: number, end?: boolean) => number): Block[] => {
  const by = new Map<string, Block>();
  for (const b of l) {
    const seats = K.S.R.types.find((t) => t.id === b.type)?.seats || 1,
      k = seats > 1 && b.kind && !b.tab ? [b.type, b.start, b.staff].join() : b.id,
      had = by.get(k);
    if (had) had.l.push(b);
    else by.set(k, { l: [b], a: at(b.start), e: at(b.end, true), col: 0, cols: 1 });
  }
  const out = [...by.values()].sort((x, y) => x.a - y.a || y.e - x.e);
  /* what happens at the same time stands side by side */
  let group: Block[] = [],
    end = -1;
  const close = () => {
    const cols = Math.max(0, ...group.map((g) => g.col)) + 1;
    for (const g of group) g.cols = cols;
    group = [];
  };
  for (const b of out) {
    if (b.a >= end) close();
    const used = new Set(group.filter((g) => g.e > b.a).map((g) => g.col));
    while (used.has(b.col)) b.col++;
    group.push(b);
    end = Math.max(group.length > 1 ? end : 0, b.e);
  }
  close();
  return out;
};

/** One day, hour by hour. Short visits get a taller scale so names always fit. */
const timeline = (K: Desk, d: string, l: Visit[]): string => {
  const { S, ymd, z, clock } = K,
    o = openOn(K, d),
    at = (t: number, end = false): number => {
      const x = ymd(t);
      if (x !== d) return x < d ? 0 : 1440;
      return Math.round((t + K.offset(t)) / 6e4) % 1440 || (end ? 1440 : 0);
    },
    it = blocks(K, l, at),
    any = o.length + it.length > 0;
  if (!any)
    return `<div class="cd-free"><b>${z({ weekday: 'long', day: 'numeric', month: 'long' }).format(noon(K, d))}</b><p>Closed. Nobody can book this day.</p></div>`;
  const lo = Math.floor(Math.min(...o.map((r) => r[0]), ...it.map((x) => x.a)) / 60),
    hi = Math.ceil(Math.max(...o.map((r) => r[1]), ...it.map((x) => x.e)) / 60),
    least = Math.min(60, ...it.map((x) => x.e - x.a)),
    P = Math.min(150, Math.max(62, 3000 / least)),
    y = (m: number) => (((m - lo * 60) / 60) * P).toFixed(1),
    n = Date.now(),
    now = ymd(n) === d ? at(n) : -1;
  const away = S.D.away
    .filter((x) => ymd(x[0]) <= d && ymd(x[1] - 1) >= d)
    .map(([p, q]) => {
      const a = Math.max(lo * 60, at(p)),
        e = Math.min(hi * 60, at(q, true)),
        h = ((e - a) / 60) * P;
      return e > a
        ? `<em class="cd-gone" style="top:${y(a)}px;height:${(h - 4).toFixed(1)}px">${h > 30 ? 'Busy in your other calendar' : ''}</em>`
        : '';
    })
    .join('');
  const one = ({ l: v, a, e, col, cols }: Block): string => {
    const b = v[0]!,
      h = ((e - a) / 60) * P,
      seats = S.R.types.find((t) => t.id === b.type)?.seats || 1,
      group = seats > 1 && !!b.kind && !b.tab,
      who = b.tab ? `${b.n} at ${b.table}` : staffName(K, b.staff),
      fresh = b.kind && v.some((x) => !x.seen),
      cls = [
        'k' + hue(K, b),
        v.some((x) => x.status === 'ask') ? 'ask' : '',
        b.end < n ? 'was' : '',
        h > 90 ? 'tall' : '',
        cols > 1 ? 'slim' : '',
      ];
    return `<button data-${group ? 'g' : 'b'}="${b.id}" class="${cls.filter(Boolean).join(' ')}" style="top:${y(a)}px;height:${(h - 4).toFixed(1)}px;--c:${col};--n:${cols}"><b>${E(group ? b.kind : b.name)}${fresh ? '<mark>New</mark>' : ''}</b><small>${clock(b.start)}${group ? `, ${v.reduce((s, x) => s + x.n, 0)} of ${seats}` : b.kind ? ', ' + E(b.kind) : ' to ' + clock(b.end)}${who ? ', ' + E(who) : ''}</small></button>`;
  };
  return `<h2 class="cd-dh">${E(K.title(noon(K, d)))}</h2><div class="cd-line" style="height:${(hi - lo) * P + 12}px">${Array.from({ length: hi - lo + 1 }, (_, i) => `<i style="top:${i * P}px"><small>${hm(((lo + i) * 60) % 1440).replace(':00', '')}</small></i>`).join('')}${o.map((r) => `<s style="top:${y(r[0])}px;height:${(((r[1] - r[0]) / 60) * P).toFixed(1)}px"></s>`).join('')}${away}${it.map(one).join('')}${now >= lo * 60 && now <= hi * 60 ? `<u style="top:${y(now)}px"><em>Now</em></u>` : ''}</div>`;
};

/** The words of a reminder, ready to send. */
export const reminder = (K: Desk, b: Visit): string =>
  `Hi ${b.name.split(' ')[0]}, a reminder of your ${b.kind} on ${K.z({ weekday: 'long', day: 'numeric', month: 'long' }).format(b.start)} at ${K.clock(b.start)}. See you then!`;

const extra = (K: Desk): string => {
  const { D } = K.S,
    t = Date.now(),
    soon = D.next.filter(
      (b) =>
        b.kind &&
        b.status === 'ok' &&
        b.reply &&
        !b.told &&
        !b.due &&
        !(told(K, b.reply) && (D.reach.first || D.reach.second)) &&
        b.start > t &&
        b.start < t + 36 * 36e5,
    ),
    row = (head: string, small: string, more: string) =>
      `<div class="cd-w"><b>${head}</b><small>${small}</small><div class="cd-ac">${more}</div></div>`;
  const wait = D.wait.length
    ? `<details${D.wait.some((w) => w.free) ? ' open' : ''}><summary>Waiting list, ${D.wait.length}</summary>${D.wait
        .map((w) =>
          row(
            E(w.name) + (w.n > 1 ? `, ${w.n} people` : ''),
            `${E(w.kind)}${w.staff ? ' with ' + E(staffName(K, w.staff)) : ''}, ${K.dateText(w.a)} to ${K.dateText(w.b)}${w.note ? '. ' + E(w.note) : ''}${w.free ? `<mark class="go">Free: ${K.short(w.free)}, ${K.clock(w.free)}</mark>` : ''}`,
            `${w.free ? `<button class="yes" data-fromwait="${w.id}">Book them in</button>` : ''}${reach(w.reply)}<button data-unwait="${w.id}">Remove</button>`,
          ),
        )
        .join('')}</details>`
    : '';
  const remind = soon.length
    ? `<details><summary>Remind people, ${soon.length}</summary><p class="cd-p">Opens a message on your own phone with the words ready.</p>${soon
        .map((b) =>
          row(
            E(b.name),
            `${E(b.kind)}, ${E(K.title(b.start))}, ${K.clock(b.start)}`,
            tell(b.reply, reminder(K, b), b.id),
          ),
        )
        .join('')}</details>`
    : '';
  return wait + remind;
};

export const bookings = (K: Desk): string => {
  const { S, ymd, z, clock, title } = K,
    { D, R } = S,
    t = Date.now(),
    today = ymd(t);
  /* opens on today, or on the next day with somebody when today is closed and empty */
  if (!S.day) {
    const first = D.next.find((b) => b.kind && b.status !== 'off' && b.end > t),
      soon = first ? ymd(first.start) : today;
    S.day =
      openOn(K, today).length || D.next.some((b) => ymd(b.start) === today) || soon > addDays(today, 6)
        ? today
        : soon;
  }
  if (S.only && !R.staff.some((p) => p.id === S.only)) S.only = '';
  const shown = D.next.filter((b) => !S.only || !b.staff || b.staff === S.only),
    live = shown.filter((b) => b.end > t && b.kind),
    nx = live.find((b) => b.status === 'ok' && !b.due),
    asked = new Set<string>(),
    asks = D.next.filter((b) => {
      if (b.status !== 'ask' || b.end < t || (b.series && asked.has(b.series))) return false;
      if (b.series) asked.add(b.series);
      return true;
    }),
    base = addDays(today, S.week * 7),
    days = [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(base, i)),
    of = (d: string) => shown.filter((b) => ymd(b.start) <= d && ymd(b.end - 1) >= d),
    load = (d: string) => {
      const o =
          openOn(K, d).reduce((a, r) => a + r[1] - r[0], 0) * (S.only ? 1 : Math.max(1, R.staff.length)),
        seen = new Set<string>(),
        u = of(d).reduce((a, b) => {
          const k = b.type + b.start + b.staff;
          if (!b.kind || seen.has(k)) return a;
          seen.add(k);
          return a + (b.end - b.start) / 6e4;
        }, 0);
      return o ? Math.min(1, u / o) : u ? 1 : 0;
    },
    later = live.filter((b) => ymd(b.start) > S.day).slice(0, 30),
    when = (b: Visit) =>
      ymd(b.start) === today
        ? ''
        : ymd(b.start) === addDays(today, 1)
          ? 'tomorrow '
          : K.short(b.start) + ', ';

  const ask = asks
    .map((b) => {
      const n = b.series ? D.next.filter((x) => x.series === b.series && x.status === 'ask').length : 1;
      return `<article class="cd-ask"><div><b>${E(b.name)} is asking for${n > 1 ? ` ${n} visits, from` : ''}</b><p>${E(title(b.start))}, ${clock(b.start)}</p><small>${E(b.kind)}${people(b)}${b.staff ? ' with ' + E(staffName(K, b.staff)) : ''}${b.note ? ': ' + E(b.note) : ''}</small></div><div class="cd-ac"><button class="yes" data-yes="${b.id}">Say yes</button><button data-no="${b.id}">Say no</button><button data-b="${b.id}">Details</button></div></article>`;
    })
    .join('');
  const hero = nx
    ? `<article class="cd-hero"><p>${nx.start <= t ? 'Now' : 'Next, ' + when(nx) + clock(nx.start)}</p><h2>${E(nx.name)}</h2><p>${E(nx.kind)}, ${len((nx.end - nx.start) / 6e4)}${people(nx)}${nx.staff ? ', ' + E(staffName(K, nx.staff)) : ''}</p><div class="cd-ac">${nx.room ? `<a href="${E(nx.room)}" target="_blank">Video room</a>` : reach(nx.reply)}<button data-b="${nx.id}">Details</button></div></article>`
    : live.length || shown.some((b) => !b.kind && b.end > t)
      ? ''
      : `<div class="cd-none">${FLOWER}<b>No bookings yet</b><p>Share your booking page. New bookings show here.</p><button class="cd-btn" data-a="share">Share my booking page</button></div>`;
  const who = R.staff.length
    ? `<div class="cd-chips" role="group" aria-label="Whose bookings?">${[{ id: '', name: 'Everybody' }, ...R.staff].map((p) => `<button data-only="${p.id}" aria-pressed="${p.id === S.only}">${E(p.name)}</button>`).join('')}</div>`
    : '';
  const strip = days
    .map((d) => {
      const f = load(d),
        n = of(d).filter((b) => b.kind).length;
      return `<button data-dd="${d}" aria-pressed="${d === S.day}" class="${openOn(K, d).length ? '' : 'shut'}" aria-label="${z({ weekday: 'long', day: 'numeric', month: 'long' }).format(noon(K, d))}, ${n} booked"><small>${z({ weekday: 'short' }).format(noon(K, d))}</small><b>${+d.slice(8)}</b><i aria-hidden="true">${[0, 1, 2].map((k) => `<s style="--f:${Math.round(Math.max(0, Math.min(1, f * 3 - k)) * 100)}%"></s>`).join('')}</i></button>`;
    })
    .join('');
  const day = (d: string) => z({ day: 'numeric', month: 'short' }).format(noon(K, d));
  /* what comes later stands under its own day */
  const byDay = new Map<string, Visit[]>();
  for (const x of later) byDay.set(ymd(x.start), [...(byDay.get(ymd(x.start)) || []), x]);
  const up = (x: Visit) =>
    `<button data-b="${x.id}"><em class="k${hue(K, x)}">${clock(x.start)}</em><span><b>${E(x.name)}${x.seen ? '' : '<mark>New</mark>'}</b><small>${E(x.kind)}${people(x)}${x.staff ? ', ' + E(staffName(K, x.staff)) : ''}${x.card === 'paid' ? ', paid' : x.due ? ', waiting for payment' : ''}</small></span>${icon.next}</button>`;
  return `<div class="cd-lay"><section>${ask}${hero}<div class="cd-do"><button data-a="add">${icon.plus}Add a booking</button><button data-a="block">${icon.clock}Block time</button></div>${extra(K)}</section>
  <section class="cd-main2"><div class="cd-wh"><h2>${S.week === 0 ? 'This week' : day(days[0]!) + ' to ' + day(days[6]!)}</h2><span>${S.week > 0 ? `<button data-wk="-1" aria-label="Week before">${icon.prev}</button>` : ''}<button data-wk="1" aria-label="Next week">${icon.next}</button></span></div>${who}
  <div class="cd-week" role="group" aria-label="Days">${strip}</div>${timeline(K, S.day, of(S.day))}</section>
  <section>${later.length ? `<h2>Coming up</h2>${[...byDay].map(([d, l]) => `<h3>${E(title(noon(K, d)))}</h3><div class="cd-up">${l.map(up).join('')}</div>`).join('')}` : ''}
  ${D.past.length ? `<details><summary>Earlier and cancelled</summary>${D.past.map((b) => pastRow(K, b)).join('')}</details>` : ''}</section></div>`;
};
export const pastRow = (K: Desk, b: Visit): string =>
  `<button class="cd-old" data-b="${b.id}"><b>${E(b.name)}</b>${K.z({ day: 'numeric', month: 'short' }).format(b.start)}, ${K.clock(b.start)}, ${E(b.kind)}${b.status === 'off' ? (b.card === 'paid' && b.due ? ', paid, but the time was gone' : b.due ? ', not paid in time' : ', cancelled') : (b.mark === 'missed' ? ', did not come' : '') + (b.paid ? ', brought in ' + K.cash(b.paid) : '')}</button>`;
