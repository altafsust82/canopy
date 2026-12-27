/* Only known fields, in known shapes and sizes, are ever stored, and only the public part of them is ever shown. */
import { IDS } from '../src/page/index.ts';
import { network, profiles } from '../src/page/library.ts';
import * as R from '../src/rules.ts';
import type { Bit, Block, Detail, Draft, OwnLink, Shown } from '../src/types.ts';

/** A draft as it is kept. */
export type Kept = Draft & {
  job: string;
  look: string;
  about: 'person' | 'business' | 'both';
  name: string;
  town: string;
  photo: string;
  /** null: they have not chosen yet. */
  services: string[] | null;
  /** Services they typed themselves. */
  own: string[];
  ai: boolean;
  shy: boolean;
  markBy: string;
  list: boolean;
};
/** What visitors, search engines and assistants may see. */
export type Public = Omit<Shown, 'extra'> &
  Pick<Kept, 'job' | 'look' | 'about' | 'name' | 'town' | 'photo' | 'ai' | 'shy' | 'list'> & {
    services: string[];
    /** Left out when there is nothing, so pages from before stay the same. Locked parts and the code are for the server only: `kind()` takes them out before anybody sees the page. */
    extra?: Block[];
    pin?: string;
  };

/** The photo page and the full styles. The others are older designs. */
export const whole = (look: string): boolean => look === 'photo' || IDS.includes(look);
let known: Set<string> | undefined;
/** A page can keep the name of an older design that is no longer offered. */
export const offered = (look: string): boolean =>
  (known ??= new Set(['photo', ...IDS, ...profiles().D!.map((d) => d.id)])).has(look);

/** A web address for an account, or nothing when it does not lead to that network. */
export const safe = (net: string, typed: string): string => {
  const s = network(net);
  const u = net === 'web' ? profiles().reachBy('web', typed) : s ? profiles().address(s, typed) : '';
  try {
    return /^https?:$/.test(new URL(u).protocol) ? u : '';
  } catch {
    return '';
  }
};

/* never cut an emoji in half: half of one breaks links and the page */
export const cut = (v: string, n: number): string =>
  v
    .slice(0, n)
    .toWellFormed()
    .replace(/\ufffd$/, '');
/** One line of text. */
export const str = (v: unknown, n: number): string =>
  typeof v === 'string'
    ? cut(
        v
          .replace(/\s+/g, ' ')
          .replace(/[\p{Cc}\p{Cf}]/gu, '')
          .trim(),
        n,
      )
    : '';
/** 2027-01-31, and a day that exists. */
const isDay = (v: string): boolean =>
  /^20\d\d-\d\d-\d\d$/.test(v) && !!Date.parse(v) && new Date(v).toISOString().slice(0, 10) === v;
const list = (v: unknown, n: number): string[] =>
  Array.isArray(v) ? [...new Set(v.map((x) => str(x, 40)).filter(Boolean))].slice(0, n) : [];
const more = (v: unknown): OwnLink[] => {
  const o: OwnLink[] = [];
  const t = new Set<string>();
  for (const m of Array.isArray(v) ? v.slice(0, 24) : []) {
    const n = str(m?.t, 40);
    const u = str(m?.u, 500);
    const full = /^https?:\/\//i.test(u) ? u : 'https://' + u;
    if (!n || !u || t.has(n) || R.risky(full)) {
      continue;
    }
    const until = typeof m.until === 'string' && isDay(m.until) ? m.until : '';
    try {
      o.push({ t: n, u: new URL(full).href, ...(until ? { until } : {}) });
      t.add(n);
    } catch {}
    if (o.length === 12) {
      break;
    }
  }
  return o;
};
/** Text that may have several lines. */
const words = (v: unknown, n: number): string =>
  typeof v === 'string'
    ? cut(
        v
          .replace(/\r\n?/g, '\n')
          .replace(/[^\P{Cc}\n]|\p{Cf}/gu, '')
          .replace(/[^\S\n]+/g, ' ')
          .replace(/\n{3,}/g, '\n\n')
          .trim(),
        n,
      )
    : '';
const each = <T extends { t: string }>(v: unknown, n: number, f: (x: any) => T): T[] =>
  Array.isArray(v)
    ? v
        .slice(0, n * 2)
        .map((x) => (x && typeof x === 'object' ? f(x) : null))
        .filter((x): x is T => !!x?.t)
        .slice(0, n)
    : [];
