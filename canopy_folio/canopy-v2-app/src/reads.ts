/* Reading what owners type into the newer parts: places on a map, amounts to choose from, areas, and ways to pay. */

/* ---- where something is ---- */

export type Geo = [lat: number, lng: number];
/** A place from two numbers or from a link of Google Maps, Apple Maps or OpenStreetMap. Null when it holds none. */
export const geo = (v?: string): Geo | null => {
  let t = (v || '').trim();
  try {
    t = decodeURIComponent(t);
  } catch {
    /* half an escape: read it as it is */
  }
  const N = '(-?\\d{1,3}(?:\\.\\d+)?)';
  const m =
    new RegExp(`!3d${N}!4d${N}`).exec(t) ||
    new RegExp(`mlat=${N}&mlon=${N}`).exec(t) ||
    new RegExp(`#map=\\d+/${N}/${N}`).exec(t) ||
    new RegExp(`[@?&](?:q=|ll=|query=|center=|destination=)?${N},\\s*${N}`).exec(t) ||
    new RegExp(`^\\(?${N}\\s*[,;\\s]\\s*${N}\\)?$`).exec(t);
  if (!m) return null;
  const lat = Number(m[1]);
  const lng = Number(m[2]);
  return Math.abs(lat) <= 85 && Math.abs(lng) <= 180 && (lat || lng)
    ? [Math.round(lat * 1e5) / 1e5, Math.round(lng * 1e5) / 1e5]
    : null;
};

/** Where pins stand in a box of `w` by `h`, north up and to scale, and how many metres one unit is. */
export const plot = (
  l: readonly Geo[],
  w = 100,
  h = 64,
  edge = 12,
): { at: [x: number, y: number][]; unit: number } => {
  if (!l.length) return { at: [], unit: 0 };
  const mid = (Math.min(...l.map((p) => p[0])) + Math.max(...l.map((p) => p[0]))) / 2;
  const flat = l.map(([a, b]) => [b * 111320 * Math.cos((mid * Math.PI) / 180), -a * 110574] as const);
  const xs = flat.map((p) => p[0]);
  const ys = flat.map((p) => p[1]);
  const x0 = Math.min(...xs);
  const y0 = Math.min(...ys);
  const wide = Math.max(...xs) - x0;
  const tall = Math.max(...ys) - y0;
  /* one pin alone, or all on one spot, still gets some ground around it */
  const unit = Math.max(wide / (w - edge * 2), tall / (h - edge * 2), 4);
  const at = flat.map(([x, y]): [number, number] => [
    w / 2 + (x - x0 - wide / 2) / unit,
    h / 2 + (y - y0 - tall / 2) / unit,
  ]);
  /* pins on the same building step aside, so each can be tapped */
  for (let k = 0; k < 24; k++) {
    let moved = false;
    for (let i = 0; i < at.length; i++) {
      for (let j = i + 1; j < at.length; j++) {
        const dx = at[j]![0] - at[i]![0];
        const dy = at[j]![1] - at[i]![1];
        const d = Math.hypot(dx, dy);
        if (d >= 11) continue;
        moved = true;
        const a = d ? Math.atan2(dy, dx) : j * 2.4;
        const s = (11 - d) / 2 + 0.05;
        at[i] = [at[i]![0] - Math.cos(a) * s, at[i]![1] - Math.sin(a) * s];
        at[j] = [at[j]![0] + Math.cos(a) * s, at[j]![1] + Math.sin(a) * s];
      }
    }
    if (!moved) break;
  }
  const keep = (v: number, max: number) => Math.round(Math.min(max - 6, Math.max(6, v)) * 10) / 10;
  return { at: at.map(([x, y]) => [keep(x, w), keep(y, h)]), unit };
};
/** A round distance for the scale of a map: at most `most` units wide. */
export const scale = (unit: number, most = 26): { wide: number; words: string } => {
  const m = unit * most;
  const step = [1, 2, 5].flatMap((n) => [10, 100, 1000, 10000, 1e5, 1e6].map((k) => n * k));
  const n = Math.max(10, ...step.filter((x) => x <= m));
  return { wide: n / unit, words: n >= 1000 ? n / 1000 + ' km' : n + ' m' };
};

/* ---- amounts to choose from ---- */

const number = (t: string): number => {
  const v = t.replace(/[^\d.,]/g, '');
  const n = parseFloat(
    /[.,]\d{1,2}$/.test(v)
      ? v.slice(0, -3).replace(/[.,]/g, '') + v.slice(-3).replace(',', '.')
      : v.replace(/[.,]/g, ''),
  );
  return n >= 0 && n < 1e8 ? n : NaN;
};
export type Choice = { t: string; lo: number; hi: number };
/** "Logo = 500 to 900" on each line. A line without an amount costs nothing: "None yet". */
export const choices = (v?: string): Choice[] =>
  (v || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 10)
    .map((l): Choice => {
      const [t = '', p = ''] = l.split(/\s*=\s*/);
      const [a, b] = p.split(/\s*(?:to|–|—|-|\.\.)\s*/i).map(number);
      const lo = a! >= 0 ? a! : 0;
      return { t: t.trim().slice(0, 60), lo, hi: b! >= lo ? b! : lo };
    })
    .filter((x) => x.t);

