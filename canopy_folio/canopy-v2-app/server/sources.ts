/* Places where people keep their work: code at GitHub and research at ORCID, and through folio.ts music and design.
   They answer anybody, without a key. The same reading feeds the "latest" part of a page, so what shows there keeps itself
   up to date. */
import { get, Oops, read, text as tidy, type Found } from './import.ts';
import { newest, studio } from './folio.ts';
import type { Help } from './render.ts';
import { host, inTest, type Raw } from './where.ts';

/* parts of GitHub that are not somebody's name */
const TAKEN =
  /^(about|account|apps|blog|collections|contact|customer-stories|dashboard|enterprise|events|explore|features|gist|issues|join|login|logout|marketplace|new|notifications|organizations|orgs|pricing|pulls|readme|search|security|sessions|settings|signup|site|sponsors|stars|team|topics|trending|users|watching)$/i;
/** The name in an address like github.com/ada, or ''. */
export const coder = (u: string): string => {
  if (!URL.canParse(u)) return '';
  const m = /^github\.com\/([a-z\d](?:[a-z\d-]{0,38}))\/?$/i.exec(inTest(new URL(u)));
  return m && !TAKEN.test(m[1]!) ? m[1]! : '';
};
/** The number in an address like orcid.org/0000-0002-1825-0097, or ''. Its last sign proves that nobody mistyped it. */
export const scholar = (u: string): string => {
  if (!URL.canParse(u)) return '';
  const id = /^orcid\.org\/(\d{4}-\d{4}-\d{4}-\d{3}[\dX])\/?$/i.exec(inTest(new URL(u)))?.[1]?.toUpperCase();
  if (!id) return '';
  const d = id.replace(/-/g, '');
  const n = [...d.slice(0, 15)].reduce((a, x) => ((a + +x) * 2) % 11, 0);
  const last = (12 - n) % 11;
  return d[15] === (last === 10 ? 'X' : String(last)) ? id : '';
};

