/* What Google knew about a business: the owner's own export, and the free websites Google closed in 2024. */

/** Facts a business had there, in the shape a Canopy page needs. */
export type Shop = {
  name: string;
  line: string;
  /** What Google called the kind of business. */
  sort: string;
  town: string;
  tel: string;
  hours: string;
  web: string;
  map: string;
  own: { t: string; p?: string }[];
};

const DAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
const text = (v: unknown): string => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '');

/** "8:00 AM – 5:00 PM" becomes "8am–5pm". Other ways of writing a time stay as they are. */
const brief = (s: string): string =>
  text(s)
    .replace(
      /\b(\d{1,2})(?::00|(:\d\d))?\s?([AP])\.?M\b\.?/gi,
      (_, h, m = '', x) => h + m + x.toLowerCase() + 'm',
    )
    .replace(/\s*[–—-]\s*/g, '–');

/** One short line of opening hours: equal days in a row are joined, and closed days are left out when it is long. */
export const hours = (days: { day: string; open: string }[]): string => {
  const l = days
    .map((d) => ({ day: text(d.day).replace(/[:：]$/, ''), open: brief(d.open) }))
    .filter((d) => d.open);
  if (l.length === 7 && l.every((d) => d.open === l[0]!.open)) return l[0]!.open.slice(0, 60);
  const runs: { a: string; b: string; open: string }[] = [];
  for (const d of l) {
    const r = runs.at(-1);
    if (r?.open === d.open) r.b = d.day;
    else runs.push({ a: d.day, b: d.day, open: d.open });
  }
  const say = (x: typeof runs) =>
    x.map((r) => (r.a === r.b ? r.a : r.a + '–' + r.b) + ' ' + r.open).join(', ');
  let s = say(runs);
  if (s.length > 60) s = say(runs.filter((r) => /\d/.test(r.open)));
  while (s.length > 60 && s.includes(',')) s = s.slice(0, s.lastIndexOf(','));
  return s.length > 60 ? '' : s;
};

/** Google's words for a time: "09:00", or { hours: 9, minutes: 30 }. */
const clock = (t: any): string => {
  const [h, m] = typeof t === 'string' ? t.split(':').map(Number) : [t?.hours ?? 0, t?.minutes ?? 0];
  return Number.isInteger(h) && h >= 0 && h <= 24
    ? String(h).padStart(2, '0') + ':' + String(m || 0).padStart(2, '0')
    : '';
};
const first = (s: string, n: number): string => {
  if (s.length <= n) return s;
  const end = s.slice(0, n).match(/^.*[.!?。！？](?=\s|$)/)?.[0];
  return end && end.length > 24 ? end : s.slice(0, s.lastIndexOf(' ', n - 1)).replace(/[,;:\s]+$/, '') + '…';
};

/** A location from the export of a Google Business Profile, in its newer or its older form. null: this is something else. */
export const fromExport = (o: any): Shop | null => {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  const a = o.storefrontAddress || o.address,
    name = text(o.title) || text(o.locationName),
    tel = text(o.phoneNumbers?.primaryPhone) || text(o.primaryPhone),
    sort = o.categories?.primaryCategory || o.primaryCategory;
  if (!name || !(a?.addressLines || tel || sort || o.regularHours)) return null;
  const open = DAYS.map((d) => ({
    day: d[0] + d.slice(1, 3).toLowerCase(),
    open: (Array.isArray(o.regularHours?.periods) ? o.regularHours.periods : [])
      .slice(0, 40)
      .filter((p: any) => p?.openDay === d)
      .map((p: any) => clock(p.openTime) + '–' + clock(p.closeTime))
      .join(' and '),
  }));
  const place = [...(Array.isArray(a?.addressLines) ? a.addressLines : []), a?.locality, a?.postalCode]
    .map(text)
    .filter(Boolean)
    .join(', ');
  return {
    name: name.slice(0, 40),
    line: first(text(o.profile?.description), 140),
    sort: text(sort?.displayName),
    town: text(a?.locality).slice(0, 60),
    tel,
    hours: hours(open),
    web: text(o.websiteUri) || text(o.websiteUrl),
    map:
      text(o.metadata?.mapsUri) ||
      (place && 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(name + ', ' + place)),
    own: (Array.isArray(o.serviceItems) ? o.serviceItems : [])
      .slice(0, 40)
      .map((s: any) => {
        const n = Number(s?.price?.units);
        return {
          t: text(s?.freeFormServiceItem?.label?.displayName).slice(0, 40),
          ...(n > 0
            ? {
                p: new Intl.NumberFormat('en', {
                  style: 'currency',
                  currency: /^[A-Z]{3}$/.test(s.price.currencyCode) ? s.price.currencyCode : 'USD',
                  maximumFractionDigits: 0,
                }).format(n),
              }
            : {}),
        };
      })
      .filter((s: { t: string }) => s.t)
      .slice(0, 8),
  };
};

