/* The page as a small printed portfolio: a cover, the work, prices, dates and what people said. Made for A4 and Letter paper,
   so "Save as PDF" in any browser gives a file to send. Nothing is made on the server. */
import { nameOf } from '../src/page/blocks.ts';
import { E } from '../src/page/index.ts';
import { stars } from '../src/rules.ts';
import type { Block, BlockKind } from '../src/types.ts';
import type { Public } from './clean.ts';
import { accounts, at, colour, glow, type About } from './render.ts';
import { code } from './web.ts';

const day = (v: string): string => {
  const d = new Date(v.length > 10 ? v.slice(0, 16) + 'Z' : v + 'T00:00Z');
  if (isNaN(+d)) return v;
  const long = d.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
  const t = v.slice(11, 16);
  return t && t !== '00:00' ? `${long}, ${t}` : long;
};
const lines = (t = '') => E(t).replace(/\n+/g, '<br>');

export const printPage = (l: Public, o: About): string => {
  const [g1] = glow(l);
  const of = (k: BlockKind): Block | undefined =>
    l.extra?.find((b) => b.k === k && !b.lock && !b.when && b.l.length);
  const title = (b: Block) => nameOf({ name: l.name } as never, b);
  const sec = (h: string, inner: string, cls = '') =>
    inner ? `<section class="${cls}"><h2>${E(h)}</h2>${inner}</section>` : '';
  const story = (l.story || [])
    .map(
      (x) =>
        `<article class="pj">${x.w ? `<img alt="" src="${E(x.w)}">` : ''}<div><h3>${E(x.t)}</h3>${[
          ['What was needed', x.a],
          ['What was done', x.b],
          ['How it turned out', x.c],
        ]
          .filter((y) => y[1])
          .map((y) => `<p><b>${y[0]}</b>${lines(y[1])}</p>`)
          .join('')}</div></article>`,
    )
    .join('');
  const used = new Set((l.story || []).map((x) => x.w));
  const shots = (l.work || []).filter((w) => !used.has(w));
  const photos = shots.length
    ? `<div class="ph n${Math.min(shots.length, 3)}">${shots.map((w) => `<figure><img alt="${E(l.pics?.[w]?.d || '')}" src="${E(w)}">${l.pics?.[w]?.d ? `<figcaption>${E(l.pics[w]!.d!)}</figcaption>` : ''}</figure>`).join('')}</div>`
    : '';
  const services = l.services.length
    ? `<ul class="rw">${l.services.map((s) => `<li><span>${E(s)}${l.info?.[s]?.d ? `<small>${lines(l.info[s]!.d)}</small>` : ''}</span>${l.info?.[s]?.p ? `<b>${E(l.info[s]!.p!)}</b>` : ''}</li>`).join('')}</ul>`
    : '';
  const table = (b?: Block) => {
    if (!b) return '';
    let g = '';
    return `<ul class="rw">${b.l
      .map((x) => {
        const head = x.g && x.g !== g ? `<li class="g">${E(x.g)}</li>` : '';
        g = x.g || g;
        return `${head}<li><span>${E(x.t!)}${x.d ? `<small>${lines(x.d)}</small>` : ''}</span>${x.p ? `<b>${E(x.p)}</b>` : ''}</li>`;
      })
      .join('')}</ul>`;
  };
  const price = of('price');
  const pack = of('pack');
  const shop = of('shop');
  const gig = of('gig');
  const next = gig?.l.filter((x) => Date.parse(x.at!) > Date.now() - 864e5) || [];
  const said = [
    ...(of('say')?.l || []).map((x) => ({ d: x.d!, t: x.t! + (x.s ? ', ' + x.s : ''), r: stars(x.r) })),
    ...(o.said || []).map((x) => ({ d: x.t, t: x.n, r: x.r })),
  ].slice(0, 6);
  const path = l.path?.length
    ? `<ul class="tm">${l.path.map((x) => `<li><b>${E(x.y || '')}</b><span>${E(x.t)}</span></li>`).join('')}</ul>`
    : '';
  const more = [
    ...(l.badge || []),
    ...(of('cred')?.l || []).map((x) => [x.t, x.i, x.e].filter(Boolean).join(', ')),
  ];
  const seen = of('seen')?.l.map((x) => x.t!) || [];
  const reach = [
    ...l.facts.map(([k, v]) => [k, v]),
    ...accounts(l).map((a) => [a.name, a.url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')]),
  ];
  const own = o.url.replace(/^https?:\/\//, '');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${E(l.name)}, portfolio</title><meta name="robots" content="noindex"><link rel="icon" href="/${o.un}/icon.svg" type="image/svg+xml"><link rel="stylesheet" href="/paper.css"></head><body style="--c:${colour(l)};--g:${g1}"><nav><a href="/${o.un}">Back to the page</a><button data-print>Print, or save as a PDF</button></nav><main><header class="cv1${l.photo || l.work?.[0] ? '' : ' no'}">${l.photo || l.work?.[0] ? `<img alt="${E(l.name)}" src="${E(l.photo || l.work![0]!)}">` : '<i></i>'}<div><h1${l.name.length > 16 ? ' class="lg"' : ''}>${E(l.name)}</h1><p class="jb">${E(at(l))}</p>${l.line ? `<p class="ln">${E(l.line)}</p>` : ''}</div><footer><div><b>${E(own)}</b>${l.facts
    .filter((f) => f[0] !== 'Hours')
    .map((f) => `<span>${E(f[1])}</span>`)
    .join(
      '',
    )}</div>${code(o.url)}</footer></header>${sec('Work', story + photos)}${sec(l.about === 'business' ? 'What we do' : 'What I do', services)}${price ? sec(title(price), table(price)) : ''}${pack ? sec(title(pack), table(pack)) : ''}${shop ? sec(title(shop), table(shop)) : ''}${next.length ? sec('Dates', `<ul class="tm">${next.map((x) => `<li><b>${E(day(x.at!))}</b><span>${E(x.t!)}${x.p ? `<small>${E(x.p)}</small>` : ''}</span></li>`).join('')}</ul>`) : ''}${sec('Timeline', path)}${more.length ? sec('Certificates and awards', `<ul class="ls">${more.map((x) => `<li>${E(x)}</li>`).join('')}</ul>`) : ''}${seen.length ? sec('As seen in', `<p class="sn">${seen.map(E).join('<i>·</i>')}</p>`) : ''}${said.length ? sec('What people say', said.map((x) => `<blockquote><p>${lines(x.d)}</p><cite>${E(x.t)}${x.r ? `, ${x.r} out of 5 stars` : ''}</cite></blockquote>`).join(''), 'sy') : ''}${reach.length ? sec('Get in touch', `<ul class="tm">${reach.map((x) => `<li><b>${E(x[0]!)}</b><span>${E(x[1]!)}</span></li>`).join('')}</ul>`) : ''}</main><script src="/build/public.js" defer></script></body></html>`;
};
