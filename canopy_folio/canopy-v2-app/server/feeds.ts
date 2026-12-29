/* The newest posts from an owner's own channel, blog or podcast.
   Canopy fetches the list itself, at most once an hour, and keeps the last copy. Visitors never ask the other website for anything. */
import { id } from './auth.ts';
import { get, Oops } from './import.ts';
import { later } from './sources.ts';
import type { Post } from '../src/types.ts';
import type { Store } from './store.ts';

const HOUR = 36e5;
const ENT: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const un = (s: string): string =>
  s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, k: string) => {
    if (k[0] !== '#') return ENT[k.toLowerCase()] ?? m;
    const n = k[1]!.toLowerCase() === 'x' ? parseInt(k.slice(2), 16) : +k.slice(1);
    return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : '';
  });
/* A list can come from anybody, so nothing here looks further than it must: a broken one never keeps Canopy busy. */
const cdata = (s: string): string => {
  let o = '';
  let i = 0;
  for (;;) {
    const a = s.indexOf('<![CDATA[', i);
    if (a < 0) return o + s.slice(i);
    const b = s.indexOf(']]>', a);
    o += s.slice(i, a) + s.slice(a + 9, b < 0 ? undefined : b).replace(/&/g, '&amp;');
    if (b < 0) return o;
    i = b + 3;
  }
};
/** What is written inside a tag, without markup. */
const words = (s = ''): string =>
  un(un(cdata(s.slice(0, 6000))).replace(/<[^>]{0,2000}>/g, ' '))
    .replace(/[\p{Cc}\p{Cf}]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
const inside = (x: string, tag: string): string => {
  const a = x.match(new RegExp(`<${tag}(?:\\s[^>]{0,1500})?>`, 'i'));
  if (!a) return '';
  const from = a.index! + a[0].length;
  const to = x.toLowerCase().indexOf('</' + tag.toLowerCase() + '>', from);
  return to < 0 ? '' : x.slice(from, to);
};
/** Every post in the list, as it came. */
const pieces = (xml: string): string[] => {
  const low = xml.toLowerCase();
  const tag = /<item[\s>]/.test(low) ? 'item' : 'entry';
  const o: string[] = [];
  for (let i = 0; o.length < 60;) {
    const a = low.indexOf('<' + tag, i);
    const b = a < 0 ? -1 : low.indexOf('</' + tag + '>', a);
    if (b < 0) break;
    if (/[\s>]/.test(low[a + tag.length + 1] || '')) o.push(xml.slice(a, Math.min(b, a + 9e4)));
    i = b + 5;
  }
  return o;
};
const attr = (t: string, n: string): string => {
  const m = t.match(new RegExp('\\s' + n + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\')', 'i'));
  return un(m?.[1] ?? m?.[2] ?? '');
};
const tags = (x: string, n: string): string[] => x.match(new RegExp(`<${n}\\s[^>]{1,1500}>`, 'gi')) || [];
const full = (u: string, base: string): string => {
  try {
    const x = new URL(u.trim(), base);
    return /^https?:$/.test(x.protocol) && x.href.length < 1500 ? x.href : '';
  } catch {
    return '';
  }
};

type Raw = Post & { pic: string };
/** How a letter begins, with its paragraphs. */
const prose = (s: string): string =>
  un(cdata(s.slice(0, 40000)))
    .replace(/<(style|script|figure|table)\b[^>]{0,2000}>[^]*?<\/\1>/gi, ' ')
    .replace(/<\/(p|h\d|li|blockquote|div)>|<br\b[^>]{0,200}>/gi, '\n')
    .replace(/<[^>]{0,3000}>/g, ' ')
    .split('\n')
    .map((l) => words(l.replace(/</g, '&lt;')))
    .filter((l) => l.length > 1)
    .join('\n\n');
/** Up to 900 letters, and never half a sentence when there is a better place to stop. */
const start = (t: string): string => {
  if (t.length <= 900) return t;
  const s = t.slice(0, 900).toWellFormed();
  const at = Math.max(s.lastIndexOf('. '), s.lastIndexOf('.\n'), s.lastIndexOf('? '), s.lastIndexOf('! '));
  return at > 400 ? s.slice(0, at + 1) : s.replace(/\s\S*$/, '') + '…';
};
/** Reads RSS and Atom. Only names, addresses, days and one picture for each post are used. */
export const readFeed = (xml: string, base: string): Raw[] => {
  const o: Raw[] = [];
  for (const x of pieces(xml.slice(0, 3e6))) {
    const links = tags(x, 'link');
    const alt = links.find((t) => !attr(t, 'rel') || attr(t, 'rel') === 'alternate');
    const guid = words(inside(x, 'guid'));
    const u = full(
      words(inside(x, 'link')) || (alt && attr(alt, 'href')) || (/^https?:/.test(guid) ? guid : ''),
      base,
    );
    const t =
      words(inside(x, 'title')) ||
      words(inside(x, 'description') || inside(x, 'content')).slice(0, 110) ||
      (/^https:\/\/www\.pinterest\.com\/pin\//.test(u) ? 'A pin' : '');
    const at = Date.parse(
      words(inside(x, 'pubDate') || inside(x, 'published') || inside(x, 'dc:date') || inside(x, 'updated')),
    );
    if (!u || !t || o.some((y) => y.u === u)) {
      continue;
    }
    const media = [...tags(x, 'media:thumbnail'), ...tags(x, 'media:content'), ...tags(x, 'enclosure')].find(
      (t) =>
        /\.(jpe?g|png|webp)([?#]|$)/i.test(attr(t, 'url')) ||
        /^image\//.test(attr(t, 'type')) ||
        attr(t, 'medium') === 'image',
    );
    const pic =
      (media && attr(media, 'url')) ||
      attr(tags(x, 'itunes:image')[0] || '', 'href') ||
      attr(un(x.replace(/<!\[CDATA\[|\]\]>/g, '')).match(/<img\s[^>]{1,1500}>/i)?.[0] || '', 'src');
    /* tags the network gives, and the ones people write into their words */
    const own = [
      ...tags(x, 'category').map((c) => attr(c, 'term')),
      ...[...x.matchAll(/<category[^>]{0,300}>([^]{1,80}?)<\/category>/gi)].map((c) => words(cdata(c[1]!))),
      ...[
        ...words(
          `${inside(x, 'title')} ${inside(x, 'description') || inside(x, 'media:description')}`,
        ).matchAll(/#([\p{L}\p{N}_]{2,30})/gu),
      ].map((c) => c[1]!),
    ];
    const g = [
      ...new Set(
        own
          .map((c) => c.trim().replace(/^#/, '').toLowerCase())
          .filter((c) => c.length > 1 && c.length < 31 && !/^https?:|[<>"]/.test(c)),
      ),
    ].slice(0, 6);
    const v = Number(attr(tags(x, 'media:statistics')[0] || '', 'views'));
    o.push({
      ...(g.length ? { g } : {}),
      ...(v > 0 && v < 1e12 ? { v: Math.floor(v) } : {}),
      t: t.slice(0, 140).toWellFormed(),
      u,
      at: at > 0 && at < Date.now() + 864e5 ? at : 0,
      pic: pic ? full(pic, base) : '',
      b: start(
        prose(
          inside(x, 'content:encoded') ||
            inside(x, 'content') ||
            inside(x, 'description') ||
            inside(x, 'summary'),
        ),
      ),
    });
    if (o.length === 40) {
      break;
    }
  }
  /* some lists start with the oldest */
  return o
    .sort((a, b) => b.at - a.at)
    .slice(0, 10)
    .map(({ b, ...p }, i) => (!i && b && b.length > 80 ? { ...p, b } : p));
};
const isFeed = (t: string): boolean => /<(rss|feed|rdf:RDF)[\s>]/i.test(t.slice(0, 2000));

const PINS = /(^|\.)pinterest\.(com|[a-z]{2}|co\.[a-z]{2}|com\.[a-z]{2})$/;
/** Where the list of a channel or blog probably is. Nothing is asked of anybody yet. */
export const guess = (u: string): string[] => {
  const x = new URL(u);
  const h = x.hostname.replace(/^(www|m)\./, '');
  const p = x.pathname.replace(/\/+$/, '');
  const yt = h === 'youtube.com' && p.match(/^\/channel\/(UC[\w-]{20,24})/);
  if (yt) return ['https://www.youtube.com/feeds/videos.xml?channel_id=' + yt[1]];
  if (h === 'youtube.com' && x.searchParams.get('list')) {
    return [
      'https://www.youtube.com/feeds/videos.xml?playlist_id=' +
        encodeURIComponent(x.searchParams.get('list')!),
    ];
  }
  if (h === 'bsky.app') {
    const w = p.match(/^\/profile\/([^/]+)/);
    return w ? [`https://bsky.app/profile/${w[1]}/rss`] : [];
  }
  /* Pinterest hands out a list for every board, and one for everything somebody saved */
  if (PINS.test(h)) {
    const w = /^\/([\w-]{2,60})(?:\/([^/]{1,100}))?$/.exec(p);
    return !w || w[1] === 'pin'
      ? []
      : [`https://www.pinterest.com/${w[1]}/${w[2] && !w[2].startsWith('_') ? w[2] : 'feed'}.rss`];
  }
  if (h === 'medium.com' && /^\/@?[\w.-]+$/.test(p)) return ['https://medium.com/feed' + p];
  if (h.endsWith('.substack.com')) return [`https://${h}/feed`];
  if (h === 'reddit.com' && p) return [`https://www.reddit.com${p}/.rss`];
  if (/^\/@[\w.]+$/.test(p) && !/youtube|tiktok|threads|medium/.test(h))
    return [u.replace(/\/+$/, '') + '.rss'];
  return [];
};
/** The list a page names itself. */
const named = (html: string, base: string): string =>
  tags(html, 'link')
    .filter((t) => /application\/(rss|atom)\+xml/i.test(attr(t, 'type')))
    .map((t) => full(attr(t, 'href'), base))
    .find((x) => x && !/\/comments\/feed/.test(x)) ||
  /* a YouTube page always names its channel, but not always its list */
  ((id) => (id ? 'https://www.youtube.com/feeds/videos.xml?channel_id=' + id : ''))(
    /youtube\.com$/.test(new URL(base).hostname) &&
      (html.match(/"(?:externalId|channelId)":"(UC[\w-]{20,24})"/) ||
        html.match(/youtube\.com\/channel\/(UC[\w-]{20,24})/))?.[1],
  );

const ACCEPT = 'application/rss+xml,application/atom+xml,application/xml,text/xml,text/html';
/** Finds the list behind an address and reads it. */
export const fetchPosts = async (u: string, known = ''): Promise<{ feed: string; posts: Raw[] }> => {
  const read = async (x: string) => {
    const g = await get(x, { accept: ACCEPT, ms: 8000 });
    return { t: g.body.toString('utf8'), url: g.url };
  };
  /* GitHub, ORCID, Apple Music and Dribbble have no list to follow, but they do say what is newest */
  const own = await later(u);
  if (own) {
    return { feed: u, posts: own };
  }
  for (const x of [...(known ? [known] : []), ...guess(u)]) {
    const g = await read(x).catch(() => null);
    if (g && isFeed(g.t)) {
      return { feed: x, posts: readFeed(g.t, g.url) };
    }
  }
  const p = await read(u);
  p.t = p.t.slice(0, 2e6);
  if (isFeed(p.t)) {
    return { feed: u, posts: readFeed(p.t, p.url) };
  }
  const n = named(p.t, p.url);
  const more = n ? [n] : ['/feed', '/rss.xml', '/feed.xml', '/index.xml'].map((x) => new URL(x, p.url).href);
  for (const x of more) {
    const g = await read(x).catch(() => null);
    if (g && isFeed(g.t)) {
      return { feed: x, posts: readFeed(g.t, g.url) };
    }
  }
  throw new Oops(
    'That address does not share a list of its posts. YouTube channels, podcasts, blogs, Bluesky, Mastodon, GitHub, ORCID, Pinterest, Apple Music and Dribbble do. Instagram and TikTok do not.',
  );
};

export type State = { posts: Post[]; good: number; tried: number; fails: number };
type Row = { feed: string; items: string; tried: number; good: number; fails: number; used: number };

export const feeds = (
  s: Store,
  bad: (u: string) => boolean,
  log: (...a: unknown[]) => void,
  /** Posts of an account its owner connected. null: nobody did. */
  own: (u: string) => Promise<Raw[] | null> = async () => null,
) => {
  const now = new Map<string, Promise<State>>();
  let running = 0;
  const row = (u: string) => s.get<Row>('SELECT feed,items,tried,good,fails,used FROM feeds WHERE url=?', u);
  const state = (r?: Row): State => ({
    posts: r ? JSON.parse(r.items) : [],
    good: r?.good || 0,
    tried: r?.tried || 0,
    fails: r?.fails || 0,
  });
  /* pictures are kept here, so a visitor's phone never tells the other website that it was here */
  const picture = async (feed: string, u: string): Promise<string> => {
    if (!u) return '';
    const had = s.get<{ id: string }>('SELECT id FROM thumbs WHERE url=?', u);
    if (had) return `/t/${had.id}`;
    try {
      const { body: b } = await get(u, { max: 9e5, accept: 'image/jpeg,image/png,image/webp', ms: 6000 });
      const kind =
        b[0] === 255 && b[1] === 216
          ? 'image/jpeg'
          : b.subarray(1, 4).toString('latin1') === 'PNG'
            ? 'image/png'
            : b.subarray(8, 12).toString('latin1') === 'WEBP'
              ? 'image/webp'
              : '';
      if (!kind || b.length < 200) return '';
      const k = id();
      s.run('INSERT OR IGNORE INTO thumbs VALUES(?,?,?,?,?)', k, feed, u, kind, b);
      return `/t/${s.get<{ id: string }>('SELECT id FROM thumbs WHERE url=?', u)!.id}`;
    } catch {
      return '';
    }
  };
  const load = async (u: string): Promise<State> => {
    const had = row(u);
    s.run(
      'INSERT INTO feeds(url,tried,used) VALUES(?,?,?) ON CONFLICT(url) DO UPDATE SET tried=excluded.tried',
      u,
      Date.now(),
      Date.now(),
    );
    running++;
    try {
      const mine = await own(u);
      const { feed, posts } = mine ? { feed: u, posts: mine } : await fetchPosts(u, had?.feed);
      const fine = posts.filter((p) => !bad(p.u));
      const items: Post[] = await Promise.all(
        fine.map(async ({ pic, ...p }) => {
          const x = await picture(u, pic);
          return x ? { ...p, p: x } : p;
        }),
      );
      s.run(
        'UPDATE feeds SET feed=?,items=?,good=?,fails=0 WHERE url=?',
        feed,
        JSON.stringify(items),
        Date.now(),
        u,
      );
      /* only the pictures of the posts that show are kept */
      s.run(
        `DELETE FROM thumbs WHERE feed=? AND id NOT IN (${items.map(() => '?').join(',') || "''"})`,
        u,
        ...items.map((x) => (x.p || '').slice(3)),
      );
    } catch (e) {
      s.run('UPDATE feeds SET fails=fails+1 WHERE url=?', u);
      if (!had?.good) throw e;
    } finally {
      running--;
    }
    return state(row(u));
  };
  const fresh = (u: string): Promise<State> => {
    let p = now.get(u);
    if (!p) {
      now.set(u, (p = load(u).finally(() => now.delete(u))));
    }
    return p;
  };
  return {
    /** What is kept. Asks again in the background when it is over an hour old; a website that fails is asked less and less. */
    posts(u: string): Post[] {
      const r = row(u);
      const wait = HOUR * Math.min(24, 2 ** Math.min(5, r?.fails || 0));
      if (Date.now() - (r?.tried || 0) > wait && !now.has(u) && running < 4) {
        fresh(u).catch((e: Error) => log('newest posts:', e.message));
      }
      if (r && Date.now() - r.used > 864e5) {
        s.run('UPDATE feeds SET used=? WHERE url=?', Date.now(), u);
      }
      return state(r).posts;
    },
    state: (u: string) => state(row(u)),
    fresh,
    picture: (k: string) =>
      s.get<{ kind: string; bytes: Uint8Array }>('SELECT kind,bytes FROM thumbs WHERE id=?', k),
    /** Lists no page has shown for a month. */
    sweep: () => s.run('DELETE FROM feeds WHERE used<?', Date.now() - 31 * 864e5),
  };
};