/* ---- GitHub ---- */
export type Repo = { at: string; name: string; about: string; lang: string; stars: string };
/** The projects somebody pinned to their page, or else the ones GitHub calls popular. */
export const pins = (html: string): Repo[] => {
  const o: Repo[] = [];
  for (const x of html.split('pinned-item-list-item-content').slice(1, 13)) {
    const p = x.slice(0, 2e4);
    const at = /href="\/([\w.-]{1,40}\/[\w.-]{1,100})"/.exec(p)?.[1];
    if (!at || o.some((y) => y.at === at)) continue;
    const some = (r: RegExp): string => tidy(r.exec(p)?.[1] || '');
    const star = p.indexOf('aria-label="stars"');
    o.push({
      at,
      name: at.split('/')[1]!,
      about: some(/class="pinned-item-desc[^"]*">([^]{0,1500}?)<\/p>/),
      lang: some(/itemprop="programmingLanguage">([^<]{1,40})</),
      stars: star < 0 ? '' : /<\/svg>\s*([\d.,]+[km]?)\s/i.exec(p.slice(star, star + 3000))?.[1] || '',
    });
  }
  return o.slice(0, 6);
};
/** The first real sentence of a README: no headings, badges, code or lists of links. */
export const opening = (md: string): string => {
  const plain = md
    .slice(0, 2e4)
    .replace(/```[^]*?(```|$)/g, '\n\n')
    .replace(/<!--[^]*?(-->|$)/g, '')
    .replace(/<[^<>]{0,2000}>/g, ' ')
    .replace(/!\[[^\]]{0,300}\]\([^)]{0,800}\)/g, ' ')
    .replace(/\[\s*\]\([^)]{0,800}\)/g, ' ')
    .replace(/\[([^\]]{1,300})\]\([^)]{0,800}\)/g, '$1')
    .replace(/[*_`]{1,3}/g, '');
  for (const p of plain.split(/\r?\n\s*\r?\n/)) {
    const t = tidy(p);
    if (/^\s*(#|[-+|>]|\d+\.|=|\[)/.test(p.trim()) || t.length < 24 || !/\s\S+\s/.test(t)) continue;
    return t;
  }
  return '';
};
const short = (t: string, n: number): string =>
  t.length <= n
    ? t
    : t
        .slice(0, n - 1)
        .replace(/\s+\S*$/, '')
        .replace(/[\s,;:.–-]+$/, '') + '…';
const pageOf = async (name: string): Promise<string> =>
  (await get(`${host('github.com')}/${name}`, { ms: 8000 })).body.toString('utf8');
/* a project without a description says it in its README */
const told = (l: Repo[]): Promise<Repo[]> =>
  Promise.all(
    l.map(async (r, i) => {
      if (r.about || i > 3) return r;
      const g = await get(`${host('raw.githubusercontent.com')}/${r.at}/HEAD/README.md`, {
        max: 4e5,
        accept: 'text/plain',
        ms: 5000,
      }).catch(() => null);
      return g ? { ...r, about: opening(g.body.toString('utf8')) } : r;
    }),
  );
const repoPost = (r: Repo): Raw => ({
  t: short(r.about ? `${r.name}: ${r.about}` : r.name, 140),
  u: 'https://github.com/' + r.at,
  at: 0,
  s: [r.stars && r.stars !== '0' ? `${r.stars} star${r.stars === '1' ? '' : 's'}` : '', r.lang]
    .filter(Boolean)
    .join(', '),
  pic: '',
});
export type Hub = {
  login?: string;
  type?: string;
  name?: string | null;
  bio?: string | null;
  location?: string | null;
  blog?: string | null;
  avatar_url?: string;
  twitter_username?: string | null;
};
/** What GitHub says about somebody, in the shape of every other page. */
export const fromHub = (j: Hub, html: string, h: Help): Found => {
  const words = (v: unknown, n: number): string => (typeof v === 'string' ? tidy(v).slice(0, n) : '');
  const name = String(j.login);
  const line = words(j.bio, 300);
  const nets: Record<string, string> = { github: 'https://github.com/' + name };
  const more: Found['more'] = [];
  const add = (v: string) => {
    const u = /^https?:\/\//i.test(v) ? v : 'https://' + v;
    if (!URL.canParse(u) || h.risky(u) || !new URL(u).hostname.includes('.')) return;
    const n = h.netOf(u);
    if (n) nets[n] ??= u;
    else if (!nets.web) nets.web = u;
    else if (nets.web !== u) more.push({ t: new URL(u).hostname.replace(/^www\./, ''), u });
  };
  const blog = words(j.blog, 300);
  if (blog) add(blog);
  if (j.twitter_username) add('https://x.com/' + words(j.twitter_username, 40));
  /* the other places they name on their page */
  for (const x of html.split('itemprop="social"').slice(1, 9)) {
    const u = /href="(https?:\/\/[^"\s]{4,300})"/.exec(x.slice(0, 6000))?.[1];
    if (u) add(tidy(u));
  }
  const langs = [...new Set(pins(html).map((r) => r.lang))].filter(Boolean).slice(0, 5);
  const said = line.toLowerCase();
  return {
    feel: 'tech',
    name: words(j.name, 40) || name,
    line: short(line, 140),
    job:
      h
        .jobs()
        .filter((x) => new RegExp('\\b' + x.toLowerCase().replace(/[^\w\s]/g, '.?') + 's?\\b').test(said))
        .sort((a, b) => b.length - a.length)[0] || (j.type === 'Organization' ? '' : 'Software developer'),
    nets,
    more,
    mail: '',
    tel: '',
    town: words(j.location, 60),
    own: langs.map((t) => ({ t })),
    pic: typeof j.avatar_url === 'string' ? j.avatar_url : '',
  };
};

/* ---- ORCID ---- */
type V = { value?: string } | null | undefined;
type When = { year?: V; month?: V; day?: V } | null | undefined;
type Stay = {
  'role-title'?: string | null;
  'department-name'?: string | null;
  'start-date'?: When;
  'end-date'?: When;
  organization?: { name?: string; address?: { city?: string } };
};
type Ids = { 'external-id'?: Record<string, any>[] } | null | undefined;
type Work = {
  title?: { title?: V } | null;
  'journal-title'?: V;
  'publication-date'?: When;
  'external-ids'?: Ids;
  url?: V;
};
type Grant = { title?: { title?: V }; 'start-date'?: When; organization?: { name?: string } };
type Groups = { 'affiliation-group'?: { summaries?: Record<string, Stay>[] }[] } | undefined;
export type Record1 = {
  person?: {
    name?: { 'given-names'?: V; 'family-name'?: V; 'credit-name'?: V } | null;
    biography?: { content?: string } | null;
    'researcher-urls'?: { 'researcher-url'?: { 'url-name'?: string | null; url?: V }[] };
  };
  'activities-summary'?: Record<string, any>;
};
const v = (x: V, n = 300): string => (typeof x?.value === 'string' ? tidy(x.value).slice(0, n) : '');
const year = (d: When): number => +v(d?.year, 4) || 0;
const doi = (ids: Ids): string => {
  const l = ids?.['external-id'];
  const x = (Array.isArray(l) ? l : []).find(
    (i) => i?.['external-id-type'] === 'doi' && i['external-id-relationship'] !== 'part-of',
  );
  const t = String(x?.['external-id-value'] || '').replace(/^(https?:\/\/(dx\.)?doi\.org\/|doi:)/i, '');
  return /^10\.\d{4,9}\/\S{1,200}$/.test(t) ? 'https://doi.org/' + encodeURI(t) : '';
};
/** The newest published work. One with nowhere to read it leads to the record. */
export const works = (r: Record1, id: string): Raw[] => {
  const g = r['activities-summary']?.works?.group;
  const o: Raw[] = [];
  for (const x of (Array.isArray(g) ? g : []).slice(0, 2000)) {
    const w = x?.['work-summary']?.[0] as Work | undefined;
    const t = v(w?.title?.title, 400);
    if (!w || !t || o.some((y) => y.t === short(t, 140))) continue;
    const own = v(w.url, 400);
    const d = w['publication-date'];
    const at = year(d) ? Date.UTC(year(d), (+v(d?.month) || 1) - 1, +v(d?.day) || 1) : 0;
    o.push({
      t: short(t, 140),
      u:
        doi(w['external-ids']) ||
        (/^https?:\/\//i.test(own) && URL.canParse(own) ? own : `https://orcid.org/${id}`),
      at,
      s: [short(v(w['journal-title'], 200), 80), year(d) || ''].filter(Boolean).join(', '),
      pic: '',
    });
  }
  return o.sort((a, b) => b.at - a.at).slice(0, 6);
};
/** What ORCID says about somebody: posts, studies and grants become moments on a timeline. */
export const fromRecord = (r: Record1, h: Help): Found => {
  const p = r.person || {};
  const a = r['activities-summary'] || {};
  const stays = (k: string): Stay[] => {
    const g = (a[k] as Groups)?.['affiliation-group'];
    return (Array.isArray(g) ? g : [])
      .flatMap((x) => x?.summaries || [])
      .flatMap((x) => Object.values(x || {}))
      .filter((x) => x && typeof x === 'object');
  };
  const time = (from: When, to: When, on: boolean): string => {
    const [b, e] = [year(from), year(to)];
    return !b ? (e ? String(e) : '') : e ? (e === b ? String(b) : `${b}–${e}`) : on ? `${b}–now` : String(b);
  };
  const moment = (s: Stay, on: boolean) => {
    const where = tidy(s.organization?.name || '');
    const what = tidy(s['role-title'] || s['department-name'] || '');
    return {
      y: time(s['start-date'], s['end-date'], on),
      t: short([what, where].filter(Boolean).join(', '), 90),
      n: year(s['start-date']) || year(s['end-date']),
    };
  };
  const jobs = [...stays('employments'), ...stays('invited-positions')];
  const grants = (Array.isArray(a.fundings?.group) ? a.fundings.group : []).flatMap((x: any): Grant[] =>
    (x?.['funding-summary'] || []).slice(0, 1),
  );
  const path = [
    ...jobs.map((s) => moment(s, true)),
    ...[...stays('educations'), ...stays('qualifications')].map((s) => moment(s, false)),
    ...grants.map((g: Grant) => ({
      y: year(g['start-date']) ? String(year(g['start-date'])) : '',
      t: short([v(g.title?.title), tidy(g.organization?.name || '')].filter(Boolean).join(', '), 90),
      n: year(g['start-date']),
    })),
  ]
    .filter((x) => x.t)
    .sort((x, y) => y.n - x.n)
    .slice(0, 10)
    .map(({ y, t }) => ({ y, t }));
  const now = jobs
    .filter((s) => !s['end-date'])
    .sort((x, y) => year(y['start-date']) - year(x['start-date']))[0];
  const nets: Record<string, string> = {};
  const more: Found['more'] = [];
  const urls = p['researcher-urls']?.['researcher-url'];
  for (const x of (Array.isArray(urls) ? urls : []).slice(0, 12)) {
    const u = v(x?.url, 500);
    if (!/^https?:\/\//i.test(u) || !URL.canParse(u) || h.risky(u)) continue;
    const n = h.netOf(u);
    if (n && !nets[n]) nets[n] = u;
    else
      more.push({
        t: tidy(x['url-name'] || '').slice(0, 40) || new URL(u).hostname.replace(/^www\./, ''),
        u,
      });
  }
  const bio = tidy(p.biography?.content || '');
  const role = tidy(now?.['role-title'] || '').toLowerCase();
  return {
    feel: 'care',
    name: (
      v(p.name?.['credit-name'], 60) ||
      [v(p.name?.['given-names'], 40), v(p.name?.['family-name'], 40)].filter(Boolean).join(' ')
    ).slice(0, 40),
    line: short(/^.{20,140}?[.!?](?=\s|$)/.exec(bio)?.[0] || bio, 140),
    job: h.jobs().find((x) => role.includes(x.toLowerCase())) || 'Researcher',
    nets,
    more,
    mail: '',
    tel: '',
    town: tidy(now?.organization?.address?.city || '').slice(0, 60),
    path,
    badge: stays('distinctions')
      .map((s) => short(tidy(s['role-title'] || ''), 30))
      .filter(Boolean)
      .slice(0, 6),
  };
};
const recordOf = async (id: string): Promise<Record1> => {
  const g = await get(`${host('pub.orcid.org')}/v3.0/${id}/record`, {
    accept: 'application/json',
    max: 8e6,
    ms: 12000,
  });
  try {
    return JSON.parse(g.body.toString('utf8')) as Record1;
  } catch {
    throw new Oops('ORCID did not answer in a way Canopy understands. Try again later.');
  }
};

type Cited = { nums: { v: string; t: string }[]; mates: string; by: Map<string, number> };
const plainDoi = (u: string): string => u.toLowerCase().replace(/^https?:\/\/(dx\.)?doi\.org\//, '');
/** How often the work of somebody is cited. OpenAlex counts it, openly and for everybody. null: it does not know them. */
export const cited = async (id: string): Promise<Cited | null> => {
  const ask = async (p: string): Promise<any> =>
    JSON.parse(
      (
        await get(host('api.openalex.org') + p, { accept: 'application/json', max: 4e6, ms: 7000 })
      ).body.toString('utf8'),
    );
  try {
    const a = await ask(`/authors/orcid:${id}?select=id,orcid,works_count,cited_by_count,summary_stats`);
    const no = /\/(A\d{3,15})$/.exec(String(a?.id))?.[1];
    if (!no || !String(a.orcid || '').endsWith(id)) return null;
    const l = await ask(
      `/works?filter=author.id:${no}&sort=publication_date:desc&per-page=100&select=doi,cited_by_count,authorships`,
    ).catch(() => null);
    const by = new Map<string, number>();
    const with_ = new Map<string, number>();
    for (const w of (Array.isArray(l?.results) ? l.results : []) as any[]) {
      if (w?.doi && Number.isInteger(w.cited_by_count)) by.set(plainDoi(String(w.doi)), w.cited_by_count);
      /* a paper by a hundred people says little about who works together */
      const who = Array.isArray(w?.authorships) ? w.authorships : [];
      if (who.length > 25) continue;
      for (const x of who) {
        const n = tidy(String(x?.author?.display_name || '')).slice(0, 60);
        if (n && !String(x?.author?.id).endsWith('/' + no)) with_.set(n, (with_.get(n) || 0) + 1);
      }
    }
    const day = new Date().toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });
    const n = (x: unknown): string =>
      Number.isInteger(x) && (x as number) > 0 ? (x as number).toLocaleString('en') : '';
    return {
      nums: [
        { v: n(a.works_count), t: 'Published works, ' + day },
        { v: n(a.cited_by_count), t: 'Citations, ' + day },
        { v: n(a.summary_stats?.h_index), t: 'h-index, ' + day },
      ].filter((x) => x.v && x.v.length < 11),
      mates: [...with_]
        .filter((x) => x[1] > 1)
        .sort((x, y) => y[1] - x[1])
        .slice(0, 8)
        .map(([x, y]) => `${x} (${y})`)
        .join(', '),
      by,
    };
  } catch {
    return null;
  }
};
/** The same list, and how often each work is cited. */
const counted = (l: Raw[], c: Cited | null): Raw[] =>
  l.map((x) => {
    const n = c?.by.get(plainDoi(x.u));
    return n
      ? {
          ...x,
          s: [x.s, `cited ${n === 1 ? 'once' : n.toLocaleString('en') + ' times'}`]
            .filter(Boolean)
            .join(', '),
        }
      : x;
  });

