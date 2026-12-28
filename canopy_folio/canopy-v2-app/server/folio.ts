/* Where musicians and designers keep their work: Apple Music, Bandcamp, Dribbble and Behance.
   Apple Music and Dribbble answer programs. Behance does not, and Bandcamp only sometimes: there the owner saves the page as a file. */
import { get, Oops, text as tidy, type Found } from './import.ts';
import type { Help } from './render.ts';
import { host, inTest, type Raw } from './where.ts';

const words = (v: unknown, n: number): string => (typeof v === 'string' ? tidy(v).slice(0, n) : '');
const meta = (html: string, name: string): string => {
  for (const t of html.slice(0, 4e5).match(/<meta\s[^>]{1,3000}>/gi) || []) {
    if (!new RegExp(`(?:property|name)=["']${name}["']`, 'i').test(t)) continue;
    return tidy(/content="([^"]*)"/i.exec(t)?.[1] ?? /content='([^']*)'/i.exec(t)?.[1] ?? '');
  }
  return '';
};
const jobIn = (said: string, h: Help): string =>
  h
    .jobs()
    .filter((x) =>
      new RegExp('\\b' + x.toLowerCase().replace(/[^\w\s]/g, '.?') + 's?\\b').test(said.toLowerCase()),
    )
    .sort((a, b) => b.length - a.length)[0] || '';
const blank = (): Found => ({ feel: '', name: '', line: '', job: '', nets: {}, more: [], mail: '', tel: '' });
const bare = (l: Raw[]) => l.map(({ pic: _, ...p }) => p);

/* ---- Apple Music: it tells anybody what an artist has released ---- */
/** The country and number in an address like music.apple.com/gb/artist/ada-moor/123456, or null. */
export const artist = (u: string): { at: string; id: string } | null => {
  if (!URL.canParse(u)) return null;
  const m = /^music\.apple\.com\/(?:([a-z]{2})\/)?artist\/(?:[^/]{1,200}\/)?(\d{3,12})\/?$/i.exec(
    inTest(new URL(u)),
  );
  return m && { at: (m[1] || 'us').toLowerCase(), id: m[2]! };
};
type Release = Partial<
  Record<
    'wrapperType' | 'artistName' | 'collectionName' | 'collectionViewUrl' | 'artworkUrl100' | 'releaseDate',
    string
  >
