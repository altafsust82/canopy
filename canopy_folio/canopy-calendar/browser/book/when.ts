/* Step 2: when. One month at a time; the first free day is chosen for you. */
import { DF, E, addDays, ask, icon, lang } from '../shared/html.ts';
import { many, t as word } from '../shared/say.ts';
import { giveLink } from './gift.ts';
import {
  S,
  clock,
  day,
  dayOf,
  find,
  lasts,
  long,
  mins,
  moving,
  picked,
  price,
  root,
  zone,
  zoneNote,
  type Month,
} from './state.ts';

/* the first day of the week where the visitor lives */
const weekStart = (): number => {
  try {
    const l = new Intl.Locale(lang) as Intl.Locale & {
      getWeekInfo?(): { firstDay: number };
      weekInfo?: { firstDay: number };
    };
    return ((l.getWeekInfo?.() || l.weekInfo)?.firstDay || 1) % 7;
  } catch {
    return 1;
  }
};

export const load = async (m: string): Promise<Month> => {
  const t = S.type!,
    k = [t.id, m, S.staff, S.n, S.extras.join(), S.one, S.area].join('|'),
    had = S.months.get(k);
  if (had) return had;
  const o = await ask<{ times: number[]; first: number | null; left?: Record<string, number> }>(
      'GET',
      'times?' +
        new URLSearchParams({
          who: S.who,
          type: t.id,
          from: addDays(m + '-01', -1),
          days: '33',
          ...(S.staff ? { staff: S.staff } : {}),
          ...(S.n > 1 ? { n: String(S.n) } : {}),
          ...(S.extras.length ? { extras: S.extras.join(',') } : {}),
          ...(S.area ? { area: S.area } : {}),
          ...(S.hold.key ? { hold: S.hold.key } : {}),
          ...(S.key ? { t: S.key, id: S.one } : {}),
        }),
    ),
    x: Month = { days: {}, first: o.first, left: o.left || {} };
  for (const s of o.times) {
    const d = dayOf(s);
    if (d.startsWith(m)) (x.days[d] ??= []).push(s);
  }
  S.months.set(k, x);
  return x;
};

/* a first name is enough, unless two people share it */
const short = (name: string, all: { name: string }[]): string => {
  const first = (n: string) => n.split(' ')[0]!;
  return all.filter((p) => first(p.name) === first(name)).length > 1 ? name : first(name);
};

/** Who with, how many, and anything extra. Only what this visit really has. */
const choices = (): string => {
  const t = S.type!;
  if (moving()) return '';
  const who =
      t.staff.length > 1
        ? `<div class="cc-chips cc-faces" role="group" aria-label="${word('Who with?')}">${[
            { id: '', name: word('Anyone') },
            ...t.staff,
          ]
            .map(
              (p) =>
                `<button data-staff="${p.id}" aria-pressed="${p.id === S.staff}"><i aria-hidden="true">${p.id ? E(p.name.slice(0, 1)) : icon.people}</i><span>${E(short(p.name, t.staff))}</span></button>`,
            )
            .join('')}</div>`
        : '',
    n =
      t.seats > 1
        ? `<div class="cc-count"><span id="cc-n">${word('How many people?')}</span><button data-n="-1" aria-label="${word('One fewer')}"${S.n > 1 ? '' : ' disabled'}>${icon.minus}</button><b aria-live="polite" aria-labelledby="cc-n">${S.n}</b><button data-n="1" aria-label="${word('One more')}"${S.n < Math.min(20, t.seats) ? '' : ' disabled'}>${icon.plus}</button></div>`
        : '',
    seat =
      (t.areas?.length || 0) > 1
        ? `<div class="cc-chips" role="group" aria-label="${word('Where would you like to sit?')}">${[
            '',
            ...t.areas!,
          ]
            .map(
              (a) =>
                `<button data-area="${E(a)}" aria-pressed="${a === S.area}"><span>${a ? E(a) : word('Anywhere')}</span></button>`,
            )
            .join('')}</div>`
        : '',
    more = t.extras.length
      ? `<div class="cc-add" role="group" aria-label="${word('Add something')}">${t.extras
          .map((x) => {
            const on = S.extras.includes(x.id),
              what = [
                x.mins && t.seats === 1 ? '+' + x.mins + ' min' : '',
                x.price ? '+' + price(x.price) : '',
              ].filter(Boolean);
            return `<button data-extra="${x.id}" aria-pressed="${on}">${on ? icon.ok : icon.plus}<span>${E(x.name)}${what.length ? `<small>${E(what.join(', '))}</small>` : ''}</span></button>`;
          })
          .join('')}</div>`
      : '';
  return who || n || seat || more ? `<div class="cc-opts">${who}${n}${seat}${more}</div>` : '';
};

