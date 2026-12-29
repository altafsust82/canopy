/* A list from a spreadsheet: a menu, a shop, works of art or dates. Shopify, Etsy, Squarespace and Google Sheets all save such a file. */
import type { Bit } from './types.ts';

/** Rows and cells. Quotes, commas inside quotes, tabs and semicolons all work. */
export const cells = (raw: string): string[][] => {
  const text = raw.replace(/^\ufeff/, '').slice(0, 3e6);
  const head = text.slice(0, text.search(/[\r\n]/) + 1 || undefined);
  const by = ['\t', ';', ','].sort((a, b) => head.split(b).length - head.split(a).length)[0]!;
  const out: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length && out.length < 1200; i++) {
    const c = text[i]!;
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"' && !cell.trim()) {
      quoted = true;
      cell = '';
    } else if (c === by) {
      row.push(cell);
      cell = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      cell = '';
      if (row.some((x) => x.trim())) out.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim())) out.push(row);
  return out;
};

const plain = (s = ''): string =>
  s
    .replace(/<[^>]{0,500}>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#39;|&rsquo;/g, '’')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
const COL: Record<string, RegExp> = {
  t: /^(title|name|item|item name|product|product name|dish|artwork|work|event|event name|what)$/,
  p: /^(price|variant price|regular price|amount|cost|retail price|item price|price \(.*\))$/,
  m: /^(currency|currency.code|currency code)$/,
  d: /^(description|body \(html\)|body|details|short description|about|notes?)$/,
  z: /^(size|dimensions|medium|materials?|year)$/,
  g: /^(category|type|product type|group|section|collection|product category|categories)$/,
  u: /^(url|link|product url|listing url|tickets?|ticket link|ticket url|buy)$/,
  w: /^(image src|image|image1|image url|photo|picture|hosted image urls?|images?)$/,
  n: /^(quantity|stock|inventory|variant inventory qty|qty)$/,
  h: /^(handle)$/,
  o: /^(status|published|visible)$/,
  a: /^(date|start|start date|day|when)$/,
  c: /^(time|start time|doors)$/,
  l: /^(venue|place|location|where|city)$/,
};
const MONEY: Record<string, string> = {
  USD: '$',
  GBP: '£',
  EUR: '€',
  CAD: 'CA$',
  AUD: 'A$',
  INR: '₹',
  JPY: '¥',
};

/** Three days in a row that only one order of day and month can read decide it for the whole file. */
const dates = (l: string[]): ((s: string) => string) => {
  const two = l.flatMap((s) => {
    const m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/.exec(s.trim());
    return m ? [[+m[1]!, +m[2]!]] : [];
  });
  const first = two.some((x) => x[0]! > 12) || !two.some((x) => x[1]! > 12);
  return (s) => {
    const t = s.trim();
    const iso = /^(20\d\d)-(\d\d)-(\d\d)/.exec(t);
    if (iso) return iso[0];
    const m = /^(\d{1,2})[/.-](\d{1,2})[/.-](20\d\d)/.exec(t);
    const pad = (n: number) => String(n).padStart(2, '0');
    if (m) return `${m[3]}-${pad(first ? +m[2]! : +m[1]!)}-${pad(first ? +m[1]! : +m[2]!)}`;
    const x = new Date(t + ' UTC');
    return /20\d\d/.test(t) && !Number.isNaN(+x) ? x.toISOString().slice(0, 10) : '';
  };
};
const clock = (s: string): string => {
  const m = /(\d{1,2})[:.h](\d{2})?\s*([ap]m)?|(\d{1,2})\s*([ap]m)/i.exec(s);
  if (!m) return '00:00';
  const half = (m[3] || m[5] || '').toLowerCase();
  const h = (+(m[1] || m[4])! % (half ? 12 : 24)) + (half === 'pm' ? 12 : 0);
  return `${String(h).padStart(2, '0')}:${m[2] || '00'}`;
};

export type Kind = 'price' | 'shop' | 'gig';
/** What the file has, as rows of that part. `pic`: the address of a photo, still to be fetched. */
export const readList = (raw: string, k: Kind): (Bit & { pic?: string })[] => {
  const all = cells(raw);
  const head = all[0]?.map((h) => h.trim().toLowerCase().replace(/_/g, ' ')) || [];
  const at = Object.fromEntries(
    Object.entries(COL).map(([f, r]) => [f, head.findIndex((h) => r.test(h))]),
  ) as Record<string, number>;
  /* without names on top: the first column is the name, and the first with digits the price */
  let rows = all.slice(1);
  if (at.t! < 0) {
    if (k === 'gig' || !all.length) return [];
    rows = all;
    at.t = 0;
    at.p = all[0]!.findIndex((c, i) => i > 0 && /\d/.test(c));
    at.d = all[0]!.findIndex((c, i) => i > 0 && i !== at.p && /\p{L}{3}/u.test(c));
  }
  const get = (r: string[], f: string): string => (at[f]! >= 0 ? plain(r[at[f]!]) : '');
  const day = dates(rows.map((r) => get(r, 'a')));
  const out: (Bit & { pic?: string })[] = [];
  const had = new Set<string>();
  for (const r of rows) {
    const t = get(r, 't').slice(0, k === 'gig' ? 80 : k === 'shop' ? 70 : 60);
    /* Shopify writes one product on several lines: only the first has its name */
    const key = get(r, 'h') || t;
    if (
      !t ||
      had.has(k === 'gig' ? key + get(r, 'a') : key) ||
      /^(draft|archived|false|no|hidden)$/i.test(get(r, 'o'))
    )
      continue;
    had.add(k === 'gig' ? key + get(r, 'a') : key);
    const x: Bit & { pic?: string } = { t };
    const u = get(r, 'u');
    if (/^(https?:\/\/)?[\w-]+(\.[\w-]+)+/.test(u)) x.u = u.slice(0, 300);
    if (k === 'gig') {
      const d = day(get(r, 'a'));
      if (!d) continue;
      x.at = `${d}T${clock(get(r, 'c') || get(r, 'a').replace(/^\S*\d{4}\S*?[T\s]/, ' '))}Z`;
      if (get(r, 'l')) x.p = get(r, 'l').slice(0, 100);
      if (get(r, 'd')) x.d = get(r, 'd').slice(0, 200);
    } else {
      const p = get(r, 'p');
      const m = MONEY[get(r, 'm').toUpperCase()];
      if (/\d/.test(p) && Number(p.replace(/[^\d]/g, '')) > 0)
        x.p = ((m && /^\d/.test(p) ? m : '') + p.replace(/^(\d+)\.0+$/, '$1')).slice(0, 24);
      const d = [get(r, 'z'), get(r, 'd')].filter(Boolean).join(', ');
      if (d)
        x.d = d.length > 90 && k === 'shop' ? d.slice(0, 89).replace(/\s\S*$/, '') + '…' : d.slice(0, 140);
      const g = get(r, 'g').split(/[>|;]/).at(-1)!.trim();
      if (g) x.g = g.slice(0, 30);
      if (k === 'shop') {
        const pic = get(r, 'w').split(/[\s,|]+/)[0]!;
        if (/^https:\/\//.test(pic)) x.pic = pic;
        if (get(r, 'n') && Number(get(r, 'n')) <= 0) x.s = '1';
      } else delete x.u;
    }
    out.push(x);
  }
  return out.slice(0, { price: 40, shop: 60, gig: 20 }[k]);
};