/** A page at GitHub, ORCID, Apple Music, Dribbble or Bandcamp: who it is, and a list that keeps itself up to date. null: it is some other page. */
export const known = async (u: string, h: Help): Promise<Found | null> => {
  const who = coder(u);
  if (who) {
    const [html, api] = await Promise.all([
      pageOf(who),
      get(`${host('api.github.com')}/users/${who}`, { accept: 'application/json', max: 2e5, ms: 6000 }).catch(
        () => null,
      ),
    ]);
    let j: Hub | null = null;
    try {
      j = api && (JSON.parse(api.body.toString('utf8')) as Hub);
    } catch {}
    /* GitHub answers only so many questions an hour. The page itself says nearly the same. */
    const r = j?.login ? fromHub(j, html, h) : { ...read(html, 'https://github.com/' + who, h), town: '' };
    if (!j?.login) {
      const some = (x: RegExp): string => tidy(x.exec(html)?.[1] || '');
      Object.assign(
        r,
        fromHub(
          {
            login: who,
            name: some(/itemprop="name">([^<]{1,80})</),
            bio: some(/data-bio-text="([^"]{0,400})"/),
            location: some(/itemprop="homeLocation"[^>]*aria-label="Home location: ([^"]{1,80})"/),
            blog: tidy(/itemprop="url"[^]{0,3000}?href="(https?:[^"]{4,300})"/.exec(html)?.[1] || ''),
            avatar_url: some(/itemprop="image" href="(https:[^"]{10,300})"/),
          },
          html,
          h,
        ),
      );
    }
    const posts = (await told(pins(html))).map(repoPost).map(({ pic: _, ...p }) => p);
    return {
      ...r,
      ...(posts.length ? { feeds: [{ u: 'https://github.com/' + who, t: 'On GitHub', posts }] } : {}),
    };
  }
  const id = scholar(u);
  if (id) {
    const [rec, c] = await Promise.all([recordOf(id), cited(id)]);
    const r = fromRecord(rec, h);
    const posts = counted(works(rec, id), c).map(({ pic: _, ...p }) => p);
    const at = 'https://orcid.org/' + id;
    return {
      ...r,
      more: [{ t: 'ORCID', u: at }, ...r.more],
      ...(posts.length ? { feeds: [{ u: at, t: 'Published work', posts }] } : {}),
      ...(c?.nums.length ? { nums: c.nums } : {}),
      ...(c?.mates ? { mates: c.mates } : {}),
    };
  }
  return studio(u, h);
};
/** The same list later on: pinned projects with their stars, or the newest published work. */
export const later = async (u: string): Promise<Raw[] | null> => {
  const who = coder(u);
  if (who) return (await told(pins(await pageOf(who)))).map(repoPost);
  const id = scholar(u);
  if (!id) return newest(u);
  const [rec, c] = await Promise.all([recordOf(id), cited(id)]);
  return counted(works(rec, id), c);
};

