/* What the app holds while somebody works on their page, and what the server tells it. */
import type { Kind } from '../page/library.ts';
import type { Block, BlockKind, Detail, Moment, OwnLink, Project } from '../types.ts';

/** The screens. */
export type Step =
  | 'ask'
  | 'jobs'
  | 'look'
  | 'draft'
  | 'publish'
  | 'account'
  | 'done'
  | 'home'
  | 'me'
  | 'which'
  | 'bring'
  | 'bringing'
  | 'keep'
  | 'inbox'
  | 'people'
  | 'stats'
  | 'code'
  | 'rename'
  | 'ai'
  | 'cal';

/** A page as it is saved. Pages saved by older versions of Canopy may miss some of it. */
export type Saved = {
  job: string;
  look: string;
  about: Kind | '';
  name: string;
  town: string;
  photo: string;
  /** null: they have not chosen yet. */
  services: string[] | null;
  own: string[];
  line: string;
  hours: string;
  work: string[];
  msg: boolean;
  more: OwnLink[];
  star: string;
  tone: string;
  font: string;
  stat: string;
  info: Record<string, Detail>;
  story: Project[];
  path: Moment[];
  badge: string[];
  shade: string;
  round: string;
  edge: string;
  room: string;
  extra: Block[];
  pin: string;
  ai: boolean;
  shy: boolean;
  mark: boolean;
  marked: Record<string, string>;
  markBy: string;
  links: Record<string, string>;
  cc: string;
  phone: string;
  call: boolean;
  wa: boolean;
  email: string;
  mail: boolean;
  list: boolean;
  /** Only on this device: whose page it is, which save it came from, and whether the account still needs it. */
  who?: string;
  rev?: number;
  todo?: boolean;
  /** From the first version: one way to get in touch, and whether to show it. */
  reach?: string;
  show?: boolean;
};

export type Account = {
  id: string;
  email: string;
  password: boolean;
  seats: number;
  linked: string[];
  /** The first year of Canopy Pro is promised to them. */
  pro?: boolean;
};
/** Somebody's page, as the server knows it. */
export type Mine = {
  draft: Saved;
  rev: number;
  slug: string;
  url: string;
  live: boolean;
  /** The draft is newer than what visitors see. */
  changed: boolean;
  msgs: number;
  unread: number;
  fans: number;
  cal: {
    on: boolean;
    open: { now: boolean } | null;
    types: string[];
    news: number;
    next: number;
    /** When the next visit is, in short words. */
    first: string;
    soon: string;
  } | null;
  /** Their website is proved: by a code on it, or by a business email. */
  sure: boolean | 'mail';
  week: number[];
  /** Messages without an answer, and answered ones that may need a reminder. */
  late: number;
  poke: number;
  /** Links on the list of harmful websites. */
  bad: string[];
  /** How often assistants came in the last 7 days. */
  bots: number;
  /** How many messages became work. */
  won: number;
};
/** Who is here. Most answers of the server carry it. */
export type Who = {
  user: Account | null;
  page: Mine | null;
  follows?: number;
  with?: { id: string; name: string }[];
  base?: string;
  /** Versions of the calendar's files. */
  calv?: { css: string; js: string };
};
export type Message = {
  id: string;
  name: string;
  reply: string;
  body: string;
  about: string;
  at: number;
  read: number;
  done: number;
  won: number;
  sent: number;
  nudged: number;
  /** When they need it, where they came from, and how promising it looks. Finished and answered ones have no heat. */
  soon: string;
  via: string;
  heat?: 'hot' | 'warm' | 'cool';
  why?: string[];
  /** Only the owner sees these: a note, when it comes back, and how far it is. */
  note: string;
  later: number;
  stage: Stage;
  /** An answer being written, before it is sent. */
  txt?: string;
};
export type Stage = '' | 'new' | 'talk' | 'quote' | 'won';
/** An answer somebody uses again and again. */
export type Ready = { id: string; name: string; body: string };
/** Something an assistant did on the page. */
export type Asked = { at: number; who: string; tool: string; ok: number };
export type Someone = { name: string; un: string; job: string; photo: string; at: number };
export type People = { following: Someone[]; followers: Someone[]; all: number };
export type Numbers = {
  days: number;
  views: number;
  taps: number;
  /** Messages, bookings, calls and emails together. */
  touch: number;
  msgs: number;
  books: number;
  direct: number;
  paid: { n: number; sum: number };
  top: { label: string; n: number }[];
  from: { label: string; n: number }[];
  /** Visits by people, and what assistants asked. */
  each: [day: string, people: number, bots: number][];
  bots: number;
};
/** What was found on a page they bring over. */
export type Found = {
  feel: string;
  name: string;
  line: string;
  job: string;
  nets: Record<string, string>;
  more: OwnLink[];
  mail: string;
  tel: string;
  photo: string;
  /** Links left out because they are harmful. */
  left: number;
  /** What a business had on Google, or somebody has in their CV. */
  town?: string;
  hours?: string;
  own?: { t: string; p?: string }[];
  pics?: string[];
  /** When the copy of an old site was saved. */
  saved?: number;
  path?: { y: string; t: string }[];
  badge?: string[];
  story?: { t: string; b: string }[];
  /** They came from Buffer: a code for a free first year. */
  perk?: string;
  /** It comes from a CV: show five looks. */
  cv?: boolean;
};

