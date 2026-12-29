/* "Bring your page over": reads one public page the person points to and suggests what to keep. Nothing is saved here.
   A server that fetches addresses for strangers must never reach its own network, so every address is checked and then pinned. */
import http from 'node:http';
import https from 'node:https';
import type { LookupAddress } from 'node:dns';
import dns from 'node:dns/promises';
import net from 'node:net';
import zlib from 'node:zlib';
import { fromExport, fromSite, oldSite, type Shop } from '../src/google.ts';
import type { Help } from './render.ts';
import type { Post } from '../src/types.ts';

/** A plain sentence for the person: what went wrong. */
export class Oops extends Error {}

type File = { body: Buffer; type: string };
/** What a page says about somebody. */
export type Found = {
  /** What another of the pages says instead. */
  alts?: Partial<Record<'name' | 'line' | 'town' | 'mail' | 'tel', { v: string; i: number }[]>>;
  feel: string;
  name: string;
  line: string;
  job: string;
  nets: Record<string, string>;
  more: { t: string; u: string }[];
  mail: string;
  tel: string;
  /** The address of a picture. */
  pic?: string;
  /** Moments and awards, from ORCID. */
  path?: { y: string; t: string }[];
  badge?: string[];
  /** Lists that keep themselves up to date, with what they hold now. */
  feeds?: { u: string; t: string; posts: Post[] }[];
  /** What only a business on Google has: town, hours, services with prices, photos, and when the copy was saved. */
  town?: string;
  hours?: string;
  own?: { t: string; p?: string }[];
  pics?: string[];
  /** What each of those pictures is called. */
  names?: string[];
  saved?: number;
  /** What customers said, and the stars, from Google. */
  said?: { d: string; t: string; s: string; r: number }[];
  score?: { s: string; v: string; n: string; u: string };
  /** How often published work is cited, and with whom somebody writes, from OpenAlex. */
  nums?: { v: string; t: string }[];
  mates?: string;
};

const blocked = new net.BlockList();
for (const [a, n] of [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24],
  ['192.88.99.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4],
] as [string, number][]) {
  blocked.addSubnet(a, n);
}
/* of IPv6, only the public range counts, without the parts that wrap an IPv4 address or are for documentation */
const v6 = new net.BlockList();
v6.addSubnet('2000::', 3, 'ipv6');
const v6no = new net.BlockList();
for (const [a, n] of [
  ['2001::', 23],
  ['2001:db8::', 32],
  ['2002::', 16],
  ['3fff::', 20],
] as [string, number][]) {
  v6no.addSubnet(a, n, 'ipv6');
}
export const isPublic = (ip: string): boolean =>
  net.isIPv4(ip)
    ? !blocked.check(ip)
    : net.isIPv6(ip)
      ? v6.check(ip, 'ipv6') && !v6no.check(ip, 'ipv6')
      : false;
const LOCAL = () =>
  process.env.CANOPY_URL
    ? ''
    : process.env.CANOPY_IMPORT_TEST ||
      ''; /* tests only: one local host:port. Never once Canopy has a public address. */
