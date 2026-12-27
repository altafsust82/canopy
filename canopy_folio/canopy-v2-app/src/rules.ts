/* What a page may show. The app and the server both use this file, so the preview and the published page always agree. */
import type {
  Bit,
  Block,
  BlockKind,
  Draft,
  Edge,
  Font,
  Room,
  Round,
  Shade,
  Shown,
  Status,
  Tone,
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
  pack: { max: 4, f: { t: 40, p: 24, d: 400, b: 1 }, need: ['t'], tall: ['d'] },
  ask: { max: 12, f: { t: 140, d: 800 }, need: ['t', 'd'], tall: ['d'] },
  video: { max: 4, f: { u: 300, t: 80 }, need: ['u'] },
  file: { max: 6, f: { f: 40, t: 60, b: 1, n: 12 }, need: ['f', 't'] },
  say: { max: 8, f: { d: 400, t: 60, s: 30, r: 1 }, need: ['d', 't'], tall: ['d'] },
  seen: { max: 8, f: { t: 40, u: 300 }, need: ['t'] },
  count: { max: 1, f: { t: 60, at: 24, d: 80 }, need: ['t', 'at'] },
  place: { max: 6, f: { t: 60, d: 160, h: 60, n: 160 }, need: ['d'] },
};
export const KINDS = Object.keys(BLOCKS) as BlockKind[];
export const FILE = /^\/f\/[0-9a-f]{32}\.(pdf|mp3|m4a)$/;
/** A code for locked parts: short enough to say, long enough not to guess in a few tries. */
export const pinOk = (v: string): boolean => /^[\p{L}\p{N}][\p{L}\p{N} -]{2,18}[\p{L}\p{N}]$/u.test(v.trim());
export const samePin = (v: string): string => v.toLowerCase().replace(/[\s-]+/g, '');

/** A video that can play inside a page, and who sends it. Nothing when the address is not one of these. */
export const videoOf = (u: string): { from: string; src: string } | null => {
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
        .slice(0, s.max)
    : [];
};

/** Has this link had its last day? The day ends when it ends everywhere on earth. */
export const over = (until?: string, now = Date.now()): boolean =>
  !!until && now > Date.parse(until + 'T23:59:59Z') + 12 * 36e5;

/* ---- what visitors see ---- */

const one = <T extends string>(allowed: readonly T[], v: unknown): T | '' =>
  allowed.includes(v as T) ? (v as T) : '';

export const statOk = (v: unknown): v is Status | 'auto' =>
  v === 'auto' || (typeof v === 'string' && Object.hasOwn(STATS, v));

/** The public part of a draft: only what somebody chose to show. */
export const shown = (s: Partial<Draft>): Shown => {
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
    tone: one(TONES, s.tone),
    font: one(FONTS, s.font),
    stat: statOk(s.stat) ? s.stat : '',
    info: Object.fromEntries(Object.entries(s.info || {}).filter(([, v]) => v && (v.d || v.p))),
    story: (s.story || [])
      .filter((x) => x && x.t)
      .map((x) => ({ ...x, w: x.w && work.includes(x.w) ? signed(x.w) : '' })),
    path: (s.path || []).filter((x) => x && x.t),
    badge: (s.badge || []).filter(Boolean),
    shade: one(SHADES, s.shade),
    round: one(ROUND, s.round),
    edge: one(EDGE, s.edge),
    room: one(ROOM, s.room),
    extra: (s.extra || []).map((b) => ({ ...b, l: rows(b) })).filter((b) => b.l.length),
  };
};