/** Somebody's page to start from: only its looks and usual services. */
export type Like = {
  un: string;
  job: string;
  look: string;
  tone: string;
  font: string;
  shade: string;
  round: string;
  edge: string;
  room: string;
  services: string[];
  books: boolean;
};

/** The small forms: details of a service, a project, a moment, a badge. */
export type FormKind = 'info' | 'story' | 'path' | 'badge' | BlockKind;
/** Which one is open, for which row, and what is typed so far. */
type Typed = Record<string, string | undefined>;
export type Form = { k: 'info'; i: string; v: Typed } | { k: Exclude<FormKind, 'info'>; i: number; v: Typed };

/** Everything the screens are drawn from. */
export type State = {
  step: Step;
  /** What was typed in the first question, and the work it became. */
  q: string;
  job: string;
  /** The last work that was opened, to notice a change. */
  shown?: string;
  /** Which look, counted in looks(). `lk`: all looks are open, not only the first three. */
  look: number;
  lk: boolean;
  feel: string;
  name: string;
  town: string;
  photo: string;
  /** person, business or both; '' follows the work. */
  kind: Kind | '';
  user: Account | null;
  page: Mine | null;
  with: { id: string; name: string }[];
  base: string;
  follows?: number;
  /** Save over what another device saved. */
  force?: boolean;
  /** Sign in or sign up, the sentence above it, and what happens afterwards. */
  acc: string;
  word: string;
  after?: string;
  follow: string;
  /** The first question: open group and marked answer. */
  group: number;
  hit: number;
  view: string;
  /** For which work the services below were set. */
  for: string;
  on: string[];
  own: string[];
  more: boolean;
  /** Listed in the directory. */
  list: boolean;
  links: Record<string, string>;
  /** Which part of the editor is open, and whether the services were seen. */
  part: string;
  seen: boolean;
  cc: string;
  phone: string;
  call: boolean;
  wa: boolean;
  email: string;
  mail: boolean;
  /** The one box: what it asks for, what is in it, the networks ticked, all networks shown. */
  mode: string;
  box: string;
  picks: string[];
  nets: boolean;
  line: string;
  hours: string;
  work: string[];
  msg: boolean;
  /** The @name they typed, and the one Canopy suggests. */
  handle: string;
  idea: string;
  /** Style of the QR poster. */
  qs: number;
  msgs: Message[] | null;
  /** Messages: which pile, what is searched, which one is open, and the board instead of the list. */
  mf: 'ask' | 'wait' | 'later' | 'done';
  mq: string;
  mo: string;
  mb: boolean;
  ready: Ready[];
  /** The name of a ready answer being saved, or null. `rx`: taking some away. */
  rn: string | null;
  rx: boolean;
  calls: Asked[] | null;
  /** What the link check found, by address. */
  chk: Record<string, string>;
  people: People | null;
  tab: 'following' | 'followers';
  chg: boolean;
  more_: OwnLink[];
  star: string;
  tone: string;
  font: string;
  stat: string;
  ai: boolean;
  shy: boolean;
  /** The link being written: which one, its words, its address. */
  mi: number;
  mt: string;
  mu: string;
  /** Its last day, or ''. */
  ml: string;
  got: Found | null;
  /** Services that were brought over, kept until a look is chosen. */
  brought: { t: string; p?: string }[] | null;
  /** Five looks to choose from instead of three. */
  five: boolean;
  /** Which way of bringing a page is open, and the name of the old Google site. */
  bk: '' | 'google' | 'cv' | 'cards';
  bg: string;
  /** Messages: the most promising first. */
  hot: boolean;
  drop: Record<string, number>;
  days: number;
  num: Numbers | null;
  chat: [who: string, text: string][];
  info: Record<string, Detail>;
  story: Project[];
  path: Moment[];
  badge: string[];
  shade: string;
  round: string;
  edge: string;
  room: string;
  /** The parts they added, the code for private ones, and which part is open in the editor. */
  extra: Block[];
  pin: string;
  blk: BlockKind | '';
  form: Form | null;
  /** Choosing a look: open tool, whole pages at once, and the public view. */
  tool: 'looks' | 'tone' | 'font' | 'shape' | 'you';
  fit: boolean;
  pub: boolean;
  /** The sheet: its height as a part of the window, or 'low'. */
  sh: number | 'low' | '';
  code: string;
  mark: boolean;
  marked: Record<string, string>;
  markBy: string;
  /** Bringing a page over: pasted text, saved page, address. */
  bp: string;
  bh: string;
  bt: string;
  bu?: string;
  pastes: boolean;
  tapb?: number;
  /** The page as it was when they went to look at other looks. */
  was?: Saved | null;
  login?: string;
};

/** The calendar's own screens, which it loads itself. */
export type Desk = (
  place: HTMLElement,
  o: {
    who: string;
    types: string[];
    link: string;
    cash: (n: number) => string;
    /** The money new prices start in, "GBP". */
    money: string;
    amount: (typed: unknown) => number;
    changed: () => void;
  },
) => void;
declare global {
  var CanopyDesk: Desk | undefined;
  /** Writes NFC tags. Only some phones have it. */
  var NDEFReader:
    (new () => { write(o: { records: { recordType: string; data: string }[] }): Promise<void> }) | undefined;
}
