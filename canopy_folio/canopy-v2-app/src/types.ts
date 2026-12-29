/* The shapes that travel between the app, the server and a published page. */
import type { When } from './reads.ts';

export type Tone = 'berry' | 'plum' | 'indigo' | 'blue' | 'teal' | 'forest' | 'amber' | 'ink';
export type Font = 'serif' | 'poster' | 'mono';
export type Status = 'free' | 'busy' | 'away' | 'tables' | 'few' | 'full';
export type Shade = 'light' | 'dark' | 'auto';
export type Round = 'square' | 'soft' | 'round';
export type Edge = 'thin' | 'bold';
export type Room = 'tight' | 'airy';
/** What the cards are made of, and how the top of a photo page is laid out. */
export type Skin = 'matte' | 'glass' | 'paper' | 'wire';
/** How much moves on a page, and what lies quietly over it. */
export type Pace = 'still' | 'lively';
export type Mood = 'grain' | 'drift' | 'dust' | 'foil';
export type Top = 'split' | 'poster' | 'card' | 'rail';
/** A picture: the point that always stays in sight ("40 25", in percent), and what is on it, for people who cannot see it. */
export type Pic = { at?: string; d?: string };

/** A link of the owner's own: the words on the button and where it goes. `until`: the last day it shows, 2027-01-31. */
export type OwnLink = { t: string; u: string; until?: string };
/** Details of one service: what is included, and the price in the owner's words. */
export type Detail = { d?: string; p?: string };
/** A project: name, what was needed, what was done, how it turned out, a picture from `work`, and where all of it can be read. */
export type Project = { t: string; a?: string; b?: string; c?: string; w?: string; u?: string };
/** A moment on the timeline: when, and what happened. */
export type Moment = { y?: string; t: string };

/** A part somebody can add to their page. */
export type BlockKind =
  | 'price'
  | 'pack'
  | 'ask'
  | 'video'
  | 'file'
  | 'say'
  | 'seen'
  | 'count'
  | 'place'
  | 'form'
  | 'feed'
  | 'wall'
  | 'num'
  | 'high'
  | 'note'
  | 'tip'
  | 'news'
  | 'give'
  | 'rate'
  | 'kit'
  | 'home'
  | 'cred'
  | 'week'
  | 'calc'
  | 'area'
  | 'swap'
  | 'demo'
  | 'club'
  | 'pals'
  | 'gig'
  | 'shop'
  | 'cash'
  | 'edge'
  | 'solid';
/** One row of a part: only words, under the short names that rules.ts lists. */
export type Bit = Record<string, string>;
/** `lock`: only people with the code can open it. `when`: only on some days, in some countries or through one link.
    `own`: it has a page of its own, at /name/part. `say`: words that only assistants get. */
export type Block = { k: BlockKind; l: Bit[]; lock?: boolean; when?: When; own?: boolean; say?: string };

/** What somebody sees after they wrote: the owner's own words, and one button. */
export type Foot = { t: string; u?: string };
export type Bye = { d?: string; t?: string; u?: string; g?: string };
/** A post from the owner's channel, blog or podcast. `p`: a small picture that Canopy keeps. `s`: a few words below it, instead of the day. `b`: how it begins, for a newsletter. */
export type Post = {
  t: string;
  u: string;
  at: number;
  p?: string;
  s?: string;
  b?: string;
  /** How often it was watched, when the network says so in public. */
  v?: number;
  /** Its tags, without the #. */
  g?: string[];
};
/** A note in the guest book, and what the owner answered. */
export type Note = { id: string; n: string; t: string; a?: string; at: number };
/** A review by somebody who was really a customer. */
export type Said = {
  n: string;
  t: string;
  r: number;
  at: number;
  /** after a booking that took place */ b?: 1;
};

/** What an owner typed. Private: a number or email here is not public until they choose to show it. */
export type Draft = {
  links: Record<string, string>;
  /** Country, for phone numbers and money. */
  cc: string;
  phone: string;
  call: boolean;
  wa: boolean;
  email: string;
  mail: boolean;
  hours: string;
  line: string;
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
  /** The code that opens the locked parts. */
  pin: string;
  bye: Bye;
  /** Words the guest book never shows. */
  ban: string;
  /** "Put my name on my pictures", and the copy with the name for each picture. */
  mark: boolean;
  marked: Record<string, string>;
  skin: string;
  top: string;
  /** For each picture, under its address. */
  pics: Record<string, Pic>;
  /** Visitors can put prices together and send them as an order. */
  order: boolean;
  /** The owner says: everything shown here was made by people. */
  hand: boolean;
  /** Visitors can applaud projects and notes. */
  clap: boolean;
  /** Which money the prices are in, when they also show in the visitor's own. */
  fx: string;
  /** A map of everything on the page, at /name/map. */
  map: boolean;
  /** Say how fast the owner usually answers, once that is known. */
  fast: boolean;
  /** How much moves, what lies over the page, a font file with its name, and the owner's own style rules. */
  pace: string;
  mood: string;
  /** Stickers, as one line of text. */
  stick: string;
  face: string;
  css: string;
  /** Words at the foot of the page: a company, a licence, a link to the terms. */
  foot?: Foot;
};

/** The part of a draft that visitors may see. */
export type Shown = {
  links: Record<string, string>;
  call: boolean;
  wa: boolean;
  facts: ['Phone' | 'Email' | 'Hours', string][];
  line: string;
  work: string[];
  msg: boolean;
  more: OwnLink[];
  star: string;
  tone: Tone | `#${string}` | '';
  font: Font | '';
  stat: Status | 'auto' | '';
  info: Record<string, Detail>;
  story: Project[];
  path: Moment[];
  badge: string[];
  shade: Shade | '';
  round: Round | '';
  edge: Edge | '';
  room: Room | '';
  extra: Block[];
  bye: Bye;
  skin: Skin | '';
  top: Top | '';
  pics: Record<string, Pic>;
  order: boolean;
  hand: boolean;
  clap: boolean;
  fx: string;
  map: boolean;
  fast: boolean;
  pace: Pace | '';
  mood: Mood | '';
  stick: string;
  face: string;
  css: string;
  /** Words at the foot of the page: a company, a licence, a link to the terms. */
  foot?: Foot;
};
