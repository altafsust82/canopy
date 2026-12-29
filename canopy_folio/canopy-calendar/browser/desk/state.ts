/* The desk: what it knows, and how times, money and choices are written. */
import type { Reach } from '../../src/reach.ts';
import type { Place, Rules, Week } from '../../src/types.ts';
import { DF, E, Fault, addDays, ask, cash, dateIn, lang } from '../shared/html.ts';
import type { Pen } from './money.ts';
import type { Deals, Payments } from './pays.ts';

export type Visit = {
  id: string;
  start: number;
  end: number;
  type: string;
  kind: string;
  place: Place;
  name: string;
  reply: string;
  addr: string;
  note: string;
  status: 'ok' | 'ask' | 'off';
  seen: boolean;
  paid: number;
  staff: string;
  n: number;
  price: number;
  mark: '' | 'came' | 'missed';
  series: string;
  pass: boolean;
  person: string;
  told: number;
  answers: [string, string][];
  /** The assistant that prepared it. */
  helper: string;
  /** The post or advert, and the website, that led to it. */
  camp: string;
  via: string;
  extras: string[];
  code: string;
  room?: string;
  /** Paid by card, or asked for by card and not paid yet. */
  card: '' | 'open' | 'paid';
  /** What the card is asked for, with tax. */
  total: number;
  /** The time is only kept until then. */
  due: number;
  /** Paid with a gift card. */
  gift: number;
  /** The table it is at, by its number and in words. */
  tab: string;
  table: string;
  /** Only this part was asked by card. */
  dep: number;
  /** What was given back by card. */
  back: number;
  receipt: string;
};
export type Waiting = {
  id: string;
  type: string;
  kind: string;
  staff: string;
  name: string;
  reply: string;
  note: string;
  a: string;
  b: string;
  n: number;
  free: number;
};
export type Data = {
  ready: boolean;
  rules: Rules;
  links: { id: string; name: string; ok: number; err: string; staff: string }[];
  away: [number, number][];
  feed: string;
  next: Visit[];
  past: Visit[];
  wait: Waiting[];
  once: { id: string; type: string; note: string; until: number }[];
  passes: {
    id: string;
    code: string;
    name: string;
    type: string;
    total: number;
    left: number;
    until: string;
  }[];
  codes: {
    id: string;
    code: string;
    kind: '%' | '-';
    sum: number;
    type: string;
    until: string;
    most: number;
    used: number;
    once: number;
  }[];
  polls: {
    id: string;
    link: string;
    title: string;
    mins: number;
    note: string;
    done: number;
    people: string[];
    times: { start: number; who: string[]; busy: boolean }[];
  }[];
  crew: { person: string; kind: string; n: number }[];
  hooks: { id: string; url: string; secret: string; ok: number; err: string }[];
  gifts: {
    id: string;
    code: string;
    sum: number;
    left: number;
    who: string;
    reply: string;
    name: string;
    until: string;
    state: 'on' | 'stop';
    bought: boolean;
    link: string;
  }[];
  reach: Reach & {
    pass: boolean;
    token: boolean;
    ok: number;
    err: string;
    waiting: number;
    app: { mail: boolean; text: boolean };
  };
  /** The reminder as it would be read. */
  sample: string;
  pay: { must: boolean; part: number; ok: number; err: string } | null;
  made?: string;
};
export type Client = {
  person: string;
  name: string;
  reply: string;
  n: number;
  missed: number;
  off: number;
  paid: number;
  last: number;
  next: number | null;
  note: string;
};
export type Count = {
  visits: number;
  missed: number;
  cancelled: number;
  hours: number;
  money: number;
  people: number;
  fresh: number;
};
export type Numbers = {
  days: number;
  now: Count;
  before: Count;
  line: [string, number][];
  week: number[];
  kinds: [string, number][];
  staff: [string, number][];
  /** The posts, adverts and websites that led to visits. */
  from: [string, number][];
  ahead: number;
};
export type Options = {
  who?: string;
  /** Sent along with every request, for an app that works on somebody else's calendar. */
  head?: Record<string, string>;
  types?: string[];
  link?: string;
  /** The currency to start with, "CAD". */
  money?: string;
  cash?(n: number): string;
  amount?(typed: string): number;
  changed?(d: Data): void;
  /** Makes a link with which this guest can write a review. The host keeps the reviews. */
  review?(booking: string): Promise<string>;
  /** Shows only the screen with the owner's mailbox and text account. */
  only?: 'reach';
  /** Opens a new proposal for somebody who wrote, and tells when it was made. */
  deal?: { name: string; reply: string; title?: string };
  dealt?(link: string): void;
};