/** The address of an old Google site: a whole address, or the name it probably had. '' when it is not one. */
export const oldSite = (typed: string): string => {
  const t = typed.trim().toLowerCase(),
    m = t.match(
      /^(?:https?:\/\/)?(?:web\.archive\.org\/web\/\w+\/(?:https?:\/\/)?)?([a-z0-9-]{1,63}\.(?:business|negocio)\.site)(?::\d+)?(?:[/?#].*)?$/,
    );
  if (m) return m[1]!;
  if (/[./:@]/.test(t)) return '';
  const s = t
    .normalize('NFD')
    .replace(/[\u0300-\u036f'’]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return s.length > 1 ? s + '.business.site' : '';
};

const un = (s: string): string =>
  s
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x([0-9a-f]{1,6});|&#(\d{1,7});/gi, (_, h, d) => {
      const n = h ? parseInt(h, 16) : +d;
      /* the private range only holds Google's own icons */
      return n > 0 && n < 0x110000 && !(n >= 0xe000 && n <= 0xf8ff) ? String.fromCodePoint(n) : '';
    })
    .replace(/&quot;/g, '"')
    .replace(/&(?:nbsp|lrm|rlm);/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/[\u200e\u200f\u202a-\u202e]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
/** What stands inside the element that carries `mark`, up to its own closing tag. */
const inside = (html: string, mark: string): string => {
  const at = html.indexOf(mark);
  if (at < 0) return '';
  const tag = html.slice(html.lastIndexOf('<', at) + 1).match(/^\w+/)?.[0] || 'div',
    from = html.indexOf('>', at) + 1,
    ends = new RegExp(`<(/?)${tag}\\b`, 'gi');
  ends.lastIndex = from;
  for (let deep = 1, m; (m = ends.exec(html));) {
    deep += m[1] ? -1 : 1;
    if (!deep) return html.slice(from, m.index);
    if (m.index - from > 2e5) break;
  }
  return '';
};
const meta = (html: string, k: string): string =>
  un(html.match(new RegExp(`<meta property="${k}" content="([^"]*)"`))?.[1] || '');

/** Reads a saved copy of a website that Google made for a business. null: it is not one. */
export const fromSite = (html: string): (Shop & { pics: string[] }) | null => {
  const title = meta(html, 'og:title');
  if (!title || !/itemprop="(?:telephone|hasMap|openingHours|address)"/.test(html)) return null;
  const about = meta(html, 'og:description'),
    place = inside(html, 'itemprop="address"')
      .split(/<\/div>/i)
      .map(un)
      .filter(Boolean),
    /* "Vacation Home Rental Agency in Manzanita" */
    [, sort = about, town = ''] = about.match(/^(.+?) in (.+)$/) || [];
  const rows = [
    ...inside(html, 'itemprop="openingHours"').matchAll(
      /<th\b[^>]*>([^]*?)<\/th>\s*<td\b[^>]*>([^]*?)<\/td>/gi,
    ),
  ];
  const pic = /https?:\/\/lh\d\.googleusercontent\.com\/p\/([\w-]{20,200})/g,
    map = html.match(
      /<a\b[^>]*href="(https:\/\/www\.google\.com\/maps\/place\/[^"]{1,600})"[^>]*itemprop="hasMap"/,
    )?.[1];
  const name = un(inside(html, 'itemprop="name"')) || title;
  return {
    name: (name.length <= 40 ? name : title).slice(0, 40),
    line: first(
      un(
        inside(html, 'itemprop="disambiguatingDescription"')
          .split(/<\/(?:p|div)>/i)
          .find((x) => un(x).length > 30) || '',
      ) || about,
      140,
    ),
    sort: sort.slice(0, 40),
    town: (town || (/^[^\d〒]{2,40}/.exec(place.at(-2) || '')?.[0] ?? ''))
      .replace(/[\s,]+$/, '')
      .slice(0, 60),
    tel: decodeURIComponent(html.match(/href="tel:([+\d()\s-]{5,24})"/)?.[1] || ''),
    hours: hours(rows.map((r) => ({ day: un(r[1]!), open: un(r[2]!) }))),
    web: '',
    map: map ? un(map) : '',
    own: [],
    pics: [
      ...new Set(
        [...html.matchAll(pic)].map((m) => `https://lh3.googleusercontent.com/p/${m[1]}=w1200-h1200-rj`),
      ),
    ].slice(0, 7),
  };
};
