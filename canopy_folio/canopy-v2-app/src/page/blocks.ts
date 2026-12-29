/* The parts somebody can add to their page: prices, questions, video, request forms, latest posts, a guest book and more.
   They take their colours from the page around them, so one drawing fits every style. */
import { claps } from './clap.ts';
import { code, CODE_CSS } from './code.ts';
import * as Rules from '../rules.ts';
import type { Bit, Block, BlockKind, Post } from '../types.ts';
import { HR, ICONS, L } from './html.ts';
import { mix } from './mix.ts';
import { more, MORE_CSS } from './more.ts';
import { wayTo } from './person.ts';
import { newer, shutOn } from '../reads.ts';
import type { Escape, Me } from './types.ts';

/** The name of each part in an address: canopy.example/nora#prices. */
export const PART: Readonly<Record<BlockKind, string>> = {
  price: 'prices',
  pack: 'packages',
  ask: 'questions',
  video: 'video',
  file: 'files',
  say: 'reviews',
  seen: 'seen-in',
  count: 'countdown',
  place: 'places',
  form: 'request',
  feed: 'latest',
  wall: 'guest-book',
  num: 'numbers',
  high: 'highlights',
  note: 'notes',
  tip: 'thanks',
  news: 'news',
  give: 'donate',
  rate: 'ratings',
  kit: 'media-kit',
  home: 'homes',
  cred: 'licences',
  week: 'course',
  calc: 'estimate',
  area: 'area',
  swap: 'before-after',
  demo: 'try',
  club: 'community',
  pals: 'people',
  gig: 'dates',
  shop: 'shop',
  cash: 'pay',
  edge: 'strengths',
  solid: '3d',
};
export const TITLE: Readonly<Record<BlockKind, string>> = {
  price: 'Prices',
  pack: 'Packages',
  ask: 'Questions',
  video: 'Watch',
  file: 'Files',
  say: 'What people say',
  seen: 'As seen in',
  count: 'Coming up',
  place: 'Where to find me',
  form: 'Tell me what you need',
  feed: 'Latest',
  wall: 'Guest book',
  num: 'In numbers',
  high: 'Highlights',
  note: 'Good to know',
  tip: 'Say thanks',
  news: 'Stay in touch',
  give: 'Support this',
  rate: 'Rated elsewhere',
  kit: 'Working with brands',
  home: 'Homes',
  cred: 'Licences',
  week: 'The course',
  calc: 'What would it cost?',
  area: 'Do I come to you?',
  swap: 'Before and after',
  demo: 'Try it',
  club: 'Join in',
  pals: 'People I recommend',
  gig: 'Dates',
  shop: 'Shop',
  cash: 'Pay directly',
  edge: 'What to expect',
  solid: 'See it in 3D',
};

const TICK = L('M5 12.500l4.500 4.500L19 7.500', 2.6);
const PLUS = L('M12 5v14M5 12h14');
const MINUS = L('M5 12h14');
const LOCK = L(
  'M7.500 10.500V8a4.500 4.500 0 0 1 9 0v2.500M8 10.500h8a2.500 2.500 0 0 1 2.500 2.500v4.500A2.500 2.500 0 0 1 16 20H8a2.500 2.500 0 0 1-2.500-2.500V13A2.500 2.500 0 0 1 8 10.500z',
);
const SHEET = L('M7 3.500h7l4 4v13H7zM14 3.500v4h4M9.500 12h5M9.500 15.500h5', 1.9);
const PLAY =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.200v13.600a.8.8 0 0 0 1.200.7l11-6.800a.8.8 0 0 0 0-1.400l-11-6.800a.8.8 0 0 0-1.200.7z"/></svg>';
const STAR =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.800l2.800 5.800 6.300.9-4.600 4.400 1.100 6.300-5.600-3-5.600 3 1.100-6.300L2.900 9.500l6.300-.9z"/></svg>';

const PEN = L('M4.500 19.500l1-4.500L16 4.500l3.500 3.500L9 18.500zM13.500 7l3.500 3.500', 2);
const BELL = L('M6.500 16.500V11a5.500 5.500 0 0 1 11 0v5.500l1.500 1.500h-14zM10.500 20.500h3', 2);
const MAP = L('M4 6.500l5-2 6 2 5-2v13l-5 2-6-2-5 2zM9 4.500v13M15 6.500v13', 1.9);
const COPY = L('M9 9h10.500v10.500H9zM15 5H5v10', 2);

/** The shape of a sound, as bars. It is worked out once, when the owner adds the file. */
const wave = (w: string): string =>
  `<svg class="wvs" viewBox="0 0 ${w.length * 4} 32" preserveAspectRatio="none" aria-hidden="true"><path stroke="currentColor" stroke-width="2.4" stroke-linecap="round" d="${[
    ...w,
  ]
    .map((c, i) => {
      const h = 1.5 + (parseInt(c, 36) || 0) * 0.38;
      return `M${i * 4 + 2} ${(16 - h).toFixed(1)}V${(16 + h).toFixed(1)}`;
    })
    .join('')}"/></svg>`;
/** "3 days ago" would be wrong tomorrow on a kept page, so posts show their day. */
/** A short name for a post, so a link can open the page right there. */
export const postId = (u: string): string => {
  let h = 5381;
  for (let i = 0; i < u.length; i++) h = (h * 33 + u.charCodeAt(i)) >>> 0;
  return h.toString(36);
};
const dayOf = (t: number): string =>
  t
    ? new Date(t).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        ...(Date.now() - t > 300 * 864e5 ? { year: 'numeric' as const } : {}),
        timeZone: 'UTC',
      })
    : '';
const hostOf = (u: string): string => {
  try {
    const h = new URL(u).hostname.replace(/^(www|m|music|podcasts)\./, '');
    return (
      {
        'youtube.com': 'YouTube',
        'bsky.app': 'Bluesky',
        'medium.com': 'Medium',
        'soundcloud.com': 'SoundCloud',
        'patreon.com': 'Patreon',
        'ko-fi.com': 'Ko-fi',
        'buymeacoffee.com': 'Buy Me a Coffee',
        'gumroad.com': 'Gumroad',
      }[h] || h
    );
  } catch {
    return '';
  }
};

const size = (n: string): string => {
  const b = Number(n) || 0;
  return b > 1e6 ? (b / 1e6).toFixed(1) + ' MB' : b ? Math.max(1, Math.round(b / 1e3)) + ' KB' : '';
};
/** Days, hours and minutes until then. */
export const left = (at: string, now = Date.now()): [n: number, word: string][] => {
  const m = Math.max(0, Math.floor((Date.parse(at) - now) / 6e4));
  const one = (n: number, w: string): [number, string] => [n, n === 1 ? w : w + 's'];
  return [one(Math.floor(m / 1440), 'day'), one(Math.floor(m / 60) % 24, 'hour'), one(m % 60, 'minute')];
};
export const ticking = (at: string): string =>
  left(at)
    .map(([n, w]) => `<span><b>${n}</b>${w}</span>`)
    .join('');

