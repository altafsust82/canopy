/* What the page styles hand to each other. styles.js and worlds.js work these out; the files here only draw. */
import type { Detail } from '../types.ts';

export type TenId =
  | 'leafy-gate'
  | 'string-lights'
  | 'gig-poster'
  | 'wax-seal'
  | 'coffee-counter'
  | 'food-truck'
  | 'name-badge'
  | 'arch-keystone'
  | 'tile-flip'
  | 'grid-portrait';
export type SwipeId = 'cards' | 'deck';
export type DrawnId = TenId | SwipeId;

/** Page, words, quieter words, card, hairline, accent, words on the accent, and what only this style needs. */
export type Palette = [
  page: string,
  ink: string,
  soft: string,
  card: string,
  line: string,
  accent: string,
  onAccent: string,
  extra?: string,
];
/** Makes a colour from lightness, strength and hue. */
export type Mixer = { hex: (light: number, strength: number, hue: number) => string };
export type Palettes = (
  K: Mixer,
  tone: { h: number },
  me: { tone?: string },
) => [light: Palette, dark: Palette];

/** One line people can press: a service, an account, a message. `own` is a link the owner named. */
export type Row = { t: string; u: string; k?: string; i?: string; star?: number; own?: boolean | number };

/** The person or business, as the styles see them. */
export type Me = {
  live?: boolean;
  tone?: string;
  book?: string;
  bookMain?: boolean;
  next?: string;
  info?: Record<string, Detail>;
};

/** What styles.js worked out about this page. */
export type Page = {
  /** Makes text safe to put in a page. */
  E: (text: string) => string;
  /** A link on a published page, or a plain box while somebody edits. */
  T: (url: string, html: string, cls?: string, attributes?: string) => string;
  /** Small icons. */
  I: { GO: string; UP: string };
  me: Me;
  /** Name. */
  n: string;
  kind: string;
  /** The words on the main button. */
  p: { c: string };
  /** Portrait or logo, and photos of the work. */
  face: string;
  work: string[];
  /** Highlighted, services, accounts, and the message row. */
  star: Row[];
  sv: Row[];
  acc: Row[];
  ask: Row | null;
  /** Nothing is offered yet, so accounts become the list. */
  brief: boolean;
  /** Finished HTML: job and town, @name, status, one line, facts, account icons. */
  jb: string;
  un: string;
  pl: string;
  ln: string;
  dl: string;
  icons: string;
  tag: 'h1' | 'h2';
  /** Splits a poster name into lines and says how big it may be. */
  lines: (text: string, width: number, largest: number) => { l: string[]; s: number };
  /** A letter size that shrinks with the page. */
  px: (size: number) => string;
  /** A published page, not a preview. */
  real?: boolean;
  opt: { card?: boolean };
};

/** The small helpers of worlds.js. */
export type Helpers = {
  img: (src: string, cls: string) => string;
  /** The name, at most this big, in this much width. */
  nm: (largest: number, width: number) => string;
  row: (cls: string) => (o: Row) => string;
  serv: (cls: string) => (o: Row) => string;
  saved: (cls: string) => string;
  gal: (photos: string[]) => string;
  /** Finished HTML: main buttons, badges, projects and timeline. */
  acts: string;
  bd: string;
  ex: string;
  book: Row | null;
};
