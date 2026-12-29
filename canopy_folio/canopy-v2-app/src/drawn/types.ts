/* The drawn styles. src/page/ works out what a page holds; the files here only draw it. */
import type { Me, Page, Row, Tint } from '../page/types.ts';

export type { Page, Row };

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
/** The second ten. */
export type NextId =
  | 'terminal'
  | 'home-screen'
  | 'pop-up-book'
  | 'film-strip'
  | 'black-varnish'
  | 'pipe-run'
  | 'painted-sign'
  | 'veg-crate'
  | 'ledger-lines'
  | 'panel-grid';
/** The last four of the older designs. */
export type LastId = 'two-tabs' | 'small-site' | 'cut-steel' | 'block-bento';
/** New in the second release. */
export type FiveId = 'white-room' | 'swiss-poster' | 'parchment' | 'tube-amp' | 'neon-lime';
/** New in the third release. */
export type TrioId = 'first-edition' | 'pegboard' | 'river-stones';
export type SwipeId = 'cards' | 'deck';
export type DrawnId = TenId | NextId | LastId | FiveId | TrioId | SwipeId;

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
export type Palettes = (K: Mixer, tone: Tint, me: Me) => [light: Palette, dark: Palette];

/** The small helpers of page/four.ts. */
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