const once = async (
  u: URL,
  max: number,
  accept: string,
  ms: number,
  peek = false,
): Promise<{ to: URL } | (File & { to?: undefined })> => {
  if (!/^https?:$/.test(u.protocol) || u.username || u.password) {
    throw new Oops('That link cannot be read.');
  }
  const test = !!LOCAL() && u.host === LOCAL();
  if (u.port && !test) {
    throw new Oops('That link has an unusual address.');
  }
  const host = u.hostname.replace(/^\[|\]$/g, '');
  let ip = test ? '127.0.0.1' : host;
  if (!test) {
    if (net.isIP(host)) {
      throw new Oops('Use the page’s name, like linktr.ee/you.');
    }
    let l: LookupAddress[];
    try {
      l = await dns.lookup(host, { all: true });
    } catch (e) {
      throw Object.assign(new Oops('That page was not found. Check the spelling.'), {
        none: (e as NodeJS.ErrnoException).code === 'ENOTFOUND',
      });
    }
    if (!l.length || l.some((x) => !isPublic(x.address))) {
      throw new Oops('That page cannot be read from here.');
    }
    ip = (l.find((x) => x.family === 4) || l[0]!).address;
  }
  return new Promise((ok, no) => {
    const q = (u.protocol === 'https:' ? https : http).get(
      {
        protocol: u.protocol,
        host: ip,
        servername: test ? undefined : host,
        port: u.port || undefined,
        path: u.pathname + u.search,
        headers: {
          host: u.host,
          'user-agent': 'Mozilla/5.0 (compatible; CanopyImport/1.0)',
          accept,
          'accept-encoding': 'gzip, br',
          'accept-language': 'en',
        },
        timeout: ms,
      },
      (r) => {
        const loc = r.headers.location;
        if ([301, 302, 303, 307, 308].includes(r.statusCode!) && loc) {
          r.resume();
          ok({ to: new URL(loc, u) });
          return;
        }
        if (peek && r.statusCode! < 300) {
          ok({ body: Buffer.alloc(0), type: '' });
          q.destroy();
          return;
        }
        if (r.statusCode !== 200) {
          r.resume();
          no(
            Object.assign(
              new Oops(
                r.statusCode === 404
                  ? 'That page does not exist any more.'
                  : 'That page did not let Canopy read it.',
              ),
              { gone: r.statusCode === 404 || r.statusCode === 410 },
            ),
          );
          return;
        }
        let n = 0;
        const l: Buffer[] = [];
        const z = r.headers['content-encoding'];
        const s =
          z === 'gzip' ? r.pipe(zlib.createGunzip()) : z === 'br' ? r.pipe(zlib.createBrotliDecompress()) : r;
        r.on('data', (d) => {
          n += d.length;
          if (n > max) {
            q.destroy(new Oops('That page is too large to read.'));
          }
        });
        let m = 0;
        s.on('data', (d) => {
          m += d.length;
          if (m > max * 4) {
            q.destroy(new Oops('That page is too large to read.'));
            return;
          }
          l.push(d);
        });
        s.on('end', () => ok({ body: Buffer.concat(l), type: r.headers['content-type'] || '' }));
        s.on('error', () => no(new Oops('That page could not be read.')));
      },
    );
    q.on('timeout', () => q.destroy(new Oops('That page took too long to answer.')));
    q.on('error', (e) => no(e instanceof Oops ? e : new Oops('That page could not be reached.')));
  });
};
export const get = async (
  url: string,
  { max = 3e6, accept = 'text/html,application/xhtml+xml', ms = 9000, peek = false } = {},
): Promise<File & { url: string }> => {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    throw new Oops('That link does not look right.');
  }
  for (let i = 0; i < 6; i++) {
    const r = await once(u, max, accept, ms, peek);
    if (!r.to) {
      return { ...r, url: u.href };
    }
    u = r.to;
  }
  throw new Oops('That page keeps sending visitors elsewhere.');
};
/** Is a page still there? 'gone' only when that is certain; many websites do not answer programs at all. */
export const there = async (url: string): Promise<'ok' | 'gone' | 'unsure'> => {
  try {
    await get(url, { ms: 6000, accept: '*/*', peek: true });
    return 'ok';
  } catch (e) {
    const x = e as { gone?: boolean; none?: boolean };
    if (x.gone) {
      return 'gone';
    }
    /* a name that does not exist, and not just a computer without internet */
    return x.none &&
      (await dns.lookup('example.com').then(
        () => true,
        () => false,
      ))
      ? 'gone'
      : 'unsure';
  }
};
const ENT: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ndash: '–',
  mdash: '—',
  rsquo: '’',
  lsquo: '‘',
  ldquo: '“',
  rdquo: '”',
  hellip: '…',
};
const un = (s: string) =>
  s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, k: string) =>
    k[0] === '#'
      ? ((n) => (n > 0 && n < 0x110000 ? String.fromCodePoint(n) : ''))(
          k[1]!.toLowerCase() === 'x' ? parseInt(k.slice(2), 16) : +k.slice(1),
        )
      : (ENT[k.toLowerCase()] ?? m),
  );
