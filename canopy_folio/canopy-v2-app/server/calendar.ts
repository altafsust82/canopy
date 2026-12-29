/* Canopy Calendar is its own product in the folder beside this one. This file says what Canopy uses of it.
   Without that folder Canopy runs as before, without booking. */
import type { DatabaseSync } from 'node:sqlite';

/** Whose calendar a visitor sees, and how its pages should look. */
export type Owner = {
  owner?: string;
  slug: string;
  name: string;
  about: string;
  photo: string;
  colour: string;
  glow: [string, string];
  type?: 'serif' | 'poster' | 'mono' | '';
  home: string;
  like: string;
  back: string;
  /** Where the booking page is, for links in messages. */
  book: string;
};
/** The shared mailbox and text account of this Canopy. */
export type App = { mail?: object; text?: object };
type About = {
  on: boolean;
  open: { now: boolean } | null;
  types: string[];
  news: number;
  next: number;
  first: string;
};
export type Booking = {
  start: number;
  end: number;
  kind: string;
  place: string;
  name: string;
  reply: string;
  addr: string;
  note: string;
  status: 'ok' | 'ask' | 'off';
  paid: number;
  people: number;
  /** What was shown as the price when it was booked. */
  price: number;
  came: '' | 'came' | 'missed';
  staff: string;
  /** The owner's own note about this person. */
  client: string;
  extras: string;
  answers: string;
  /** The website, and the post or advert, that led to it. */
  via?: string;
  camp?: string;
};
export type Ice = { urls: string; username?: string; credential?: string };
/** One letter that Canopy asks the calendar to send through the owner's mailbox. */
export type Letter = {
  to: string;
  subject: string;
  title: string;
  hello?: string;
  words?: string;
  rows?: [string, string][];
  link?: string;
  button?: string;
  foot?: string[];
  leave?: [string, string];
  how?: 'auto' | 'answer' | 'news';
  short?: string;
};
type Reply = {
  status: number;
  json?: object;
  type?: string;
  text?: string;
  file?: Buffer;
  head?: Record<string, string>;
  /** This answer may be shown inside other websites. */
  frame?: boolean;
};

export type Calendar = {
  about(owner: string): About;
  soon(owner: string): string;
  zone(owner: string): string;
  visits(owner: string): {
    tz: string;
    money: string;
    types: { id: string; name: string; mins: number; about: string; price: number }[];
    times(type: string, from: string, days: number): { times: number[]; first?: number };
  } | null;
  list(owner: string): Booking[];
  count(owner: string, since: number): number;
  /** A visit that took place, or null. */
  visited(owner: string, id: string): { name: string; reply: string; kind: string } | null;
  /** Did somebody with this email or phone number book before? */
  knows(owner: string, reply: string): boolean;
  /** Visits and proposals of one person. Not in older calendars. */
  history?(owner: string, reply: string): { at: number; k: 'visit' | 'quote'; t: string; s?: string }[];
  paid(owner: string, since: number): { n: number; sum: number };
  /** Bookings that an assistant prepared, and the money they brought in. */
  /** Money by the kind of visit. Not in older calendars. */
  paidBy?(owner: string, since: number): { t: string; sum: number; n?: number }[];
  /** Bookings by what led to them. Not in older calendars. */
  sources?(owner: string, since: number): { t: string; n: number; sum: number }[];
  helped(owner: string, since: number): { n: number; paid: number; sum: number };
  /** Is everything in the newest proposal of this person paid? Not in older calendars. */
  allPaid?(owner: string, reply: string): boolean;
  /** Paid visits that took place, prepared by an assistant or sent by the directory. Not in older calendars. */
  brought?(
    owner: string,
    since: number,
    directory: string,
  ): { money: string; l: { at: number; kind: string; sum: number; by: 'assistant' | 'directory' }[] };
  /** The mailbox and text account the owner chose. Not in older calendars. */
  ways?(
    owner: string,
  ): { mail: '' | 'app' | 'own'; from: string; text: '' | 'app' | 'own'; me: string } | null;
  send?(owner: string, m: Letter): Promise<{ ok: true } | { ok: false; why: string; again: boolean }>;
  remove(owner: string): void;
  /** Tells the programs that listen. Not in older calendars. */
  tell?(owner: string, event: 'message.new', ref: string): void;
  /** query: v shows a hidden visit, o is a link for one booking, embed is for inside another website. */
  page(of: Owner, query?: Record<string, string>, me?: string): Reply;
  handle(q: {
    method: string;
    path: string;
    query: Record<string, string>;
    body: unknown;
    owner?: string;
    ip: string;
    base: string;
    name: string;
    quiet?: boolean;
  }): Promise<Reply | null>;
};
type Module = {
  ver(file: string): string;
  /** The key that locks saved passwords. It is made the first time. */
  keyIn(file: string): Buffer;
  appFrom(mail?: string, from?: string, text?: string): App;
  calendar(o: {
    db: DatabaseSync;
    limit: number;
    ice: Ice[];
    key: Buffer;
    site: string;
    app: App;
    invoices?: string;
    helper(owner: string, link: string): string;
    named?(host: string): string;
    /** An email or a text left. */
    used?(owner: string, what: 'mail' | 'text'): void;
    /** What happened outside the calendar, for the programs that listen. */
    outside?(owner: string, event: string, ref: string): { data: object; line: string } | null;
    find(name: string | null, owner?: string): Owner | null;
  }): Calendar;
};

/** The calendar product, or null when its folder is not here. */
export const findCalendar = async (): Promise<Module | null> => {
  const where: string = '../../canopy-calendar/src/calendar.ts';
  try {
    return await import(where);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'ERR_MODULE_NOT_FOUND') {
      throw e;
    }
    return null;
  }
};