/** Several pages of one person as one. The first that says something wins, and every item knows where it came from. */
export const together = (
  l: { u: string; r: Found }[],
): Found & { src: string[]; from: Record<string, number> } => {
  const src = l.map((x) => x.u);
  const from: Record<string, number> = {};
  const o: Found = { feel: '', name: '', line: '', job: '', nets: {}, more: [], mail: '', tel: '' };
  const bare = (u: string) =>
    u
      .toLowerCase()
      .replace(/^https?:\/\/(www\.|m\.)?/, '')
      .replace(/([?&])(?:utm_\w+|igshid|igsh|fbclid|gclid|si|ref)=[^&#]*/g, '$1')
      .replace(/[?&]+(?=$|#)/, '')
      .replace(/\?&+/, '?')
      .replace(/\/+(?=\?)/, '')
      .replace(/\/+$/, '');
  /* what two pages say differently is kept, so the owner can choose */
  const alts: NonNullable<Found['alts']> = {};
  const flat = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}@]+/gu, '');
  const lists = { own: 's', path: 'p', badge: 'b', feeds: 'f' } as const;
  l.forEach(({ r }, i) => {
    for (const k of [
      'name',
      'line',
      'job',
      'mail',
      'tel',
      'town',
      'hours',
      'pic',
      'feel',
      'mates',
    ] as const) {
      if (r[k] && !o[k]) {
        o[k] = r[k];
        from[k === 'pic' ? 'photo' : k] = i;
      } else if ((k === 'name' || k === 'line' || k === 'town' || k === 'mail' || k === 'tel') && r[k]) {
        const v = r[k]!;
        const had = (alts[k] ||= []);
        if (flat(v) !== flat(o[k]!) && !had.some((x) => flat(x.v) === flat(v))) had.push({ v, i });
      }
    }
    for (const k of ['said', 'score', 'nums'] as const) if (r[k] && !o[k]) Object.assign(o, { [k]: r[k] });
    for (const [n, u] of Object.entries(r.nets)) {
      if (!o.nets[n]) {
        o.nets[n] = u;
        from['n:' + n] = i;
      } else if (bare(o.nets[n]) !== bare(u) && o.more.length < 20) {
        from['m:' + o.more.length] = i;
        o.more.push({ t: new URL(u).hostname.replace(/^www\./, ''), u });
      }
    }
    for (const m of r.more) {
      const same = (u: string) => bare(u) === bare(m.u);
      if (o.more.length < 20 && !o.more.some((x) => same(x.u)) && !Object.values(o.nets).some(same)) {
        from['m:' + o.more.length] = i;
        o.more.push(m);
      }
    }
    for (const [k, key] of Object.entries(lists) as [keyof typeof lists, string][]) {
      const to = ((o[k] as unknown[] | undefined) ||= []) as { t: string }[] | string[];
      for (const x of (r[k] || []) as ({ t: string } | string)[]) {
        const t = (y: { t: string } | string) => flat(typeof y === 'string' ? y : y.t);
        if (to.length >= 12 || to.some((y) => t(y) === t(x))) continue;
        from[`${key}:${to.length}`] = i;
        (to as unknown[]).push(x);
      }
    }
    for (const [j, x] of (r.pics || []).entries()) {
      o.pics ||= [];
      if (o.pics.length < 6) {
        from['i:' + o.pics.length] = i;
        (o.names ||= [])[o.pics.length] = r.names?.[j] || '';
        o.pics.push(x);
      }
    }
  });
  /* a link that the next page also names as its own is not shown twice */
  for (const k of Object.keys(lists) as (keyof typeof lists)[]) if (!o[k]?.length) delete o[k];
  for (const k of Object.keys(alts) as (keyof typeof alts)[]) if (!alts[k]!.length) delete alts[k];
  return { ...o, src, from, ...(Object.keys(alts).length ? { alts } : {}) };
};