/** 12500 as "12.5K", for numbers that people compare. */
const brief = (v: string): string =>
  Rules.crowd(v).toLocaleString('en', { notation: 'compact', maximumFractionDigits: 1 });
/** An amount in the money of the owner. */
const sum = (n: number, money = ''): string => {
  try {
    return n.toLocaleString('en', {
      style: 'currency',
      currency: /^[A-Z]{3}$/.test(money) ? money : 'USD',
      minimumFractionDigits: n % 1 ? 2 : 0,
    });
  } catch {
    return String(n);
  }
};
/** What a business calls it. */
const OURS: Partial<Record<BlockKind, string>> = {
  place: 'Where to find us',
  area: 'Do we come to you?',
  pals: 'People we recommend',
};
const OUT = ' data-post target="_blank" rel="noopener"';

/** What a part is called on this page. */
export const nameOf = (me: Me, b: Block): string => {
  return me.kind === 'business' && OURS[b.k]
    ? OURS[b.k]!
    : ['form', 'note', 'tip', 'news', 'give'].includes(b.k) && b.l.length === 1 && b.l[0]!.t
      ? b.l[0]!.t
      : b.k === 'feed' && b.l.length === 1 && b.l[0]!.t && me.posts?.[b.l[0]!.u!]?.[0]?.s
        ? b.l[0]!.t
        : b.k === 'wall'
          ? b.l[0]?.t || TITLE.wall
          : b.k === 'count'
            ? b.l[0]?.t || TITLE.count
            : TITLE[b.k];
};

