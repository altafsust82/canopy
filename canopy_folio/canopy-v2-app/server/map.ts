/* Everything on a page as one map: the work, the people, the places and how they belong together.
   Nobody draws the links by hand. Two things are linked when one names the other, shares a picture or a place, or comes next in time. */
import { E } from '../src/page/index.ts';
import type { Block } from '../src/types.ts';
import type { Public } from './clean.ts';
import { accounts, colour, glow, type About } from './render.ts';

/** The groups, in the order of the buttons. Their colours are in the script of the map. */
export const GROUPS = {
  work: 'Work',
  people: 'People',
  places: 'Places',
  words: 'Writing',
  offer: 'What I do',
  time: 'Moments',
  nets: 'Profiles',
} as const;
export type Group = keyof typeof GROUPS;
export type Dot = {
  /** Name, group, a few words, where it leads, a picture, and when it was. */
  t: string;
  g: Group;
  d?: string;
  u?: string;
  p?: string;
  y?: number;
};
/** Two dots, by their number, and how strong the link is. */
export type Tie = [a: number, b: number, n: number];
export type World = { n: string; un: string; p?: string; dots: Dot[]; ties: Tie[] };

const MOST = 90;
const low = (t: string) =>
  t
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
const yearOf = (t?: string): number => +(/\b(1[89]\d\d|20\d\d)\b/.exec(t || '')?.[1] || 0);
const cut = (t: string, n: number) => (t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t);

