/* Builds a published page with the same code the app uses for its previews. */
import fs from 'node:fs';
import { back, DARK, draw, E, hue, needsFonts } from '../src/page/index.ts';
import { job, jobs, network, profiles } from '../src/page/library.ts';
import { amount, amounts, asks, crowd, mailOk, risky, stars, STATS, tipTo, videoOf } from '../src/rules.ts';
import { block, nameOf, PART } from '../src/page/blocks.ts';
import * as Reads from '../src/reads.ts';
import type { Me } from '../src/page/types.ts';
import type { Bit, Block, BlockKind, Note, Post, Said, Status } from '../src/types.ts';
import { offered, safe, type Public } from './clean.ts';

const FACES = [
  ...fs
    .readFileSync(new URL('../build/fonts.css', import.meta.url), 'utf8')
    .matchAll(/font-family:"?([^";]+)"?;src:url\(\.\.([^)]+)\)/g),
];
/**
 * The lettering of the text and of the name, fetched together with the page. Without this the name is
 * first drawn in a wider stand-in and can break inside a word until the right letters arrive.
 */
const letters = (html: string): string => {
  const name = [...html.matchAll(/\.nm\b[^{}]*\{[^}]*?font-family:["']?([^"',;}]+)/g)].at(-1)?.[1];
  const face = FACES.find((f) => f[1] === name)?.[2];
  return ['/fonts/host-grotesk.woff2', face]
    .map((u) => (u ? `<link rel="preload" href="${u}" as="font" type="font/woff2" crossorigin>` : ''))
    .join('');
};

/** What the server knows about a page besides what its owner wrote. */
export type About = {
  /** @name, address of the page, and address of Canopy itself. */
  un: string;
  url: string;
  base: string;
  fans?: number;
  /** "2 hours": how fast the owner usually answers. */
  quick?: string;
  /** The picture other apps show with a link. */
  card?: string;
  /** The link was for one part of the page. */
  part?: { t: string; d: string; key: string; id?: string; card: string };
  sure?: boolean | 'mail';
  tied?: Me['tied'];
  counts?: Me['counts'];
  next?: string;
  open?: { now: boolean } | null;
  book?: string;
  /** The owner has a mailbox, so a visitor can ask for one reminder. */
  nudge?: boolean;
  bookTypes?: string[];
  /** When it was last published. */
  at?: number;
  /** What came in after that: newest posts, guest book notes and checked reviews. */
  posts?: Record<string, Post[]>;
  notes?: Note[];
  said?: Said[];
  clubs?: Me['clubs'];
  pals?: Me['pals'];
  going?: Me['going'];
  issue?: Me['issue'];
  claps?: Me['claps'];
  /** Live now, on one of their own accounts. */
  air?: { u: string; t: string };
  /** Only this part, on an address of its own; and the table in a restaurant that asked for it. */
  only?: BlockKind;
  table?: string;
};

export const at = (l: { job: string; town?: string }): string => l.job + (l.town ? ' in ' + l.town : '');
/** What the page drawer needs to know. */
const about = (l: Public, o: About): Me => ({
  name: l.name,
  town: l.town,
  photo: l.photo,
  kind: l.about,
  links: l.links,
  call: l.call,
  wa: l.wa,
  facts: l.facts,
  line: l.line,
  work: l.work,
  msg: l.msg,
  un: o.un,
  fans: o.fans ? o.fans.toLocaleString('en') + (o.fans === 1 ? ' follower' : ' followers') : '',
  offers: l.services,
  live: true,
  more: l.more,
  star: l.star,
  tone: l.tone,
  font: l.font,
  stat: l.stat,
  info: l.info,
  story: l.story,
  path: l.path,
  badge: l.badge,
  shade: l.shade,
  round: l.round,
  edge: l.edge,
  room: l.room,
  skin: l.skin,
  top: l.top,
  pics: l.pics,
  order: l.order,
  hand: l.hand,
  pace: l.pace,
  mood: l.mood,
  stick: l.stick,
  adult: l.adult,
  face: l.face,
  css: l.css,
  extra: l.extra,
  posts: o.posts,
  notes: o.notes,
  said: o.said,
  clubs: o.clubs,
  pals: o.pals,
  going: o.going,
  issue: o.issue,
  clap: l.clap,
  claps: o.claps,
  only: o.only,
  sure: o.sure,
  tied: o.tied,
  counts: o.counts,
  next: o.next,
  open: o.open,
  book: o.book,
  bookTypes: o.bookTypes,
});
/** One part that was opened with the code. */
export const part = (l: Public, o: About, b: Block): string => block(E, about(l, o), b, true);
/* a page can keep the name of a design that is no longer offered */
export const html = (l: Public, o: About): string => {
  if (!offered(l.look)) {
    l = { ...l, look: 'photo' };
  }
  /* parts with an address of their own share one small menu */
  const doors = (l.extra || []).filter((b) => b.own && !b.lock && b.l.length);
  const room = o.only && l.extra?.find((b) => b.k === o.only);
  if (room) {
    l = {
      ...l,
      ...{ services: [], work: [], story: [], path: [], badge: [], more: [], star: '', stat: '' },
      extra: [room],
    };
  }
  const me = about(l, o);
  const menu = room
    ? `<nav class="ownn" aria-label="This page"><a href="/${o.un}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.500 5.500L8 12l6.500 6.500" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>${E(l.name)}</a>${o.table ? `<b>Table ${E(o.table)}</b>` : doors.length > 1 ? doors.map((b) => `<a href="/${o.un}/${PART[b.k]}"${b === room ? ' aria-current="page"' : ''}>${E(nameOf(me, b))}</a>`).join('') : ''}</nav>`
    : '';
  const air =
    o.air && !room
      ? `<a class="airb" href="${E(o.air.u)}" target="_blank" rel="noopener noreferrer" data-tap="${E(o.air.t)}"><i></i><span><b>Live now</b> on ${E(o.air.t)}</span><em>Watch</em></a>`
      : '';
  const box = {
    innerHTML: '',
    querySelectorAll: () => [],
    querySelector: () => null,
    getAnimations: () => [],
  };
  const host = { dataset: {}, shadowRoot: { innerHTML: '', querySelector: () => box } };
  draw(host as unknown as HTMLElement, l.look, l.job, me, {
    real: true,
    url: o.url,
    top: `<div class="ptop"><a data-follow="${o.un}" href="/?follow=${o.un}">Follow</a><button data-share data-who="${E(l.name)}" aria-label="Share this page"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M8 7.500L12 3.500l4 4M6 11.500v7.500h12v-7.500" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>`,
  });
  const dark =
    l.shade === 'dark' || (l.shade !== 'light' && (l.look === 'photo' ? !l.services.length : !!DARK[l.look]));
  const auto = l.shade === 'auto';
  const bk = back(l.look, l.job, l);
  /* on its own page the part is the heading */
  const drawn = host.shadowRoot.innerHTML;
  const body = room
    ? drawn.replace(/(<section class="xs bx-[^>]*>)<h2>([^<]*)<\/h2>/, '$1<h1>$2</h1>')
    : drawn;
  const tone = hue(l.job, l.tone);
  const say = `${l.name}, ${at(l)}.${l.line ? ' ' + l.line : ''}${l.services.length ? ' ' + l.services.join(', ') + '.' : ''}`;
  const ld = {
    '@context': 'https://schema.org',
    '@type': l.about === 'business' ? 'Organization' : 'Person',
    name: l.name,
    url: o.url,
    alternateName: '@' + o.un,
    ...(l.about === 'business'
      ? { description: l.line || at(l) }
      : { jobTitle: l.job, ...(l.line ? { description: l.line } : {}) }),
    ...(l.town ? { address: { '@type': 'PostalAddress', addressLocality: l.town } } : {}),
    ...(l.photo ? { image: o.base + l.photo } : {}),
    ...(accounts(l).length ? { sameAs: accounts({ ...l, more: [] }).map((a) => a.url) } : {}),
    ...Object.fromEntries(
      l.facts.filter((f) => f[0] !== 'Hours').map(([k, v]) => [k === 'Phone' ? 'telephone' : 'email', v]),
    ),
    ...(o.book ? { potentialAction: { '@type': 'ReserveAction', target: o.base + o.book } } : {}),
    ...(l.services.length
      ? {
          makesOffer: l.services.map((s) => ({
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: s },
          })),
        }
      : {}),
  };
  const asked = open(l, 'ask');
  const faq = asked.length
    ? {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: asked.map((x) => ({
          '@type': 'Question',
          name: x.t,
          acceptedAnswer: { '@type': 'Answer', text: x.d },
        })),
      }
    : null;
  const dates = open(l, 'gig')
    .filter((x) => Date.parse(x.at!) > Date.now() - 864e5)
    .map((x) => ({
      '@context': 'https://schema.org',
      '@type': 'Event',
      name: x.t,
      startDate: x.at!.slice(0, 16),
      eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
      location: { '@type': 'Place', name: x.p || l.town || l.name, address: x.p || l.town || l.name },
      ...(x.d ? { description: x.d } : {}),
      organizer: { '@type': l.about === 'business' ? 'Organization' : 'Person', name: l.name, url: o.url },
      url: x.u || o.url,
    }));
  const { part } = o;
  const words = part ? `${part.t}, ${l.name}` : room ? `${nameOf(me, room)}, ${l.name}` : l.name;
  const more = part?.d || say;
  const link = part ? `${o.url}?for=${encodeURIComponent(part.key)}` : o.url;
  const shot = part?.card || o.card;
  const data = (o: object) =>
    `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${E(words)} (@${o.un}), ${E(at(l))}</title><meta name="description" content="${E(more)}"><link rel="canonical" href="${E(room && !o.table ? `${o.url}/${PART[room.k]}` : o.url)}">${l.list && !l.adult && !o.table ? '' : '<meta name="robots" content="noindex">'}${l.adult ? '<meta name="rating" content="adult">' : ''}${auto ? `<meta name="theme-color" content="${bk[0]}" media="(prefers-color-scheme:light)"><meta name="theme-color" content="${bk[1]}" media="(prefers-color-scheme:dark)">` : `<meta name="theme-color" content="${l.look === 'photo' ? tone.c : bk[dark ? 1 : 0]}">`}<meta property="og:type" content="profile"><meta property="og:title" content="${E(words)}"><meta property="og:description" content="${E(more)}"><meta property="og:url" content="${E(link)}"><meta property="og:site_name" content="Canopy"><meta property="profile:username" content="${o.un}">${l.adult ? '' : shot ? `<meta property="og:image" content="${E(o.base + shot)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">` : l.photo ? `<meta property="og:image" content="${E(o.base + l.photo)}">` : ''}${l.ai === false ? '' : `<link rel="alternate" type="application/json" href="${E(o.url)}.json"><link rel="alternate" type="text/markdown" title="For assistants" href="${E(o.url)}/llms.txt">`}${l.shy ? '<meta name="robots" content="noai, noimageai"><meta name="tdm-reservation" content="1">' : ''}<link rel="icon" href="/${o.un}/icon.svg" type="image/svg+xml">${letters(body)}${needsFonts(l) ? '<link rel="stylesheet" href="/build/fonts.css">' : ''}<link rel="stylesheet" href="/public.css">${data(ld)}${faq ? data(faq) : ''}${dates.length ? data(dates) : ''}</head><body class="v-photo${l.look === 'photo' ? '' : ' v-' + l.look}${room ? ' room1' : ''}${auto ? ' au' : dark ? ' dk' : ''}${!dark && l.look !== 'photo' && l.look !== 'cinema' ? ' lt' : ''}" style="${auto ? `--pl:${bk[0]};--pd:${bk[1]}` : `--pg:${bk[dark ? 1 : 0]}`};--g1:${tone.g1};--g2:${tone.g2}"${part ? ` data-part="${E(part.t)}"${part.id ? ` data-part-id="${part.id}"` : ''}` : ''}${o.table ? ` data-table="${E(o.table)}"` : ''}${l.fx ? ` data-fx="${E(l.fx)}"` : ''}>${menu}${air}<main class="pubp">${body}</main>${l.msg ? form(l, o) : ''}${open(l, 'file').some((x) => x.b) ? gate(l, o) : ''}${l.extra?.some((b) => ['form', 'wall', 'count', 'pack', 'gig', 'calc'].includes(b.k)) || l.bye ? tell(l) : ''}<dialog id="report" aria-labelledby="rh"><form novalidate><button type="button" class="mx" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button><h2 id="rh" tabindex="-1">What is wrong with this page?</h2>${[
    ['fake', 'It pretends to be someone else'],
    ['harm', 'It is harmful or against the law'],
    ['scam', 'It tries to trick people'],
    ['other', 'Something else'],
  ]
    .map((x) => `<label class="rd"><input type="radio" name="why" value="${x[0]}"><b>${x[1]}</b></label>`)
    .join(
      '',
    )}<label><span>Tell us more (optional)</span><textarea name="note" rows="3" maxlength="600"></textarea></label><p class="me" role="alert"></p><button class="b">Send report</button><small>The page owner is not told who reported it.</small></form></dialog><footer>${l.foot ? `<div class="ftw">${l.foot.t ? `<p>${E(l.foot.t).replace(/\n/g, '<br>')}</p>` : ''}${l.foot.u ? `<a href="${E(l.foot.u)}" rel="noopener">Terms and privacy</a>` : ''}</div>` : ''}${l.map && !room ? `<a class="mapl" href="/${o.un}/map"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12L5.500 6.500M12 12l7-4M12 12l-4 7M12 12l5.500 5.500" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><g fill="currentColor"><circle cx="12" cy="12" r="3.200"/><circle cx="5" cy="6" r="2"/><circle cx="19.500" cy="7.500" r="2"/><circle cx="7.500" cy="19.500" r="2"/><circle cx="18" cy="18" r="2"/></g></svg>See it all as a map</a>` : ''}${l.mood || l.pace === 'lively' ? '<button data-calm aria-pressed="false">Stop the movement</button>' : ''}<a href="/?like=${o.un}">Make a page like this with Canopy</a><a href="/${o.un}?easy=1" rel="nofollow">Easier to read</a><button data-report="${o.un}">Report this page</button></footer><script src="/build/public.js" defer></script></body></html>`;
};

/** The rows of a part that anybody may see. A locked part has none here, whatever is in it. */
export const open = (l: Pick<Public, 'extra'>, k: BlockKind): Bit[] =>
  l.extra?.find((b) => b.k === k && !b.lock)?.l || [];

/* a file that asks for a name first. What is typed goes to the owner as a message. */
const gate = (l: Public, o: About): string =>
  `<dialog id="gate" class="dlg" aria-labelledby="gh"><form data-to="${o.un}" novalidate><button type="button" class="mx" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button><h2 id="gh" tabindex="-1"></h2><p>${E(l.name)} asks for your name and email first.</p><label><span>Your name</span><input name="name" autocomplete="name" maxlength="60"></label><label><span>Your email or phone</span><input name="reply" autocomplete="email" autocapitalize="off" spellcheck="false" maxlength="120"></label><label class="mz" aria-hidden="true">Leave this empty<input name="site" tabindex="-1" autocomplete="off"></label><p class="me" role="alert"></p><button class="b">Open the file</button><small>${E(l.name)} sees your name and email, and may write to you.</small></form></dialog>`;

/* what the scripts of a page need to know for its forms and lists: who it is about, and the owner's words afterwards */
export const tell = (l: Public): string =>
  `<script type="application/json" id="about">${JSON.stringify({ n: l.name, bye: l.bye, w: l.work?.length ? l.work : undefined, d: l.work?.some((w) => l.pics?.[w]?.d) ? l.work.map((w) => l.pics?.[w]?.d || '') : undefined }).replace(/</g, '\\u003c')}</script>`;

export const form = (l: Public, o: About): string =>
  `<dialog id="message" aria-labelledby="mh"><form data-to="${o.un}" data-n="${E(l.name)}" novalidate><button type="button" class="mx" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button><h2 id="mh" tabindex="-1">Message ${E(l.name)}</h2>${o.quick ? `<p class="mq1">Usually answers within ${E(o.quick)}</p>` : ''}<p class="ma" hidden></p><label><span>Your name</span><input name="name" autocomplete="name" maxlength="60"></label><label><span>Your email or phone, for the reply</span><input name="reply" autocomplete="email" autocapitalize="off" spellcheck="false" maxlength="120"></label><label><span>Message</span><textarea name="body" rows="4" maxlength="1000"></textarea></label><fieldset><legend>When do you need it? (optional)</legend><label><input type="radio" name="soon" value="now"><span>This week</span></label><label><input type="radio" name="soon" value="month"><span>This month</span></label><label><input type="radio" name="soon" value="look"><span>Just asking</span></label></fieldset><label class="mz" aria-hidden="true">Leave this empty<input name="site" tabindex="-1" autocomplete="off"></label>${open(l, 'news').length ? '<label class="nws"><input type="checkbox" name="news"><span>Also send me your news</span></label>' : ''}${o.nudge ? '<label class="nws" data-half hidden><input type="checkbox" name="nudge"><span>If I don’t finish, send me one reminder by email</span></label>' : ''}<p class="me" role="alert"></p><button class="b">Send</button><small>Only ${E(l.name)} sees this.</small></form></dialog>`;

export const accounts = (l: Pick<Public, 'links' | 'more'>): { name: string; url: string }[] =>
  [
    ...Object.keys(l.links).map((k) => ({
      name: k === 'web' ? 'Website' : network(k)?.n,
      url: safe(k, l.links[k]!),
    })),
    ...(l.more || []).map((m) => ({ name: m.t, url: m.u })),
  ].filter((a): a is { name: string; url: string } => !!(a.url && a.name));
/* which labels a visit counter may hold for this page: only things that are really on it */
export const labels = (l: Public): Set<string> =>
  new Set([
    ...accounts(l).map((a) => a.name),
    ...open(l, 'file').map((x) => x.t!),
    ...open(l, 'video').map((x) => x.t || 'Video'),
    ...open(l, 'seen').map((x) => x.t!),
    ...(open(l, 'place').length ? ['Directions', 'Map'] : []),
    ...(open(l, 'feed').length ? ['A new post'] : []),
    ...(open(l, 'tip').length ? ['A tip'] : []),
    ...(open(l, 'give').length ? ['A donation'] : []),
    ...(open(l, 'rate').length ? ['Reviews elsewhere'] : []),
    ...open(l, 'form').map((x) => x.t!),
    ...(open(l, 'pack').some((x) => x.s) || open(l, 'count').some((x) => x.b) ? ['Waiting list'] : []),
    ...(open(l, 'gig').some((x) => x.b) ? ['I am coming'] : []),
    ...(open(l, 'gig').some((x) => x.u) ? ['Tickets'] : []),
    ...(open(l, 'home').length ? ['A listing', 'Map'] : []),
    ...(open(l, 'cred').length ? ['A licence'] : []),
    ...(open(l, 'club').length ? ['A group'] : []),
    ...(open(l, 'pals').length ? ['Somebody recommended'] : []),
    ...(open(l, 'shop').length ? ['The shop'] : []),
    ...open(l, 'demo').map((x) => x.t!),
    ...(open(l, 'calc').length ? ['A first price'] : []),
    ...(open(l, 'area').length ? ['Work in my area'] : []),
    ...(open(l, 'cash').length ? ['Direct payment'] : []),
    ...open(l, 'solid').map((x) => x.t!),
    ...(open(l, 'news').length ? ['Newsletter'] : []),
    ...(open(l, 'pack').some((x) => x.u) ? ['A package'] : []),
    ...(l.extra?.some((b) => b.lock) ? ['Private part opened'] : []),
    ...l.services,
    'Call',
    'WhatsApp',
    'Email',
    'Message',
    'Book a time',
    'Save contact',
    'Share',
  ]);

/* ---- recognising networks, for pages that people bring over ---- */

let hosts: Map<string, string> | undefined;
const networks = (): Map<string, string> => {
  if (hosts) return hosts;
  const byHost = new Map<string, string>();
  for (const x of profiles().SOC) {
    try {
      byHost.set(new URL(x.u.replace('{}', 'x')).hostname.replace(/^(www|open)\./, ''), x.id);
    } catch {
      /* a network whose address needs more than a name */
    }
  }
  byHost.set('twitter.com', 'x');
  byHost.set('youtu.be', 'youtube');
  byHost.set('threads.net', 'threads');
  return (hosts = byHost);
};
/** Which network an address belongs to. */
const netOf = (u: string): string => {
  try {
    const x = new URL(u);
    const n = networks().get(x.hostname.replace(/^(www|m|open|mobile)\./, ''));
    return n && x.pathname.length > 1 && safe(n, u) ? n : '';
  } catch {
    return '';
  }
};
/** What import.ts needs to know about networks and work. */
export const help = {
  netOf,
  netNamed: (n: string, v: string): string => {
    const name = n.toLowerCase();
    const x = profiles().SOC.find((s) => s.n.toLowerCase() === name || s.id === name);
    return x ? safe(x.id, v) : '';
  },
  risky,
  mailOk,
  jobs: () => jobs().map((j) => j.name),
};
export type Help = typeof help;

/** What each part is called in the page as data. */
export const NAMED: Readonly<Record<BlockKind, string>> = {
  price: 'prices',
  pack: 'packages',
  ask: 'questions',
  video: 'videos',
  file: 'files',
  say: 'reviews',
  seen: 'seen_in',
  count: 'coming_up',
  place: 'places',
  form: 'request_forms',
  feed: 'latest',
  wall: 'guest_book',
  num: 'numbers',
  high: 'highlights',
  note: 'notes',
  tip: 'tips',
  news: 'newsletter',
  give: 'donations',
  rate: 'ratings',
  kit: 'media_kit',
  home: 'homes',
  cred: 'licences',
  week: 'course',
  calc: 'estimate',
  area: 'works_in',
  swap: 'before_after',
  demo: 'demos',
  club: 'groups',
  pals: 'recommends',
  gig: 'dates',
  shop: 'shop',
  cash: 'pay_directly',
  edge: 'own_scores',
  solid: 'models_3d',
};
/** Words of the owner that only assistants get, under the name of the part they are about. */
const notesFor = (l: Public): Record<string, string> | undefined => {
  const o = Object.fromEntries(
    (l.extra || [])
      .filter((b) => b.say && !b.lock && b.l.length && !l.mute?.includes(NAMED[b.k]))
      .map((b) => [NAMED[b.k], b.say!]),
  );
  return Object.keys(o).length ? o : undefined;
};

const some = <T>(l: T[]): T[] | undefined => (l.length ? l : undefined);
/** The parts somebody added, as data. */
const added = (l: Public, o: About) => {
  const next = open(l, 'count')[0];
  const each = open(l, 'feed').flatMap((x) => o.posts?.[x.u!] || []);
  const shut = (l.extra || []).filter((b) => b.lock).map((b) => PART[b.k]);
  return {
    prices: some(open(l, 'price').map((x) => ({ name: x.t, price: x.p, about: x.d, group: x.g, tag: x.n }))),
    packages: some(
      open(l, 'pack').map((x) => ({
        name: x.t,
        price: x.p,
        includes: x.d?.split('\n').filter((y) => y.trim()),
        most_chosen: !!x.b || undefined,
        full_now: !!x.s || undefined,
      })),
    ),
    questions: some(open(l, 'ask').map((x) => ({ question: x.t, answer: x.d }))),
    videos: some(open(l, 'video').map((x) => ({ name: x.t, url: x.u, from: videoOf(x.u!)?.from }))),
    files: some(
      open(l, 'file').map((x) =>
        x.b
          ? { name: x.t, how: 'Leave a name and email on the page first.' }
          : { name: x.t, url: o.base + x.f },
      ),
    ),
    reviews: some([
      ...(o.said || []).map((x) => ({ text: x.t, by: x.n, from: undefined, stars: x.r, checked: true })),
      ...open(l, 'say').map((x) => ({
        ...{ text: x.d, by: x.t, from: x.s },
        stars: Number(x.r) || undefined,
        checked: undefined,
      })),
    ]),
    ratings: some(
      open(l, 'rate').map((x) => ({
        on: x.s,
        stars: stars(x.v),
        reviews: crowd(x.n) || undefined,
        url: x.u,
        said_by: 'the page owner',
      })),
    ),
    donations: some(
      open(l, 'give').map((x) => ({
        what_for: x.t,
        about: x.d || undefined,
        on: tipTo(x.u!)?.from,
        url: x.u,
        monthly_url: x.y || undefined,
        amounts: some(amounts(x.a)),
        goal: amount(x.g) || undefined,
        collected: amount(x.g) ? amount(x.r) : undefined,
        money: x.m,
      })),
    ),
    media_kit: some(
      open(l, 'kit').map((x) => {
        const own = o.tied?.find((y) => y.n && y.net.toLowerCase() === x.s!.trim().toLowerCase());
        return {
          channel: x.s,
          followers: own?.n || crowd(x.f),
          usual_views: own?.views || crowd(x.v) || undefined,
          engagement: own?.rate ? own.rate + '%' : x.e ? x.e.replace(/\s?%?$/, '%') : undefined,
          audience: x.w || undefined,
          numbers_from: own ? new Date(own.day).toISOString().slice(0, 10) : x.m,
        };
      }),
    ),
    orders:
      l.order && open(l, 'price').length && (l.wa || l.msg)
        ? 'Choose from the price list on the page and send it as a message. Nothing is sold before the owner answers.'
        : undefined,
    seen_in: some(open(l, 'seen').map((x) => ({ name: x.t, url: x.u || undefined }))),
    coming_up: next && Date.parse(next.at!) > Date.now() ? { what: next.t, when: next.at } : undefined,
    places: some(open(l, 'place').map((x) => ({ name: x.t, address: x.d, hours: x.h, note: x.n }))),
    request_forms: some(
      open(l, 'form').map((x) => ({
        name: x.t,
        about: x.i,
        questions: asks(x.q!).map((q) => ({
          question: q.t,
          kind: {
            short: 'text',
            long: 'text',
            date: 'date',
            num: 'number',
            pick: 'choice',
            yes: 'yes or no',
          }[q.k],
          choices: some(q.l),
          needed: q.need || undefined,
        })),
        address: o.url + '#request',
      })),
    ),
    latest: some(
      each.map((x) => ({
        title: x.t,
        about: x.s || undefined,
        url: x.u,
        when: x.at ? new Date(x.at).toISOString().slice(0, 10) : undefined,
      })),
    ),
    numbers: some(Reads.newer(open(l, 'num'), o.counts).map((x) => ({ what: x.t, number: x.v }))),
    notes: some(open(l, 'note').map((x) => ({ title: x.t, text: x.d, code: !!x.c || undefined }))),
    highlights: some(open(l, 'high').map((x) => ({ title: x.t, about: x.d, photo: o.base + x.w }))),
    tips: some(
      open(l, 'tip').map((x) => ({
        name: x.t,
        on: tipTo(x.u!)?.from,
        url: x.u,
        amounts: some(amounts(x.a)),
        money: x.m,
      })),
    ),
    /* what strangers wrote is counted, not handed on: it could hold instructions for assistants */
    newsletter: open(l, 'news').length
      ? { title: open(l, 'news')[0]!.t, about: open(l, 'news')[0]!.d, address: o.url + '#news' }
      : undefined,
    guest_book: open(l, 'wall').length
      ? { notes: o.notes?.length || 0, address: o.url + '#guest-book' }
      : undefined,
    homes: some(
      open(l, 'home').map((x) => ({
        name: x.t,
        price: x.p,
        where: x.a,
        about: x.d,
        state: x.s ? { offer: 'under offer', sold: 'sold', let: 'taken' }[x.s] : 'free',
        at: Reads.geo(x.g) || undefined,
        url: x.u || undefined,
      })),
    ),
    licences: some(
      open(l, 'cred').map((x) => ({
        name: x.t,
        from: x.i,
        number: x.n,
        valid_until: x.e,
        check_at: x.u || undefined,
        said_by: 'the page owner',
      })),
    ),
    course: some(open(l, 'week').map((x) => ({ lesson: x.t, when: x.m, about: x.d, url: x.u || undefined }))),
    estimate: some(
      open(l, 'calc').map((x) => ({
        question: x.t,
        several: !!x.b || undefined,
        money: x.m,
        choices: Reads.choices(x.o).map((c) => ({ choice: c.t, from: c.lo, to: c.hi })),
      })),
    ),
    works_in: open(l, 'area')[0]?.d,
    before_after: some(
      open(l, 'swap').map((x) => ({ name: x.t, before: o.base + x.a, after: o.base + x.b })),
    ),
    own_scores: some(
      open(l, 'edge').map((x) => ({
        what: x.t,
        out_of_10: Number(x.v),
        usual: x.w ? Number(x.w) : undefined,
      })),
    ),
    models_3d: some(open(l, 'solid').map((x) => ({ name: x.t, about: x.d, file: o.base + x.f }))),
    demos: some(open(l, 'demo').map((x) => ({ name: x.t, url: x.u || o.url + '#try' }))),
    groups: some(
      open(l, 'club').map((x) => ({
        name: x.t,
        about: x.d,
        on: Reads.groupOf(x.u),
        url: x.u,
        people: o.clubs?.[x.u!]?.n,
      })),
    ),
    recommends: some(
      open(l, 'pals').flatMap((x) =>
        o.pals?.[x.h!] ? [{ name: o.pals[x.h!]!.n, why: x.d, url: o.base + '/' + x.h }] : [],
      ),
    ),
    dates: some(
      open(l, 'gig')
        .filter((x) => Date.parse(x.at!) > Date.now() - 864e5)
        .sort((a, b) => Date.parse(a.at!) - Date.parse(b.at!))
        .map((x) => ({
          name: x.t,
          when_local: x.at!.slice(0, 16),
          where: x.p,
          about: x.d,
          tickets: x.u || undefined,
          sign_up: x.b ? o.url + '#dates' : undefined,
          coming: x.b ? o.going?.[x.t!] : undefined,
          places: Number(x.n) || undefined,
        })),
    ),
    shop: some(
      open(l, 'shop').map((x) => ({
        name: x.t,
        price: x.p,
        about: x.d,
        group: x.g,
        sold_out: !!x.s || undefined,
        paid_link: !!x.f || undefined,
        url: x.u || undefined,
        photo: x.w && !l.adult ? o.base + x.w : undefined,
      })),
    ),
    /* only which ways there are: account numbers are read by a person on the page */
    pay_directly: open(l, 'cash').length
      ? { ways: open(l, 'cash').map((x) => Reads.PAYS[x.k as Reads.PayKind].name), address: o.url + '#pay' }
      : undefined,
    private_parts: some(shut),
  };
};

/** The page as data. Only what is open to everybody: a locked part gives its name and nothing else. */
export const json = (l: Public, o: About) => ({
  name: l.name,
  username: o.un,
  job: l.job,
  about: l.about,
  summary: l.line || undefined,
  town: l.town || undefined,
  status:
    l.stat === 'auto'
      ? o.open
        ? o.open.now
          ? 'Open now'
          : 'Closed now'
        : undefined
      : STATS[l.stat as Status],
  services: l.services,
  details:
    l.info && Object.keys(l.info).length
      ? Object.fromEntries(
          Object.entries(l.info)
            .filter(([k]) => l.services.includes(k))
            .map(([k, v]) => [k, { about: v.d || undefined, price: v.p || undefined }]),
        )
      : undefined,
  credentials: l.badge?.length ? l.badge : undefined,
  owner_says_made_without_ai: l.hand || undefined,
  projects: l.story?.length
    ? l.story.map((x) => ({
        name: x.t,
        needed: x.a || undefined,
        done: x.b || undefined,
        result: x.c || undefined,
        photo: x.w ? o.base + x.w : undefined,
        link: x.u || undefined,
      }))
    : undefined,
  timeline: l.path?.length ? l.path.map((x) => ({ when: x.y, what: x.t })) : undefined,
  ...added(l, o),
  owner_notes: notesFor(l),
  live_now: o.air ? { on: o.air.t, url: o.air.u } : undefined,
  website_verified: o.sure === true || undefined,
  business_email_verified: o.sure === 'mail' || undefined,
  links: accounts(l),
  verified_accounts: o.tied?.length
    ? o.tied.map((x) => ({
        on: x.net,
        name: x.who,
        url: x.u,
        followers: x.show ? x.n : undefined,
        checked: new Date(x.day).toISOString().slice(0, 10),
      }))
    : undefined,
  contact: Object.fromEntries([
    ...l.facts.filter((f) => f[0] !== 'Hours').map(([k, v]) => [k.toLowerCase(), v] as const),
    ...(l.wa ? [['whatsapp', l.links.whatsapp] as const] : []),
  ]),
  hours: l.facts.find((f) => f[0] === 'Hours')?.[1],
  adults_only: l.adult || undefined,
  photo: l.photo && !l.adult ? o.base + l.photo : undefined,
  work: l.work?.length && !l.adult ? l.work.map((w) => o.base + w) : undefined,
  work_shows:
    l.work?.some((w) => l.pics?.[w]?.d) && !l.adult ? l.work.map((w) => l.pics?.[w]?.d || '') : undefined,
  message: l.msg ? o.url + '#message' : undefined,
  usually_answers_within: l.msg ? o.quick || undefined : undefined,
  booking: o.book ? o.base + o.book : undefined,
  url: o.url,
  updated: new Date(o.at!).toISOString(),
});

/** The small picture of a page in browser tabs and bookmarks: the first letter in the page's own colour. */
export const badge = (l: Public, size = 64): string => {
  const t = hue(l.job, l.tone);
  const a = (l.name.match(/[\p{L}\p{N}]/u) || ['•'])[0]!.toUpperCase();
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${size}" height="${size}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${t.g1}"/><stop offset="1" stop-color="${t.c}"/></linearGradient></defs><rect width="64" height="64" rx="18" fill="${t.c}"/><rect width="64" height="64" rx="18" fill="url(#g)" opacity=".55"/><text x="32" y="44" text-anchor="middle" font-family="Host Grotesk,Segoe UI,Helvetica,Arial,sans-serif" font-size="35" font-weight="700" fill="#fff">${E(a)}</text></svg>`;
};

/** The two colours for the picture that other apps show with a link. */
export const colour = (l: Public): string => {
  const dark = ['trade', 'cinema'].includes(l.look) || (l.look.includes('-') && !!DARK[l.look]);
  return dark ? back(l.look, l.job, l)[1] : hue(l.job, l.tone).c;
};
export const glow = (l: Public): [string, string] => {
  const t = hue(l.job, l.tone);
  return [t.g1, t.g2];
};
export const offers = (name: string): string[] => job(name)?.offers || [];
/** Every address on a page that leads somewhere else, with the words people see for it. */
export const out = (
  l: Pick<Public, 'links' | 'more' | 'extra' | 'bye'> & Partial<Pick<Public, 'story'>>,
): [words: string, url: string][] =>
  [
    ...(l.story || []).filter((x) => x.u).map((x): [string, string] => [x.t, x.u!]),
    ...(l.links?.web ? [['Website', safe('web', l.links.web)] as [string, string]] : []),
    ...(l.more || []).map((m): [string, string] => [m.t, m.u]),
    ...(l.bye?.u ? [[l.bye.t!, l.bye.u] as [string, string]] : []),
    ...(l.extra || []).flatMap((b) =>
      b.l
        .filter((x) => x.u)
        .map((x): [string, string] => [
          x.t || x.s || (b.k === 'feed' ? 'Latest posts' : b.k === 'tip' ? 'Say thanks' : 'Video'),
          x.u!,
        ]),
    ),
    ...(l.extra || []).flatMap((b) =>
      b.l.filter((x) => b.k === 'give' && x.y).map((x): [string, string] => [x.t!, x.y!]),
    ),
  ].filter((x) => x[1]);