/* ---- where somebody works ---- */

const flat = (v: string): string =>
  v
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toUpperCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
/** The first half of a postcode: M5V of "M5V 2T6", LS1 of "LS1 4AP". A code of only numbers is one piece. */
const half = (v: string): string => {
  const t = flat(v);
  if (/^\d+$/.test(t.replace(/ /g, ''))) return t.replace(/ /g, '');
  if (/^[A-Z]{1,2}\d\w? \d\w{2}$/.test(t)) return t.split(' ')[0]!;
  const one = t.replace(/ /g, '');
  return /^[A-Z]{1,2}\d\w?\d[A-Z]\w$/.test(one) ? one.slice(0, -3) : one;
};
/** Does a list such as "M5V, M6*, 90001-90099, Leeds" hold this postcode or town? */
export const covers = (list: string, typed: string): boolean => {
  const t = flat(typed);
  if (t.length < 2) return false;
  const all = t.replace(/ /g, '');
  const first = half(typed);
  return list
    .split(/[,;\n]/)
    .map((x) => x.trim())
    .filter(Boolean)
    .some((x) => {
      const r = /^(\d{3,8})\s*[-–]\s*(\d{3,8})$/.exec(x);
      if (r) {
        return /^\d+$/.test(all) && all.length === r[1]!.length && +all >= +r[1]! && +all <= +r[2]!;
      }
      const e = flat(x).replace(/ /g, '');
      if (!e) return false;
      if (x.endsWith('*')) return all.startsWith(e);
      return e === all || (/\d/.test(e) && e === first);
    });
};

/* ---- paying somebody directly ---- */

