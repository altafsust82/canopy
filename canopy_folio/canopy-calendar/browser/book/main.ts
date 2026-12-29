/* Canopy Calendar, the visitor's side: choose a visit, a day and a time, then change or cancel it from a private link. */
import { E, Fault, ask } from '../shared/html.ts';
import { checkCode, checkDates, drawForm, drawQueue, drawWaiting, redrawSum } from './form.ts';
import { hold } from './hold.ts';
import { languages, said, speak, t } from '../shared/say.ts';
import { buy, drawGive, giftPage, redrawFace } from './gift.ts';
import {
  S,
  title,
  dayOf,
  find,
  inside,
  moving,
  root,
  say,
  top,
  url,
  type Info,
  type Ticket,
} from './state.ts';
import { poll } from './poll.ts';
import { whence } from './whence.ts';
import { drawTicket } from './ticket.ts';
import { backFromPay, drawTried, tryPay, type Tried } from './try.ts';
import { drawRoute, drawTypes } from './types.ts';
import { drawWhen, load } from './when.ts';

const choose = async (i: number, staff = ''): Promise<void> => {
  Object.assign(S, {
    type: S.info!.types[i]!,
    day: '',
    time: 0,
    staff,
    n: 1,
    area: '',
    extras: [],
    weeks: 0,
    dates: [],
    cut: null,
    answers: {},
  });
  S.month = dayOf(Date.now()).slice(0, 7);
  await drawWhen(true);
  top();
};
const shift = (n: number) => {
  const [y = 0, m = 1] = S.month.split('-').map(Number);
  S.month = new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
  S.day = '';
  void drawWhen(false, n > 0 ? '[data-a="next"]' : '[data-a="prev"]:not(:disabled),[data-a="next"]');
};
/* another person, another number of people or an extra changes what is free */
const changed = (focus: string) => {
  S.time = 0;
  void drawWhen(true, focus);
};
/* somebody else was faster: back to the times, and say so */
const taken = async (words: string) => {
  S.months.clear();
  Object.assign(S, { time: 0, dates: [], weeks: 0, hold: { key: '', until: 0 } });
  await drawWhen(true);
  const n = document.createElement('p');
  n.className = 'cc-err';
  n.setAttribute('role', 'alert');
  n.textContent = words;
  find('h1')?.after(n);
  top();
};
/** One reminder for later, or none after all. */
const nudge = (): void => {
  if (!S.form.reply?.includes('@') || !S.type) return;
  ask('POST', 'half', {
    ...{ who: S.who, reply: S.form.reply, name: S.form.name || '', type: S.type.id, lang: said },
    ...(S.nudge ? {} : { off: true }),
  }).catch(() => {});
};
const show = (b: Ticket, fresh = false) => {
  drawTicket(b, fresh);
  top();
};

const send = async (b: HTMLButtonElement): Promise<void> => {
  b.disabled = true;
  say('');
  try {
    if (moving()) {
      const o = await ask<Ticket>('POST', 'move', { t: S.key, id: S.one, start: S.time });
      S.months.clear();
      return show(o, true);
    }
    const dates = S.dates.filter((d) => d.free).map((d) => d.start),
      o = await ask<Ticket & { key: string; tried?: Tried }>('POST', 'book', {
        ...(root.dataset.try === undefined ? {} : { try: true }),
        ...S.form,
        ...{ who: S.who, lang: said },
        ...whence(S.who),
        type: S.type!.id,
        start: dates[0] ?? S.time,
        ...(dates.length > 1 ? { starts: dates } : {}),
        ...(S.info!.once ? { once: url.get('o') } : {}),
        ...(S.made ? { made: S.made } : {}),
        ...{ staff: S.staff, n: S.n, extras: S.extras, answers: S.answers, agree: S.agree },
        ...{ area: S.area, hold: S.hold.key },
        ...(S.type!.pick && S.form.pay ? { pay: Number(S.form.pay.replace(',', '.')) } : { pay: '' }),
      });
    S.hold = { key: '', until: 0 };
    if (o.tried) return drawTried({ ...o, tried: o.tried });
    if (!o.key) return;
    S.key = o.key;
    if (!inside) history.replaceState(null, '', '/cal/b/' + o.key);
    title(() => t('Your booking'));
    show(o, true);
  } catch (e) {
    const x = e as Fault;
    if (x.at !== 'start') return say(x.message, x.at);
    await taken(x.message);
  } finally {
    b.disabled = false;
  }
};
const cancel = async (b: HTMLButtonElement, all: boolean): Promise<void> => {
  if (
    !confirm(
      all
        ? t('Cancel all the dates that are still ahead?')
        : t('Cancel this booking? The time goes back to other people.'),
    )
  )
    return;
  b.disabled = true;
  try {
    show(await ask<Ticket>('POST', 'cancel', { t: S.key, id: S.one, all }));
  } catch (e) {
    b.disabled = false;
    say((e as Error).message);
  }
};