/** One part, with its title. A locked one shows only a box for the code. */
export const block = (E: Escape, me: Me, b: Block, real?: boolean): string => {
  const h = real ? 'h2' : 'h3';
  const li = b.l;
  const title = nameOf(me, b);
  const wrap = (inner: string, cls = ''): string =>
    `<section class="xs bx-${b.k}${cls}" ${real ? `id="${PART[b.k]}" ` : ''}data-k="${b.k}"><${h}>${E(title)}</${h}>${inner}</section>`;
  /** A link on a published page, a plain box while somebody edits. */
  const a = (url: string, html: string, cls: string, attributes = ''): string =>
    real && url
      ? `<a class="${cls}"${HR(url)}${attributes}>${html}</a>`
      : `<div class="${cls}">${html}</div>`;
  const ask = (about: string, words: string): string => {
    const u = wayTo(me, about);
    return u ? a(u, words, 'bxb', u === '#message' ? ` data-about="${E(about)}"` : '') : '';
  };
  /** A button that asks for a name and an email or phone, then puts somebody on a list. */
  const list = (about: string, words: string, icon = BELL): string =>
    a('#list', icon + words, 'bxb', ` data-list="${E(about)}"`);
  const each = (f: (x: Bit, i: number) => string): string => li.map(f).join('');
  /** The newest letter, folded up. The rest of it is where it was published. */
  const last = (p?: Me['issue']): string =>
    p?.b
      ? `<details class="qa isu"><summary><span><small>The latest one</small>${E(p.t)}</span>${PLUS}</summary>${dayOf(p.at) ? `<small>${dayOf(p.at)}</small>` : ''}<p>${E(p.b)}</p>${a(p.u, 'Read all of it', 'bxb', OUT)}</details>`
      : '';

  switch (b.k) {
    case 'price': {
      const groups = [...new Set(li.map((x) => (x.g || '').trim()).filter(Boolean))].slice(0, 6);
      const rest = groups.length > 1;
      const at = (x: Bit): number => groups.indexOf((x.g || '').trim()) + 1;
      const tabs = rest
        ? `<div class="pgr" role="group" aria-label="Kinds">${['All', ...groups]
            .map(
              (g, i) =>
                `<label><input type="radio" name="xg" class="g${i}"${i ? '' : ' checked'}><span>${E(g)}</span></label>`,
            )
            .join('')}</div>`
        : '';
      /* on WhatsApp when the owner shows it, or else as a message */
      const wa = me.wa ? 'https://wa.me/' + (me.links?.whatsapp || '').replace(/\D/g, '') : '';
      const buy = !!me.order && (!!wa || !!me.msg);
      return wrap(
        `${tabs}<ul class="pls${buy ? ' ord' : ''}"${buy ? ` data-order="${E(wa)}"` : ''}>${each(
          (x) =>
            `<li${rest ? ` data-g="${at(x)}"` : ''}${buy ? ` data-od="${E(x.t!)}" data-pr="${E(x.p || '')}"` : ''}>${buy ? '<div>' : ''}<p><b>${E(x.t!)}${x.n ? ` <span class="ptg">${E(x.n)}</span>` : ''}</b><i></i>${x.p ? `<em>${E(x.p)}</em>` : ''}</p>${x.d ? `<small>${E(x.d)}</small>` : ''}${buy ? `</div><span class="odq"><button type="button" data-on="-1" aria-label="One less: ${E(x.t!)}" hidden>${MINUS}</button><output hidden></output><button type="button" data-on="1" aria-label="Add ${E(x.t!)}">${PLUS}</button></span>` : ''}</li>`,
        )}</ul>`,
      );
    }
    case 'pack':
      return wrap(
        each((x) => {
          const lines = (x.d || '')
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean);
          return `<article class="pkg${x.b ? ' best' : ''}">${x.s ? '<small class="mc">Full for now</small>' : x.b ? '<small class="mc">Most chosen</small>' : ''}<p><b>${E(x.t!)}</b>${x.p ? `<em>${E(x.p)}</em>` : ''}</p>${lines.length ? `<ul>${lines.map((s) => `<li>${TICK}<span>${E(s)}</span></li>`).join('')}</ul>` : ''}${x.s ? list(x.t!, 'Join the waiting list') : x.u && !Rules.risky(x.u) ? a(/^https?:/i.test(x.u) ? x.u : 'https://' + x.u, 'Join on ' + E(hostOf(/^https?:/i.test(x.u) ? x.u : 'https://' + x.u)), 'bxb', ' data-tap="A package"') : ask(x.t!, 'Ask for this')}</article>`;
        }),
      );
    case 'ask':
      return wrap(
        each(
          (x) =>
            `<details class="qa"><summary><span>${E(x.t!)}</span>${PLUS}</summary><p>${E(x.d!)}</p></details>`,
        ),
      );
    case 'video':
      return wrap(
        each((x) => {
          const v = Rules.videoOf(x.u!)!;
          const inner = `<span class="ply">${PLAY}</span><span class="vt"><b>${E(x.t || 'Play the video')}</b><small>From ${E(v.from)}</small></span>`;
          return a(
            /^https?:/i.test(x.u!) ? x.u! : 'https://' + x.u,
            inner,
            v.sound ? 'vd low' : 'vd',
            ` data-video="${E(v.src)}"${v.tall ? ' data-shape="tall"' : v.sound ? ' data-shape="low"' : ''} aria-label="Play: ${E(x.t || 'video')}"`,
          );
        }),
      );
    case 'file':
      return wrap(
        each((x) => {
          const kind = x.f!.endsWith('.pdf') ? 'PDF' : 'Sound';
          if (kind === 'Sound' && !x.b)
            return `<div class="fl snd"><b>${E(x.t!)}</b>${
              x.w && !real
                ? `<div class="wv"><span class="wvp">${PLAY}</span>${wave(x.w)}</div>`
                : real
                  ? `<audio controls preload="none" src="${E(x.f!)}"></audio>${x.w ? `<div class="wv" hidden><button type="button" class="wvp" aria-label="Play ${E(x.t!)}">${PLAY}</button>${wave(x.w)}<span class="wvt"></span></div>` : ''}`
                  : '<span class="bar1"></span>'
            }</div>`;
          const words = x.b ? 'Name and email first' : [kind, size(x.n || '')].filter(Boolean).join(', ');
          return a(
            x.b ? '#file' : x.f!,
            `<i>${SHEET}</i><span><b>${E(x.t!)}</b><small>${x.b ? LOCK : ''}${words}</small></span>${ICONS.GO}`,
            'fl',
            x.b ? ` data-file="${E(x.f!)}" data-name="${E(x.t!)}"` : ' target="_blank" rel="noopener"',
          );
        }),
      );
    case 'say':
      return wrap(
        (me.said || [])
          .map(
            (x) =>
              `<figure class="sy"><div class="srs" role="img" aria-label="${x.r} out of 5">${STAR.repeat(x.r)}</div><blockquote>“${E(x.t)}”</blockquote><figcaption><b>${E(x.n)}</b><small class="ckd">${TICK}${x.b ? 'After a booking, checked' : 'A customer, checked'}</small></figcaption></figure>`,
          )
          .join('') +
          each((x) => {
            const r = Math.max(0, Math.min(5, Number(x.r) || 0));
            return `<figure class="sy">${r ? `<div class="srs" role="img" aria-label="${r} out of 5">${STAR.repeat(r)}</div>` : ''}<blockquote>“${E(x.d!)}”</blockquote><figcaption><b>${E(x.t!)}</b>${x.s ? `<small>From ${E(x.s)}</small>` : ''}</figcaption></figure>`;
          }),
      );
    case 'seen':
      return wrap(
        `<div class="sn">${each((x) => a(x.u && !Rules.risky(x.u) ? (/^https?:/i.test(x.u) ? x.u : 'https://' + x.u) : '', E(x.t!), 'sn1'))}</div>${me.extra?.some((y) => y.k === 'kit' && !y.lock && y.l.length) ? '' : pressed(me)}`,
      );
    case 'count': {
      const x = li[0]!;
      if (Date.parse(x.at!) <= Date.now()) return x.d ? wrap(`<p class="cdn">${E(x.d)}</p>`) : '';
      return wrap(
        `<div class="cd0" data-until="${E(x.at!)}" data-then="${E(x.d || '')}" role="timer">${ticking(x.at!)}</div>${x.b ? list(x.t!, 'Tell me when it is here') : ask(x.t!, 'Tell me more')}`,
      );
    }
    case 'place':
      return wrap(
        each((x) => {
          const to =
            'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(x.d!.toWellFormed());
          return `<article class="plc">${x.t ? `<b>${E(x.t)}</b>` : ''}<p>${ICONS.PIN}<span>${E(x.d!)}</span></p>${x.h ? `<p>${ICONS.CLK}<span>${E(x.h)}</span></p>` : ''}${x.n ? `<p class="nt">${E(x.n)}</p>` : ''}<div class="two">${a(to, 'Directions', 'bxb', ' data-tap="Directions"')}${a('https://www.google.com/maps?q=' + encodeURIComponent(x.d!.toWellFormed()), MAP + 'Show map', 'bxb', ` data-map="${E(x.d!)}"`)}</div></article>`;
        }),
      );
    case 'form':
      return wrap(
        each((x) => {
          const q = Rules.asks(x.q!);
          const n = q.length === 1 ? 'One question' : q.length + ' short questions';
          return `<article class="rqf">${li.length > 1 ? `<b>${E(x.t!)}</b>` : ''}${x.i ? `<p>${E(x.i)}</p>` : ''}<small>${n}${q.length > 1 ? ', one at a time' : ''}${x.b ? '. You can add photos' : ''}</small>${a('#request', 'Start', 'bxb go', ` data-form="${E(x.t!)}" data-q="${E(x.q!)}"${x.b ? ' data-files' : ''}`)}</article>`;
        }),
      );
    case 'feed': {
      const many = li.length > 1;
      const names: string[] = [];
      const tags = new Map<string, number>();
      let rest = '';
      const row = (y: Post, of: string, n: number, best = false) => {
        for (const g of y.g || []) tags.set(g, (tags.get(g) || 0) + 1);
        const facts =
          y.s === undefined ? [E(of), dayOf(y.at)].filter(Boolean).join(', ') : E(y.s || hostOf(y.u));
        const seen = y.v && y.v > 99 ? `<small>${y.v.toLocaleString('en-GB')} views</small>` : '';
        const name = postId(y.u);
        return `<div class="npw" id="post-${name}" data-post data-n="${n}"${y.g?.length ? ` data-g="${E(y.g.join(' '))}"` : ''}>${a(
          y.u,
          `${y.p ? `<img src="${E(y.p)}" alt="" loading="lazy" width="120" height="76">` : ''}<span>${best ? '<em class="bst">Most watched</em>' : ''}<b>${E(y.t)}</b><small>${facts}</small>${seen}</span>`,
          'npo',
          ' target="_blank" rel="noopener"',
        )}<button class="npl" data-pl="${name}" aria-label="Copy a link to this post"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4.2 4.2 0 0 0 6 .4l3-3a4.2 4.2 0 0 0-6-6l-1.3 1.3M14 10a4.2 4.2 0 0 0-6-.4l-3 3a4.2 4.2 0 0 0 6 6l1.3-1.3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button></div>`;
      };
      const rows = each((x, n) => {
        const all = me.posts?.[x.u!] || [];
        const shut = shutOn(x.u);
        if (shut && !all.length)
          return a(
            /^https?:/i.test(x.u!) ? x.u! : 'https://' + x.u,
            `<i class="noi">${ICONS.UP}</i><span><b>${E(x.t || 'See it on ' + shut)}</b><small>${shut} shows its posts only on ${shut}</small></span>${ICONS.GO}`,
            'npo',
            ' data-post target="_blank" rel="noopener"',
          );
        if (!all.length) {
          return real
            ? ''
            : `<div class="npo"><i class="noi">${MAP}</i><span><b>Your newest posts</b><small>From ${E(x.t || hostOf(x.u!))}</small></span></div>`;
        }
        const of = x.t || hostOf(x.u!);
        /* a board is a wall of pictures. Words under each would only repeat what the picture shows. */
        const pins = all.filter((y) => y.p && /^https:\/\/www\.pinterest\.com\/pin\//.test(y.u));
        if (pins.length > 2 && pins.length >= all.length - 1)
          return `<div class="pbd" data-post data-n="${n}">${pins
            .slice(0, 9)
            .map((y) =>
              a(
                y.u,
                `<img src="${E(y.p!)}" alt="${E(y.t.slice(0, 90))}" loading="lazy">`,
                'pb1',
                ' data-post target="_blank" rel="noopener"',
              ),
            )
            .join(
              '',
            )}</div>${a(x.u!.replace(/^(?!https?:)/i, 'https://'), (x.t ? E(x.t) : 'The whole board') + ICONS.GO, 'pba', ' data-post target="_blank" rel="noopener"')}`;
        names[n] = of;
        /* the one people watched most in the last two months, when its owner wants that and the network counts */
        const top =
          x.b === '1'
            ? all.filter((y) => y.v && Date.now() - y.at < 60 * 864e5).sort((y, z) => z.v! - y.v!)[0]
            : undefined;
        const l = top ? [top, ...all.filter((y) => y !== top)] : all;
        const show = many ? 3 : 4;
        rest += l
          .slice(show)
          .map((y) => row(y, of, n))
          .join('');
        return l
          .slice(0, show)
          .map((y) => row(y, of, n, y === top))
          .join('');
      });
      if (!rows) return '';
      const from =
        names.filter(Boolean).length > 1
          ? names.map((t, n) => (t ? `<button aria-pressed="false" data-pf="n:${n}">${E(t)}</button>` : ''))
          : [];
      const by = [...tags]
        .filter((x) => x[1] > 1)
        .sort((x, y) => y[1] - x[1])
        .slice(0, 6)
        .map(([g]) => `<button aria-pressed="false" data-pf="g:${E(g)}">#${E(g)}</button>`);
      return wrap(
        `${from.length || by.length ? `<div class="pfs" role="group" aria-label="Show only">${[...from, ...by].join('')}</div>` : ''}${rows}${rest ? `<details class="pmo"><summary>More posts</summary>${rest}</details>` : ''}`,
      );
    }
    case 'wall': {
      const all = me.notes || [];
      const note = (x: { n: string; t: string; a?: string }, i: number): string =>
        `<figure class="gn g${i % 4}"><blockquote>${E(x.t)}</blockquote><figcaption>${E(x.n)}</figcaption>${x.a ? `<p><b>${E(me.name || 'The owner')}</b>${E(x.a)}</p>` : ''}</figure>`;
      const demo = [{ n: 'A visitor', t: 'Kind words from visitors show here, after you let them in.' }];
      const l = all.length || real ? all : demo;
      return wrap(
        `${l.length ? `<div class="gns">${l.slice(0, 6).map(note).join('')}</div>` : '<p class="cdn">Be the first to write something.</p>'}${l.length > 6 ? `<details class="qa"><summary><span>Older notes</span>${PLUS}</summary><div class="gns">${l.slice(6).map(note).join('')}</div></details>` : ''}${a('#sign', PEN + 'Leave a note', 'bxb', ' data-sign')}`,
      );
    }
    case 'num':
      return wrap(
        `<dl class="nms n${li.length}">${newer(li, me.counts)
          .map((x) => `<div><dt>${E(x.t!)}</dt><dd>${E(x.v!)}</dd></div>`)
          .join('')}</dl>`,
      );
    case 'high':
      return wrap(
        `<div class="hls">${each((x) =>
          a(
            x.w!,
            `<span><img src="${E(x.w!)}" alt="" loading="lazy"></span><b>${E(x.t!)}</b>`,
            'hl',
            ` data-high${x.d ? ` data-d="${E(x.d)}"` : ''}`,
          ),
        )}</div>`,
      );
    case 'note':
      return wrap(
        each(
          (x) =>
            `<article class="nte">${li.length > 1 && x.t ? `<b>${E(x.t)}</b>` : ''}${x.c ? `<pre tabindex="0"><code>${code(E, x.d!)}</code></pre>${real ? `<button type="button" class="bxb" data-copy>${COPY}Copy</button>` : `<div class="bxb">${COPY}Copy</div>`}` : `<p>${E(x.d!)}</p>`}${claps(E, me, 'note:' + (x.t || ''), real)}</article>`,
        ),
      );
    case 'news':
      return wrap(
        each(
          (x) =>
            `<form class="nwf" data-nwf novalidate>${x.d ? `<p>${E(x.d)}</p>` : ''}<div><label class="vh1" for="nwr">Your email</label><input id="nwr" name="reply" type="email" autocomplete="email" autocapitalize="off" spellcheck="false" maxlength="120" placeholder="Your email"><button${real ? '' : ' type="button"'}>Sign up</button></div><label class="nwt" aria-hidden="true">Leave this empty<input name="site" tabindex="-1" autocomplete="off"></label><small role="status">You confirm by email first. Stop at any time.</small></form>${last(me.issue)}`,
        ),
      );
    case 'tip':
      return wrap(
        each((x) => {
          const to = Rules.tipTo(x.u!);
          if (!to) return '';
          const sums = Rules.amounts(x.a);
          return `<article class="tpj" data-thx="${E(me.name || '')}">${li.length > 1 && x.t ? `<b>${E(x.t)}</b>` : ''}${
            sums.length && Rules.tipTo(x.u!, 1)!.exact
              ? `<div class="tps">${sums.map((n) => a(Rules.tipTo(x.u!, n, x.m || 'USD')!.u, sum(n, x.m), 'tp1', OUT)).join('')}</div>`
              : a(to.u, 'Open ' + E(to.from), 'bxb', OUT)
          }<small>Goes straight to ${E(me.name || 'the owner')} on ${E(to.from)}.</small></article>`;
        }),
      );
    case 'give':
      return wrap(
        each((x) => {
          const to = Rules.tipTo(x.u!);
          if (!to) return '';
          const goal = Rules.amount(x.g);
          const got = Rules.amount(x.r);
          const sums = Rules.amounts(x.a);
          const part = Math.min(100, Math.round((got / goal) * 100));
          const month = x.y && Rules.tipTo(x.y);
          const does = (x.i || '')
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 4);
          return `<article class="gvj" data-thx="${E(me.name || '')}">${li.length > 1 ? `<b class="gvt">${E(x.t!)}</b>` : ''}${x.d ? `<p>${E(x.d)}</p>` : ''}${
            goal
              ? `<div class="gvp"><p><b>${sum(got, x.m)}</b> of ${sum(goal, x.m)}</p><i role="img" aria-label="${part}% of the goal"><s style="width:${part}%"></s></i></div>`
              : ''
          }${
            sums.length && Rules.tipTo(x.u!, 1)!.exact
              ? `<div class="tps">${sums.map((n) => a(Rules.tipTo(x.u!, n, x.m || 'USD')!.u, sum(n, x.m), 'tp1', OUT)).join('')}</div>`
              : a(to.u, 'Give on ' + E(to.from), 'bxb gvb', OUT)
          }${month ? a(month.u, 'Give every month', 'bxb', OUT) : ''}${does.length ? `<ul>${does.map((s) => `<li>${TICK}<span>${E(s)}</span></li>`).join('')}</ul>` : ''}<small>Goes straight to ${E(me.name || 'the owner')} on ${E(to.from)}. Canopy takes nothing.</small></article>`;
        }),
      );
    case 'rate':
      return wrap(
        `<div class="rts">${each((x) => {
          const v = Rules.stars(x.v);
          const n = Rules.crowd(x.n);
          return a(
            x.u && !Rules.risky(x.u) ? (/^https?:/i.test(x.u) ? x.u : 'https://' + x.u) : '',
            `<b>${v.toFixed(1)}</b><span><i class="srs sr2" role="img" aria-label="${v} out of 5"><u>${STAR.repeat(5)}</u><s style="width:${v * 20}%">${STAR.repeat(5)}</s></i><small>${n ? `${n.toLocaleString('en')} ${n === 1 ? 'review' : 'reviews'} on ` : 'On '}${E(x.s!)}</small></span>${ICONS.GO}`,
            'rt1',
            ' data-tap="Reviews elsewhere" target="_blank" rel="noopener"',
          );
        })}</div><p class="xsm">Written down by ${E(me.name || 'the owner')}. Open one to see it there.</p>`,
      );
    case 'kit': {
      const last = li
        .map((x) => x.m || '')
        .sort()
        .at(-1);
      const when = last
        ? new Date(last + '-15').toLocaleDateString('en-GB', {
            month: 'long',
            year: 'numeric',
            timeZone: 'UTC',
          })
        : '';
      return wrap(
        `<div class="kts">${each((x) => {
          /* an account they connected gives its own numbers, so nobody has to type them again */
          const own = me.tied?.find((y) => y.n && y.net.toLowerCase() === x.s!.trim().toLowerCase());
          const d = [
            ['Followers', brief(own ? String(own.n) : x.f!)],
            ['Usual views', own?.views ? brief(String(own.views)) : x.v ? brief(x.v) : ''],
            ['Engagement', own?.rate ? own.rate + '%' : x.e ? x.e.replace(/\s?%?$/, '%') : ''],
          ].filter((y) => y[1]);
          return `<div class="kt1"><b>${E(x.s!)}${own ? `<small>Read from ${E(own.net)}, ${dayOf(own.day)}</small>` : ''}</b><dl>${d.map(([t, v]) => `<div><dt>${t}</dt><dd>${E(v!)}</dd></div>`).join('')}</dl>${x.w ? `<p>${E(x.w)}</p>` : ''}</div>`;
        })}</div>${ask('Working together', 'Ask about working together')}${pressed(me)}${li.every((x) => me.tied?.some((y) => y.n && y.net.toLowerCase() === x.s!.trim().toLowerCase())) ? '' : `<p class="xsm">${me.tied?.some((y) => y.n) ? 'The other numbers' : 'Numbers'}${when ? ' from ' + when : ''}, written down by ${E(me.name || 'the owner')}.</p>`}`,
      );
    }
    default:
      return more(E, me, b, { real, wrap, a, ask, list });
  }
};

