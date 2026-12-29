/* Projects somebody already shows on their own website. The list of pages (sitemap) says where they are; robots.txt says where programs may look. */
import { get, metas, Oops, text } from './import.ts';
import { safe } from './kept.ts';
import { inTest } from './where.ts';

export type Case = { t: string; b: string; u: string; pic: string };
const WORK =
  /\/(?:work|works|projects?|portfolio|case-stud(?:y|ies)|cases?|clients?|stories|proyectos?|projets?|projekte?)\/[^/?#]+\/?$/i;
const MOST = 12;

/** A path against one line of robots.txt: "*" is anything, "$" at the end is the end. Walks once, whatever is written there. */
const fits = (rule: string, path: string): boolean => {
  const end = rule.endsWith('$');
  const parts = (end ? rule.slice(0, -1) : rule).split('*');
  if (!path.startsWith(parts[0]!)) return false;
  let at = parts[0]!.length;
  for (const [i, p] of parts.slice(1).entries()) {
    if (end && i === parts.length - 2) return path.length - p.length >= at && path.endsWith(p);
    const n = path.indexOf(p, at);
    if (n < 0) return false;
    at = n + p.length;
  }
  return !end || at === path.length;
};
/** Whether the website lets programs read this path. The rules for everybody count, and the longest one that fits wins. */
export const mayRead = (robots: string, path: string): boolean => {
  let on = false;
  let last = '';
  let best = { n: -1, ok: true };
  for (const line of robots.slice(0, 2e5).split(/\r?\n/)) {
    const m = /^\s*(user-agent|allow|disallow)\s*:([^#]*)/i.exec(line);
    if (!m) continue;
    const k = m[1]!.toLowerCase();
    const v = m[2]!.trim().slice(0, 300);
    if (k === 'user-agent') on = (last === k && on) || v === '*';
    else if (on && v && v.length >= best.n && fits(v, path) && (v.length > best.n || k === 'allow'))
      best = { n: v.length, ok: k === 'allow' };
    last = k;
  }
  return best.ok;
};
/** The addresses in a sitemap, and the other sitemaps it names. */
export const mapped = (xml: string): { pages: string[]; maps: string[] } => {
  const l = [...xml.slice(0, 4e6).matchAll(/<loc>\s*(?:<!\[CDATA\[)?([^<\]\s]+)/gi)].map((m) =>
    m[1]!.replace(/&amp;/g, '&'),
  );
  return /<sitemapindex/i.test(xml.slice(0, 3000)) ? { pages: [], maps: l } : { pages: l, maps: [] };
};
/** What one project page says about itself. The name of the website at the end of its title is left out. */
export const caseOf = (h: string, u: string): Case | null => {
  const m = metas(h);
  const flat = (x = '') => text(x).replace(/\s+/g, ' ').trim();
  const site = flat(m['og:site_name']);
  let t = flat(m['og:title'] || /<title[^<>]{0,200}>([^<]{2,300})/i.exec(h)?.[1]).slice(0, 300);
  const cut = /^(.{2,}?)\s[|–—·-]\s([^|–—·]+)$/.exec(t);
  if (cut && (!site || cut[2]!.trim().toLowerCase() === site.toLowerCase())) t = cut[1]!.trim();
  if (t.length < 2 || t.toLowerCase() === site.toLowerCase()) return null;
  let pic = '';
  try {
    if (m['og:image']) pic = new URL(m['og:image'], u).href;
  } catch {}
  return {
    t: t.slice(0, 60),
    b: flat(m['og:description'] || m.description).slice(0, 300),
    u: u.slice(0, 400),
    pic: /^https?:/.test(pic) && !safe.bad(pic) ? pic.slice(0, 1500) : '',
  };
};

export const casesAt = async (site: URL): Promise<Case[]> => {
  /** "example.com/work/one?x=1", without www: how two addresses are compared. */
  const plain = (u: string): string => (URL.canParse(u) ? inTest(new URL(u)) + new URL(u).search : '');
  const home = plain(site.href).split('/')[0]!;
  const same = (u: string): boolean => /^https?:/i.test(u) && plain(u).split('/')[0] === home;
  const path = (u: string): string => plain(u).slice(home.length) || '/';
  const root =
    site.href.slice(0, site.href.length - site.pathname.length - site.search.length - site.hash.length) +
    (site.host === process.env.CANOPY_IMPORT_TEST ? '/' + home : '');
  const text1 = async (u: string) =>
    (await get(u, { accept: '*/*', max: 4e6, ms: 8000 })).body.toString('utf8');
  const robots = await text1(root + '/robots.txt').catch(() => '');
  const maps = [...robots.matchAll(/^\s*sitemap\s*:\s*(\S+)/gim)].map((m) => m[1]!).filter(same);
  maps.push(root + '/sitemap.xml');
  const seen = new Set<string>();
  let pages: string[] = [];
  for (let i = 0; i < maps.length && i < 6; i++) {
    if (seen.has(maps[i]!) || !mayRead(robots, path(maps[i]!))) continue;
    seen.add(maps[i]!);
    const m = mapped(await text1(maps[i]!).catch(() => ''));
    pages.push(...m.pages.filter(same));
    maps.push(...m.maps.filter(same).slice(0, 5));
  }
  /* no list: the links on the page they gave */
  if (!pages.length && mayRead(robots, path(site.href))) {
    const h = await text1(site.href);
    pages = [...h.matchAll(/<a[^>]+href=["']([^"'#]+)/gi)].flatMap((m) => {
      try {
        const u = new URL(m[1]!, site).href;
        return same(u) ? [u] : [];
      } catch {
        return [];
      }
    });
  }
  const deep = path(site.href).split('?')[0]!.replace(/\/+$/, '') + '/';
  const under = (u: string) => path(u).startsWith(deep) && path(u).length > deep.length;
  const all = [...new Set(pages.map((u) => u.split('#')[0]!))].filter(
    (u) => u.length <= 400 && mayRead(robots, path(u)) && !safe.bad(u),
  );
  /* the page they gave says where the projects are. Otherwise the usual places. */
  let l = deep === '/' ? [] : all.filter(under);
  if (!l.length) l = all.filter((u) => WORK.test(path(u).split('?')[0]!));
  if (!l.length)
    throw new Oops(
      'No projects were found there. Paste the page that lists them, such as yoursite.com/work.',
    );
  const out: Case[] = [];
  l = l.slice(0, MOST);
  for (let i = 0; i < l.length; i += 4)
    for (const c of await Promise.all(
      l.slice(i, i + 4).map((u) =>
        text1(u)
          .then((h) => caseOf(h, u))
          .catch(() => null),
      ),
    ))
      if (c && !out.some((x) => x.t === c.t)) out.push(c);
  if (!out.length) throw new Oops('Those pages could not be read by a program.');
  return out;
};