/** A page up to its last ">", so a search for one always ends quickly. */
const whole = (html: string): string => html.slice(0, html.lastIndexOf('>') + 1);
/* After the last ">" there is no tag left. Looking for one there, again for every "<", would take very long. */
const untag = (h: string): string => {
  const end = h.lastIndexOf('>') + 1;
  return h.slice(0, end).replace(/<[^>]+>/g, ' ') + h.slice(end);
};
type Pair = { tag: string; inner: string; from: number; to: number };
/** Every <x …>…</x>, in one walk through the page. A page with thousands of tags that never close costs no more. */
export function* pairs(h: string, name: string): Generator<Pair> {
  const page = h.slice(0, h.lastIndexOf('>') + 1);
  const open = new RegExp(`<${name}\\b[^>]*>`, 'gi');
  const shut = new RegExp(`</${name}>`, 'gi');
  for (let a = open.exec(page); a; a = open.exec(page)) {
    shut.lastIndex = open.lastIndex;
    const b = shut.exec(page);
    if (!b) return;
    yield { tag: a[0], inner: page.slice(open.lastIndex, b.index), from: a.index, to: shut.lastIndex };
    open.lastIndex = shut.lastIndex;
  }
}
const without = (h: string, name: string): string => {
  let out = '';
  let at = 0;
  for (const x of pairs(h, name)) {
    out += h.slice(at, x.from) + ' ';
    at = x.to;
  }
  return out + h.slice(at);
};
export const text = (h: string) =>
  un(untag(['script', 'style', 'svg', 'noscript'].reduce(without, h)))
    .replace(/\s+/g, ' ')
    .trim();
const attr = (t: string, n: string) => {
  const m = t.match(new RegExp('\\s' + n + '\\s*=\\s*("([^"]*)"|\'([^\']*)\'|([^\\s>]+))', 'i'));
  return m ? un(m[2] ?? m[3] ?? m[4] ?? '') : '';
};
const BUILDER =
  /(^|\.)(linktr\.ee|carrd\.co|start\.page|buffer\.com|bento\.me|read\.cv|tap\.bio|beacons\.ai|lnk\.bio|linkin\.bio|milkshake\.app|about\.me|campsite\.bio|bio\.link|solo\.to|snipfeed\.co|stan\.store|bio\.site|biosites\.com|zaap\.bio|heylink\.me|hey\.link|msha\.ke|taplink\.cc|web\.archive\.org|archive\.org)$/;
const NOISE =
  /^(privacy|terms|cookie|report|sign up|log ?in|sign in|join|learn more|skip to|menu|home|close|share|subscribe now|get started|create your|make your own|powered by|made with|built with|contact support|help|accept|manage|download the app)/i;
const SHARE =
  /(facebook\.com\/(sharer|share)|twitter\.com\/(intent|share)|x\.com\/intent|linkedin\.com\/(share|sharing)|reddit\.com\/submit|line\.me\/(lineit|r\/msg|R\/msg)|kakao\.com\/share|threads\.(net|com)\/intent|bsky\.app\/intent|pinterest\.[a-z.]+\/pin\/create|wa\.me\/\?text|t\.me\/share)/i;
const old = (u: string) =>
  u.replace(/^https?:\/\/web\.archive\.org\/web\/\d+(?:[a-z_]+)?\/(https?:\/\/)/i, '$1');