/** Photos and facts for somebody who writes about them. */
const pressed = (me: Me): string =>
  me.un && !me.adult
    ? `<p class="xsm"><a class="ylk" href="/${me.un}/press" download>Press kit: photos and facts</a></p>`
    : '';

/** A part with a page of its own is one line here: its name, how much is in it, and an arrow. */
const door = (E: Escape, me: Me, b: Block, real?: boolean): string => {
  const n = b.l.length;
  const few = b.l
    .map((x) => x.t)
    .filter(Boolean)
    .slice(0, 3)
    .join(', ');
  const inner = `<span><b>${E(nameOf(me, b))}</b>${few ? `<small>${E(few)}${n > 3 ? ` and ${n - 3} more` : ''}</small>` : ''}</span>${ICONS.GO}`;
  return `<section class="xs dor" data-k="${b.k}">${real && me.un ? `<a href="/${me.un}/${PART[b.k]}">${inner}</a>` : `<div>${inner}</div>`}</section>`;
};

/** The locked look of a part: its name, and a box for the code. */
const shut = (E: Escape, b: Block, real?: boolean): string => {
  const h = real ? 'h2' : 'h3';
  const id = 'pin-' + b.k;
  return `<section class="xs bx-lock" ${real ? `id="${PART[b.k]}" ` : ''}data-k="${b.k}"><form class="lkd" data-open="${b.k}" novalidate>${LOCK}<div><${h}>${E(TITLE[b.k])}</${h}><label for="${id}">Type the code to open</label></div><p><input id="${id}" name="pin" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="24"><button>Open</button></p><small class="lke" role="alert"></small></form></section>`;
};