const act: Record<string, (b: HTMLButtonElement) => unknown> = {
  types() {
    if (S.info!.route) drawRoute();
    else drawTypes();
    top();
  },
  all() {
    drawTypes();
    top();
  },
  prev: () => shift(-1),
  next: () => shift(1),
  wide() {
    S.wide = !S.wide;
    return drawWhen(false, '[data-a=wide]');
  },
  again() {
    S.months.clear();
    return drawWhen(true);
  },
  async first() {
    const x = await load(S.month);
    if (!x.first) return;
    S.month = dayOf(x.first).slice(0, 7);
    S.day = '';
    await drawWhen(false, '[data-day][aria-pressed=true]');
  },
  when: () => drawWhen(false).then(top),
  give() {
    drawGive();
    top();
  },
  ungive() {
    if (S.type) void drawWhen(false).then(top);
    else {
      drawTypes();
      top();
    }
  },
  buy,
  print: () => print(),
  async share(b) {
    const page = location.origin + '/cal/gift/' + S.giftKey;
    try {
      if (navigator.share) await navigator.share({ url: page });
      else {
        await navigator.clipboard.writeText(page);
        b.textContent = t('Copied');
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') say(t('Copy the address from the top of your browser.'));
    }
  },
  send,
  queue() {
    drawQueue();
    top();
  },
  async wait(b) {
    b.disabled = true;
    try {
      const v = (n: string) => find<HTMLInputElement>(`[name="${n}"]`)?.value || '';
      await ask('POST', 'queue', {
        ...S.form,
        who: S.who,
        type: S.type!.id,
        ...{ a: v('a'), b: v('b'), staff: S.staff, n: S.n },
      });
      drawWaiting();
      top();
    } catch (e) {
      b.disabled = false;
      say((e as Fault).message, (e as Fault).at);
    }
  },
  async copy(b) {
    try {
      await navigator.clipboard.writeText(b.dataset.u || '');
      (b.querySelector('span') || b).textContent = t('Copied');
    } catch {
      say(t('Copy the address from the top of your browser.'));
    }
  },
  async move() {
    const b = S.was!;
    try {
      S.info = await ask<Info>('GET', 'open?who=' + encodeURIComponent(b.who));
      S.who = b.who;
      S.type = {
        ...{ id: b.type, name: b.kind, mins: b.mins, place: b.place, about: '', price: 0, seats: 1 },
        ...{ repeat: false, asks: [], extras: [], staff: [] },
      };
      Object.assign(S, { staff: '', n: 1, extras: [], weeks: 0, dates: [], day: '', time: 0 });
      S.months.clear();
      S.month = dayOf(b.start).slice(0, 7);
      await drawWhen(true);
      top();
    } catch (e) {
      say((e as Error).message);
    }
  },
  retry: () => location.reload(),
  trypay: (b) => tryPay(b, S.tried as Ticket & { tried: Tried }),
  cancel: (b) => cancel(b, false),
  cancelall: (b) => cancel(b, true),
};

const tapDay = async (d: string) => {
  S.day = d;
  await drawWhen(false, `[data-day="${d}"]`);
  if (innerWidth < 840 && S.wide)
    find('.cc-day')?.scrollIntoView({
      block: 'nearest',
      behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth',
    });
};
const booking = root && !root.dataset.poll ? root : null;
booking?.addEventListener('click', (e) => {
  const b = (e.target as Element).closest('button'),
    d = b?.dataset;
  if (!b || !d || b.disabled) return;
  if (d.type) void choose(+d.type);
  if (d.way) {
    const x = S.info!.route!.l[+d.way]!;
    void choose(
      S.info!.types.findIndex((k) => k.id === x.type),
      x.staff,
    );
  } else if (d.day) void tapDay(d.day);
  else if (d.time) {
    S.time = +d.time;
    S.weeks = 0;
    S.dates = [];
    drawForm();
    top();
    void hold(taken);
  } else if (d.area !== undefined) {
    S.area = d.area;
    changed(`[data-area="${CSS.escape(d.area)}"]`);
  } else if (d.staff !== undefined) {
    S.staff = d.staff;
    changed(`[data-staff="${d.staff}"]`);
  } else if (d.n) {
    S.n += +d.n;
    changed(`[data-n="${d.n}"]:not(:disabled),[data-n]:not(:disabled)`);
  } else if (d.extra) {
    S.extras = S.extras.includes(d.extra) ? S.extras.filter((x) => x !== d.extra) : [...S.extras, d.extra];
    changed(`[data-extra="${d.extra}"]`);
  } else if (d.one) {
    S.one = d.one;
    ask<Ticket>('GET', `booking?t=${S.key}&id=${d.one}`).then(
      (o) => {
        drawTicket(o);
        find(`[data-one="${d.one}"]`)?.focus({ preventScroll: true });
      },
      (x: Error) => say(x.message),
    );
  } else if (d.a) void act[d.a]?.(b);
});
const keep = (e: Event) => {
  const t = e.target as HTMLInputElement;
  if (!t.name) return;
  if (t.name === 'agree') S.agree = t.checked;
  else if (t.name === 'nudge') {
    if (e.type !== 'change') return;
    S.nudge = t.checked;
    nudge();
  } else if (t.name.startsWith('q-'))
    S.answers[t.name.slice(2)] = t.type === 'checkbox' ? t.checked : t.value;
  else if (t.name === 'weeks' || t.name === 'times') {
    if (e.type !== 'change') return;
    S[t.name] = +t.value;
    void checkDates(t.name);
    return;
  } else {
    S.form[t.name] = t.value;
    /* a reminder goes by email, so it is only offered then. And it follows the address. */
    if (t.name === 'reply') {
      const l = find('.cc-nudge');
      if (l) l.hidden = !t.value.includes('@');
      if (e.type === 'change' && S.nudge) nudge();
    }
    if (t.name === 'pay') redrawSum();
    if (t.name === 'pass' && e.type === 'change') void checkCode();
    if (t.name === 'sum' || t.name === 'to') redrawFace();
  }
  say('');
};
booking?.addEventListener('input', keep);
booking?.addEventListener('change', keep);
booking?.addEventListener('submit', (e) => {
  e.preventDefault();
  find('[data-a="send"],[data-a="wait"],[data-a="buy"]')?.click();
});

const fromPage = (): Info | null => {
  try {
    return JSON.parse(document.getElementById('cc-info')!.textContent!) as Info;
  } catch {
    return null;
  }
};
/* a time an assistant prepared: the person still taps Book it */
const prepared = async (at: number, h: URLSearchParams) => {
  if (h.get('sig')) {
    S.made = String(h);
  }
  history.replaceState(null, '', location.pathname + location.search);
  S.month = dayOf(at).slice(0, 7);
  S.day = dayOf(at);
  const x = await load(S.month);
  if ((x.days[S.day] || []).includes(at)) {
    S.time = at;
    S.form = { name: (h.get('name') || '').slice(0, 60), reply: (h.get('reply') || '').slice(0, 120) };
    drawForm();
    void hold(taken);
  } else {
    S.months.clear();
    await drawWhen(true);
  }
  top();
};
const start = async () => {
  try {
    if (root.dataset.gift) return await giftPage(root.dataset.gift);
    if (root.dataset.try !== undefined && backFromPay(url.get('practice'))) return;
    if (S.key) {
      title(() => t('Your booking'));
      return drawTicket(await ask<Ticket>('GET', 'booking?t=' + S.key));
    }
    /* remembered now, because the address changes before the end */
    whence(S.who);
    const q = new URLSearchParams({ who: S.who });
    for (const k of ['v', 'o']) if (url.get(k)) q.set(k, url.get(k)!);
    S.info = fromPage() || (await ask<Info>('GET', 'open?' + q));
    {
      const who = S.info.name;
      if (!inside) title(() => t('Book with {who}', { who }));
    }
    const w = url.get('type'),
      v = url.get('v'),
      l = S.info.types,
      i =
        l.filter((x) => !x.hidden).length === 1 && !S.info.route
          ? 0
          : v
            ? l.findIndex((x) => x.id === v)
            : w
              ? l.findIndex((x) => x.name === w)
              : -1,
      h = new URLSearchParams(location.hash.slice(1)),
      at = Number(h.get('at')),
      code = (h.get('code') || '').slice(0, 24);
    if (code) {
      S.form.pass = code;
      history.replaceState(null, '', location.pathname + location.search);
    }
    if (i < 0) return S.info.route ? drawRoute() : drawTypes();
    await choose(i);
    if (at) await prepared(at, h);
  } catch (e) {
    root.className = '';
    root.innerHTML = `<h1 tabindex="-1">${(e as Fault).code === 404 ? t('No bookings right now') : t('Something went wrong')}</h1><p>${E((e as Error).message)}</p>`;
  }
};
if (root)
  void speak().then(() => {
    languages(() => {
      if (S.name) document.title = S.name();
      return S.draw();
    });
    return booking ? start() : poll();
  });
