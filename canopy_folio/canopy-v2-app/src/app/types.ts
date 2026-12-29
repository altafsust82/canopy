/* What the app holds while somebody works on their page, and what the server tells it. */
import type { Terms } from '../terms.ts';
import type { Kind } from '../page/library.ts';
import type { Me } from '../page/types.ts';
import type {
  Block,
  BlockKind,
  Bye,
  Foot,
  Detail,
  Moment,
  Note,
  OwnLink,
  Pic,
  Post,
  Project,
  Said,
} from '../types.ts';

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
  | 'speak'
  | 'keep'
  | 'inbox'
  | 'people'
  | 'stats'
  | 'code'
  | 'meet'
  | 'rename'
  | 'ai'
  | 'cal'
  | 'auto'
  | 'news'
  | 'write'
  | 'mailbox'
  | 'copies'
  | 'rooms'
  | 'pages'
  | 'page1'
  | 'events'
  | 'event';

/** An event with badges, and one guest. `own`: the private link, until the badge leads to a page. */
export type Event1 = { id: string; name: string; day: string; place: string; n: number; claimed: number };
export type Seat1 = {
  code: string;
  name: string;
  job: string;
  firm: string;
  claimed: boolean;
  slug: string;
  badge: string;
  own: string;
};
/** A page somebody put aside, to use again. */
export type Copy1 = {
  id: string;
  name: string;
  at: number;
  auto: boolean;
  same: boolean;
  look: string;
  job: string;
  photo: string;
  line: string;
  /** A page as it was published, and what was new then. */
  past?: boolean;
  new?: string[];
};
/** A draft shown to somebody, with the notes they left. */
export type Room1 = {
  code: string;
  name: string;
  at: number;
  opened: number;
  last: number;
  okay?: string;
  okayAt?: number;
  changed?: boolean;
  pins: { id: string; at: string; body: string; name: string; made: number; done: boolean }[];
};
export type NewsDraft = { subject: string; body: string; url: string; label: string };
/** Everything about letters: what they leave with, what leaves by itself, who wants news, and what was sent. */
export type Post1 = {
  can: boolean;
  ways: { mail: '' | 'app' | 'own'; from: string; text: '' | 'app' | 'own'; me: string } | null;
  auto: {
    hello: boolean;
    words: string;
    texts: boolean;
    tell: boolean;
    sure: boolean;
    week: boolean;
    place: string;
  };
  /** The first answer when somebody wrote none of their own. */
  said: string;
  err: string;
  draft: NewsDraft | null;
  most: number;
  subs: {
    id: string;
    reply: string;
    name: string;
    state: 'wait' | 'yes' | 'no' | 'bad';
    via: string;
    at: number;
    asked: number;
    yes: number;
    no: number;
  }[];
  letters: (NewsDraft & {
    id: string;
    at: number;
    state: 'send' | 'done' | 'stop';
    total: number;
    sent: number;
    bad: number;
  })[];
};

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
  skin: string;
  top: string;
  pics: Record<string, Pic>;
  order: boolean;
  hand: boolean;
  clap: boolean;
  fx: string;
  map: boolean;
  fast: boolean;
  pace: string;
  mood: string;
  stick: string;
  face: string;
  css: string;
  foot?: Foot;
  terms: Terms;
  extra: Block[];
  pin: string;
  bye: Bye;
  ban: string;
  ai: boolean;
  shy: boolean;
  /** Only for adults: visitors say so first. */
  adult?: boolean;
  less?: boolean;
  hint?: string;
  mute?: string[];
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
  /** Accounts elsewhere that are connected. `again`: they took our access away. */
  ties: (NonNullable<Me['tied']>[number] & { again: boolean })[];
  /** A code after the password is on, and the devices with a passkey. */
  steps: boolean;
  keys: { id: string; name: string; at: number }[];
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
  /** Notes on a shared draft that the owner has not seen. */
  talked?: number;
  /** How fast they usually answer, once that is known. */
  quick?: string;
  /** Which parts people looked at in the last 30 days, once enough came. */
  read?: Read;
  /** Assistants act unusually in the last hour. */
  odd?: { why: 'many' | 'fail'; n: number; who: string };
  /** How many messages became work. */
  won: number;
  /** Notes and reviews that wait for a yes, and people on a waiting list who were not told yet. */
  wait: number;
  joined: number;
  /** What came in from others and shows on the page. */
  alive: {
    posts?: Record<string, Post[]>;
    clubs?: State['clubs'];
    pals?: State['recs'];
    going?: Record<string, number>;
    issue?: Post;
    claps?: Record<string, Record<string, number>>;
    tied?: Me['tied'];
    counts?: Me['counts'];
    air?: { u: string; t: string; until: number };
    notes?: Note[];
    said?: Said[];
    /** Lists of posts that stopped answering, and when they last did. */
    stuck?: { u: string; good: number }[];
  };
};
/** Who is here. Most answers of the server carry it. */
export type Who = {
  user: Account | null;
  page: Mine | null;
  follows?: number;
  with?: { id: string; name: string }[];
  /** Accounts elsewhere this Canopy can connect. */
  ties?: { id: string; name: string }[];
  /** This Canopy can ask Claude for help with words. */
  mind?: boolean;
  /** Wallets it can make a card for. */
  cards?: ('apple' | 'google')[];
  base?: string;
  /** Versions of the calendar's files. */
  calv?: { css: string; js: string };
  /** Set when the answer is about a page of somebody else. */
  care?: Care;
  /** How many pages they look after. */
  cares?: number;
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
  /** Tags, one on each line. */
  tags: string;
  /** A request form: which one, the questions with their answers, the day they ask for and whether something is on it already. */
  form: string;
  answers: [question: string, answer: string][];
  day: string;
  busy?: boolean;
  held?: boolean;
  /** The advert or post they came through, the assistant that wrote it, and what they agreed to. */
  camp: string;
  bot: string;
  okay: string;
  /** Files they sent. */
  files?: { id: string; kind: 'jpg' | 'png' | 'pdf'; size: number }[];
  /** It holds words that try to steer an assistant. */
  warn?: boolean;
  /** A link for a review was made, and whether they wrote one. */
  asked?: 0 | 1 | 2;
  /** Where their order is, and the private link that says so. */
  parcel?: { state: string; url: string; note: string; link: string; at: number; file: string; free: number };
  /** An answer being written, before it is sent. */
  txt?: string;
};
export type Stage = '' | 'new' | 'talk' | 'quote' | 'won';
/** An answer somebody uses again and again. */
export type Ready = { id: string; name: string; body: string };
/** The page as assistants get it, and the parts that can be kept back. */
export type Sees = { data: object; parts: { id: string; n: number; on: boolean }[] };
/** Something an assistant did on the page. */
export type Asked = { at: number; who: string; tool: string; ok: number };
export type Someone = { name: string; un: string; job: string; photo: string; at: number };
/** What waits for the owner's yes, and who is on a list. */
export type Crowd = {
  notes: { id: string; name: string; body: string; answer: string; at: number; shown: number }[];
  joins: { id: string; what: string; name: string; reply: string; at: number; told: number }[];
  reviews: {
    id: string;
    name: string;
    body: string;
    stars: number;
    asked: number;
    at: number;
    shown: number;
  }[];
};
export type People = { following: Someone[]; followers: Someone[]; all: number };
export type Role = 'owner' | 'admin' | 'editor' | 'reviewer' | 'reader';
export type Care = {
  id: string;
  role: Role;
  ask?: string;
  askAt?: number;
  until?: number;
  away?: boolean;
  held?: boolean;
};
/** One of the pages they look after. */
export type Page1 = {
  id: string;
  name: string;
  job: string;
  town: string;
  photo: string;
  slug: string;
  live: boolean;
  changed: boolean;
  mine: boolean;
  role: Role;
  folder: string;
  away: boolean;
  ask?: string;
  until?: number;
  views: number;
  taps: number;
  msgs: number;
  unread: number;
  calls: number;
  books: number;
  won: number;
  held: boolean;
};
export type Did = { who: string; what: string; at: number; page?: string };
export type Pages = { pages: Page1[]; feed: Did[] };
export type Team = {
  id: string;
  role: Role;
  people: { id: string; name: string; role: Role; me: boolean }[];
  keys: { code: string; role: string; url: string; pages: number }[];
  report: string;
  mail: string;
  foot?: Foot;
  feed: Did[];
};
export type Read = { n: number; l: { k: string; seen: number; taps: number }[] };
/** A part kept to use again. */
export type Bit1 = { id: string; name: string; k: BlockKind; n: number; at: number };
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
  /** What came in through links that an assistant prepared. */
  helped: { msgs: number; books: number; sum: number };
  /** Day by day, and what each service brought in. */
  lines?: { views: number[]; taps: number[]; touch: number[] };
  /** n: how many jobs. cost: what one of them costs the owner. */
  earned?: { t: string; sum: number; n: number; cost: number }[];
  /** What led to messages and bookings: a post, an advert or a website. */
  led?: { t: string; views: number; msgs: number; books: number; sum: number }[];
  top: { label: string; n: number }[];
  from: { label: string; n: number }[];
  /** Adverts and posts, from the end of their addresses. */
  camps: { label: string; n: number }[];
  /** Visits by people, and what assistants asked. */
  each: [day: string, people: number, bots: number][];
  bots: number;
  /** Which parts people looked at, of the visits that stayed a moment. */
  read?: Read;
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
  /** What each of those pictures is called. */
  names?: string[];
  /** When the copy of an old site was saved. */
  saved?: number;
  path?: { y: string; t: string }[];
  badge?: string[];
  story?: { t: string; b: string }[];
  /** Lists that keep themselves up to date: projects at GitHub, published work at ORCID, new music. */
  feeds?: { u: string; t: string; posts: Post[] }[];
  /** What customers said, and the stars, from Google. */
  said?: { d: string; t: string; s: string; r: number }[];
  score?: { s: string; v: string; n: string; u: string };
  /** How often published work is cited, and with whom they write, from OpenAlex. */
  nums?: { v: string; t: string }[];
  mates?: string;
  /** The pages it was read from, and which of them gave each item. */
  src?: string[];
  from?: Record<string, number>;
  /** What another of the pages says instead. */
  alts?: Partial<Record<'name' | 'line' | 'town' | 'mail' | 'tel', { v: string; i: number }[]>>;
  /** Pages that did not open. `link`: added as a link only. */
  missed?: { u: string; link: boolean }[];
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
  skin: string;
  top: string;
  services: string[];
  books: boolean;
};