export type PayKind = 'upi' | 'pix' | 'iban' | 'interac' | 'other';
export const PAYS: Readonly<Record<PayKind, { name: string; what: string; ph: string }>> = {
  interac: { name: 'Interac e-Transfer', what: 'Email or phone for the transfer', ph: 'you@yourname.ca' },
  upi: { name: 'UPI', what: 'Your UPI ID', ph: 'yourname@okbank' },
  pix: { name: 'Pix', what: 'Your Pix key', ph: 'Email, phone, CPF, CNPJ or random key' },
  iban: { name: 'Bank transfer', what: 'Your IBAN', ph: 'DE89 3704 0044 0532 0130 00' },
  other: { name: 'Another way', what: 'What they need to pay you', ph: 'Bank, sort code and account number' },
};
/** An IBAN with the right check numbers, without spaces. '' when it is not one. */
export const iban = (v = ''): string => {
  const t = v.replace(/\s+/g, '').toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(t)) return '';
  let r = 0;
  for (const c of t.slice(4) + t.slice(0, 4)) {
    const n = /\d/.test(c) ? c : String(c.charCodeAt(0) - 55);
    r = Number(String(r) + n) % 97;
  }
  return r === 1 ? t : '';
};
/** What is typed, tidy, or '' when it cannot be right. */
export const payTo = (k: string, v = ''): string => {
  const t = v.replace(/\s+/g, ' ').trim();
  if (k === 'iban') return iban(t);
  if (k === 'upi') return /^[\w.-]{2,60}@[a-z][a-z0-9]{1,40}$/i.test(t) ? t : '';
  if (k === 'interac')
    return /^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}$/i.test(t) || /^\+?[\d ()-]{10,17}$/.test(t) ? t : '';
  if (k === 'pix') {
    const n = t.replace(/[.\-/ ()]/g, '');
    if (/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(t)) return t.toLowerCase();
    if (/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(t)) return t.toLowerCase();
    return /^\d{11}$|^\d{14}$|^\+\d{12,13}$/.test(n) ? n : '';
  }
  return t.length > 3 ? t.slice(0, 160) : '';
};
const crc = (t: string): string => {
  let c = 0xffff;
  for (const x of t) {
    c ^= x.charCodeAt(0) << 8;
    for (let i = 0; i < 8; i++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff;
  }
  return c.toString(16).toUpperCase().padStart(4, '0');
};
const latin = (v: string, n: number): string =>
  v
    .normalize('NFKD')
    .replace(/[^\x20-\x7e]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, n);
/** What a banking app reads from the code: only where the money goes. The amount is typed by whoever pays. */
export const payCode = (k: string, v: string, name: string, town = ''): string => {
  const to = payTo(k, v);
  if (!to) return '';
  if (k === 'upi') return `upi://pay?pa=${encodeURIComponent(to)}&pn=${encodeURIComponent(name)}&cu=INR`;
  if (k === 'pix') {
    const f = (id: string, x: string) => id + String(x.length).padStart(2, '0') + x;
    const t =
      f('00', '01') +
      f('26', f('00', 'br.gov.bcb.pix') + f('01', to)) +
      f('52', '0000') +
      f('53', '986') +
      f('58', 'BR') +
      f('59', latin(name, 25) || 'RECEBEDOR') +
      f('60', latin(town, 15) || 'BRASIL') +
      f('62', f('05', '***')) +
      '6304';
    return t + crc(t);
  }
  /* the code European banks share. Only countries inside that agreement use it. */
  if (k === 'iban')
    return ['BCD', '002', '1', 'SCT', '', name.slice(0, 70), to, '', '', '', '', ''].join('\n').trimEnd();
  return '';
};
/** An IBAN in fours, the way it stands on a card. */
export const fours = (v: string): string => v.replace(/(.{4})(?=.)/g, '$1 ');

/* ---- something to try inside the page ---- */

/** A demo on a website that lets others show it. */
export const demoOf = (u = ''): { from: string; src: string } | null => {
  let x: URL;
  try {
    x = new URL(/^https?:\/\//i.test(u) ? u : 'https://' + u);
  } catch {
    return null;
  }
  const h = x.hostname.replace(/^www\./, '');
  const p = x.pathname;
  const pen = h === 'codepen.io' && /^\/([\w-]+)\/(?:pen|full|details|embed)\/(\w+)/.exec(p);
  if (pen) return { from: 'CodePen', src: `https://codepen.io/${pen[1]}/embed/${pen[2]}?default-tab=result` };
  if (h === 'figma.com' && /^\/(file|design|proto|board|slides)\/\w+/.test(p))
    return {
      from: 'Figma',
      src: 'https://www.figma.com/embed?embed_host=share&url=' + encodeURIComponent(x.href),
    };
  const sk = h === 'sketchfab.com' && /^\/(?:3d-models|models)\/(?:[\w-]*-)?([0-9a-f]{32})/.exec(p);
  if (sk) return { from: 'Sketchfab', src: `https://sketchfab.com/models/${sk[1]}/embed` };
  const cs = h === 'codesandbox.io' && /^\/(?:s|p\/sandbox|embed)\/([\w-]+)/.exec(p);
  if (cs) return { from: 'CodeSandbox', src: `https://codesandbox.io/embed/${cs[1]}?view=preview` };
  const ob = h === 'observablehq.com' && /^\/(?:embed\/)?(@[\w-]+\/[\w-]+)/.exec(p);
  if (ob) return { from: 'Observable', src: `https://observablehq.com/embed/${ob[1]}` };
  return null;
};

/** Where people talk: the name of the place behind an invitation. '' for a link that is not one we know. */
export const groupOf = (u = ''): string => {
  try {
    const x = new URL(/^https?:\/\//i.test(u) ? u : 'https://' + u);
    const h = x.hostname.replace(/^(www|chat|m)\./, '');
    if (x.pathname.length < 2 && !x.hash) return '';
    return (
      {
        'discord.gg': 'Discord',
        'discord.com': 'Discord',
        't.me': 'Telegram',
        'telegram.me': 'Telegram',
        'signal.me': 'Signal',
        'signal.group': 'Signal',
        'whatsapp.com': 'WhatsApp',
        'join.slack.com': 'Slack',
        'skool.com': 'Skool',
        'patreon.com': 'Patreon',
        'reddit.com': 'Reddit',
        'facebook.com': 'Facebook',
        'line.me': 'LINE',
        'matrix.to': 'Matrix',
      }[h] || (/\.(slack\.com|circle\.so|mn\.co|discourse\.group)$/.test(h) ? h : '')
    );
  } catch {
    return '';
  }
};
/** The part of a Discord invitation that says which group it is. */
export const inviteOf = (u = ''): string =>
  /^(?:https?:\/\/)?(?:www\.)?(?:discord\.gg|discord\.com\/invite)\/([\w-]{2,40})\/?$/i.exec(u.trim())?.[1] ||
  '';

/* ---- when a part shows ---- */

/** From this day, until this day, only in these countries, only through a link with this word. */
export type When = { a?: string; z?: string; l?: string; q?: string };
/** `land`: the country of a visitor as two letters, or '' when nobody knows. `word`: from ?to=word. */
export const fits = (w: When | undefined, at: { now?: number; land?: string; word?: string }): boolean => {
  if (!w) return true;
  const now = at.now ?? Date.now();
  if (w.a && now < Date.parse(w.a)) return false;
  if (w.z && now > Date.parse(w.z) + 864e5) return false;
  if (w.l && at.land !== undefined && !w.l.split(',').includes(at.land)) return false;
  if (w.q && at.word !== undefined && w.q !== at.word.toLowerCase()) return false;
  return true;
};
/** Only days that exist, countries as two letters, and one plain word. Nothing when nothing is set. */
export const whenOf = (v: unknown): When | undefined => {
  if (!v || typeof v !== 'object') return undefined;
  const x = v as Record<string, unknown>;
  const day = (d: unknown) =>
    typeof d === 'string' &&
    /^20\d\d-\d\d-\d\d$/.test(d) &&
    !Number.isNaN(Date.parse(d)) &&
    new Date(d).toISOString().slice(0, 10) === d
      ? d
      : '';
  const a = day(x.a);
  const z = day(x.z);
  const l =
    typeof x.l === 'string'
      ? [...new Set(x.l.toUpperCase().match(/\b[A-Z]{2}\b/g) || [])].slice(0, 12).join(',')
      : '';
  const q =
    typeof x.q === 'string'
      ? x.q
          .toLowerCase()
          .replace(/[^a-z0-9-]/g, '')
          .slice(0, 20)
      : '';
  const o: When = {
    ...(a ? { a } : {}),
    ...(z && z >= a ? { z } : {}),
    ...(l ? { l } : {}),
    ...(q ? { q } : {}),
  };
  return Object.keys(o).length ? o : undefined;
};

/* ---- one page, seen by different people ---- */

export type Lens = 'client' | 'work' | 'press' | 'agent';
/** Which parts come first for whom. Everything else keeps the owner's order behind them. */
export const LENS: Readonly<Record<Lens, { name: string; hint: string; first: readonly string[] }>> = {
  client: {
    name: 'New customers',
    hint: 'Prices, packages and reviews first',
    first: ['price', 'pack', 'calc', 'form', 'say', 'swap', 'home', 'shop'],
  },
  work: {
    name: 'Employers',
    hint: 'Your path, projects and certificates first',
    first: ['path', 'story', 'cred', 'num', 'file', 'video'],
  },
  press: {
    name: 'Press and brands',
    hint: 'Media kit, files and where you were seen first',
    first: ['kit', 'seen', 'file', 'num', 'video', 'gig'],
  },
  agent: {
    name: 'Agents and bookers',
    hint: 'Dates, videos and the request form first',
    first: ['gig', 'video', 'form', 'kit', 'say', 'file'],
  },
};
export const lensOf = (v?: string | null): Lens | '' =>
  v && Object.hasOwn(LENS, v) ? (v as Lens) : v === 'recruiter' ? 'work' : '';
/** The same parts in the order that suits this visitor. */
export const inOrder = <T extends { k: string }>(l: readonly T[], lens: Lens | ''): T[] => {
  if (!lens) return [...l];
  const f = LENS[lens].first;
  const at = (k: string) => (f.includes(k) ? f.indexOf(k) : 99);
  return l
    .map((b, i) => [b, i] as const)
    .sort((a, b) => at(a[0].k) - at(b[0].k) || a[1] - b[1])
    .map((x) => x[0]);
};

/* ---- networks that do not let another page show their posts ---- */
const SHUT: Readonly<Record<string, string>> = {
  'instagram.com': 'Instagram',
  'tiktok.com': 'TikTok',
  'facebook.com': 'Facebook',
  'linkedin.com': 'LinkedIn',
  'threads.net': 'Threads',
  'threads.com': 'Threads',
  'x.com': 'X',
  'twitter.com': 'X',
  'snapchat.com': 'Snapchat',
};
/** The name of the network when only it can show these posts, or '' when Canopy can follow the address. */
export const shutOn = (u = ''): string => {
  try {
    const h = new URL(/^https?:/i.test(u) ? u : 'https://' + u).hostname.replace(/^(www|m|mobile)\./, '');
    return SHUT[h] || '';
  } catch {
    return '';
  }
};

/** Money that the European Central Bank writes down every day. */
export const CURRENCIES: readonly string[] =
  'USD EUR GBP CAD AUD NZD JPY CHF INR SEK NOK DKK PLN CZK HUF RON TRY ISK ILS ZAR BRL MXN CNY HKD SGD KRW THB MYR IDR PHP'.split(
    ' ',
  );

/** Numbers that OpenAlex counted, by the words Canopy gave them. */
export const isCount = (t?: string): boolean =>
  /^(Published works|Citations|h-index), \w+ 20\d\d$/.test(t || '');
/** The same rows with the newest numbers. What the owner wrote stays as it is. */
export const newer = <T extends { v?: string; t?: string }>(l: T[], now?: { v: string; t: string }[]): T[] =>
  now?.length
    ? l.map((x) => {
        const n = isCount(x.t) && now.find((y) => y.t.split(',')[0] === x.t!.split(',')[0]);
        return n ? { ...x, v: n.v, t: n.t } : x;
      })
    : l;