/** The Start Page somebody had at Buffer, live or as a kept copy: "name.start.page". Empty for any other address. */
export const fromBuffer = (u: string): string => {
  try {
    const x = new URL(old(u));
    return /(^|\.)start\.page$/i.test(x.hostname)
      ? (x.hostname.replace(/^www\./i, '') + x.pathname.replace(/\/+$/, '')).toLowerCase().slice(0, 200)
      : '';
  } catch {
    return '';
  }
};
/* what a page says about somebody, from its own markup. h: helpers from the page drawer (known networks, jobs). */
/* how a page feels, from its own words. Said only when the words are clear about it. */
const FEEL = {
  art: /\b(artists?|gallery|galleries|exhibitions?|paintings?|sculptures?|illustrat\w+|ceramics?|studio|poet\w*|canvas|prints|collage)\b/g,
  care: /\b(patients?|clinics?|clinical|treatments?|therap\w+|appointments?|insurance|health\w*|symptoms?|rehab\w*|dental|medical)\b/g,
  tech: /\b(developers?|software|code|github|api|engineer\w*|data|startups?|saas|open source|typescript|python|cloud|machine learning)\b/g,
  lux: /\b(luxury|bespoke|couture|exclusive|atelier|five-star|curated|finest|private clients?|heritage|high-end)\b/g,
};
const feels = (t: string): string => {
  const said = t.toLowerCase();
  const sc = Object.entries(FEEL)
    .map(([k, r]): [string, number] => [
      k,
      new Set(said.match(r) || []).size * 2 + Math.min(6, (said.match(r) || []).length),
    ])
    .sort((a, b) => b[1] - a[1]);
  const [a, b] = sc as [[string, number], [string, number]];
  return a[1] >= 6 && a[1] >= b[1] * 1.3 ? a[0] : '';
};
/* a card has a title, and often a sentence under it. The title is the first part with a word in it. */
const heading = (inner: string): string =>
  /<(?:div|p|h[1-6]|br)\b/i.test(inner)
    ? inner.split(/<\/(?:div|p|h[1-6])>|<br\b[^>]{0,200}>/i).find((x) => /\p{L}{2}/u.test(text(x))) || inner
    : inner;
