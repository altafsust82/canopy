/* The shapes everything here shares. */

/** A stretch of a day, "09:00" to "17:00". A day can end at "24:00". */
export type Span = [from: string, to: string];
/** Opening hours for each weekday, 0 is Sunday. */
export type Week = Record<string, Span[]>;
export type Off = { from: string; to: string; why?: string };
/** A room, a chair or a machine that visits share, and how many of it there are. */
export type Thing = { id: string; name: string; count: number };
/** A table, or several alike: "Window, 2 seats, 3 of them". */
export type Table = { id: string; name: string; area: string; seats: number; count: number };
export type Place = 'here' | 'yours' | 'phone' | 'online';

/** Something the owner wants to know before a visit. */
export type Question = {
  id: string;
  ask: string;
  kind: 'text' | 'choice' | 'tick';
  must: boolean;
  options: string[];
};
/** Something added to a visit: more minutes, more money, or both. */
export type Extra = { id: string; name: string; mins: number; price: number };

export type Visit = {
  id: string;
  name: string;
  mins: number;
  place: Place;
  about: string;
  /** Shown, never charged. 0 shows nothing. */
  price: number;
  /** How many people fit in one time. 1 is a normal visit, more is a class. */
  seats: number;
  /** Free minutes around this visit. null uses the gap of the whole calendar. */
  gap: number | null;
  hidden: boolean;
  repeat: boolean;
  asks: Question[];
  extras: Extra[];
  /** Who does this visit. Empty means everybody. */
  staff: string[];
  /** The rooms and things this visit uses, all of them at once. */
  needs: string[];
  /** The months it can be booked in, 1 is January. Empty is the whole year. */
  months: number[];
  /** Everybody who books gets a table of their own, and people choose by the size of their party. */
  table: boolean;
  /** The visitor says what to pay. The price is the least. */
  pick: boolean;
};

/** Somebody in the team. No hours of their own means the hours of the calendar. */
export type Person = { id: string; name: string; hours: Week | null; off: Off[] };

export type Rules = {
  on: boolean;
  ask: boolean;
  tz: string;
  hours: Week;
  types: Visit[];
  where: string;
  video: boolean;
  /** Hours before a visit that booking stops. */
  notice: number;
  /** Days ahead that can be booked. */
  ahead: number;
  gap: number;
  off: Off[];
  /** Other hours on one date. */
  special: { date: string; spans: Span[] }[];
  /** Most visits in a day and in a week, for each person in the team. 0 is no limit. */
  dayMax: number;
  weekMax: number;
  /** Minutes between start times. 0 chooses by the length of the visit. */
  every: number;
  /** Most visits one visitor can have ahead of them. 0 is no limit. */
  each: number;
  /** Hours before a visit that a visitor can no longer change it. */
  late: number;
  policy: string;
  thanks: string;
  link: string;
  wait: boolean;
  money: string;
  staff: Person[];
  things: Thing[];
  tables: Table[];
  /** Gift cards people can buy, and for how much. */
  gifts: { on: boolean; sums: number[] };
  /** A question before anything else. Each answer leads to a visit, and maybe to one person. */
  route: { ask: string; l: { say: string; type: string; staff: string }[] };
};

/** Something in the calendar that takes time. */
export type Taken = {
  start: number;
  end: number;
  staff?: string;
  type?: string;
  n?: number;
  gap?: number;
  /** The table that is in use. */
  tab?: string;
};

/** One row of cal_bookings. A block has no kind. */
export type Booking = {
  id: string;
  cal: string;
  secret: string;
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
  at: number;
  seen: number;
  paid: number;
  room: string;
  staff: string;
  n: number;
  price: number;
  more: string;
  series: string;
  mark: '' | 'came' | 'missed';
  pass: string;
  person: string;
  told: number;
  /** The discount code that was used. */
  code: string;
  /** Other software has been told that this visit is near. */
  hinted: number;
  /** The language it was booked in. */
  lang: string;
  /** The private link, locked, so a message can carry it. */
  link: string;
  /** Which reminders have left: 1 the first, 2 the second. */
  nudged: number;
  /** The invoice for paying by card, its link and what it asks for with tax. */
  inv: string;
  pay: string;
  total: number;
  /** Kept until this moment for somebody who has to pay first. */
  due: number;
  /** When it was paid by card. */
  settled: number;
  looked: number;
  /** The gift card that was used, and how much of it. */
  gift: string;
  gsum: number;
  /** The post or advert, and the website, that led to it. */
  camp: string;
  via: string;
  /** The table it is at. */
  tab: string;
  /** What is asked by card before the visit, when that is only a part. */
  dep: number;
  /** What was given back by card. */
  back: number;
};
/** What a visitor told or added, kept as text so it stays true when the questions change. */
export type More = {
  answers: [string, string][];
  extras: string[];
  code?: string;
  gift?: number;
  by?: string;
};

export type CalendarRow = {
  id: string;
  owner: string;
  name: string;
  rules: string;
  feed: string;
  created: number;
};

/** Whose calendar it is, told by the product this runs in. */
export type Owner = {
  owner?: string;
  slug: string;
  name: string;
  about?: string;
  photo?: string;
  colour?: string;
  glow?: [string, string];
  /** The lettering of this page's headings. Letters to clients follow it. */
  type?: 'serif' | 'poster' | 'mono' | '';
  home?: string;
  like?: string;
  /** Where this person can be booked. */
  book?: string;
  back?: string;
};
export type Ice = { urls: string; username?: string; credential?: string };

export type Request = {
  method: string;
  path: string;
  query?: Record<string, string | undefined>;
  body?: unknown;
  owner?: string;
  ip?: string;
  base?: string;
  name?: string;
  /** The visitor asks not to be followed: where they came from is not kept. */
  quiet?: boolean;
};
export type Reply = {
  status: number;
  json?: unknown;
  type?: string;
  text?: string;
  file?: Buffer;
  head?: Record<string, string>;
  /** This page may be shown inside other websites. */
  frame?: boolean;
};
/** What each address of the API receives. */
export type Ask = {
  query: Record<string, string | undefined>;
  body: Record<string, unknown>;
  owner: string;
  ip: string;
  name: string;
  base: string;
  quiet?: boolean;
};
export type Api = Record<string, (a: Ask) => unknown>;

/** A refusal with a sentence for the person. "at" names the field it is about. */
export class No extends Error {
  status: number;
  at: string | number | undefined;
  constructor(status: number, say: string, at?: string | number) {
    super(say);
    this.status = status;
    this.at = at;
  }
}
