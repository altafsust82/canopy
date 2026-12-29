/* What a page may show. The app and the server both use this file, so the preview and the published page always agree. */
import { choices, demoOf, groupOf, payTo } from './reads.ts';
import type {
  Bit,
  Bye,
  Foot,
  Block,
  BlockKind,
  Draft,
  Edge,
  Font,
  Mood,
  Pace,
  Pic,
  Room,
  Round,
  Shade,
  Shown,
  Skin,
  Status,
  Tone,
  Top,
} from './types.ts';

/** Countries we know, with their phone code. */
// prettier-ignore
export const CC: Record<string, number> = {
  US: 1, CA: 1, GB: 44, IE: 353, AU: 61, NZ: 64, IN: 91, PK: 92, BD: 880, LK: 94, AE: 971, SA: 966, QA: 974, KW: 965,
  EG: 20, MA: 212, NG: 234, GH: 233, KE: 254, ZA: 27, DE: 49, AT: 43, CH: 41, FR: 33, BE: 32, NL: 31, ES: 34, PT: 351,
  IT: 39, GR: 30, PL: 48, CZ: 420, RO: 40, SE: 46, NO: 47, DK: 45, FI: 358, TR: 90, IL: 972, BR: 55, MX: 52, AR: 54,
  CO: 57, CL: 56, PE: 51, JP: 81, KR: 82, CN: 86, HK: 852, SG: 65, MY: 60, ID: 62, PH: 63, TH: 66, VN: 84,
};

export const TONES: readonly Tone[] = ['berry', 'plum', 'indigo', 'blue', 'teal', 'forest', 'amber', 'ink'];
/** One of ours, or a colour of their own such as #b3124f. */
export const toned = (v: unknown): Tone | `#${string}` | '' =>
  typeof v === 'string' && /^#[0-9a-f]{6}$/.test(v) ? (v as `#${string}`) : one(TONES, v);