>;
const ask = async (a: { at: string; id: string }): Promise<Release[]> => {
  const g = await get(
    `${host('itunes.apple.com')}/lookup?id=${a.id}&country=${a.at}&entity=album&limit=25&sort=recent`,
    { accept: 'application/json', max: 1e6, ms: 9000 },
  );
  try {
    const l = (JSON.parse(g.body.toString('utf8')) as { results?: unknown }).results;
    return Array.isArray(l) ? (l as Release[]).filter((x) => x && typeof x === 'object') : [];
  } catch {
    throw new Oops('Apple Music did not answer in a way Canopy understands. Try again later.');
  }
};
/** The newest albums and singles, each with its cover. */
export const releases = (l: Release[]): Raw[] =>
  l
    .filter((x) => x.wrapperType === 'collection' && x.collectionName)
    .flatMap((x): Raw[] => {
      const u = String(x.collectionViewUrl || '').replace(/[?&]uo=\d+$/, '');
      const [, t = '', kind = 'Album'] =
        /^(.*?)(?: - (Single|EP))?$/.exec(words(x.collectionName, 200)) || [];
      const at = Date.parse(String(x.releaseDate));
      if (!/^https:\/\/music\.apple\.com\//.test(u) || !t) return [];
      const art = String(x.artworkUrl100 || '');
      return [
        {
          t: t.slice(0, 140),
          u,
          at: at > 0 && at < Date.now() + 864e5 ? at : 0,
          s: [kind, at > 0 ? new Date(at).getUTCFullYear() : ''].filter(Boolean).join(', '),
          pic: /^https:\/\/[\w-]+\.mzstatic\.com\//.test(art)
            ? art.replace(/\/100x100bb\./, '/600x600bb.')
            : '',
        },
      ];
    })
    .sort((a, b) => b.at - a.at)
    .slice(0, 6);
const music = async (u: string, a: { at: string; id: string }): Promise<Found> => {
  const [l, page] = await Promise.all([
    ask(a),
    get(u, { ms: 8000 }).then(
      (g) => g.body.toString('utf8'),
      () => '',
    ),
  ]);
  const who = l.find((x) => x.wrapperType === 'artist');
  if (!who?.artistName)
    throw new Oops('Apple Music does not know that artist. Copy the link from their page.');
  const posts = bare(releases(l));
  /* the picture is wide with words on it: ask for its middle instead */
  const pic = meta(page, 'og:image').replace(/\/\d+x\d+[a-z]{0,3}\.(?:png|jpe?g|webp)$/i, '/800x800cc.jpg');
  return {
    ...blank(),
    feel: 'art',
    name: words(who.artistName, 40),
    job: 'Musician',
    more: [{ t: 'Apple Music', u }],
    pic,
    ...(posts.length ? { feeds: [{ u, t: 'New music', posts }] } : {}),
  };
};

/* ---- Dribbble ---- */
const NOT_A_NAME =
  /^(about|account|advertise|careers|contact|designers|dashboard|hiring|jobs|learn|login|marketplace|pro|privacy|resources|search|session|sessions|shots|signup|stories|tags|teams|terms|users)$/i;
/** The name in an address like dribbble.com/ada, or ''. */
export const designer = (u: string): string => {
  if (!URL.canParse(u)) return '';
  const m = /^dribbble\.com\/([\w-]{2,40})\/?$/i.exec(inTest(new URL(u)));
  return m && !NOT_A_NAME.test(m[1]!) ? m[1]! : '';
};
/** The newest shots on a profile, with their pictures. */
export const shots = (html: string): Raw[] => {
  const o: Raw[] = [];
  for (const x of html.split('data-thumbnail-id="').slice(1, 25)) {
    const p = x.slice(0, 4e4);
    const at = /href="(\/shots\/\d{1,12}[\w-]{0,200})"/.exec(p)?.[1];
    const t = words(/class="shot-title">([^<]{1,300})</.exec(p)?.[1], 140);
    const pic = /<img src="(https:\/\/cdn\.dribbble\.com\/[^"?\s]{10,400})/.exec(p)?.[1] || '';
    if (!at || !t || o.some((y) => y.u.endsWith(at))) continue;
    o.push({ t, u: 'https://dribbble.com' + at, at: 0, pic: pic && pic + '?format=webp&resize=1200x0' });
    if (o.length === 6) break;
  }
  return o;
};
const profile = async (name: string): Promise<string> =>
  (await get(`${host('dribbble.com')}/${name}`, { ms: 9000 })).body.toString('utf8');
export const fromDribbble = (html: string, name: string, h: Help): Found => {
  const u = 'https://dribbble.com/' + name;
  /* "Ada | Illustrator in Leeds. | Connect with them on Dribbble; …" */
  const line = /\|\s*([^|]{3,300}?)\s*\|\s*Connect with/i.exec(meta(html, 'description'))?.[1] || '';
  const face = html.indexOf('masthead-avatar');
  const l = shots(html).filter((x) => x.pic);
  return {
    ...blank(),
    feel: 'art',
    name: meta(html, 'og:title').slice(0, 40) || name,
    line: line.slice(0, 140),
    job: jobIn(line, h),
    nets: { dribbble: u },
    pic: (face < 0
      ? ''
      : /src="(https:\/\/cdn\.dribbble\.com\/[^"\s]{10,500})"/.exec(html.slice(face, face + 3000))?.[1] || ''
    ).replace('/avatars/normal/', '/avatars/original/'),
    ...(l.length
      ? {
          pics: l.map((x) => x.pic),
          names: l.map((x) => x.t),
          feeds: [{ u, t: 'On Dribbble', posts: bare(shots(html)) }],
        }
      : {}),
  };
};