export const drawWhen = async (jump = false, focus = ''): Promise<void> => {
  root.className = '';
  S.draw = () => drawWhen();
  const first = weekStart(),
    m = S.month,
    t = S.type!;
  if (!find('.cc-cal')) root.innerHTML = `<p class="cc-wait">${word('Looking for free times…')}</p>`;
  else root.classList.add('cc-busy');
  let x: Month;
  try {
    x = await load(m);
  } catch (e) {
    root.className = '';
    root.innerHTML = `<h1 tabindex="-1">${word('Something went wrong')}</h1><p>${E((e as Error).message)}</p><button class="cc-btn" data-a="again">${word('Try again')}</button>`;
    return;
  }
  if (m !== S.month || t !== S.type) return; // somebody tapped on while this was loading
  root.className = '';
  const days = Object.keys(x.days).sort();
  if (!days.length && jump && x.first) {
    S.month = dayOf(x.first).slice(0, 7);
    return drawWhen(false, focus);
  }
  if (!x.days[S.day]) S.day = days[0] || '';

  const [y = 0, n = 1] = m.split('-').map(Number),
    lead = (new Date(Date.UTC(y, n - 1, 1)).getUTCDay() - first + 7) % 7,
    size = new Date(Date.UTC(y, n, 0)).getUTCDate(),
    today = dayOf(Date.now()),
    list = x.days[S.day] || [],
    most = Math.max(1, ...days.map((d) => x.days[d]!.length)),
    all = Array.from({ length: size }, (_, i) => m + '-' + String(i + 1).padStart(2, '0'));
  const dots = (d: string) =>
      x.days[d]
        ? '<u aria-hidden="true">' +
          '<s></s>'.repeat(Math.max(1, Math.ceil((x.days[d].length / most) * 3))) +
          '</u>'
        : '',
    label = (d: string) =>
      `${day(d, { weekday: 'long', day: 'numeric', month: 'long' })}${x.days[d] ? word(', {n} free', { n: x.days[d].length }) : word(', nothing free')}`,
    state = (d: string) =>
      `data-day="${d}"${x.days[d] ? '' : ' disabled'} aria-pressed="${d === S.day}" aria-label="${label(d)}"`,
    hour = (z: number) => +DF('en-US', { timeZone: zone(), hour: '2-digit', hourCycle: 'h23' }).format(z),
    part = (name: string, a: number, b: number) => {
      const h = list.filter((z) => hour(z) >= a && hour(z) < b);
      return h.length
        ? `<h3>${name}</h3><div class="cc-times">${h
            .map((z) => {
              const left = x.left[z];
              return `<button data-time="${z}" aria-pressed="${z === S.time}">${clock(z)}${left === undefined ? '' : `<small>${many(left, '{n} place left', '{n} places left')}</small>`}</button>`;
            })
            .join('')}</div>`
        : '';
    };
  const nothing = x.first
      ? `<h2>${word('Nothing free this month')}</h2><button class="cc-btn cc-w" data-a="first">${word('Next free: {day}', { day: long(x.first) })}</button>`
      : `<h2>${word('Nothing is free right now')}</h2>${S.info!.wait && !moving() ? '' : `<p>${word('Please try again another day, or send a message instead.')}</p>`}`,
    queue =
      S.info!.wait && !moving()
        ? `<p class="cc-note">${word('Nothing that suits you?')} <button class="cc-text" data-a="queue">${word('Join the waiting list')}</button></p>`
        : '',
    total = t.price + picked().reduce((a, x) => a + x.price, 0),
    cost =
      !moving() && total
        ? ', ' +
          (t.pick ? word('from {sum}', { sum: price(total) }) : price(total)) +
          (t.seats > 1 ? ' ' + word('each') : '')
        : '';

  root.innerHTML = `<h1 tabindex="-1">${moving() ? word('Choose a new time') : word('When suits you?')}</h1>
  ${t.name ? `<p class="cc-sub">${E(t.name)}, ${lasts(mins())}${cost}${!moving() && S.info!.types.length > 1 ? ' <button data-a="types">' + word('Change') + '</button>' : ''}</p>` : ''}
  ${choices()}
  <div class="cc-two${S.wide ? ' cc-open' : ''}"><section class="cc-cal"><div class="cc-month"><button data-a="prev" aria-label="${word('Month before')}"${m <= today.slice(0, 7) ? ' disabled' : ''}>${icon.prev}</button><h2 aria-live="polite">${day(m + '-01', { month: 'long', year: 'numeric' })}</h2><button data-a="next" aria-label="${word('Next month')}">${icon.next}</button></div>
  ${
    days.length
      ? `<div class="cc-strip" role="group" aria-label="${word('Days')}">${all
          .filter((d) => d >= today)
          .map(
            (d) =>
              `<button ${state(d)}><small>${day(d, { weekday: 'short' })}</small><b>${+d.slice(8)}</b>${dots(d)}</button>`,
          )
          .join('')}</div>`
      : ''
  }
  <div class="cc-grid" role="group" aria-label="${word('Days of the month')}">${[0, 1, 2, 3, 4, 5, 6].map((i) => `<i aria-hidden="true">${day('2023-01-0' + (1 + ((i + first) % 7)), { weekday: 'short' }).slice(0, 2)}</i>`).join('')}${'<span></span>'.repeat(lead)}${all.map((d) => `<button ${state(d)}>${+d.slice(8)}${dots(d)}</button>`).join('')}</div>${days.length ? `<button class="cc-more" data-a="wide" aria-expanded="${S.wide}">${S.wide ? word('Show fewer days') : word('See the whole month')}</button>` : ''}</section>
  <section class="cc-day">${S.day ? `<h2>${day(S.day, { weekday: 'long', day: 'numeric', month: 'long' })}</h2>${part(word('Morning'), 0, 12)}${part(word('Afternoon'), 12, 17)}${part(word('Evening'), 17, 24)}${zoneNote()}` : nothing}${queue}</section></div>${S.info!.types.length === 1 && !moving() ? giveLink() : ''}`;

  const strip = find('.cc-strip'),
    on = strip?.querySelector<HTMLElement>('[aria-pressed=true]');
  if (strip && on)
    strip.scrollLeft = on.offsetLeft - strip.offsetLeft - (strip.clientWidth - on.offsetWidth) / 2;
  const chip = find('.cc-chips [aria-pressed=true]');
  if (chip?.parentElement) chip.parentElement.scrollLeft = chip.offsetLeft - 60;
  if (focus)
    [...root.querySelectorAll<HTMLElement>(focus)].find((e) => e.offsetWidth)?.focus({ preventScroll: true });
};