export const FONTS: readonly Font[] = ['serif', 'poster', 'mono'];
export const STATS: Readonly<Record<Status, string>> = {
  free: 'Taking new work',
  busy: 'Fully booked',
  away: 'Away for now',
  tables: 'Tables free now',
  few: 'A few tables left',
  full: 'Full tonight',
};
export const TABLES: readonly Status[] = ['tables', 'few', 'full'];
export const SHADES: readonly Shade[] = ['light', 'dark', 'auto'];
export const ROUND: readonly Round[] = ['square', 'soft', 'round'];
export const EDGE: readonly Edge[] = ['thin', 'bold'];
export const ROOM: readonly Room[] = ['tight', 'airy'];
export const SKINS: readonly Skin[] = ['matte', 'glass', 'paper', 'wire'];
export const TOPS: readonly Top[] = ['split', 'poster', 'card', 'rail'];
export const PACES: readonly Pace[] = ['still', 'lively'];
export const MOODS: readonly Mood[] = ['grain', 'drift', 'dust', 'foil'];
/** A font of the owner's own: the file, and its name. */
export const faceOf = (v?: string): { f: string; n: string } | null => {
  const m = /^(\/f\/[0-9a-f]{32}\.woff2) ([^<>"'\\{};]{1,40})$/.exec(v || '');
  return m ? { f: m[1]!, n: m[2]! } : null;
};
/** The most an owner can write as style rules of their own. */
export const CSS_MOST = 6000;
/** What is wrong with style rules somebody wrote, or nothing. They may only touch the page itself: nothing from other
    websites, nothing around the page, and no way out of the box they are put in. */
export const cssWrong = (v: string): string => {
  const t = v.replace(/\/\*[^]*?\*\//g, '');
  if (t.length > CSS_MOST) return 'That is too long. ' + CSS_MOST + ' letters at most.';
  if (/[<\\]/.test(t) || t.includes('/*')) return 'Leave out <, \\ and open comments.';
  if (t.includes('&')) return 'Leave out &. Every rule already counts only inside your page.';
  if (/url\s*\(|image-set|image\s*\(|src\s*:|expression|-moz-binding|behavior\s*:/i.test(t))
    return 'Pictures and files from other addresses are not possible here.';
  const at = [...t.matchAll(/@([\w-]+)/g)].find(
    (m) => !['media', 'supports', 'container'].includes(m[1]!.toLowerCase()),
  );
  if (at) return '@' + at[1] + ' is not possible here. @media, @supports and @container are.';
  let deep = 0;
  let text = '';
  for (const c of t) {
    if (text) {
      if (c === text) text = '';
      else if (c === '\n') return 'A text in quotes does not end.';
    } else if (c === '"' || c === "'") text = c;
    else if (c === '{') deep++;
    else if (c === '}' && --deep < 0) return 'There is one } too many.';
  }
  if (text) return 'A text in quotes does not end.';
  if (deep) return 'A } is missing.';
  if (
    (t.match(/\(/g) || []).length !== (t.match(/\)/g) || []).length ||
    (t.match(/\[/g) || []).length !== (t.match(/\]/g) || []).length
  )
    return 'A bracket is missing.';
  return '';
};
/** Style rules as the page uses them: without comments, or nothing when they are not fine. */
export const cssOf = (v?: string): string =>
  v && !cssWrong(v) ? v.replace(/\/\*[^]*?\*\//g, '').trim() : '';
/** The point of a picture that stays in sight, or nothing when it is not two numbers from 0 to 100. */
export const spot = (v: unknown): string => {
  const m = typeof v === 'string' && /^(\d{1,3}) (\d{1,3})$/.exec(v);
  return m && +m[1]! <= 100 && +m[2]! <= 100 ? `${+m[1]!} ${+m[2]!}` : '';
};

/* ---- phone and email ---- */

type Phone = Partial<Pick<Draft, 'phone' | 'cc'>>;

/** The whole number with its country code, like +447700900123. Empty when there is no number. */
export const full = (s: Phone): string => {
  const typed = (s.phone || '').trim();
  const digits = typed.replace(/\D/g, '');
  if (!digits) return '';
  if (typed.startsWith('+')) return '+' + digits;
  if (typed.startsWith('00')) return '+' + digits.slice(2);
  const code = CC[s.cc ?? ''];
  // Italy keeps its first zero. North America may be typed with a 1 in front. Everybody else drops the zeros.
  if (s.cc === 'IT') return '+' + code + digits;
  if (code === 1) return '+1' + digits.replace(/^1(?=\d{10}$)/, '');
  return '+' + code + digits.replace(/^0+/, '');
};

export const phoneOk = (s: Phone): boolean => {
  const d = full(s).replace(/\D/g, '');
  const usa = d[0] === '1';
  const least = usa || /^(44|61)/.test(d) ? 11 : /^9[12]/.test(d) ? 12 : 9;
  return d.length >= least && d.length <= (usa ? 11 : 15);
};

export const mailOk = (v?: string): boolean => /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/.test(v || '');

/* ---- money: shown in the currency of the owner's country ---- */

const EURO = 'IE DE AT FR BE NL ES PT IT GR FI'.split(' ');
// prettier-ignore
const CURRENCY: Record<string, string> = {
  US: 'USD', CA: 'CAD', GB: 'GBP', AU: 'AUD', NZ: 'NZD', IN: 'INR', PK: 'PKR', BD: 'BDT', LK: 'LKR', AE: 'AED', SA: 'SAR',
  QA: 'QAR', KW: 'KWD', EG: 'EGP', MA: 'MAD', NG: 'NGN', GH: 'GHS', KE: 'KES', ZA: 'ZAR', CH: 'CHF', PL: 'PLN', CZ: 'CZK',
  RO: 'RON', SE: 'SEK', NO: 'NOK', DK: 'DKK', TR: 'TRY', IL: 'ILS', BR: 'BRL', MX: 'MXN', AR: 'ARS', CO: 'COP', CL: 'CLP',
  PE: 'PEN', JP: 'JPY', KR: 'KRW', CN: 'CNY', HK: 'HKD', SG: 'SGD', MY: 'MYR', ID: 'IDR', PH: 'PHP', TH: 'THB', VN: 'VND',
};

/** The money of a country: "GBP" for GB. */
export const moneyOf = (cc: string): string => (EURO.includes(cc) ? 'EUR' : CURRENCY[cc] || 'USD');
export const cash = (n: number, cc: string): string =>
  new Intl.NumberFormat('en', {
    style: 'currency',
    currency: moneyOf(cc),
    minimumFractionDigits: n % 1 ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(n);

/** Reads an amount somebody typed: "£1,250.50", "1.250,50" and "1250" all work. 0 when it is not an amount. */
export const amount = (v: unknown): number => {
  const t = String(v ?? '').replace(/[^\d.,]/g, '');
  const plain = /[.,]\d{1,2}$/.test(t)
    ? t.slice(0, -3).replace(/[.,]/g, '') + t.slice(-3).replace(',', '.')
    : t.replace(/[.,]/g, '');
  const n = Math.round(parseFloat(plain) * 100) / 100;
  return n >= 0 && n < 1e9 ? n : 0;
};

/* ---- links ---- */

/** Links that often hide where they go. Returns a sentence when a link should not be used, or nothing. */
export const risky = (u: string): string => {
  let x: URL;
  try {
    x = new URL(/^https?:\/\//i.test(u) ? u : 'https://' + u);
  } catch {
    return 'That link does not look right.';
  }
  if (!/^https?:$/.test(x.protocol)) return 'Use a link that starts with https.';
  if (x.username || x.password) return 'That link hides its real address. Use the plain one.';
  if (/^[\d.]+$|^\[/.test(x.hostname)) return 'Use a name like yourname.com, not a row of numbers.';
  if (/(^|\.)xn--/.test(x.hostname)) return 'That address uses look-alike letters, so Canopy cannot show it.';
  if (x.port && !['80', '443'].includes(x.port))
    return 'That link has an unusual address. Use the plain one.';
  return x.hostname.includes('.') ? '' : 'That link does not look right.';
};

/* ---- the parts somebody can add ---- */

/** Every part: how many rows, the longest text for each field, the fields a row cannot do without, and those with several lines. */
export const BLOCKS: Readonly<
  Record<
    BlockKind,
    { max: number; f: Readonly<Record<string, number>>; need: readonly string[]; tall?: readonly string[] }
  >
> = {
  price: { max: 40, f: { t: 60, p: 24, d: 140, g: 30, n: 20 }, need: ['t'] },
  pack: { max: 4, f: { t: 40, p: 24, d: 400, b: 1, s: 1, u: 300 }, need: ['t'], tall: ['d'] },
  ask: { max: 12, f: { t: 140, d: 800 }, need: ['t', 'd'], tall: ['d'] },
  video: { max: 4, f: { u: 300, t: 80 }, need: ['u'] },
  file: { max: 6, f: { f: 40, t: 60, b: 1, n: 12, w: 64 }, need: ['f', 't'] },
  say: { max: 8, f: { d: 400, t: 60, s: 30, r: 1 }, need: ['d', 't'], tall: ['d'] },
  seen: { max: 8, f: { t: 40, u: 300 }, need: ['t'] },
  count: { max: 1, f: { t: 60, at: 24, d: 80, b: 1 }, need: ['t', 'at'] },
  place: { max: 6, f: { t: 60, d: 160, h: 60, n: 160 }, need: ['d'] },
  form: { max: 3, f: { t: 50, i: 240, q: 2400, b: 1, k: 8 }, need: ['t', 'q'], tall: ['q'] },
  feed: { max: 6, f: { u: 300, t: 60, b: 1 }, need: ['u'] },
  wall: { max: 1, f: { t: 60 }, need: ['t'] },
  num: { max: 4, f: { v: 10, t: 30 }, need: ['v', 't'] },
  high: { max: 8, f: { t: 24, w: 40, d: 200 }, need: ['t', 'w'] },
  note: { max: 4, f: { t: 80, d: 2400, c: 1 }, need: ['d'], tall: ['d'] },
  tip: { max: 3, f: { u: 300, t: 60, a: 40, m: 3 }, need: ['u'] },
  news: { max: 1, f: { t: 60, d: 140, u: 300 }, need: ['t'] },
  give: {
    max: 2,
    f: { t: 60, d: 240, u: 300, y: 300, a: 40, g: 12, r: 12, i: 300, m: 3 },
    need: ['t', 'u'],
    tall: ['i'],
  },
  rate: { max: 4, f: { s: 30, v: 4, n: 9, u: 300 }, need: ['s', 'v', 'u'] },
  kit: { max: 6, f: { s: 24, f: 10, v: 10, e: 6, w: 120, m: 7 }, need: ['s', 'f'] },
  home: { max: 12, f: { t: 60, p: 24, a: 120, d: 160, g: 400, w: 40, s: 5, u: 300 }, need: ['t'] },
  cred: { max: 6, f: { t: 60, i: 80, n: 40, e: 10, u: 300 }, need: ['t'] },
  week: { max: 20, f: { t: 80, m: 30, d: 600, u: 300 }, need: ['t'], tall: ['d'] },
  calc: { max: 6, f: { t: 80, o: 700, b: 1, m: 3 }, need: ['t', 'o'], tall: ['o'] },
  area: { max: 1, f: { d: 1500, y: 140, n: 140 }, need: ['d'], tall: ['d'] },
  swap: { max: 3, f: { t: 60, a: 40, b: 40 }, need: ['a', 'b'] },
  demo: { max: 3, f: { t: 60, u: 300, h: 12000 }, need: ['t'], tall: ['h'] },
  club: { max: 4, f: { u: 200, t: 40, d: 90 }, need: ['u'] },
  pals: { max: 8, f: { h: 40, d: 90 }, need: ['h'] },
  gig: { max: 20, f: { t: 80, at: 24, p: 100, d: 200, u: 300, b: 1, n: 5 }, need: ['t', 'at'] },
  shop: { max: 60, f: { t: 70, p: 24, g: 30, d: 90, w: 40, u: 400, s: 1, f: 1 }, need: ['t'] },
  cash: { max: 4, f: { k: 8, v: 160, n: 60, d: 160 }, need: ['k', 'v'] },
  edge: { max: 8, f: { t: 28, v: 4, w: 4 }, need: ['t', 'v'] },
  solid: { max: 3, f: { f: 40, t: 60, d: 200, w: 40, n: 12 }, need: ['f', 't'] },
};
/** Fields that hold a photo of the owner's own. */
export const PHOTOS: Partial<Record<BlockKind, readonly string[]>> = {
  home: ['w'],
  swap: ['a', 'b'],
  solid: ['w'],
  shop: ['w'],
};
/** Fields that are only on or off. */
export const ONOFF: Partial<Record<BlockKind, readonly string[]>> = {
  pack: ['b', 's'],
  file: ['b'],
  count: ['b'],
  form: ['b'],
  note: ['c'],
  calc: ['b'],
  gig: ['b'],
  shop: ['s', 'f'],
};
export const KINDS = Object.keys(BLOCKS) as BlockKind[];
export const FILE = /^\/f\/[0-9a-f]{32}\.(pdf|mp3|m4a)$/;
export const MODEL = /^\/f\/[0-9a-f]{32}\.glb$/;
/** A score from 0 to 10, with one figure behind the point. Nothing when it is no score. */
export const score = (v?: string): string => {
  const n = Number(
    (v || '')
      .trim()
      .replace(',', '.')
      .replace(/\s*\/\s*10$/, ''),
  );
  return (v || '').trim() && n >= 0 && n <= 10 ? String(Math.round(n * 10) / 10) : '';
};
/** A code for locked parts: short enough to say, long enough not to guess in a few tries. */
export const pinOk = (v: string): boolean => /^[\p{L}\p{N}][\p{L}\p{N} -]{2,18}[\p{L}\p{N}]$/u.test(v.trim());
export const samePin = (v: string): string => v.toLowerCase().replace(/[\s-]+/g, '');

/** A video, a post or a song that can play inside a page, and who sends it. Nothing when the address is not one of these. */
export const videoOf = (u: string): { from: string; src: string; tall?: boolean; sound?: boolean } | null => {
  let x: URL;
  try {
    x = new URL(/^https?:\/\//i.test(u) ? u : 'https://' + u);
  } catch {
    return null;
  }
  if (risky(x.href)) return null;
  const host = x.hostname.replace(/^(www|m|player)\./, '');
  const p = x.pathname;
  if (/^(youtube\.com|youtube-nocookie\.com|youtu\.be)$/.test(host)) {
    const id =
      host === 'youtu.be'
        ? p.slice(1)
        : x.searchParams.get('v') || p.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1];
    return id && /^[\w-]{11}$/.test(id)
      ? { from: 'YouTube', src: 'https://www.youtube-nocookie.com/embed/' + id }
      : null;
  }
  if (host === 'vimeo.com') {
    const id = p.match(/^\/(?:video\/)?(\d{6,12})(?:\/([0-9a-f]{6,16}))?\/?$/);
    return id
      ? {
          from: 'Vimeo',
          src: 'https://player.vimeo.com/video/' + id[1] + '?dnt=1' + (id[2] ? '&h=' + id[2] : ''),
        }
      : null;
  }
  if (host === 'loom.com') {
    const id = p.match(/^\/(?:share|embed)\/([0-9a-f]{32})/);
    return id ? { from: 'Loom', src: 'https://www.loom.com/embed/' + id[1] } : null;
  }
  /* one post, spotlighted: it stays closed until somebody taps, like every video here */
  if (host === 'tiktok.com') {
    const id = p.match(/^\/@[\w.-]+\/video\/(\d{15,22})/);
    return id
      ? { from: 'TikTok', src: 'https://www.tiktok.com/player/v1/' + id[1] + '?rel=0', tall: true }
      : null;
  }
  if (host === 'instagram.com') {
    const id = p.match(/^\/(?:[\w.]+\/)?(p|reel|reels)\/([\w-]{6,20})/);
    return id
      ? {
          from: 'Instagram',
          src: `https://www.instagram.com/${id[1] === 'p' ? 'p' : 'reel'}/${id[2]}/embed/`,
          tall: true,
        }
      : null;
  }
  if (host === 'open.spotify.com') {
    const id = p.match(/^\/(?:intl-\w+\/)?(track|album|playlist|artist|episode|show)\/(\w{22})/);
    return id
      ? { from: 'Spotify', src: `https://open.spotify.com/embed/${id[1]}/${id[2]}`, sound: true }
      : null;
  }
  if (host === 'soundcloud.com' && /^\/[\w-]+\/[\w-]+/.test(p)) {
    return {
      from: 'SoundCloud',
      src: 'https://w.soundcloud.com/player/?url=' + encodeURIComponent('https://soundcloud.com' + p),
      sound: true,
    };
  }
  return x.protocol === 'https:' && /\.(mp4|webm)$/i.test(p) ? { from: host, src: x.href } : null;
};

/** The rows of a part that are ready to show. */
export const rows = (b: Block): Bit[] => {
  const s = BLOCKS[b.k];
  return s
    ? (b.l || [])
        .filter((x) => x && s.need.every((k) => (x[k] || '').trim()))
        .filter((x) => b.k !== 'video' || videoOf(x.u!))
        .filter((x) => b.k !== 'count' || Date.parse(x.at!))
        .filter((x) => b.k !== 'form' || asks(x.q!).length)
        .filter((x) => b.k !== 'rate' || stars(x.v))
        .filter((x) => b.k !== 'give' || tipTo(x.u!))
        .filter((x) => b.k !== 'calc' || choices(x.o).length > 1)
        .filter((x) => b.k !== 'demo' || !!(demoOf(x.u) || x.h))
        .filter((x) => b.k !== 'club' || groupOf(x.u))
        .filter((x) => b.k !== 'gig' || Date.parse(x.at!))
        .filter((x) => b.k !== 'cash' || payTo(x.k!, x.v))
        .slice(0, s.max)
    : [];
};

/** "4,8" and "4.8 / 5" are 4.8. Nothing when it is not between 1 and 5. */
export const stars = (v?: string): number => {
  const n = Math.round(parseFloat((v || '').replace(',', '.')) * 10) / 10;
  return n >= 1 && n <= 5 ? n : 0;
};
/** How many people: "12.5k", "1.2M", "12,500" and "12 500" all work. */
export const crowd = (v?: string): number => {
  const m = /^([\d.,\s]+)\s*([km]?)\+?$/i.exec((v || '').trim());
  if (!m) return 0;
  const by = { k: 1e3, m: 1e6 }[m[2]!.toLowerCase()] || 1;
  const n = by > 1 ? parseFloat(m[1]!.replace(',', '.')) : Number(m[1]!.replace(/[.,\s]/g, ''));
  return n > 0 && n * by < 1e10 ? Math.round(n * by) : 0;
};

/* ---- questions in a request form ---- */

export type AskKind = 'short' | 'long' | 'date' | 'num' | 'pick' | 'yes';
/** One question: its kind, the words, whether it must be answered, and the answers to choose from. */
export type Ask = { k: AskKind; t: string; need: boolean; l: string[] };
const LETTER: Record<string, AskKind> = { s: 'short', l: 'long', d: 'date', n: 'num', c: 'pick', y: 'yes' };
/** Questions are kept as lines: "c! How many people? | 1 / 2 to 4 / More". */
export const asks = (q: string): Ask[] =>
  (q || '')
    .split('\n')
    .map((line) => line.match(/^([sldncy])(!?) ([^|]+?)\s*(?:\|(.*))?$/))
    .filter((m): m is RegExpMatchArray => !!m && !!m[3]!.trim())
    .map((m) => ({
      k: LETTER[m[1]!]!,
      t: m[3]!.trim().slice(0, 120),
      need: !!m[2],
      l: (m[4] || '')
        .split('/')
        .map((x) => x.trim().slice(0, 40))
        .filter(Boolean)
        .slice(0, 8),
    }))
    /* a choice without choices is a line to write on */
    .map((a) => (a.k === 'pick' && a.l.length < 2 ? { ...a, k: 'short' as const, l: [] } : a))
    .slice(0, 12);
export const asked = (l: Ask[]): string =>
  l
    .filter((a) => a.t.trim())
    .map(
      (a) =>
        Object.keys(LETTER).find((k) => LETTER[k] === a.k) +
        (a.need ? '!' : '') +
        ' ' +
        a.t.replace(/[|\n]/g, ' ').trim() +
        (a.k === 'pick' && a.l.length
          ? ' | ' + a.l.map((x) => x.replace(/[|/\n]/g, ' ').trim()).join(' / ')
          : ''),
    )
    .join('\n');
/** A day as people say it: "Saturday 12 June 2027". */
export const dayWords = (d: string): string =>
  new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(d + 'T12:00Z'));
export const dayOk = (v: string): boolean =>
  /^20\d\d-\d\d-\d\d$/.test(v) && !!Date.parse(v) && new Date(v).toISOString().slice(0, 10) === v;

/** What somebody answered, in the words the owner reads. Or which question still needs an answer. */
export const answered = (
  l: Ask[],
  given: unknown,
): { at: number; say: string } | { l: [question: string, answer: string][]; day: string } => {
  const g = Array.isArray(given) ? given : [];
  const o: [string, string][] = [];
  let day = '';
  for (const [i, a] of l.entries()) {
    const line = a.k === 'long' ? 1000 : 120;
    let v =
      typeof g[i] === 'string'
        ? g[i]
            .replace(/[^\P{Cc}\n]|\p{Cf}/gu, '')
            .trim()
            .slice(0, line)
            .toWellFormed()
        : '';
    if (a.k !== 'long') v = v.replace(/\s+/g, ' ');
    if (v && a.k === 'pick' && !a.l.includes(v)) v = '';
    if (v && a.k === 'yes') v = v === 'Yes' || v === 'No' ? v : '';
    if (v && a.k === 'num') v = /^\d{1,7}$/.test(v) ? String(Number(v)) : '';
    if (v && a.k === 'date') {
      const ok = dayOk(v);
      if (ok && !day) day = v;
      v = ok ? dayWords(v) : '';
    }
    if (!v && a.need) {
      return {
        at: i,
        say:
          a.k === 'pick' || a.k === 'yes'
            ? 'Choose one to go on.'
            : a.k === 'date'
              ? 'Choose a day.'
              : 'This one needs an answer.',
      };
    }
    if (v) o.push([a.t, v]);
  }
  return { l: o, day };
};

/* ---- tips: straight to the owner's own account ---- */

const TIPS: Record<string, [name: string, address?: (path: string, n: number, code: string) => string]> = {
  'paypal.me': ['PayPal', (p, n, c) => `https://paypal.me${p}/${n}${c}`],
  'cash.app': ['Cash App', (p, n) => `https://cash.app${p}/${n}`],
  'venmo.com': ['Venmo', (p, n) => `https://venmo.com${p}?txn=pay&amount=${n}`],
  'monzo.me': ['Monzo', (p, n) => `https://monzo.me${p}/${n}`],
  'revolut.me': ['Revolut', (p, n, c) => `https://revolut.me${p}/${n}${c.toLowerCase()}`],
  'ko-fi.com': ['Ko-fi'],
  'buymeacoffee.com': ['Buy Me a Coffee'],
  'buy.stripe.com': ['Stripe'],
  'donate.stripe.com': ['Stripe'],
  'patreon.com': ['Patreon'],
  'liberapay.com': ['Liberapay'],
  'github.com': ['GitHub Sponsors'],
  'wise.com': ['Wise'],
  'gofundme.com': ['GoFundMe'],
  'justgiving.com': ['JustGiving'],
  'donorbox.org': ['Donorbox'],
  'givebutter.com': ['Givebutter'],
  'every.org': ['Every.org'],
  'canadahelps.org': ['CanadaHelps'],
  'betterplace.org': ['betterplace.org'],
  'opencollective.com': ['Open Collective'],
  'paypal.com': ['PayPal'],
};
/** Where a tip goes: who takes the payment, and the address, with the amount in it where that service allows it. */
export const tipTo = (
  u: string,
  n = 0,
  money = 'USD',
): { from: string; u: string; exact: boolean } | null => {
  let x: URL;
  try {
    x = new URL(/^https?:\/\//i.test(u) ? u : 'https://' + u);
  } catch {
    return null;
  }
  if (risky(x.href)) return null;
  const host = x.hostname.replace(/^www\./, '');
  const t = TIPS[host === 'paypal.com' && /^\/paypalme\//i.test(x.pathname) ? 'paypal.me' : host];
  const path = x.pathname.replace(/^\/paypalme/i, '').replace(/\/+$/, '');
  /* of PayPal's own site only the pages that take a gift */
  if (
    host === 'paypal.com' &&
    !/^\/(paypalme|donate|[a-z]{2}\/donate|fundraiser|ncp\/payment)\b/i.test(x.pathname)
  )
    return null;
  if (!t || (path.length < 2 && !x.search) || (host === 'github.com' && !/^\/sponsors\//.test(path)))
    return null;
  return n > 0 && t[1]
    ? {
        from: t[0],
        u: t[1](
          path
            .split('/')
            .slice(0, host === 'venmo.com' ? 3 : 2)
            .join('/'),
          n,
          money,
        ),
        exact: true,
      }
    : { from: t[0], u: x.href.replace(/^http:/, 'https:'), exact: false };
};
export const amounts = (v?: string): number[] =>
  [...new Set((v || '').split(/[,;/\s]+/).map(amount))].filter((n) => n > 0 && n <= 9999).slice(0, 4);

/** Has this link had its last day? The day ends when it ends everywhere on earth. */
export const over = (until?: string, now = Date.now()): boolean =>
  !!until && now > Date.parse(until + 'T23:59:59Z') + 12 * 36e5;

/* ---- what visitors see ---- */

const one = <T extends string>(allowed: readonly T[], v: unknown): T | '' =>
  allowed.includes(v as T) ? (v as T) : '';

/** The owner's words after somebody wrote. A button needs words and a safe address. */
export const byeOf = (b?: Bye): Bye => {
  const d = (b?.d || '').trim();
  const t = (b?.t || '').trim();
  const u = (b?.u || '').trim();
  const ok = t && u && !risky(u);
  return {
    ...(d ? { d } : {}),
    ...(ok ? { t, u: /^https?:/i.test(u) ? u : 'https://' + u, ...(b?.g ? { g: '1' } : {}) } : {}),
  };
};

/** What the law or a company wants at the foot of a page. */
export const footOf = (f?: { t?: unknown; u?: unknown } | null): Foot | undefined => {
  const t =
    typeof f?.t === 'string'
      ? f.t
          .replace(/[ \t]+/g, ' ')
          .replace(/\n{3,}/g, '\n\n')
          .trim()
          .slice(0, 600)
      : '';
  const u = typeof f?.u === 'string' ? f.u.trim().slice(0, 300) : '';
  const ok = u && !risky(u);
  return t || ok ? { t, ...(ok ? { u: /^https?:/i.test(u) ? u : 'https://' + u } : {}) } : undefined;
};

export const statOk = (v: unknown): v is Status | 'auto' =>
  v === 'auto' || (typeof v === 'string' && Object.hasOwn(STATS, v));

/** What is known about the pictures that the page really shows. */
const about = (
  s: Partial<Draft> & { photo?: string },
  signed: (w: string) => string,
): Record<string, Pic> => {
  const l = [s.photo, ...(s.work || [])].flatMap((w) => {
    const p = w ? s.pics?.[w] : undefined;
    const at = spot(p?.at);
    const d = (p?.d || '').trim();
    return at || d ? [[signed(w!), { ...(at ? { at } : {}), ...(d ? { d } : {}) }] as const] : [];
  });
  return Object.fromEntries(l);
};

/** The public part of a draft: only what somebody chose to show. */
export const shown = (s: Partial<Draft> & { photo?: string }): Shown => {
  const reachable = phoneOk(s);
  const call = !!(reachable && s.call);
  const wa = !!(reachable && s.wa);
  const hours = (s.hours || '').trim();
  const work = s.work || [];
  // "Put my name on my pictures": the page shows the copy with the name on it, never the clean picture
  const signed = (w: string) => (s.mark && s.marked?.[w]) || w;

  const facts: Shown['facts'] = [];
  if (call) facts.push(['Phone', full(s)]);
  if (s.mail && s.email && mailOk(s.email)) facts.push(['Email', s.email]);
  if (hours) facts.push(['Hours', hours]);

  return {
    links: { ...s.links, ...(wa ? { whatsapp: full(s) } : {}) },
    call,
    wa,
    facts,
    line: (s.line || '').trim(),
    work: work.filter(Boolean).map(signed),
    msg: s.msg !== false,
    more: (s.more || []).filter((m) => m && m.t && m.u && !risky(m.u)),
    star: s.star || '',
    tone: toned(s.tone),
    font: one(FONTS, s.font),
    stat: statOk(s.stat) ? s.stat : '',
    info: Object.fromEntries(Object.entries(s.info || {}).filter(([, v]) => v && (v.d || v.p))),
    story: (s.story || [])
      .filter((x) => x && x.t)
      .map((x) => ({
        ...x,
        w: x.w && work.includes(x.w) ? signed(x.w) : '',
        u: x.u && !risky(x.u) ? x.u : '',
      })),
    path: (s.path || []).filter((x) => x && x.t),
    badge: (s.badge || []).filter(Boolean),
    shade: one(SHADES, s.shade),
    round: one(ROUND, s.round),
    edge: one(EDGE, s.edge),
    room: one(ROOM, s.room),
    extra: (s.extra || [])
      .map((b) => ({
        ...b,
        /* a highlight shows one of the photos of the page */
        l:
          b.k === 'high'
            ? rows(b).flatMap((x) => (work.includes(x.w!) ? [{ ...x, w: signed(x.w!) }] : []))
            : rows(b),
      }))
      .filter((b) => b.l.length),
    bye: byeOf(s.bye),
    skin: one(SKINS, s.skin),
    top: one(TOPS, s.top),
    pics: about(s, signed),
    order: s.order === true,
    hand: s.hand === true,
    clap: s.clap === true,
    fx: /^[A-Z]{3}$/.test(s.fx || '') ? s.fx! : '',
    map: s.map === true,
    fast: s.fast === true,
    pace: one(PACES, s.pace),
    mood: one(MOODS, s.mood),
    stick: s.stick || '',
    face: faceOf(s.face) ? s.face! : '',
    css: cssOf(s.css),
    foot: footOf(s.foot),
  };
};