/* ---- Behance: only from a page the owner saved ---- */
export const fromBehance = (html: string, h: Help): Found | null => {
  const at = /https:\/\/www\.behance\.net\/([\w-]{2,60})(?=["'?/])/;
  const own =
    at.exec(/<link[^>]{0,300}rel="canonical"[^>]{0,500}>/i.exec(html.slice(0, 4e5))?.[0] || '')?.[1] ||
    at.exec(meta(html, 'og:url') + '"')?.[1] ||
    at.exec(html.slice(0, 600).replace(/\s*-->/, '"'))?.[1];
  if (!own || own === 'gallery' || !html.includes('mir-s3-cdn')) return null;
  const seen = new Map<string, { t: string; pic: string }>();
  for (const x of html.split(/behance\.net\\?\/gallery\\?\//).slice(1, 200)) {
    const [, id = '', slug = ''] = /^(\d{4,12})\\?\/([^"?\\/\s<]{1,200})/.exec(x) || [];
    if (!id) continue;
    const p = x.slice(0, 2e4);
    const pic =
      /https:\\?\/\\?\/mir-s3-cdn[\w.-]{0,40}\.behance\.net\\?\/projects\\?\/[^"'\s)<>]{3,300}?\.(?:jpe?g|png|webp)/i
        .exec(p)?.[0]
        ?.replace(/\\/g, '');
    let t = slug;
    try {
      t = decodeURIComponent(slug);
    } catch {}
    const had = seen.get(id);
    if (!had) seen.set(id, { t: words(t.replace(/-+/g, ' '), 80), pic: pic || '' });
    else had.pic ||= pic || '';
  }
  const l = [...seen].filter(([, x]) => x.pic && x.t).slice(0, 6);
  const line = meta(html, 'og:description') || meta(html, 'description');
  return {
    ...blank(),
    feel: 'art',
    name:
      meta(html, 'og:title')
        .replace(/\s+(on|::|[|–·-])\s*Behance.*$/i, '')
        .slice(0, 40) || own,
    line: /\bBehance\b/.test(line) ? '' : line.slice(0, 140),
    job: jobIn(line, h),
    nets: { behance: 'https://www.behance.net/' + own },
    ...(l.length ? { pics: l.map(([, x]) => x.pic), names: l.map(([, x]) => x.t) } : {}),
  };
};

/* ---- Bandcamp ---- */
/** The name in an address like ada.bandcamp.com, or ''. */
export const band = (u: string): string => {
  if (!URL.canParse(u)) return '';
  const m = /^([\w-]{2,60})\.bandcamp\.com(?:\/(?:music|(?:album|track)\/[\w-]{1,200})?)?\/?$/i.exec(
    inTest(new URL(u)),
  );
  return m && !/^(daily|get|blog|help|www)$/i.test(m[1]!) ? m[1]!.toLowerCase() : '';
};
const FORMAT: Record<string, string> = {
  DigitalFormat: 'download',
  VinylFormat: 'vinyl',
  CDFormat: 'CD',
  CassetteFormat: 'cassette',
};
/** A band's page or one of its albums. null: it is something else. */
export const fromBandcamp = (html: string, h: Help): Found | null => {
  const at =
    /https:\/\/([\w-]{2,60})\.bandcamp\.com/.exec(meta(html, 'og:url'))?.[1] ||
    /https:\/\/([\w-]{2,60})\.bandcamp\.com/.exec(html.slice(0, 600))?.[1];
  if (!at || !html.includes('bcbits.com')) return null;
  const home = `https://${at}.bandcamp.com`;
  const near = (mark: string, r: RegExp, n = 3000): string => {
    const i = html.indexOf(mark);
    return i < 0 ? '' : words(r.exec(html.slice(i, i + n))?.[1], 300);
  };
  const o: Found = {
    ...blank(),
    feel: 'art',
    job: 'Musician',
    name: (
      near('id="band-name-location"', /class="title">([^<]{1,200})</) || meta(html, 'og:site_name')
    ).slice(0, 40),
    line: near('id="bio-text"', /id="bio-text">([^]{0,1500}?)(?:<span class="bcTruncateMore|<\/p>)/).slice(
      0,
      140,
    ),
    town: near('id="band-name-location"', /class="location[^"]{0,60}">([^<]{1,100})</).slice(0, 60),
    pic: near('class="band-photo"', /src="(https:\/\/f4\.bcbits\.com\/[^"\s]{5,200})"/, 600),
  };
  o.pic ||=
    /<img[^>]{0,300}src="(https:\/\/f4\.bcbits\.com\/[^"\s]{5,200})"[^>]{0,100}class="band-photo"/.exec(
      html,
    )?.[1] || '';
  /* the other places they name */
  const links = html.indexOf('id="band-links"');
  for (const m of links < 0
    ? []
    : html
        .slice(links, links + 2e4)
        .split('</ol>')[0]!
        .matchAll(/<a[^>]{0,300}href="(https?:\/\/[^"\s]{4,500})"[^>]{0,300}>([^<]{0,200})</g)) {
    const u = tidy(m[1]!);
    if (!URL.canParse(u) || h.risky(u)) continue;
    const n = h.netOf(u);
    if (n) o.nets[n] ??= u;
    else if (o.more.length < 8) o.more.push({ t: words(m[2], 40) || new URL(u).hostname, u });
  }
  o.more.unshift({ t: 'Bandcamp', u: home });
  const pics: string[] = [];
  const names: string[] = [];
  const add = (t: string, path: string, pic: string) => {
    if (!t || names.includes(t)) return;
    if (o.more.length < 12)
      o.more.push({ t: t.slice(0, 40), u: URL.canParse(path, home) ? new URL(path, home).href : home });
    if (pic && pics.length < 6) {
      /* _10 is the cover at 1200 pixels */
      pics.push(pic.replace(/_\d+\.(jpg|png)$/, '_10.$1'));
      names.push(t.slice(0, 80));
    }
  };
  /* the whole discography … */
  for (const x of html.split(/<li[^>]{0,400}class="music-grid-item/).slice(1, 40)) {
    const p = x.slice(0, 6000);
    add(
      words(/class="title">([^<]{1,300})/.exec(p)?.[1], 80),
      /href="((?:https:\/\/[\w-]+\.bandcamp\.com)?\/(?:album|track)\/[\w-]{1,200})/.exec(p)?.[1] || '',
      /(https:\/\/f4\.bcbits\.com\/img\/[\w.]{4,60})/.exec(p)?.[1] || '',
    );
  }
  /* … or one album, with what it costs in each form */
  const own: { t: string; p?: string }[] = [];
  for (const x of html.split(/<script[^>]{0,200}type="application\/ld\+json"[^>]{0,200}>/).slice(1, 5)) {
    let j: any;
    try {
      j = JSON.parse(x.slice(0, x.indexOf('</script>')));
    } catch {
      continue;
    }
    if (!/^Music(Album|Recording)$/.test(j?.['@type'])) continue;
    const t = words(j.name, 80);
    add(t, String(j['@id'] || ''), typeof j.image === 'string' ? j.image : '');
    for (const r of (Array.isArray(j.albumRelease) ? j.albumRelease : []).slice(0, 12)) {
      const form = FORMAT[r?.musicReleaseFormat];
      const n = +r?.offers?.price;
      const c = String(r?.offers?.priceCurrency || '');
      if (!form || !(n > 0) || !/^[A-Z]{3}$/.test(c) || own.length > 5) continue;
      const s = new Intl.NumberFormat('en', {
        style: 'currency',
        currency: c,
        currencyDisplay: 'narrowSymbol',
        trailingZeroDisplay: 'stripIfInteger',
      }).format(n);
      if (!own.some((y) => y.t === `${t}, ${form}`)) own.push({ t: `${t}, ${form}`.slice(0, 80), p: s });
    }
  }
  return { ...o, ...(pics.length ? { pics, names } : {}), ...(own.length ? { own } : {}) };
};

/** A profile at one of these places. null: it is some other page. */
export const studio = async (u: string, h: Help): Promise<Found | null> => {
  const a = artist(u);
  if (a) return music(u, a);
  const d = designer(u);
  if (d) return fromDribbble(await profile(d), d, h);
  const b = band(u);
  if (b) {
    const g = await get(/\/(album|track)\//.test(u) ? u : `${host(b + '.bandcamp.com')}/music`, {
      ms: 9000,
    }).catch(() => null);
    const r = g && fromBandcamp(g.body.toString('utf8'), h);
    if (r) return r;
    throw new Oops(
      'Bandcamp did not let Canopy read that page. Open it in your browser, save it as a file (HTML only), then choose “A saved file” below.',
    );
  }
  return null;
};
/** One of these pages, saved as a file. */
export const saved = (html: string, h: Help): Found | null => {
  const who = /https:\/\/dribbble\.com\/([\w-]{2,40})(?=["'\s])/.exec(
    html.slice(0, 600) + meta(html, 'og:url') + '"',
  )?.[1];
  if (who && !NOT_A_NAME.test(who) && shots(html).length) return fromDribbble(html, who, h);
  return fromBehance(html, h) || fromBandcamp(html, h);
};
/** What is newest there now, for a list that keeps itself up to date. */
export const newest = async (u: string): Promise<Raw[] | null> => {
  const a = artist(u);
  if (a) return releases(await ask(a));
  const d = designer(u);
  return d ? shots(await profile(d)) : null;
};