const one = <T>(l: readonly T[], v: any): T | '' => (l.includes(v) ? v : '');
const info = (v: any): Record<string, Detail> => {
  const o: Record<string, Detail> = {};
  if (v && typeof v === 'object' && !Array.isArray(v)) {
    for (const k of Object.keys(v).slice(0, 60)) {
      const n = str(k, 40);
      const d = words(v[k]?.d, 300);
      const p = str(v[k]?.p, 24);
      if (n && n !== '__proto__' && (d || p) && Object.keys(o).length < 28) {
        o[n] = { d, p };
      }
    }
  }
  return o;
};
/* the parts somebody added: one of each kind, only the fields that kind has, and no row without the fields it needs */
const parts = (v: unknown, sizeOf: (file: string) => number): Block[] => {
  const o: Block[] = [];
  for (const b of Array.isArray(v) ? v.slice(0, 20) : []) {
    const k = R.KINDS.find((x) => x === b?.k);
    if (!k || o.some((x) => x.k === k)) {
      continue;
    }
    const s = R.BLOCKS[k];
    const l: Bit[] = [];
    for (const x of Array.isArray(b.l) ? b.l.slice(0, s.max * 2) : []) {
      const r: Bit = {};
      for (const [f, n] of Object.entries(s.f)) {
        r[f] = s.tall?.includes(f) ? words(x?.[f], n) : str(x?.[f], n);
      }
      if ('b' in r) {
        r.b = r.b ? '1' : '';
      }
      if (k === 'file') {
        const n = R.FILE.test(r.f!) ? sizeOf(r.f!) : 0;
        r.f = n ? r.f! : '';
        r.n = String(n);
      }
      if (k === 'count') {
        const t = Date.parse(r.at!);
        r.at = t > 0 && t < 4e12 ? new Date(t).toISOString() : '';
      }
      if (k === 'say') {
        r.r = /^[1-5]$/.test(r.r!) ? r.r! : '';
      }
      if (r.u) {
        const u = /^https?:\/\//i.test(r.u) ? r.u : 'https://' + r.u;
        r.u = !R.risky(u) && URL.canParse(u) ? cut(new URL(u).href, 400) : '';
      }
      if (s.need.every((f) => r[f]) && l.length < s.max) {
        l.push(Object.fromEntries(Object.entries(r).filter((y) => y[1])));
      }
    }
    if (l.length) {
      o.push({ k, l, ...(b.lock === true ? { lock: true } : {}) });
    }
  }
  return o;
};
/* only known fields, in known shapes and sizes, are ever stored */
export const clean = (
  d: any,
  ownsPhoto: (id: string) => boolean,
  sizeOf: (file: string) => number = () => 0,
): Kept | null => {
  if (!d || typeof d !== 'object' || Array.isArray(d)) {
    return null;
  }
  const job = str(d.job, 40);
  if (!job) {
    return null;
  }
  const links: Record<string, string> = {};
  if (d.links && typeof d.links === 'object') {
    for (const k of Object.keys(d.links).slice(0, 60)) {
      const v = str(d.links[k], 200);
      if (k !== 'whatsapp' && v && safe(k, v)) {
        links[k] = v;
      }
    }
  }
  const mineP = (v: unknown): string =>
    typeof v === 'string' && /^\/p\/[0-9a-f]{32}\.jpg$/.test(v) && ownsPhoto(v.slice(3, 35)) ? v : '';
  const email = str(d.email, 200);
  const phone = str(d.phone, 24);
  const photo = mineP(d.photo);
  const marked: Record<string, string> = {};
  const work = Array.isArray(d.work)
    ? [...new Set<string>(d.work.slice(0, 12).map(mineP).filter(Boolean))].slice(0, 6)
    : [];
  if (d.marked && typeof d.marked === 'object') {
    for (const w of work) {
      const m = Object.hasOwn(d.marked, w) && mineP(d.marked[w]);
      if (m) {
        marked[w] = m;
      }
    }
  }
  return {
    job,
    look: offered(d.look) ? d.look : 'photo',
    about: ['person', 'business', 'both'].includes(d.about) ? d.about : 'person',
    name: str(d.name, 40),
    town: str(d.town, 60),
    line: str(d.line, 140),
    hours: str(d.hours, 60),
    work,
    msg: d.msg !== false,
    more: more(d.more),
    star: str(d.star, 40),
    tone: one(R.TONES, d.tone),
    font: one(R.FONTS, d.font),
    stat: R.statOk(d.stat) ? d.stat : '',
    ai: d.ai !== false,
    shy: d.shy === true,
    mark: d.mark === true,
    marked,
    markBy: str(d.markBy, 60),
    info: info(d.info),
    story: each(d.story, 6, (x) => ({
      t: str(x.t, 60),
      a: words(x.a, 300),
      b: words(x.b, 300),
      c: words(x.c, 300),
      w: work.includes(mineP(x.w)) ? x.w : '',
    })),
    path: each(d.path, 10, (x) => ({ y: str(x.y, 14), t: str(x.t, 90) })),
    badge: list(d.badge, 6).map((x) => cut(x, 30)),
    shade: one(R.SHADES, d.shade),
    round: one(R.ROUND, d.round),
    edge: one(R.EDGE, d.edge),
    room: one(R.ROOM, d.room),
    extra: parts(d.extra, sizeOf),
    pin: R.pinOk(str(d.pin, 20)) ? str(d.pin, 20) : '',
    photo,
    services: d.services === null || d.services === undefined ? null : list(d.services, 20),
    own: list(d.own, 8),
    links,
    cc: Object.hasOwn(R.CC, d.cc) ? d.cc : 'US',
    phone: /^[+\d\s().-]*$/.test(phone) ? phone : '',
    call: d.call === true,
    wa: d.wa === true,
    email: R.mailOk(email) ? email : '',
    mail: d.mail === true,
    list: d.list === true,
  };
};
/* the public part of a draft: a private email or number never gets in */
export const pub = (d: Kept): Public => {
  const s = R.shown(d);
  return {
    job: d.job,
    look: d.look,
    about: d.about,
    name: d.name,
    town: d.town,
    photo: d.photo,
    services: d.services || [],
    links: s.links,
    call: s.call,
    wa: s.wa,
    facts: s.facts,
    line: s.line,
    work: s.work,
    msg: s.msg,
    more: s.more,
    star: s.star,
    tone: s.tone,
    font: s.font,
    stat: s.stat,
    info: Object.fromEntries(Object.entries(s.info).filter(([k]) => (d.services || []).includes(k))),
    story: s.story,
    path: s.path,
    badge: s.badge,
    shade: s.shade,
    round: s.round,
    edge: s.edge,
    room: s.room,
    ...(s.extra.length ? { extra: s.extra } : {}),
    ...(s.extra.some((b) => b.lock) ? { pin: d.pin } : {}),
    ai: d.ai !== false,
    shy: d.shy === true,
    list: d.list,
  };
};
