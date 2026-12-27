/* The day of somebody in the team. They see their own visits, block their own time and mark who came. */
import type { Rules } from '../../src/types.ts';
import { E, Fault, addDays, ask, icon } from '../shared/html.ts';
import { PLACE, desk, len, reach, tell, type Visit } from '../desk/state.ts';

type Mine = Visit & { own: boolean };
type Day = { name: string; with: string; tz: string; money: string; where: string; visits: Mine[] };
const root = document.getElementById('desk') as HTMLElement,
  KEEP = 'cal-team',
  K = desk(root, {});
let D: Day,
  key = '',
  day = '',
  week = 0;
const shut = `<form method="dialog"><button class="cd-x" aria-label="Close">${icon.x}</button></form>`;
const noon = (d: string) => K.moment(d, '12:00');
const of = (d: string) => D.visits.filter((b) => K.ymd(b.start) <= d && K.ymd(b.end - 1) >= d);
const hours = (b: Mine, d: string) =>
  K.ymd(b.start) < d && K.ymd(b.end - 1) > d ? 'All day' : `${K.clock(b.start)} to ${K.clock(b.end)}`;

const line = (b: Mine, d: string): string =>
  b.kind
    ? `<button data-b="${b.id}"><em class="k${b.start < Date.now() ? 9 : [...b.kind].reduce((a, c) => a + c.charCodeAt(0), 0) % 3}">${K.clock(b.start)}</em><span><b>${E(b.name)}</b><small>${E(b.kind)}, ${len((b.end - b.start) / 6e4)}${b.n > 1 ? `, ${b.n} people` : ''}${b.mark === 'missed' ? ', did not come' : b.mark === 'came' ? ', came' : ''}</small></span>${icon.next}</button>`
    : `<div class="cd-off"><span><b>${E(b.name)}</b><small>${hours(b, d)}${b.own ? '' : ', for everybody'}</small></span>${b.own ? `<button data-free="${b.id}" aria-label="Remove this block">${icon.x}</button>` : ''}</div>`;