export const PLACE: Record<Place, string> = {
  here: 'At my place',
  yours: 'I go to them',
  phone: 'By phone',
  online: 'Online',
};
export type Tab = 'list' | 'people' | 'numbers' | 'hours' | 'set';

export const desk = (root: HTMLElement, opt: Options) => {
  const S = {
    D: null as unknown as Data,
    R: null as unknown as Rules,
    tab: 'list' as Tab,
    /** The page inside Settings, "visit:0", "team"… */
    sub: '',
    /** The weekday whose hours are being changed. */
    edit: -1,
    day: '',
    week: 0,
    /** Whose bookings the day shows. */
    only: '',
    err: '',
    how: '',
    linking: false,
    find: '',
    clients: null as Client[] | null,
    numbers: null as Numbers | null,
    payments: null as Payments | null,
    deals: null as Deals | null,
    /** Who the next proposal is for. */
    dealFor: {} as { name?: string; reply?: string; title?: string },
    days: 30,
    /** What is chosen under Messages and not saved yet. */
    pen: null as Pen | null,
    penned: false,
    /** The times offered in a poll that is being made. */
    offer: [] as number[],
    /** The country whose holidays are shown. */
    land: undefined as string | undefined,
  };
  const find = <T extends HTMLElement = HTMLElement>(s: string): T | null => root.querySelector<T>(s);
  const api = <T = Data>(m: 'GET' | 'POST' | 'PUT', p: string, b?: object): Promise<T> =>
    ask<T>(m, p, b, { ...(opt.who ? { 'x-canopy-who': opt.who } : {}), ...opt.head });

  const z = (o: Intl.DateTimeFormatOptions) => DF(lang, { timeZone: S.R.tz, ...o });
  const clock = (t: number) => z({ hour: 'numeric', minute: '2-digit' }).format(t);
  const ymd = (t: number) => dateIn(S.R.tz, t);
  const short = (t: number) => z({ weekday: 'short', day: 'numeric', month: 'short' }).format(t);
  const title = (t: number) => {
    const d = ymd(t),
      n = ymd(Date.now());
    return (
      (d === n ? 'Today, ' : d === addDays(n, 1) ? 'Tomorrow, ' : '') +
      z({ weekday: 'long', day: 'numeric', month: 'long' }).format(t)
    );
  };
  /** How far the owner's clock is from UTC at one moment. */
  const offset = (t: number) => {
    const p: Record<string, number> = {};
    for (const q of DF('en-US', {
      ...{ timeZone: S.R.tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric' },
      ...{ hour: 'numeric', minute: 'numeric' },
    }).formatToParts(t))
      p[q.type] = +q.value;
    return Date.UTC(p.year!, p.month! - 1, p.day, p.hour, p.minute) - Math.floor(t / 6e4) * 6e4;
  };
  /** A day and a time on the owner's clock, as a moment. */
  const moment = (d: string, time: string) => {
    const g = Date.parse(`${d}T${time}:00Z`);
    return g - offset(g - offset(g));
  };
  const dateText = (d: string) =>
    DF(lang, { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' }).format(Date.parse(d));

  const note = (t: string, bad = false) => {
    const e = find('.cd-st');
    if (!e) return;
    e.textContent = t;
    e.classList.toggle('bad', bad);
  };
  const took = (o: Data) => {
    S.D = o;
    if (o.rules) S.R = o.rules;
    S.clients = S.numbers = S.payments = null;
  };

  /* every change saves itself. One at a time, always the newest. */
  let busy: Promise<void> | null = null,
    again = false,
    timer: ReturnType<typeof setTimeout> | undefined;
  const push = async (): Promise<void> => {
    clearTimeout(timer);
    timer = undefined;
    if (busy) {
      again = true;
      return busy;
    }
    busy = (async () => {
      do {
        again = false;
        note('Saving…');
        try {
          S.D = await api('PUT', 'rules', { rules: S.R });
          S.err = '';
          if (!again) note('Saved');
          opt.changed?.(S.D);
        } catch (e) {
          S.err = (e as Error).message;
          note(S.err, true);
        }
      } while (again);
    })();
    try {
      await busy;
    } finally {
      busy = null;
    }
  };
  const save = () => {
    note('Saving…');
    clearTimeout(timer);
    timer = setTimeout(() => void push(), 450);
  };

  /** Sends what is still waiting to be saved. */
  const flush = async (): Promise<void> => {
    if (timer !== undefined) await push();
    else if (busy) await busy;
  };

  /** The week being edited: of one person, or of the whole calendar. */
  const week = (): Week => {
    const i = S.tab === 'set' && S.sub.startsWith('person:') ? +S.sub.slice(7) : -1;
    return S.R.staff[i]?.hours || S.R.hours;
  };
  const link = opt.link || location.origin + '/';
  return {
    ...{
      root,
      opt,
      S,
      find,
      api,
      z,
      clock,
      ymd,
      short,
      title,
      offset,
      moment,
      dateText,
      note,
      took,
      push,
      save,
      flush,
      week,
    },
    link,
    /** Money the owner wrote down, in the way of the product around this. */
    cash: (n: number) => (opt.cash ? opt.cash(n) : cash(n, S.R.money)),
    price: (n: number) => cash(n, S.R.money),
    fault: (e: unknown) =>
      note(e instanceof Fault || e instanceof Error ? e.message : 'Something went wrong.', true),
  };
};
export type Desk = ReturnType<typeof desk>;

export const len = (m: number): string =>
  m < 60
    ? m + ' min'
    : m % 60
      ? Math.floor(m / 60) + ' h ' + (m % 60) + ' min'
      : m / 60 + (m === 60 ? ' hour' : ' hours');
export const newId = (): string =>
  [...crypto.getRandomValues(new Uint8Array(6))].map((x) => x.toString(16).padStart(2, '0')).join('');
export const mm = (v: string): number => {
  const [h = 0, m = 0] = v.split(':').map(Number);
  return h * 60 + m;
};
export const hm = (n: number): string =>
  DF(lang, { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }).format(n * 6e4);
export const span = (r: [string, string]): string => hm(mm(r[0])) + ' to ' + hm(mm(r[1]) % 1440);

type Choice = [value: string | number, words: string];
export const opts = (l: Choice[], v: unknown): string =>
  l
    .map(([k, t]) => `<option value="${E(k)}"${String(k) === String(v) ? ' selected' : ''}>${E(t)}</option>`)
    .join('');
/** The usual choices, and the one that is set when it is not among them. */
export const withOwn = (l: [number, string][], v: number, f: (n: number) => string): [number, string][] =>
  l.some((x) => x[0] === v) ? l : [...l, [v, f(v)] as [number, string]].sort((a, b) => a[0] - b[0]);

/* Fields that change a setting. data-r says which one, "types.0.price". */
export const line = (path: string, label: string, value: string, rest = ''): string =>
  `<label class="cd-f"><span>${label}</span><input data-r="${path}" value="${E(value)}" ${rest}></label>`;
export const area = (path: string, label: string, value: string, max: number, rows = 2): string =>
  `<label class="cd-f"><span>${label}</span><textarea data-r="${path}" rows="${rows}" maxlength="${max}">${E(value)}</textarea></label>`;
export const pick = (path: string, label: string, l: Choice[], v: unknown, rest = ''): string =>
  `<label class="cd-f"><span>${label}</span><select data-r="${path}" ${rest}>${opts(l, v)}</select></label>`;
export const toggle = (path: string, label: string, small: string, on: boolean, rest = ''): string =>
  `<label class="cd-tg"><span><b>${label}</b>${small ? `<small>${small}</small>` : ''}</span><input type="checkbox" role="switch" data-r="${path}"${on ? ' checked' : ''} ${rest}></label>`;

/** Does this person hear about a change by itself? */
export const told = (K: Desk, reply: string): boolean => {
  const r = K.S.D.reach;
  return !!reply && (reply.includes('@') ? r.mail : r.text) !== 'off';
};
/** Call or email, whichever they left. */
export const reach = (reply: string): string => {
  if (!reply) return '';
  const mail = reply.includes('@');
  return `<a href="${mail ? 'mailto:' + E(encodeURIComponent(reply).replace(/%40/g, '@')) : 'tel:' + E(reply.replace(/[^+\d]/g, ''))}">${mail ? 'Email' : 'Call'}</a>`;
};
/** Ways to send ready words from the owner's own phone. */
export const tell = (reply: string, words: string, mark = ''): string => {
  const t = encodeURIComponent(words),
    d = mark ? ` data-told="${mark}"` : '';
  if (!reply) return '';
  if (reply.includes('@'))
    return `<a${d} href="mailto:${E(encodeURIComponent(reply).replace(/%40/g, '@'))}?subject=${encodeURIComponent('Your booking')}&body=${t}">Email</a>`;
  const n = reply.replace(/[^+\d]/g, '').replace(/^00/, '+');
  return `<a${d} href="sms:${E(n)}?&body=${t}">Text</a>${n.startsWith('+') ? `<a${d} href="https://wa.me/${E(n.slice(1))}?text=${t}" target="_blank" rel="noopener noreferrer">WhatsApp</a>` : ''}`;
};
