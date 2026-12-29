/* Everything the app knows right now, and what was kept from last time. */
import { CC } from '../rules.ts';
import * as Rules from '../rules.ts';
import type { Saved, State, Who } from './types.ts';
import { $ } from './dom.ts';

export const TABLES: readonly string[] = Rules.TABLES;

export const J = CANOPY.jobs;

export const G = CANOPY.groups;

export const FIRST = ['Photographer', 'Lawyer', 'Hairdresser', 'Web designer', 'Baker'];

export const HOME: [cls: string, job: string][] = [
  ['a', 'Art gallery'],
  ['b', 'Plumber'],
  ['m', 'Influencer'],
  ['c', 'Baker'],
  ['d', 'Hairdresser'],
];

export const S: State = {
  step: 'ask',
  q: '',
  job: '',
  look: 0,
  name: '',
  town: '',
  photo: '',
  user: null,
  page: null,
  with: [],
  ties: [],
  mind: false,
  cards: [],
  places: null,
  tieOpen: '',
  base: '',
  acc: 'up',
  word: '',
  kind: '',
  group: -1,
  hit: -1,
  view: 'draft',
  for: '',
  on: [],
  own: [],
  more: false,
  list: false,
  links: {},
  part: 'social',
  seen: false,
  cc: '',
  phone: '',
  call: false,
  wa: false,
  email: '',
  mail: false,
  mode: '',
  box: '',
  picks: [],
  nets: false,
  line: '',
  hours: '',
  work: [],
  msg: true,
  handle: '',
  idea: '',
  qs: 0,
  msgs: null,
  mf: 'ask',
  mq: '',
  mo: '',
  dealTo: null,
  mb: false,
  ready: [],
  rn: null,
  rx: false,
  calls: null,
  chk: {},
  people: null,
  tab: 'following',
  crowd: null,
  post: null,
  nw: { subject: '', body: '', url: '', label: '' },
  mt1: '',
  follow: '',
  lk: false,
  chg: false,
  more_: [],
  star: '',
  tone: '',
  font: '',
  stat: '',
  ai: true,
  shy: false,
  less: false,
  adult: false,
  ticket: '',
  spare: false,
  lock: null,
  shorts: null,
  parts: null,
  pals: null,
  event: '',
  one: null,
  hint: '',
  terms: {},
  mute: [],
  sees: null,
  tmo: false,
  seeing: false,
  mi: -1,
  mt: '',
  mu: '',
  ml: '',
  got: null,
  bus: [],
  brought: null,
  five: false,
  bk: '',
  told: '',
  sites: null,
  bg: '',
  hot: false,
  drop: {},
  days: 7,
  num: null,
  chat: [],
  info: {},
  story: [],
  path: [],
  badge: [],
  shade: '',
  round: '',
  edge: '',
  room: '',
  skin: '',
  top: '',
  pics: {},
  order: false,
  hand: false,
  clap: false,
  fx: '',
  map: false,
  fast: false,
  pace: '',
  mood: '',
  stick: '',
  sko: false,
  face: '',
  css: '',
  copies: null,
  bits: null,
  stock: null,
  shelf: '',
  care: null,
  cares: 0,
  pages: null,
  team: null,
  pgo: '',
  pgq: '',
  fold: '',
  many: false,
  sel: [],
  pgp: '',
  pgadd: false,
  pgall: false,
  heat: false,
  rooms: null,
  evs: null,
  evt: null,
  extra: [],
  pin: '',
  bye: {},
  ban: '',
  posts: {},
  clubs: {},
  recs: {},
  qp: '',
  blk: '',
  form: null,
  feel: '',
  tool: 'looks',
  fit: false,
  pub: false,
  sh: '',
  code: '',
  mark: false,
  marked: {},
  markBy: '',
  bp: '',
  bh: '',
  bt: '',
  pastes: false,
};

/** Values that more than one part of the app changes. */
export const now = {
  kept: null as Saved | null,
  still: false,
};

/** The page of somebody else that this tab works on. Only this tab, so two pages can be open side by side. */
export const FORKEY = 'canopy-for';
export const FOR = (() => {
  try {
    return sessionStorage.getItem(FORKEY) || '';
  } catch {
    return '';
  }
})();
export const KEY = FOR ? 'canopy-draft-' + FOR : 'canopy-draft';

try {
  now.kept = JSON.parse(localStorage.getItem(KEY) || 'null');
} catch {}

export const WEB = /^http/.test(location.protocol);

/* phone numbers: the country comes from the browser, and a typed + wins over it */
S.cc = (() => {
  const r = (navigator.language || '').split('-').pop()!.toUpperCase();
  return CC[r] ? r : 'US';
})();

export const tint = (n: string) => [...n].reduce((a, c) => a + c.charCodeAt(0), 0) % 4;

export const who = ((): Who | null => {
  try {
    return JSON.parse($('#who')!.textContent);
  } catch {
    return null;
  }
})();
