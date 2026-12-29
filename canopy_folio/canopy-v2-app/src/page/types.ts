/* What goes into drawing a page, and what the styles hand to each other. */
import type { BlockKind, Block, Detail, Moment, Note, OwnLink, Pic, Post, Project, Said } from '../types.ts';
import type { Kind } from './library.ts';

/** Everything about the owner that a page may show. All of it is optional: a page is finished with only a name. */
export type Me = {
  name?: string;
  town?: string;
  photo?: string;
  kind?: Kind | '';
  /** A page of somebody's own. Without it, examples fill the gaps. */
  live?: boolean;
  links?: Record<string, string>;
  more?: OwnLink[];
  call?: boolean;
  wa?: boolean;
  msg?: boolean;
  facts?: [name: string, value: string][];
  line?: string;
  work?: string[];
  offers?: string[];
  info?: Record<string, Detail>;
  star?: string;
  story?: Project[];
  path?: Moment[];
  badge?: string[];
  stat?: string;
  open?: { now: boolean } | null;
  /** Their @name, and how many follow. */
  un?: string;
  fans?: string;
  /** Proof: true for their website, "mail" for a business email. */
  sure?: boolean | 'mail';
  /** Accounts the network itself says are theirs, with numbers when they show them. */
  /** Newer numbers from an open list, in place of the same ones on the page. */
  counts?: { v: string; t: string }[];
  tied?: {
    k: string;
    net: string;
    who: string;
    u: string;
    show: boolean;
    day: number;
    n?: number;
    views?: number;
    rate?: number;
  }[];
  tone?: string;
  font?: string;
  shade?: string;
  round?: string;
  edge?: string;
  room?: string;
  skin?: string;
  top?: string;
  pics?: Record<string, Pic>;
  order?: boolean;
  hand?: boolean;
  /** There is a map of the page. */
  map?: boolean;
  pace?: string;
  mood?: string;
  stick?: string;
  adult?: boolean;
  face?: string;
  css?: string;
  /** Applause: whether visitors can give it, and how much there is for each thing. */
  clap?: boolean;
  claps?: Record<string, Record<string, number>>;
  /** The newest letter of their newsletter, to read before signing up. */
  issue?: Post;
  /** This is the page of one part, not the whole page. */
  only?: BlockKind;
  extra?: Block[];
  /** Newest posts for each address in the "latest" part. */
  posts?: Record<string, Post[]>;
  /** Guest book notes the owner let in, and reviews by real customers. */
  notes?: Note[];
  said?: Said[];
  /** How many are in a group, for each invitation. */
  clubs?: Record<string, { n: number; on: number }>;
  /** The people they recommend, by @name. */
  pals?: Record<string, { n: string; j: string; p: string }>;
  /** How many said they are coming, for each date. */
  going?: Record<string, number>;
  /** Booking: where, whether it is the main button, for which services, and the next free time. */
  book?: string;
  bookMain?: boolean;
  bookTypes?: string[];
  next?: string;
  /** Networks an example page pretends to have. */
  demo?: string[];
};

export type Options = {
  /** A published page: links work. Otherwise a preview that cannot be pressed. */
  real?: boolean;
  /** A small card, loaded late. */
  card?: boolean;
  min?: number;
  url?: string;
  /** Finished HTML above the page: follow and share. */
  top?: string;
  night?: boolean;
  at?: string;
  dock?: boolean;
  /** How to bring a page that is already there up to date. */
  put?: (box: Element | ShadowRoot, html: string) => void;
};

/** What the app wants to know about a page it has just drawn. */
export type Drawn = { button: string; near: string; colors: string[]; mine: boolean };

export type Tint = { h: number; c: string; soft: string; g1: string; g2: string };

/** Makes text safe to put in a page. */
export type Escape = (text: string) => string;
/** A link on a published page, or a plain box while somebody edits. */
export type Maker = (url: string, html: string, cls?: string, attributes?: string) => string;

/** One line people can press: a service, an account, a message. `own` is a link the owner named. */
export type Row = { t: string; u: string; k?: string; i?: string; star?: number; own?: number };

/** What styles.ts worked out about this page, for the styles that share its helpers. */
export type Page = {
  E: Escape;
  T: Maker;
  I: { GO: string; UP: string; TEL: string; SAVE: string };
  me: Me;
  /** Name. */
  n: string;
  kind: string;
  /** The kind of work. */
  name: string;
  /** The words on the main button, and where it goes. `hush`: there is no way to get in touch yet. */
  p: { c: string };
  go: string;
  hush: boolean;
  call: string;
  wa: string;
  /** Portrait or logo, and photos of the work. */
  face: string;
  work: string[];
  /** Highlighted, services, accounts, and the message row. */
  star: Row[];
  sv: Row[];
  acc: Row[];
  ask: Row | null;
  /** The booking row. Without `always`, only when booking is not the main button already. */
  bk: (always: boolean) => Row | null;
  /** Nothing is offered yet, so accounts become the list. */
  brief: boolean;
  /** Finished HTML: job and town, @name, status, one line, facts, account icons. */
  jb: string;
  un: string;
  pl: string;
  ln: string;
  dl: string;
  icons: string;
  /** Finished HTML: badges, projects and timeline. */
  bd: string;
  ex: string;
  tag: 'h1' | 'h2';
  /** The icon of a network. */
  ic: (id: string) => string;
  /** One service, which opens when it has details. */
  service: (o: Row, cls: string, arrow?: string) => string;
  /** The "Save contact" button: empty when there is nothing to save. */
  save: (cls: string) => string;
  /** One photo of the work, which opens large on a published page. */
  shot: (src: string, i: number, cls?: string) => string;
  fact: (f: [string, string]) => string;
  /** Splits a poster name into lines and says how big it may be. */
  lines: (text: string, width: number, largest: number) => { l: string[]; s: number };
  /** A letter size that shrinks with the page. */
  px: (size: number) => string;
  /** The same for the name: at most this big, in this much width. */
  thin: (largest: number, width: number) => string;
  real?: boolean;
  opt: Options;
};