export const world = (l: Public, o: About): World => {
  const dots: (Dot & { say: string; pic?: string; at?: string })[] = [];
  const add = (d: Dot, more: { say?: string; pic?: string; at?: string } = {}) => {
    const t = cut(d.t.trim(), 70);
    if (!t || dots.length >= MOST) return;
    const had = dots.find((x) => low(x.t) === low(t));
    if (had) {
      had.d ||= d.d;
      had.u ||= d.u;
      had.p ||= d.p;
      had.y ||= d.y;
      had.say += ' ' + (more.say || '');
      had.at ||= more.at;
      return;
    }
    dots.push({
      ...d,
      t,
      say: ` ${low([t, d.d, more.say].filter(Boolean).join(' '))} `,
      pic: more.pic,
      at: more.at,
    });
  };
  /* parts behind a code, or shown only now and then, are not on the map */
  const of = (k: Block['k']) =>
    (l.extra || []).filter((b) => b.k === k && !b.lock && !b.when).flatMap((b) => b.l);
  for (const s of l.story || [])
    add(
      {
        t: s.t,
        g: 'work',
        d: s.b || s.a || s.c,
        p: s.w || undefined,
        y: yearOf([s.t, s.a, s.b, s.c].join(' ')),
      },
      { say: [s.a, s.b, s.c].join(' '), pic: s.w },
    );
  for (const x of of('shop'))
    add(
      { t: x.t!, g: 'work', d: [x.p, x.d].filter(Boolean).join(', '), p: x.w, u: x.u },
      { pic: x.w, say: x.g },
    );
  for (const x of of('home'))
    add({ t: x.t!, g: 'work', d: [x.p, x.a].filter(Boolean).join(', '), p: x.w, u: x.u }, { pic: x.w });
  /* a photo is on the map when its owner said what is on it */
  for (const w of l.work || []) {
    const d = l.pics?.[w]?.d;
    if (d && !dots.some((x) => x.pic === w)) add({ t: d, g: 'work', p: w, y: yearOf(d) }, { pic: w });
  }
  for (const s of l.services || [])
    add({ t: s, g: 'offer', d: [l.info?.[s]?.p, l.info?.[s]?.d].filter(Boolean).join('. ') });
  for (const h of of('pals')) {
    const p = o.pals?.[h.h!];
    if (p) add({ t: p.n, g: 'people', d: h.d || p.j, u: '/' + h.h, p: p.p || undefined });
  }
  for (const x of of('say')) add({ t: x.t!, g: 'people', d: x.d }, { say: x.d });
  for (const x of o.said || []) add({ t: x.n, g: 'people', d: x.t }, { say: x.t });
  for (const x of of('seen')) add({ t: x.t!, g: 'places', d: 'As seen in', u: x.u });
  for (const x of of('place')) add({ t: x.t || x.d!, g: 'places', d: x.d });
  for (const x of of('gig')) {
    add(
      { t: x.t!, g: 'time', d: [x.p, x.d].filter(Boolean).join('. '), u: x.u, y: yearOf(x.at) },
      { at: x.p },
    );
    const spot = (x.p || '').split(',')[0]!.trim();
    if (spot) add({ t: spot, g: 'places', d: x.p });
  }
  for (const x of of('cred')) {
    if (x.i) add({ t: x.i, g: 'places', d: 'Gave ' + x.t });
    add({ t: x.t!, g: 'time', d: x.i, u: x.u, y: yearOf(x.e) }, { at: x.i });
  }
  for (const m of l.path || []) add({ t: m.t, g: 'time', d: m.y, y: yearOf(m.y) });
  for (const b of l.badge || []) add({ t: b, g: 'time', y: yearOf(b) });
  for (const x of of('note')) add({ t: x.t || cut(x.d!, 50), g: 'words', d: cut(x.d!, 160) }, { say: x.d });
  for (const [, list] of Object.entries(o.posts || {}))
    for (const x of list.slice(0, 6))
      add({ t: x.t, g: 'words', u: x.u, p: x.p, y: new Date(x.at).getUTCFullYear() || 0 });
  for (const a of accounts({ links: l.links, more: [] }))
    add({ t: a.name, g: 'nets', u: a.url, d: a.url.replace(/^https?:\/\/(www\.)?/, '') });

  const ties: Tie[] = [];
  const tie = (a: number, b: number, n = 1) => {
    if (a === b) return;
    const [x, y] = a < b ? [a, b] : [b, a];
    const had = ties.find((t) => t[0] === x && t[1] === y);
    if (had) had[2] = Math.min(5, had[2] + n);
    else ties.push([x, y, n]);
  };
  const names = dots.map((d) => low(d.t));
  dots.forEach((a, i) => {
    dots.forEach((b, j) => {
      if (i === j) return;
      /* one names the other. Very short names say too little. */
      if (names[j]!.length > 3 && a.say.includes(` ${names[j]!} `)) tie(i, j, 2);
      if (j > i && a.pic && a.pic === b.pic) tie(i, j, 2);
      if (a.at && low(a.at).startsWith(names[j]!) && names[j]!.length > 2) tie(i, j, 2);
    });
  });
  /* what followed what */
  const when = dots.map((d, i) => [d.g === 'time' ? d.y || 0 : 0, i] as const).filter((x) => x[0]);
  when.sort((a, b) => a[0] - b[0]);
  when.forEach((x, k) => k && tie(when[k - 1]![1], x[1]));
  return {
    n: l.name,
    un: o.un,
    ...(l.photo ? { p: l.photo } : {}),
    dots: dots.map(({ say: _s, pic: _p, at: _a, ...d }) =>
      Object.fromEntries(Object.entries(d).filter((x) => x[1])),
    ) as Dot[],
    ties,
  };
};
/** Is there enough for a map to say something? */
export const enough = (w: World): boolean => w.dots.length > 3;