/** The small forms: details of a service, a project, a moment, a badge. */
export type FormKind = 'info' | 'story' | 'path' | 'badge' | 'pic' | BlockKind;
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
  ties: { id: string; name: string }[];
  mind: boolean;
  cards: ('apple' | 'google')[];
  /** Places of a business on Google to choose from, and which connected account is open. */
  places: { id: string; t: string; a: string }[] | null;
  tieOpen: string;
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
  /** Whoever the next proposal is for. */
  dealTo: Message | null;
  mb: boolean;
  ready: Ready[];
  /** The name of a ready answer being saved, or null. `rx`: taking some away. */
  rn: string | null;
  rx: boolean;
  calls: Asked[] | null;
  /** What the link check found, by address. */
  chk: Record<string, string>;
  people: People | null;
  tab: 'following' | 'followers' | 'lists' | 'notes' | 'reviews';
  crowd: Crowd | null;
  /** News and letters that leave by themselves. */
  post: Post1 | null;
  /** The news somebody is writing. */
  nw: NewsDraft;
  /** Messages: only those with this tag. */
  mt1: string;
  chg: boolean;
  more_: OwnLink[];
  star: string;
  tone: string;
  font: string;
  stat: string;
  ai: boolean;
  shy: boolean;
  /** For assistants: only hours and forms, what they should know, and parts they do not get. */
  less: boolean;
  /** Everything with the person whose message is open. */
  one: {
    id: string;
    all: boolean;
    list: { at: number; k: string; t: string; s?: string; id?: string }[];
    since: number;
    ways: string[];
    maybe: { name: string; reply: string; n: number }[];
  } | null;
  hint: string;
  /** What assistants keep to when somebody asks for a price. */
  terms: Terms;
  mute: string[];
  adult: boolean;
  /** Signing in: the ticket for the second step, and a spare code instead. */
  ticket: string;
  spare: boolean;
  /** What is being set up: the code for the app, or the spare codes to save. */
  lock: { url?: string; secret?: string; spares?: string[] } | null;
  /** Short links, colours found in their pictures, and the event they are at. */
  shorts: { code: string; url: string; n: number }[] | null;
  /** What can be shared on its own: every service and every part. */
  parts: SharePart[] | null;
  pals: string[] | null;
  event: string;
  /** The page as assistants get it, and whether that list is open. */
  sees: Sees | null;
  seeing: boolean;
  tmo: boolean;
  /** The link being written: which one, its words, its address. */
  mi: number;
  mt: string;
  mu: string;
  /** Its last day, or ''. */
  ml: string;
  got: Found | null;
  /** More links to bring over together with the one in the box. */
  bus: string[];
  /** Services that were brought over, kept until a look is chosen. */
  brought: { t: string; p?: string }[] | null;
  /** Five looks to choose from instead of three. */
  five: boolean;
  /** Which way of bringing a page is open, and the name of the old Google site. */
  bk: '' | 'google' | 'cv' | 'cards' | 'told';
  /** What they said or typed to start a page. */
  told: string;
  /** Projects found on their own website, before they choose. */
  sites: { t: string; b: string; u: string; pic: string; on: boolean }[] | null;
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
  skin: string;
  top: string;
  pics: Record<string, Pic>;
  order: boolean;
  hand: boolean;
  clap: boolean;
  fx: string;
  map: boolean;
  fast: boolean;
  pace: string;
  mood: string;
  stick: string;
  /** The box with stickers is open. */
  sko: boolean;
  face: string;
  css: string;
  foot?: Foot;
  copies: Copy1[] | null;
  bits: Bit1[] | null;
  /** Pictures a team shares, and the one that is open. */
  stock: Shared[] | null;
  shelf: string;
  /** Set while the page of somebody else is open. */
  care: Care | null;
  /** How many pages they look after. */
  cares: number;
  pages: Pages | null;
  team: Team | null;
  /** Which page is open, what is looked for, and which folder. */
  pgo: string;
  pgq: string;
  fold: string;
  many: boolean;
  sel: string[];
  pgp: '' | 'style' | 'fold' | 'team';
  pgadd: boolean;
  pgall: boolean;
  /** Show on the preview how many people see each part. */
  heat: boolean;
  rooms: Room1[] | null;
  evs: Event1[] | null;
  evt: { event: Event1; seats: Seat1[] } | null;
  /** The parts they added, the code for private ones, and which part is open in the editor. */
  extra: Block[];
  pin: string;
  bye: Bye;
  ban: string;
  /** Newest posts that were looked up while editing. */
  posts: Record<string, Post[]>;
  clubs: Record<string, { n: number; on: number }>;
  recs: Record<string, { n: string; j: string; p: string }>;
  /** The QR code of one part, or of the whole page. */
  qp: BlockKind | '';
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
    only?: 'reach';
    head?: Record<string, string>;
    deal?: { name: string; reply: string; title?: string };
    dealt?: (link: string) => void;
    review?: (booking: string) => Promise<string>;
  },
) => void;
declare global {
  var CanopyDesk: Desk | undefined;
  /** Writes NFC tags. Only some phones have it. */
  var NDEFReader:
    (new () => { write(o: { records: { recordType: string; data: string }[] }): Promise<void> }) | undefined;
}

/** A service or a part of the page with an address and a picture of its own. */
export type SharePart = {
  key: string;
  t: string;
  small: string;
  d: string;
  w?: string;
  id?: string;
  sign: string;
  /** Whether its picture is drawn and right. */
  had: boolean;
  card: string;
};
export type Shared = { id: string; name: string; at: number; mine: boolean };