const draw = () => {
  const now = Date.now(),
    today = K.ymd(now),
    days = [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(today, week * 7 + i)),
    ahead = D.visits.filter((b) => b.kind && b.end > now),
    nx = ahead.find((b) => b.status === 'ok'),
    l = of(day),
    word = (o: Intl.DateTimeFormatOptions, d: string) => K.z(o).format(noon(d));
  const strip = days
    .map((d) => {
      const n = of(d).filter((b) => b.kind).length;
      return `<button data-d="${d}" aria-pressed="${d === day}" aria-label="${word({ weekday: 'long', day: 'numeric', month: 'long' }, d)}, ${n} ${n === 1 ? 'visit' : 'visits'}"><small>${word({ weekday: 'short' }, d)}</small><b>${+d.slice(8)}</b><i aria-hidden="true">${[1, 2, 3].map((k) => `<s style="--f:${n >= k ? 100 : 0}%"></s>`).join('')}</i></button>`;
    })
    .join('');
  root.innerHTML = `<div class="cd cd-crew"><header><span><h1 tabindex="-1">Hi ${E(D.name.split(' ')[0])}</h1><p class="cd-p">Your days at ${E(D.with)}</p></span><p class="cd-st" role="status"></p></header>
  ${nx ? `<article class="cd-hero"><p>${nx.start <= now ? 'Now' : 'Next, ' + (K.ymd(nx.start) === today ? '' : K.short(nx.start) + ', ') + K.clock(nx.start)}</p><h2>${E(nx.name)}</h2><p>${E(nx.kind)}, ${len((nx.end - nx.start) / 6e4)}</p><div class="cd-ac">${nx.room ? `<a href="${E(nx.room)}" target="_blank">Video room</a>` : reach(nx.reply)}<button data-b="${nx.id}">Details</button></div></article>` : ''}
  <div class="cd-do"><button data-a="block">${icon.clock}Block time</button><button data-a="away">${icon.date}Days off</button></div>
  <div class="cd-wh"><h2>${week === 0 ? 'This week' : K.short(noon(days[0]!)) + ' to ' + K.short(noon(days[6]!))}</h2><span>${week > 0 ? `<button data-w="-1" aria-label="Week before">${icon.prev}</button>` : ''}${week < 11 ? `<button data-w="1" aria-label="Next week">${icon.next}</button>` : ''}</span></div>
  <div class="cd-week" role="group" aria-label="Days">${strip}</div>
  <h2>${E(K.title(noon(day)))}</h2>${l.length ? `<div class="cd-up">${l.map((b) => line(b, day)).join('')}</div>` : '<p class="cd-free">Nothing on this day.</p>'}
  ${over()}<button class="cd-add" data-a="out">Sign out on this device</button><dialog class="cd-dlg" aria-labelledby="cd-dn"></dialog></div>`;
};
/** Visits that are over and still need a tick. */
const over = (): string => {
  const l = D.visits.filter((b) => b.kind && b.status === 'ok' && b.end < Date.now() && !b.mark).reverse();
  return l.length
    ? `<h2>Did they come?</h2><div class="cd-up">${l
        .slice(0, 6)
        .map((b) => line(b, ''))
        .join('')}</div>`
    : '';
};
const row = (n: string, v: string) => (v ? `<div><dt>${n}</dt><dd>${v}</dd></div>` : '');
const card = (b: Mine): string =>
  `${shut}<p class="cd-when">${E(K.title(b.start))}<br>${K.clock(b.start)} to ${K.clock(b.end)}</p><h2 id="cd-dn" tabindex="-1">${E(b.name)}</h2><dl>${row('Visit', E([b.kind, ...b.extras].join(', ')) + ', ' + { ...PLACE, here: 'at ' + (D.where || 'your place'), yours: 'you go to them' }[b.place].replace(/^[BO]/, (c) => c.toLowerCase()))}${b.n > 1 ? row('People', String(b.n)) : ''}${row('Address', E(b.addr))}${row('Contact', E(b.reply))}${b.price ? row('Price', E(K.price(b.price))) : ''}${b.answers.map(([q, a], i) => row(i ? '&nbsp;' : 'Asked', `<small>${E(q)}</small>${E(a)}`)).join('')}${row('Note', E(b.note))}${b.status === 'ask' ? row('Status', 'Waiting for a yes') : ''}</dl><div class="cd-ac">${b.room && b.end > Date.now() ? `<a href="${E(b.room)}" target="_blank">Video room</a>` : ''}${b.start > Date.now() ? tell(b.reply, `Hi ${b.name.split(' ')[0]}, about your ${b.kind} on ${K.title(b.start).replace(/^\w+, /, '')} at ${K.clock(b.start)}: `) : ''}${reach(b.reply).includes('Call') ? reach(b.reply) : ''}</div>${
    b.start < Date.now() && b.status === 'ok'
      ? `<div class="cd-tabs" role="group" aria-label="Did they come?"><button data-mark="${b.id},came" aria-pressed="${b.mark === 'came'}">They came</button><button data-mark="${b.id},missed" aria-pressed="${b.mark === 'missed'}">Did not come</button></div>`
      : ''
  }<p class="cd-err" role="alert"></p>`;
const field = (n: string, t: string, rest: string) =>
  `<label><span>${t}</span><input name="${n}" ${rest}></label>`;
const blocking = (whole: boolean): string => {
  const today = K.ymd(Date.now()),
    d = day >= today ? day : today;
  return `${shut}<p class="cd-when">Nobody can book you then</p><h2 id="cd-dn" tabindex="-1">${whole ? 'Days off' : 'Block time'}</h2><form data-f="${whole ? 'away' : 'block'}" class="cd-form">${whole ? `<div class="cd-2">${field('d', 'First day', `type="date" min="${today}" value="${d}"`)}${field('e', 'Last day', `type="date" min="${today}" value="${d}"`)}</div>` : `${field('d', 'Day', `type="date" min="${today}" value="${d}"`)}<div class="cd-2">${field('a', 'From', 'type="time" value="12:00"')}${field('b', 'Until', 'type="time" value="13:00"')}</div>`}${field('n', 'What for? (optional)', 'maxlength="60" autocomplete="off"')}<p class="cd-err" role="alert"></p><button class="cd-btn">${whole ? 'Take these days off' : 'Block this time'}</button></form>`;
};
const sheet = (html: string) => {
  const g = K.find<HTMLDialogElement>('.cd-dlg')!;
  g.innerHTML = html;
  if (!g.open) g.showModal();
  K.find('#cd-dn')?.focus({ preventScroll: true });
};
const take = (o: Day) => {
  D = o;
  /* the desk's own helpers only need to know the clock and the currency */
  K.S.R = { tz: o.tz, money: o.money } as Rules;
  day ||= K.ymd(Date.now());
};
const act = async (path: string, body: object = {}): Promise<void> => {
  const y = scrollY;
  take(await ask<Day>('POST', path, { key, ...body }));
  draw();
  scrollTo(0, y);
};
const keep = (v: string) => {
  try {
    if (v) localStorage.setItem(KEEP, v);
    else localStorage.removeItem(KEEP);
  } catch {
    /* a private window: signed in until it is closed */
  }
};
const door = (title: string, words: string) => {
  root.innerHTML = `<div class="cd cd-door"><h1 tabindex="-1">${title}</h1><p class="cd-p">${E(words)}</p></div>`;
};
const wrong = (e: unknown) => {
  const x = e as Fault,
    q = K.find('.cd-dlg[open] .cd-err');
  if (x.code === 401) {
    keep('');
    door('Signed out', x.message);
  } else if (q) q.textContent = x.message;
  else K.fault(x);
};