/** The address a browser writes at the top of a page it saves, or the one the page gives itself. */
export const savedFrom = (html: string): string => {
  const top = html.slice(0, 2e5);
  const u =
    /<!-- saved from url=\(\d{1,5}\)(https?:\/\/[^\s]{4,500}) -->/i.exec(top.slice(0, 1500))?.[1] ||
    attr(/<link\s[^>]{0,300}rel=["']?canonical[^>]{0,600}>/i.exec(top)?.[0] || '', 'href');
  return /^https?:/i.test(u) && URL.canParse(u) ? u : '';
};
/** What the top of a page says about itself, for programs. */
export const metas = (html: string): Record<string, string> => {
  const meta: Record<string, string> = {};
  for (const t of whole(html).match(/<meta\b[^>]*>/gi) || []) {
    const k = (attr(t, 'property') || attr(t, 'name')).toLowerCase();
    const v = attr(t, 'content').trim();
    if (k && v && !meta[k]) {
      meta[k] = v;
    }
  }
  return meta;
};
export const read = (html: string, url: string, h: Help): Found => {
  html = whole(html);
  url = old(url);
  let host = '';
  try {
    host = new URL(url).hostname;
  } catch {}
  const own = !BUILDER.test(host);
  const meta = metas(html);
  const links: { t: string; u: string }[] = [];
  const seen = new Set<string>();
  let name = '';
  let line = meta['og:description'] || meta.description || '';
  let pic = meta['og:image'] || meta['twitter:image'] || '';
  let mail = '';
  let tel = '';
  const add = (t: string, u: string) => {
    try {
      u = old(new URL(un(u), url).href);
    } catch {
      return;
    }
    if (/^mailto:/i.test(u)) {
      mail ||= decodeURIComponent(u.slice(7).split('?')[0]!);
      return;
    }
    if (/^tel:/i.test(u)) {
      tel ||= u.slice(4);
      return;
    }
    if (!/^https?:/.test(u) || SHARE.test(u)) {
      return;
    }
    const x = new URL(u);
    t = text(t).slice(0, 80);
    if (
      x.hostname.replace(/^www\./, '') === host.replace(/^www\./, '') ||
      BUILDER.test(x.hostname) ||
      NOISE.test(t)
    ) {
      return;
    }
    const k = x.hostname.replace(/^www\./, '') + x.pathname.replace(/\/$/, '') + x.search;
    if (seen.has(k)) {
      return;
    }
    seen.add(k);
    links.push({ t, u: x.href });
  };
  /* pages built with Linktree and others carry their content as data */
  for (const { tag, inner } of pairs(html, 'script')) {
    if (!/id="__NEXT_DATA__"|type="application\/(?:ld\+)?json"/i.test(tag)) continue;
    let j: unknown;
    try {
      j = JSON.parse(inner);
    } catch {
      continue;
    }
    let n = 0;
    const walk = (o: any, d: number): void => {
      if (!o || typeof o !== 'object' || d > 9 || n++ > 6000) {
        return;
      }
      if (Array.isArray(o)) {
        o.forEach((x) => walk(x, d + 1));
        return;
      }
      const t = o.title ?? o.name ?? o.label;
      const u = o.url ?? o.href ?? o.link;
      if (typeof u === 'string' && /^(https?:|mailto:|tel:)/i.test(u) && typeof t === 'string' && t) {
        add(t, u);
      } else if (typeof u === 'string' && h.netOf(u)) {
        add('', u);
      }
      if (
        /^(Person|Organization|LocalBusiness|ProfilePage)$/.test(o['@type']) &&
        typeof o.name === 'string'
      ) {
        name ||= o.name;
      }
      if (typeof o.profilePictureUrl === 'string') {
        pic = o.profilePictureUrl;
      }
      if (typeof o.pageTitle === 'string' && o.pageTitle) {
        name = o.pageTitle.replace(/^@/, '');
      }
      if (typeof o.description === 'string' && o.username) {
        line = o.description;
      }
      if (Array.isArray(o.sameAs)) {
        o.sameAs.forEach((x: unknown) => typeof x === 'string' && add('', x));
      }
      for (const k in o) {
        walk(o[k], d + 1);
      }
    };
    walk(j, 0);
  }
  for (const { tag, inner } of pairs(html, 'a')) {
    const u = attr(tag, 'href');
    /* links nobody can see are adverts of the service */
    if (/\shidden[\s>=]/i.test(tag.replace(/"[^"]*"/g, '""')) || /display:\s*none/i.test(tag)) {
      continue;
    }
    if (u && u[0] !== '#') {
      add(heading(inner) || attr(tag, 'aria-label') || '', u);
    }
    const l = links.at(-1);
    if (l && !l.t) {
      l.t = attr(tag, 'aria-label').slice(0, 80);
    }
  }
  const h1 = pairs(html, 'h1').next().value?.inner;
  const title = text(pairs(html, 'title').next().value?.inner || '');
  name = text(name || (own ? meta['og:site_name'] || h1 : h1) || meta['og:title'] || title)
    .replace(/^@\S+\s+(?=\S.*link in bio)/i, '')
    .replace(
      /\s*[|–—·-]\s*(link in bio|linktree|instagram|carrd|bento|start page|home|official site).*$/i,
      '',
    )
    .replace(/^@/, '')
    .slice(0, 40);
  line = text(line)
    .replace(/^.*\bProfile and social media links for .*$/i, '')
    .replace(/^View .{0,80}?('s|’s) (Linktree|links?).*$/i, '')
    .replace(/^.*\bLinktree\. Make your link do more\.?$/i, '');
  const nets: Record<string, string> = {};
  const more: Found['more'] = [];
  for (const l of links) {
    const n = h.netOf(l.u);
    if (n) {
      if (!nets[n]) {
        nets[n] = l.u;
        continue;
      }
      if (!l.t || /^@?[\w.]+$/.test(l.t)) {
        continue;
      }
    }
    const host2 = new URL(l.u).hostname.replace(/^www\./, '');
    more.push({ t: (l.t || host2).slice(0, 40), u: l.u });
  }
  if (own && host) {
    nets.web = new URL(url).origin;
  }
  const all = (name + ' ' + line + ' ' + title).toLowerCase();
  const job =
    h
      .jobs()
      .filter((j) => new RegExp('\\b' + j.toLowerCase().replace(/[^\w\s]/g, '.?') + 's?\\b').test(all))
      .sort((a, b) => b.length - a.length)[0] || '';
  const feel = feels(text(html).slice(0, 60000) + ' ' + all);
  try {
    pic = pic ? new URL(un(pic), url).href : '';
  } catch {
    pic = '';
  }
  return {
    feel,
    name,
    line: line.slice(0, 140),
    job,
    nets,
    more: more.filter((m) => !h.risky(m.u)).slice(0, 20),
    mail: h.mailOk(mail) ? mail : '',
    tel: tel.replace(/[^+\d\s()-]/g, '').slice(0, 24),
    pic,
  };
};
/** Whose profile this is, from the title it gives to other apps: "Ada (@ada) on X" is Ada. */
export const called = (html: string): string => {
  const m = (whole(html).match(/<meta\b[^>]*>/gi) || []).find((t) => attr(t, 'property') === 'og:title');
  return text((m && attr(m, 'content')) || '')
    .replace(/\s*(\(@?[\w.]+\)|[|•–—·-]\s).*$/, '')
    .slice(0, 40);
};
/** A business as Google knew it, in the shape of every other page. */
export const shop = (s: Shop, h: Help): Found => {
  const said = ` ${s.sort} `.toLowerCase(),
    job =
      h
        .jobs()
        .filter((j) => said.includes(` ${j.toLowerCase()} `))
        .sort((a, b) => b.length - a.length)[0] || s.sort.slice(0, 40),
    web = /^https?:\/\//i.test(s.web) && !oldSite(s.web) ? s.web : '';
  const net = web && h.netOf(web);
  return {
    ...{
      feel: '',
      name: s.name,
      line: s.line,
      job,
      mail: '',
      tel: s.tel.replace(/[^+\d\s()-]/g, '').slice(0, 24),
    },
    nets: web ? { [net || 'web']: web } : {},
    more: s.map && !h.risky(s.map) ? [{ t: 'Find us on Google Maps', u: s.map }] : [],
    ...{ town: s.town, hours: s.hours, own: s.own },
  };
};
/** A saved copy of a website Google made, or null when the page is something else. */
export const googleSite = (html: string, h: Help): Found | null => {
  const s = fromSite(html);
  return s && { ...shop(s, h), pics: s.pics };
};
/* Google closed its free websites in March 2024. The Internet Archive kept copies of many of them. */
export const oldGoogle = async (typed: string, h: Help): Promise<Found> => {
  const host = oldSite(typed);
  if (!host) {
    throw new Oops('An old Google site looks like yourname.business.site.');
  }
  const from = LOCAL() ? 'http://' + LOCAL() : 'https://web.archive.org';
  let list: string;
  try {
    list = (
      await get(
        `${from}/cdx/search/cdx?url=${host}&fl=timestamp,original&filter=statuscode:200&to=20240305&limit=-4`,
        { max: 2e4, accept: 'text/plain', ms: 25000 },
      )
    ).body.toString('latin1');
  } catch {
    throw new Oops('The web archive is not answering right now. Try again in a few minutes.');
  }
  const l = [...list.matchAll(/^(\d{14}) (https?:\/\/\S+)$/gm)].reverse();
  if (!l.length) {
    throw new Oops(
      `No copy of ${host} was kept. Check the name, or use the file from Google below: it has more in it anyway.`,
    );
  }
  /* the newest copy first. The last days of some sites only say that they moved. */
  for (const [, at, u] of l.slice(0, 3)) {
    let r: Found | null = null;
    try {
      r = googleSite(
        (await get(`${from}/web/${at}id_/${u}`, { max: 4e6, ms: 25000 })).body.toString('utf8'),
        h,
      );
    } catch {}
    if (r) {
      return { ...r, saved: Date.UTC(+at!.slice(0, 4), +at!.slice(4, 6) - 1, +at!.slice(6, 8), 12) };
    }
  }
  throw new Oops('A copy was kept, but it is empty or damaged. Use the file from Google below.');
};
/* words and links somebody copied by hand: "My shop: shop.com", a name above its link, or "Instagram: @me" */
export const readText = (t: string, h: Help): Found => {
  const e = (s: string) => s.replace(/[&<>"]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const LK =
    /(?:https?:\/\/|www\.)[^\s<>"]+|(?<![@\w.])(?:[a-z0-9-]{1,63}\.){1,8}[a-z]{2,24}(?:\/[^\s<>"]*)?/i;
  const MAIL = /[^\s@<>"']{1,64}@[^\s@<>"']{1,250}\.[^\s@<>"']{2,63}/;
  const said: string[] = [];
  const as: string[] = [];
  let wait = '';
  for (const raw of t.slice(0, 2e5).split(/\r?\n/).slice(0, 400)) {
    const l = raw
      .slice(0, 2000)
      .replace(/\s+/g, ' ')
      .replace(/^[-*•\d.)\s]+(?=\S)/, '')
      .trim();
    if (!l) {
      continue;
    }
    const m = l.match(MAIL);
    if (m) {
      as.push(`<a href="mailto:${e(m[0])}">Email</a>`);
      continue;
    }
    const k = l.match(/^([\p{L} ]{1,24}?)\s*[:\-–]\s*@?([\w.-]{2,60})$/u);
    const n = k && !LK.test(l) && h.netNamed(k[1]!.trim(), k[2]!);
    if (n) {
      as.push(`<a href="${e(n)}"></a>`);
      continue;
    }
    const u = l.match(LK);
    if (u) {
      const a = u[0].replace(/[),.;]+$/, '');
      const at = u.index!;
      const r = (l.slice(0, at) + ' ' + l.slice(at + u[0].length))
        .replace(/\s+/g, ' ')
        .replace(/^[\s:\-–|(]+|[\s:\-–|()]+$/g, '');
      if (!r && wait && said.at(-1) === wait) {
        said.pop();
      }
      as.push(`<a href="${e(/^https?:/i.test(a) ? a : 'https://' + a)}">${e(r || wait)}</a>`);
      wait = '';
    } else {
      said.push(l);
      wait = l.length <= 60 ? l : '';
    }
  }
  const name = said[0] && said[0].length <= 40 ? said.shift()! : '';
  return read(
    `<title>${e(name)}</title><meta name="description" content="${e(said.join(' ').slice(0, 300))}">${as.join('')}`,
    'https://web.archive.org/',
    h,
  );
};
/* a saved Read.cv or similar export */
export const readJson = (o: any, h: Help): Found => {
  const s = fromExport(o);
  if (s) {
    return shop(s, h);
  }
  const html = '<script type="application/json">' + JSON.stringify(o).replace(/</g, '\\u003c') + '</script>';
  const r = read(html, 'https://read.cv/', h);
  const g = o.general || o.profile || o.basics || o;
  return {
    ...r,
    feel: r.feel || feels(JSON.stringify(o).slice(0, 60000)),
    name: String(g.displayName || g.name || r.name || '').slice(0, 40),
    line: String(g.byline || g.about || g.summary || g.label || r.line || '')
      .replace(/\s+/g, ' ')
      .slice(0, 140),
  };
};
/* a ZIP export: only the text files inside are opened, one at a time and never larger than 3 MB */
export const unzip = (b: Buffer): { name: string; text: string }[] => {
  const bad = () => new Oops('That ZIP file could not be opened.');
  let e = b.length - 22;
  while (e >= 0 && e > b.length - 66000 && b.readUInt32LE(e) !== 0x06054b50) {
    e--;
  }
  if (e < 0 || b.readUInt32LE(e) !== 0x06054b50) {
    throw bad();
  }
  const n = Math.min(b.readUInt16LE(e + 10), 2000);
  const out: { name: string; text: string }[] = [];
  let p = b.readUInt32LE(e + 16);
  try {
    for (let i = 0; i < n && out.length < 12; i++) {
      if (b.readUInt32LE(p) !== 0x02014b50) {
        throw bad();
      }
      const how = b.readUInt16LE(p + 10);
      const z = b.readUInt32LE(p + 20);
      const full = b.readUInt32LE(p + 24);
      const ln = b.readUInt16LE(p + 28);
      const name = b.toString('utf8', p + 46, p + 46 + ln);
      const at = b.readUInt32LE(p + 42);
      p += 46 + ln + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
      if (
        !/\.(json|html?)$/i.test(name) ||
        /(^|\/)(\.|__MACOSX)/.test(name) ||
        full > 3e6 ||
        ![0, 8].includes(how)
      ) {
        continue;
      }
      const s = at + 30 + b.readUInt16LE(at + 26) + b.readUInt16LE(at + 28);
      const d = b.subarray(s, s + z);
      out.push({
        name,
        text: (how ? zlib.inflateRawSync(d, { maxOutputLength: 3e6 }) : d)
          .toString('utf8')
          .replace(/^\ufeff/, ''),
      });
    }
  } catch (x) {
    throw x instanceof Oops ? x : bad();
  }
  return out;
};
export const readZip = (b: Buffer, h: Help): Found => {
  const l = unzip(b);
  const js = l
    .filter((f) => /json$/i.test(f.name))
    .flatMap((f): [string, any][] => {
      try {
        return [[f.name, JSON.parse(f.text)]];
      } catch {
        return [];
      }
    });
  const pg = l.find((f) => /(^|\/)index\.html?$/i.test(f.name)) || l.find((f) => /html?$/i.test(f.name));
  if (js.length) {
    const one =
      js.find(
        ([, o]) => o && !Array.isArray(o) && (o.general || o.profile || o.basics || o.displayName || o.name),
      ) || js[0]!;
    const all =
      js.length === 1
        ? one[1]
        : { ...(Array.isArray(one[1]) ? {} : one[1]), files: js.filter((x) => x !== one).map((x) => x[1]) };
    return readJson(all, h);
  }
  if (pg) {
    return read(pg.text, 'https://read.cv/', h);
  }
  throw new Oops('There is no page or data file inside that ZIP.');
};
/* does a page the owner points to hold their code? The code can also be a DNS TXT record. */
export const holds = async (url: string, code: string): Promise<boolean> => {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return false;
  }
  const dnsOk = dns.resolveTxt(u.hostname).then(
    (l) => l.some((r) => r.join('').includes(code)),
    () => false,
  );
  const page = get(url, { max: 4e6 }).then(
    (r) => r.body.toString('utf8').includes(code),
    (e: Error) => e,
  );
  const [d, p] = await Promise.all([
    Promise.race([dnsOk, new Promise((r) => setTimeout(r, 4000, false).unref?.())]),
    page,
  ]);
  if (d || p === true) {
    return true;
  }
  if (p instanceof Error) {
    throw p;
  }
  return false;
};
export const photo = async (u?: string): Promise<string> => {
  if (!u) {
    return '';
  }
  try {
    const r = await get(u, { max: 6e6, accept: 'image/jpeg,image/png,image/webp', ms: 8000 });
    const b = r.body;
    const t =
      b[0] === 255 && b[1] === 216
        ? 'jpeg'
        : b.subarray(1, 4).toString() === 'PNG'
          ? 'png'
          : b.subarray(8, 12).toString() === 'WEBP'
            ? 'webp'
            : '';
    return t && b.length > 400 && b.length < 4e6 ? `data:image/${t};base64,` + b.toString('base64') : '';
  } catch {
    return '';
  }
};