const SV = (d: string, n = 2) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="${n}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
export const mapPage = (l: Public, o: About, w: World, inside: boolean): string => {
  const [g1] = glow(l);
  const c = colour(l);
  const n = w.dots.length;
  const first = l.name.split(/\s+/)[0]!;
  const title = l.about === 'business' ? l.name : first;
  const linked = (i: number) =>
    w.ties
      .filter((t) => t[0] === i || t[1] === i)
      .map((t) => w.dots[t[0] === i ? t[1] : t[0]]!.t)
      .join(', ');
  const table = `<table><caption>Everything on the map of ${E(l.name)}</caption><thead><tr><th scope="col">Name</th><th scope="col">Kind</th><th scope="col">About</th><th scope="col">Linked to</th></tr></thead><tbody>${w.dots
    .map(
      (d, i) =>
        `<tr><th scope="row">${d.u ? `<a href="${E(d.u)}"${d.u.startsWith('/') ? '' : ' target="_blank" rel="noopener noreferrer"'}>${E(d.t)}</a>` : E(d.t)}</th><td>${GROUPS[d.g]}</td><td>${E(cut(d.d || (d.y ? String(d.y) : ''), 140))}</td><td>${E(linked(i))}</td></tr>`,
    )
    .join('')}</tbody></table>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${E(`The world of ${l.name}`)} (@${o.un})</title><meta name="description" content="${E(`${n} things ${l.name} made, did and wrote, and how they belong together.`)}"><link rel="canonical" href="${E(o.url)}/map">${l.list && !l.adult && !inside ? '' : '<meta name="robots" content="noindex">'}<meta name="theme-color" content="#1b0710"><link rel="icon" href="/${o.un}/icon.svg" type="image/svg+xml"><link rel="stylesheet" href="/map.css"></head><body class="wm${inside ? ' in' : ''}" style="--c:${c};--g:${g1}"><main><header><a class="wbk" href="${inside ? E(o.url) : '/' + o.un}"${inside ? ' target="_blank" rel="noopener"' : ''} aria-label="The page of ${E(l.name)}">${inside ? SV('M7 17L17 7M9 7h8v8', 2.2) : SV('M14.500 5.500L8 12l6.500 6.500', 2.4)}</a><div><h1>${E(title)}’s world</h1><p id="wmn">${n} things, ${w.ties.length} ${w.ties.length === 1 ? 'link' : 'links'}</p></div></header><div id="stage" role="group" aria-label="Map. The same as a list is below."><svg id="lines" aria-hidden="true"></svg></div><div class="wtl"><button data-w="still" aria-pressed="false" aria-label="Stop moving">${SV('M9 6v12M15 6v12', 2.6)}</button><button data-w="in" aria-label="Closer">${SV('M12 6v12M6 12h12', 2.4)}</button><button data-w="out" aria-label="Further">${SV('M6 12h12', 2.4)}</button><button data-w="reset" aria-label="Back to the start">${SV('M5 12a7 7 0 1 0 2.300-5.200M5 4.500v3.500h3.500', 2.1)}</button><button data-w="full" aria-label="Full screen">${SV('M5 9.500V5h4.500M14.500 5H19v4.500M19 14.500V19h-4.500M9.500 19H5v-4.500', 2.1)}</button><button data-w="more" aria-expanded="false" aria-controls="wmo" aria-label="Save, share and more">${SV('M6 12h.010M12 12h.010M18 12h.010', 3.4)}</button></div><div id="wmo" hidden><button class="sm" data-w="reset">Back to the start</button><button class="sm" data-w="full">Full screen</button><button data-w="svg">Save as a drawing (SVG)</button><button data-w="png">Save as a picture (PNG)</button>${inside ? '' : '<button data-w="embed">Put it on another website</button>'}<button data-w="list">Show it as a list</button></div><div class="wlo"><div id="wfl" role="group" aria-label="Show"></div><label class="wfd"><span>Find a name or a work</span><input id="wq" type="search" autocomplete="off" spellcheck="false" placeholder="Find a name or a work" list="wqs"><datalist id="wqs">${w.dots.map((d) => `<option value="${E(d.t)}">`).join('')}</datalist></label><div id="wvw" role="group" aria-label="Shape of the map"></div><div id="wly" hidden><label><span>Tilt</span><input type="range" id="wti" min="0" max="100" value="20"></label><label><span>Space between</span><input type="range" id="wsp" min="20" max="100" value="85"></label></div></div><aside id="wcd" aria-live="polite" hidden></aside><p id="said" role="status"></p></main><section id="wls" class="wls">${table}</section><script type="application/json" id="wmd">${JSON.stringify({ ...w, base: o.url, groups: GROUPS }).replace(/</g, '\\u003c')}</script><script src="/build/map.js" defer></script></body></html>`;
};