export const blocks = (E: Escape, me: Me, real?: boolean): string =>
  /* a checked review shows even when the owner wrote none down */
  [
    ...(me.extra || []),
    ...(me.said?.length && !me.extra?.some((b) => b.k === 'say') ? [{ k: 'say' as const, l: [] }] : []),
  ]

    .map((b) =>
      b.lock
        ? shut(E, b, real)
        : b.own && me.only !== b.k && b.l.length
          ? door(E, me, b, real)
          : b.l.length || (b.k === 'say' && me.said?.length)
            ? block(E, me, b, real)
            : '',
    )
    .join('');

const CARD = `border-radius:22px;background:var(--xb,${mix(8)});box-shadow:inset 0 0 0 1px ${mix(14)}`;
const G = [1, 2, 3, 4, 5, 6]
  .map((i) => `.bx-price:has(.g${i}:checked) [data-g]:not([data-g="${i}"])`)
  .join(',');
export const BLOCKS_CSS = `${MORE_CSS}
.xs{scroll-margin-top:76px}.xs :is(ul,figure,blockquote){margin:0;padding:0;list-style:none}.xs em{font-style:normal}.xs :is(b,p,span,small,blockquote){overflow-wrap:anywhere}
.fnt .bxb{display:flex;align-items:center;justify-content:center;min-height:50px;margin-top:14px;padding:8px 20px;border-radius:25px;font-size:17px;font-weight:600;text-decoration:none;color:inherit;background:${mix(12)};box-shadow:inset 0 0 0 1.5px ${mix(45)}}
.pgr{display:flex;gap:7px;overflow-x:auto;scrollbar-width:none;margin:0 calc(-1*var(--xp,0px)) 8px;padding:3px var(--xp,0px)}.pgr label{position:relative;flex:none;cursor:pointer}.pgr input{position:absolute;inset:0;opacity:0;cursor:pointer}.pgr span{display:flex;align-items:center;min-height:44px;padding:0 17px;border-radius:22px;font-size:16px;font-weight:500;box-shadow:inset 0 0 0 1px ${mix(28)}}.pgr :checked+span{background:${mix(18)};box-shadow:inset 0 0 0 2px currentColor;font-weight:600}.pgr :focus-visible+span{outline:3px solid currentColor;outline-offset:2px}${G}{display:none}
.pls li{padding:13px 0;border-bottom:1px solid ${mix(14)}}.pls li:last-child{border:0}.pls p{display:flex;align-items:baseline;gap:9px;margin:0}.pls b{font-size:18px;font-weight:600;letter-spacing:-.02em;line-height:1.25}.pls i{flex:1;min-width:14px;border-bottom:2px dotted ${mix(38)};translate:0 -4px}.pls em{font-size:18px;font-weight:600;flex:0 0 auto;white-space:nowrap;max-width:58%;overflow:hidden;text-overflow:ellipsis}.ptg{display:inline-block;margin-left:5px;padding:2px 9px;border-radius:11px;font-size:13.500px;font-weight:600;letter-spacing:0;vertical-align:2px;background:${mix(14)}}.ord li{display:flex;align-items:center;gap:14px}.ord li>div{flex:1;min-width:0}.odq{display:flex;align-items:center;flex:none}.fnt .odq button{width:44px;height:44px;display:grid;place-items:center;padding:0;border:0;border-radius:50%;color:inherit;background:${mix(13)};box-shadow:inset 0 0 0 1.5px ${mix(42)};cursor:pointer}.fnt .odq button[hidden],.odq output[hidden]{display:none}.odq svg{width:20px;height:20px}.odq output{min-width:34px;text-align:center;font-size:18px;font-weight:600;font-variant-numeric:tabular-nums}.pls small{display:block;margin-top:3px;font-size:15.500px;line-height:1.4;opacity:.86}
.pkg{position:relative;padding:18px;margin-bottom:12px;${CARD}}.pkg.best{box-shadow:inset 0 0 0 2.5px var(--xa,currentColor);padding-top:16px}.pkg>p{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin:0;font-size:22px;letter-spacing:-.03em;font-weight:600}.pkg>p b{font-weight:600}.pkg>p em{white-space:nowrap}.fnt .mc{display:flex;width:fit-content;align-items:center;min-height:28px;margin-bottom:10px;padding:3px 12px;border-radius:14px;font-size:14px;font-weight:600;background:${mix(16)};box-shadow:inset 0 0 0 1px ${mix(40)}}.pkg li{display:flex;gap:10px;padding:5px 0;font-size:16.500px;line-height:1.35}.pkg ul{margin-top:10px}.pkg li svg{width:19px;height:19px;flex:none;margin-top:2px}
.qa{margin-bottom:9px;${CARD}}.qa summary{display:flex;align-items:center;gap:14px;min-height:58px;padding:11px 18px;font-size:17.500px;font-weight:600;letter-spacing:-.015em;line-height:1.3;list-style:none;cursor:pointer}.qa summary::-webkit-details-marker{display:none}.qa summary span{flex:1}.qa summary svg{width:21px;height:21px;flex:none;transition:rotate .2s}.qa[open] summary svg{rotate:45deg}.qa p{margin:0;padding:0 18px 17px;font-size:16.500px;line-height:1.5;white-space:pre-line}
.fnt .vd{position:relative;display:flex;flex-direction:column;justify-content:flex-end;aspect-ratio:16/9;margin-bottom:12px;padding:16px;overflow:hidden;color:#fff;text-decoration:none;border-radius:22px;background:radial-gradient(circle at 84% 8%,color-mix(in srgb,var(--g2,#ffb26b) 78%,transparent),transparent 56%),radial-gradient(circle at 6% 96%,color-mix(in srgb,var(--g1,#ff5c8a) 72%,transparent),transparent 60%),#25060f}.vd .ply{position:absolute;left:50%;top:37%;translate:-50% -50%;width:66px;height:66px;border-radius:50%;display:grid;place-items:center;background:#ffffff2e;box-shadow:inset 0 0 0 1.5px #ffffff80;backdrop-filter:blur(8px)}.vd .ply svg{width:29px;height:29px}.vt b{display:block;font-size:18px;font-weight:600;letter-spacing:-.02em;line-height:1.25;text-shadow:0 1px 10px #0009}.vt small{font-size:14.500px;text-shadow:0 1px 8px #0009}.vf{display:block;width:100%;aspect-ratio:16/9;border:0;margin-bottom:12px;border-radius:22px;background:#000}
.fnt .fl{display:flex;align-items:center;gap:14px;min-height:70px;margin-bottom:9px;padding:11px 16px 11px 12px;color:inherit;text-decoration:none;${CARD}}.fl>i{width:46px;height:46px;border-radius:15px;display:grid;place-items:center;flex:none;background:${mix(15)}}.fl>span{flex:1;min-width:0}.fl b{display:block;font-size:17.500px;font-weight:600;letter-spacing:-.02em;line-height:1.25}.fl small{display:flex;align-items:center;gap:5px;font-size:15px;opacity:.88}.fl small svg{width:15px;height:15px}.fnt .snd{flex-direction:column;align-items:stretch;gap:10px;padding:15px 16px}.snd audio{width:100%;height:44px}.bar1{height:44px;border-radius:22px;background:${mix(14)}}
.sy{margin-bottom:12px!important;padding:19px 18px!important;${CARD}}.srs{display:flex;gap:4px;margin-bottom:10px;color:var(--xs,#e08a1e)}.srs svg{width:19px;height:19px}.sy blockquote{font-size:19px;font-weight:500;line-height:1.4;letter-spacing:-.02em}.sy figcaption{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-top:13px;font-size:16px}.sy figcaption b{font-weight:600}.sy small{padding:4px 12px;border-radius:13px;font-size:14.500px;background:${mix(11)}}
.sn{display:flex;flex-wrap:wrap;gap:4px 24px}.fnt .sn1{display:flex;align-items:center;min-height:44px;font-size:20px;font-weight:700;letter-spacing:-.03em;color:inherit;text-decoration:none;opacity:.86}.fnt a.sn1{text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:5px}
.cd0{display:grid;grid-template-columns:repeat(3,1fr);gap:9px}.cd0 span{display:flex;flex-direction:column;align-items:center;padding:14px 6px 12px;font-size:15px;${CARD}}.cd0 b{font-size:36px;line-height:1;font-weight:600;letter-spacing:-.05em;font-variant-numeric:tabular-nums}.fnt .cdn{font-size:19px;margin:0}
.plc{padding:17px 18px;margin-bottom:12px;${CARD}}.plc>b{display:block;margin-bottom:7px;font-size:19px;font-weight:600;letter-spacing:-.025em}.plc p{display:flex;gap:10px;margin:5px 0;font-size:16.500px;line-height:1.4}.plc p svg{width:20px;height:20px;flex:none;margin-top:2px}.plc .nt{opacity:.88}
.fnt .bxb svg{width:21px;height:21px;flex:none;margin-right:9px}.fnt button.bxb{width:100%;border:0;font:inherit;font-size:17px;font-weight:600;cursor:pointer}.two:has(>.bxb){display:flex;gap:9px}.fnt .two .bxb{flex:1 1 auto;padding:8px 10px;white-space:nowrap}.two .bxb svg{margin-right:6px}.mpf{display:block;width:100%;height:260px;border:0;border-radius:18px;margin-top:12px}
.fnt .vd.low{aspect-ratio:auto;min-height:104px;padding:16px 16px 16px 92px;justify-content:center}.vd.low .ply{left:46px;top:50%;width:54px;height:54px}.vf[data-shape=tall]{aspect-ratio:9/16;max-height:76vh}.vf[data-shape=low]{aspect-ratio:auto;height:166px}
.wv{display:flex;align-items:center;gap:13px;width:100%}.wv[hidden]{display:none}.fnt .wvp{width:52px;height:52px;flex:none;display:grid;place-items:center;border:0;border-radius:50%;padding:0;color:inherit;background:${mix(18)};box-shadow:inset 0 0 0 1.5px ${mix(40)};cursor:pointer}.wvp svg{width:24px;height:24px}.fnt .wv .wvs{flex:1 1 0;width:100%;min-width:0;height:44px;cursor:pointer}.wvt{min-width:44px;font-size:15px;font-variant-numeric:tabular-nums;text-align:right}
.rqf{padding:18px;margin-bottom:12px;${CARD}}.rqf>b{display:block;margin-bottom:6px;font-size:21px;font-weight:600;letter-spacing:-.03em;line-height:1.2}.rqf p{margin:0 0 9px;font-size:17px;line-height:1.45}.rqf small{display:block;font-size:15.500px;opacity:.88}
.pbd{columns:3;column-gap:8px}.fnt .pb1{display:block;break-inside:avoid;margin:0 0 8px;border-radius:14px;overflow:hidden;background:${mix(8)}}.fnt .pb1 img{display:block;width:100%;height:auto;min-height:48px}.fnt .pba{display:inline-flex;align-items:center;gap:6px;min-height:44px;color:inherit;text-decoration:none;font-size:16px;font-weight:600}.fnt .pba svg{width:18px;height:18px}.fnt .npo{display:flex;align-items:center;gap:14px;min-height:76px;padding:9px 0;color:inherit;text-decoration:none;border-bottom:1px solid ${mix(14)}}.npo:last-of-type{border:0}.npw{display:flex;align-items:center;border-bottom:1px solid ${mix(14)};transition:background .3s}.npw:last-of-type{border:0}.fnt .npw .npo{flex:1;min-width:0;border:0}.fnt .npl{flex:none;display:grid;place-items:center;width:44px;height:44px;margin-right:-8px;padding:0;border:0;border-radius:50%;color:inherit;background:none;opacity:.75;cursor:pointer}.fnt .npl:hover{opacity:1;background:${mix(9)}}.fnt .npl svg{width:22px;height:22px}[data-post][hidden]{display:none!important}.npw.lit1{outline:3px solid currentColor;outline-offset:4px;border-radius:14px}.npo .bst{display:inline-block;margin-bottom:4px;padding:2px 10px;border-radius:12px;font-style:normal;font-size:14px;font-weight:600;background:${mix(12)}}.pfs{display:flex;gap:8px;overflow-x:auto;margin:0 0 6px;padding:3px;scrollbar-width:none}.fnt .pfs button{flex:none;min-height:44px;padding:0 16px;border:0;border-radius:22px;font:inherit;font-size:16px;font-weight:600;color:inherit;background:${mix(9)};cursor:pointer}.fnt .pfs [aria-pressed=true]{background:${mix(24)}}.pmo summary{display:flex;align-items:center;min-height:52px;font-weight:600;cursor:pointer;text-decoration:underline;text-underline-offset:4px;list-style:none}.pmo summary::-webkit-details-marker{display:none}.pmo[open] summary{display:none}.npo img,.npo .noi{width:104px;height:68px;flex:none;border-radius:14px;object-fit:cover;background:${mix(10)}}.npo .noi{display:grid;place-items:center}.npo .noi svg{width:26px;height:26px;opacity:.6}.npo>span{flex:1;min-width:0}.npo b{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;font-size:17px;font-weight:600;line-height:1.28;letter-spacing:-.015em}.npo small{display:block;margin-top:3px;font-size:15px;opacity:.88}
.gns{display:grid;grid-template-columns:1fr;gap:14px}.fnt .gn{position:relative;margin:0;padding:17px 18px 15px!important;color:#180b12;border-radius:5px 5px 22px 5px;background:color-mix(in srgb,var(--g2,#ffb26b) 30%,#fff);box-shadow:0 10px 22px -14px #0009,0 0 0 1px #180b1214}.fnt .gn.g1{background:color-mix(in srgb,var(--g1,#ff5c8a) 20%,#fff);margin-left:16px;rotate:.7deg}.fnt .gn.g0{margin-right:16px;rotate:-.7deg}.fnt .gn.g2{background:color-mix(in srgb,var(--g2,#ffb26b) 15%,#fff);margin-right:10px;rotate:.4deg}.fnt .gn.g3{background:color-mix(in srgb,var(--g1,#ff5c8a) 11%,#fff);margin-left:10px;rotate:-.4deg}.fnt .gn.gn blockquote{all:unset;display:block;font-size:18px;line-height:1.4;font-weight:500;letter-spacing:-.015em;white-space:pre-line}.gn figcaption{margin-top:8px;font-size:15.500px;font-weight:600}.fnt .gn p{margin:11px 0 0;padding:9px 0 0 13px;border-left:3px solid #180b1240;font-size:16px;line-height:1.4}.gn p b{display:block;font-size:14.500px;font-weight:600}
.qa .gns{padding:4px 16px 18px}
.nms{display:grid;grid-template-columns:repeat(2,1fr);gap:9px;margin:0}.nms.n1{grid-template-columns:1fr}.nms.n3{grid-template-columns:repeat(3,1fr)}.nms div{display:flex;flex-direction:column-reverse;justify-content:flex-end;gap:3px;padding:16px 14px 14px;min-width:0;${CARD}}.nms dd{margin:0;font-size:33px;font-weight:600;letter-spacing:-.055em;line-height:1.05;overflow-wrap:anywhere}.nms.n3 dd{font-size:26px}.nms dt{font-size:15.500px;line-height:1.3;opacity:.9}
.hls{display:flex;gap:15px;overflow-x:auto;scrollbar-width:none;margin:0 calc(-1*var(--xp,0px));padding:4px var(--xp,0px)}.fnt .hl{flex:none;width:84px;color:inherit;text-decoration:none;text-align:center}.hl>span{display:block;width:84px;height:84px;padding:3px;border-radius:50%;background:linear-gradient(135deg,var(--g1,#ff5c8a),var(--g2,#ffb26b))}.hl img{display:block;width:100%;height:100%;object-fit:cover;border-radius:50%;box-shadow:0 0 0 2.5px #fff}.hl b{display:block;margin:7px -6px 0;font-size:15px;font-weight:600;line-height:1.2;overflow-wrap:normal;overflow:hidden;text-overflow:ellipsis}
${CODE_CSS}.nte{margin-bottom:12px}.nte>b{display:block;margin-bottom:5px;font-size:19px;font-weight:600;letter-spacing:-.025em}.nte p{margin:0;font-size:17.500px;line-height:1.55;white-space:pre-line}.nte pre{margin:0;padding:17px 18px;max-height:420px;overflow:auto;border-radius:18px;color:#fff1f3;background:#1d1017;font:500 14.500px/1.6 ui-monospace,SFMono-Regular,Consolas,monospace;white-space:pre;tab-size:2}
.tpj{margin-bottom:14px}.tpj>b{display:block;margin-bottom:9px;font-size:19px;font-weight:600;letter-spacing:-.025em}.tps{display:grid;grid-template-columns:repeat(auto-fit,minmax(84px,1fr));gap:9px}.fnt .tp1{display:grid;place-items:center;min-height:62px;padding:6px;font-size:22px;font-weight:600;letter-spacing:-.035em;color:inherit;text-decoration:none;${CARD};box-shadow:inset 0 0 0 1.5px ${mix(40)}}.fnt .tpj .bxb{margin-top:0}.tpj small{display:block;margin-top:9px;font-size:15px;opacity:.88}
.dor{margin-top:11px}.fnt .dor>*{display:flex;align-items:center;gap:14px;min-height:72px;padding:13px 16px 13px 19px;color:inherit;text-decoration:none;${CARD}}.dor span{flex:1;min-width:0}.dor b{display:block;font-size:19px;font-weight:600;letter-spacing:-.025em;line-height:1.25}.fnt .dor small{display:block;margin-top:2px;font-size:15.500px;line-height:1.35;opacity:.88}.fnt .dor svg{width:20px;height:20px}.isu{margin-top:10px}.isu summary small{display:block;font-size:14.500px;font-weight:500;opacity:.85}.isu>small{display:block;margin:0 0 6px}.isu>p{white-space:pre-line}.isu .bxb{margin-top:14px}.nwf{padding:18px;${CARD}}.nwf p{margin:0 0 13px;font-size:17px;line-height:1.45}.nwf div{display:flex;gap:9px}.nwf .vh1,.nwf .nwt{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.fnt .nwf div input{flex:1;width:100%;min-width:0;height:52px;padding:0 18px;border:0;border-radius:26px;font:inherit;font-size:17px;color:inherit;background:${mix(7)};box-shadow:inset 0 0 0 1.5px ${mix(45)}}.nwf input::placeholder{color:inherit;opacity:.8}.fnt .nwf button{flex:none;min-height:52px;padding:0 21px;border:0;border-radius:26px;font:inherit;font-size:17px;font-weight:600;color:inherit;background:${mix(18)};box-shadow:inset 0 0 0 1.5px ${mix(50)};cursor:pointer}.nwf small{display:block;margin-top:11px;font-size:15px;line-height:1.4;opacity:.9}.nwf small.bad{font-weight:600;opacity:1}
.gvj{margin-bottom:12px;padding:18px;${CARD}}.gvt{display:block;margin-bottom:6px;font-size:21px;font-weight:600;letter-spacing:-.03em;line-height:1.2}.gvj>p{margin:0 0 14px;font-size:17px;line-height:1.45}.gvp{margin-bottom:16px}.gvp p{margin:0 0 9px;font-size:17px}.gvp p b{font-size:31px;font-weight:600;letter-spacing:-.05em}.gvp i{display:block;height:12px;border-radius:6px;overflow:hidden;background:${mix(15)}}.gvp s{display:block;height:100%;min-width:12px;border-radius:6px;background:var(--xa,currentColor)}.gvj .tp1{background:${mix(6)}}.fnt .gvj .gvb{margin-top:0}.gvj li{display:flex;gap:10px;padding:5px 0;font-size:16.500px;line-height:1.35}.gvj ul{margin-top:14px}.gvj li svg{width:19px;height:19px;flex:none;margin-top:2px}.gvj>small{display:block;margin-top:12px;font-size:15px;line-height:1.4;opacity:.88}
.rts{display:grid;gap:9px}.fnt .rt1{display:flex;align-items:center;gap:15px;min-height:76px;padding:11px 16px 11px 18px;color:inherit;text-decoration:none;${CARD}}.rt1>b{min-width:58px;font-size:35px;font-weight:600;letter-spacing:-.06em;line-height:1;font-variant-numeric:tabular-nums}.rt1>span{flex:1;min-width:0}.rt1 small{display:block;font-size:15.500px;opacity:.9}.fnt .sr2{position:relative;display:block;width:107px;height:19px;margin:0 0 5px}.sr2 :is(u,s){position:absolute;inset:0;display:flex;gap:3px;overflow:hidden;text-decoration:none}.sr2 u{opacity:.26}.sr2 svg{flex:none}.fnt .xsm{margin:11px 0 0;font-size:15px;line-height:1.4;opacity:.86}
.kts{display:grid;gap:10px}.kt1{padding:17px 18px;${CARD}}.kt1>b{display:block;font-size:19px;font-weight:600;letter-spacing:-.025em}.fnt .kt1>b small{display:block;margin-top:2px;font-size:14.500px;font-weight:400;letter-spacing:0;opacity:.8}.fnt .kt1 dl{display:flex;gap:8px 26px;flex-wrap:wrap;margin:9px 0 0}.kt1 div{display:flex;flex-direction:column-reverse}.fnt .kt1 dd{margin:0;font-size:29px;font-weight:600;letter-spacing:-.055em;line-height:1.1}.fnt .kt1 dt{font-size:15px;color:inherit;opacity:.88}.fnt .kt1 p{margin:11px 0 0;font-size:16.500px;line-height:1.4}
.sy .ckd{display:flex;align-items:center;gap:6px}.ckd svg{width:16px;height:16px}
.lkd{display:grid;grid-template-columns:auto 1fr;gap:4px 14px;align-items:center;padding:18px;${CARD}}.lkd>svg{width:30px;height:30px}.fnt .lkd :is(h2,h3){margin:0;font-size:19px;letter-spacing:-.025em;line-height:1.2;font-weight:600}.lkd label{font-size:15.500px}.lkd p{grid-column:1/-1;display:flex;gap:9px;margin:10px 0 0}.lkd input{flex:1;min-width:0;height:50px;padding:0 17px;border:0;border-radius:25px;font:inherit;font-size:18px;color:inherit;background:${mix(7)};box-shadow:inset 0 0 0 1.5px ${mix(45)}}.lkd button{min-height:50px;padding:0 22px;border:0;border-radius:25px;font:inherit;font-weight:600;color:inherit;background:${mix(16)};box-shadow:inset 0 0 0 1.5px ${mix(45)};cursor:pointer}.lkd .lke{grid-column:1/-1;font-size:15.500px;font-weight:600}.lkd .lke:empty{display:none}
`;