root.addEventListener('click', (e) => {
  const t = e.target as Element,
    b = t.closest('button'),
    d = b?.dataset;
  if (t.classList.contains('cd-dlg')) return K.find<HTMLDialogElement>('.cd-dlg')!.close();
  if (!b || !d || (b.type === 'submit' && b.form)) return;
  if (d.d) {
    day = d.d;
    draw();
    K.find(`[data-d="${day}"]`)?.focus({ preventScroll: true });
  } else if (d.w) {
    week = Math.max(0, week + +d.w);
    day = addDays(K.ymd(Date.now()), week * 7);
    draw();
    K.find(`[data-w="${d.w}"],[data-w]`)?.focus({ preventScroll: true });
  } else if (d.b) sheet(card(D.visits.find((x) => x.id === d.b)!));
  else if (d.mark) {
    const [id = '', m = ''] = d.mark.split(','),
      had = D.visits.find((x) => x.id === id)?.mark;
    act('crewmark', { id, mark: had === m ? '' : m }).catch(wrong);
  } else if (d.free) {
    if (confirm('Remove this block? People can then book you.')) act('crewfree', { id: d.free }).catch(wrong);
  } else if (d.a === 'block' || d.a === 'away') sheet(blocking(d.a === 'away'));
  else if (d.a === 'out' && confirm('Sign out? You need a new invitation to come back.'))
    ask('POST', 'crewout', { key }).then(() => {
      keep('');
      door('Signed out', 'Ask for a new invitation when you need this again.');
    }, wrong);
});
root.addEventListener('submit', (e) => {
  const f = e.target as HTMLFormElement,
    v = (n: string) => (f.elements.namedItem(n) as HTMLInputElement | null)?.value || '';
  if (f.method === 'dialog') return;
  e.preventDefault();
  const whole = f.dataset.f === 'away';
  if (!v('d') || (whole ? !v('e') : !v('a') || !v('b')))
    return wrong(new Error('Fill in every date and time.'));
  const last = v('e') < v('d') ? v('d') : v('e'),
    start = K.moment(v('d'), whole ? '00:00' : v('a')),
    end = whole
      ? K.moment(addDays(last, 1), '00:00')
      : v('b') === '00:00'
        ? K.moment(addDays(v('d'), 1), '00:00')
        : K.moment(v('d'), v('b'));
  day = v('d');
  week = Math.min(11, Math.max(0, Math.floor((Date.parse(day) - Date.parse(K.ymd(Date.now()))) / 6048e5)));
  act('crewblock', { start, end, note: v('n') || (whole ? 'Day off' : '') }).catch(wrong);
});

void (async () => {
  const invite = location.hash.slice(1);
  root.innerHTML = '<p class="cd-p">Opening your days…</p>';
  try {
    key = localStorage.getItem(KEEP) || '';
  } catch {
    key = '';
  }
  try {
    if (/^[0-9a-f]{48}$/.test(invite)) {
      /* out of the address bar and the history before anything else */
      history.replaceState(null, '', location.pathname);
      try {
        key = (await ask<{ key: string }>('POST', 'crewin', { invite })).key;
        keep(key);
      } catch (e) {
        if (!key) throw e;
      }
    }
    if (!key)
      return door('Your own days', 'Open the invitation you were sent. This device is then remembered.');
    await act('crew');
  } catch (e) {
    const x = e as Fault;
    if (x.code === 401) keep('');
    door(
      x.code === 401
        ? 'Signed out'
        : x.code === 404
          ? 'This invitation does not work'
          : 'Something went wrong',
      x.message,
    );
  }
})();
