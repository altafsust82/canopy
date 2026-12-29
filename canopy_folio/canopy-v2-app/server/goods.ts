/* A shop or a list of dates that somebody already has elsewhere. Only what the page itself hands to programs is read:
   the list a Shopify shop offers, and the marks for search engines (JSON-LD) that shops and ticket pages carry. */
import { amount, risky } from '../src/rules.ts';
import type { Bit } from '../src/types.ts';
import { casesAt } from './cases.ts';
import { get, Oops, photo, text } from './import.ts';
import { safe } from './kept.ts';
import { need, type Call } from './talk.ts';
import { host } from './where.ts';
import { No, slow } from './web.ts';

type Row = Bit & { pic?: string };
const str = (v: unknown, n: number): string =>
  text(typeof v === 'string' ? v : '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, n);
const web = (v: unknown, base: string): string => {
  const s = Array.isArray(v)
    ? v[0]
    : v && typeof v === 'object'
      ? (v as { url?: unknown }).url || (v as { contentUrl?: unknown }).contentUrl
      : v;
  if (typeof s !== 'string' || !s) return '';
  try {
    const u = new URL(s, base);
    return /^https?:$/.test(u.protocol) ? u.href.slice(0, 400) : '';
  } catch {
    return '';
  }
};
const SIGN: Record<string, string> = {
  USD: '$',
  GBP: '£',
  EUR: '€',
  CAD: 'CA$',
  AUD: 'A$',
  INR: '₹',
  JPY: '¥',
};
const price = (p: unknown, c: unknown): string => {
  const n = amount(typeof p === 'number' ? String(p) : p);
  const m = typeof c === 'string' ? c.toUpperCase() : '';
  const t = n % 1 ? n.toFixed(2) : String(n);
  return n > 0 ? (SIGN[m] ? SIGN[m] + t : m ? t + ' ' + m : t) : '';
};
/** Every marked thing in a page, however deep it is. */
const things = (html: string): Record<string, any>[] => {
  const out: Record<string, any>[] = [];
  const walk = (v: any, deep: number) => {
    if (!v || typeof v !== 'object' || deep > 6 || out.length > 300) return;
    if (Array.isArray(v)) {
      v.slice(0, 200).forEach((x) => walk(x, deep + 1));
      return;
    }
    if (v['@type']) out.push(v);
    for (const k of [
      '@graph',
      'itemListElement',
      'item',
      'mainEntity',
      'subEvent',
      'event',
      'events',
      'hasVariant',
    ])
      walk(v[k], deep + 1);
  };
  for (const m of html
    .slice(0, 3e6)
    .matchAll(
      /<script\b[^>]{0,300}application\/ld\+json[^>]{0,300}>([^<]*(?:<(?!\/script>)[^<]*)*)<\/script>/gi,
    )) {
    try {
      walk(JSON.parse(m[1]!.trim()), 0);
    } catch {
      /* one broken mark does not hide the others */
    }
  }
  return out;
};
const is = (v: Record<string, any>, r: RegExp): boolean =>
  [v['@type']].flat().some((t) => typeof t === 'string' && r.test(t));

/** Dates: the clock at the place itself, whatever the time zone behind it says. */
export const datesIn = (html: string, base: string): Row[] => {
  const out: Row[] = [];
  for (const v of things(html)) {
    if (!is(v, /Event$|^Festival$/)) continue;
    const at = /^20\d\d-\d\d-\d\d(T\d\d:\d\d)?/.exec(String(v.startDate || ''))?.[0];
    const t = str(v.name, 80);
    if (!at || !t || out.some((x) => x.t === t && x.at!.startsWith(at.slice(0, 10)))) continue;
    if (Date.parse(at.slice(0, 10)) < Date.now() - 864e5 || /Cancelled/.test(String(v.eventStatus || '')))
      continue;
    const l = [v.location].flat()[0] || {};
    const town = typeof l.address === 'object' ? l.address?.addressLocality : '';
    const p = /VirtualLocation/.test(String(l['@type']))
      ? 'Online'
      : [str(l.name, 60), str(town, 40)].filter((x, i, a) => x && a.indexOf(x) === i).join(', ');
    const u = web(v.url, base) || web([v.offers].flat()[0], base);
    const d = str(v.description, 260);
    out.push({
      t,
      at: (at.length > 10 ? at : at + 'T00:00') + 'Z',
      ...(p ? { p: p.slice(0, 100) } : {}),
      ...(d ? { d: d.length > 200 ? d.slice(0, 199).replace(/\s\S*$/, '') + '…' : d } : {}),
      ...(u && !risky(u) && !safe.bad(u) ? { u } : {}),
    });
  }
  return out.sort((a, b) => Date.parse(a.at!) - Date.parse(b.at!)).slice(0, 20);
};
export const goodsIn = (html: string, base: string): Row[] => {
  const out: Row[] = [];
  for (const v of things(html)) {
    if (!is(v, /^(Product|ProductGroup|VisualArtwork|Painting|Book)$/)) continue;
    const t = str(v.name, 70);
    if (!t || out.some((x) => x.t === t)) continue;
    const o = [v.offers].flat()[0] || {};
    const p = price(
      o.price ?? o.lowPrice ?? o.priceSpecification?.price,
      o.priceCurrency ?? o.priceSpecification?.priceCurrency,
    );
    const u = web(v.url, base) || web(o.url, base);
    const size = [v.artMedium, v.artform]
      .map((x) => str(x, 40))
      .filter(Boolean)
      .join(', ');
    const pic = web(v.image, base);
    out.push({
      t,
      ...(p ? { p } : {}),
      ...(size ? { d: size } : {}),
      ...(u && !risky(u) && !safe.bad(u) ? { u } : {}),
      ...(/OutOfStock|SoldOut|Discontinued/.test(String(o.availability || '')) ? { s: '1' } : {}),
      ...(pic ? { pic } : {}),
    });
  }
  return out.slice(0, 60);
};
/** The list that a Shopify shop gives to everybody. */
export const shopify = (raw: string, base: string, money = ''): Row[] => {
  let o: any;
  try {
    o = JSON.parse(raw);
  } catch {
    return [];
  }
  return (Array.isArray(o?.products) ? o.products : []).slice(0, 60).flatMap((x: any): Row[] => {
    const t = str(x?.title, 70);
    const v = Array.isArray(x?.variants) ? x.variants : [];
    if (!t) return [];
    const l = v
      .map((y: any) => amount(y?.price))
      .filter((n: number) => n > 0)
      .sort((a: number, b: number) => a - b);
    const p = l.length ? (l[0] !== l.at(-1) ? 'From ' : '') + price(l[0], money) : '';
    const u =
      typeof x.handle === 'string' && /^[\w%-]+$/.test(x.handle)
        ? new URL('/products/' + x.handle, base).href
        : '';
    const pic = web(x?.images?.[0]?.src, base);
    return [
      {
        t,
        ...(p ? { p } : {}),
        ...(str(x.product_type, 30) ? { g: str(x.product_type, 30) } : {}),
        ...(u && !safe.bad(u) ? { u } : {}),
        ...(v.length && v.every((y: any) => y?.available === false) ? { s: '1' } : {}),
        ...(pic ? { pic } : {}),
      },
    ];
  });
};

export const GOODS: Record<string, Call> = {
  async 'POST /api/goods'(q, b, u) {
    need(u);
    /* the photos of a list, a few at a time */
    if (Array.isArray(b.pics)) {
      slow('gp' + u.id, 60, 60);
      const l = b.pics
        .slice(0, 4)
        .map((x: unknown) =>
          typeof x === 'string' && /^https?:\/\//.test(x) && !safe.bad(x) ? x.slice(0, 1500) : '',
        );
      return { pics: await Promise.all(l.map((x: string) => photo(x))) };
    }
    slow('go' + u.id, 12, 60);
    const typed = str(b.u, 400);
    const full = /^https?:\/\//i.test(typed) ? typed : 'https://' + typed;
    if (!typed.includes('.') || risky(full) || !URL.canParse(full) || safe.bad(full)) {
      throw new No(
        400,
        b.k === 'story'
          ? 'Paste the address of your website.'
          : 'Paste the address of your shop or your events.',
        'u',
      );
    }
    const url = new URL(/^http:/i.test(full) ? full : host(full.slice(8)));
    const dates = b.k === 'gig';
    try {
      if (b.k === 'story') return { l: await casesAt(url) };
      if (!dates) {
        const list = await get(new URL('/products.json?limit=60', url).href, {
          accept: 'application/json',
          max: 4e6,
        }).catch(() => null);
        if (list) {
          const home = await get(url.href).catch(() => null);
          const money = /Shopify\.currency\s*=\s*\{[^}]{0,80}"active":\s*"([A-Z]{3})"/.exec(
            home?.body.toString('utf8') || '',
          )?.[1];
          const l = shopify(list.body.toString('utf8'), list.url, money);
          if (l.length) return { l };
        }
      }
      const g = await get(url.href);
      const l = (dates ? datesIn : goodsIn)(g.body.toString('utf8'), g.url);
      if (l.length) return { l };
    } catch (e) {
      throw new No(400, e instanceof Oops ? e.message : 'That page could not be read.', 'u');
    }
    throw new No(
      400,
      dates
        ? 'There are no dates on that page that Canopy can read. Eventbrite, Luma, Songkick and most ticket pages work with the page of one event or of the organiser. A file works too.'
        : 'There are no products on that page that Canopy can read. Shopify shops work. Etsy and others do not let programs in: download your list there as a file, and choose it below.',
      'u',
    );
  },
};
