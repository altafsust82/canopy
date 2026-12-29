/* An address under somebody's page that leads nowhere: it looks like their page, and shows the way to what is there. */
import { nameOf, PART } from '../src/page/blocks.ts';
import { E } from '../src/page/index.ts';
import type { Me } from '../src/page/types.ts';
import type { Public } from './clean.ts';
import { colour, glow } from './render.ts';

/** How far two words are apart: "price" and "prices" are close. */
const apart = (a: string, b: string): number => {
  if (a.startsWith(b) || b.startsWith(a)) return 0;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(row[j]! + 1, next[j - 1]! + 1, row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length]!;
};
const GO =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export const gonePage = (l: Public, un: string, word: string): string => {
  const w = word.toLowerCase();
  const ways = (l.extra || [])
    .filter((b) => b.l.length && !b.lock)
    .map((b) => ({
      t: nameOf({ name: l.name } as Me, b),
      u: b.own ? `/${un}/${PART[b.k]}` : `/${un}#${PART[b.k]}`,
      far: apart(w, PART[b.k]),
    }));
  if (l.map) ways.push({ t: 'Everything as a map', u: `/${un}/map`, far: apart(w, 'map') });
  ways.sort((a, b) => a.far - b.far);
  const [g1, g2] = glow(l);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Not here, ${E(l.name)}</title><meta name="robots" content="noindex"><link rel="icon" href="/${un}/icon.svg" type="image/svg+xml"><link rel="stylesheet" href="/public.css"></head><body class="v-gone" style="--c:${colour(l)};--g1:${g1};--g2:${g2}"><main>${l.photo ? `<img alt="" src="${E(l.photo)}">` : `<i>${E((l.name.match(/[\p{L}\p{N}]/u) || ['•'])[0]!.toUpperCase())}</i>`}<h1>That is not here any more</h1><p>But the rest of ${E(l.name)} is.</p>${
    ways.length
      ? `<ul>${ways
          .slice(0, 4)
          .map((x) => `<li><a href="${E(x.u)}">${E(x.t)}${GO}</a></li>`)
          .join('')}</ul>`
      : ''
  }<a class="gob" href="/${un}">See the whole page</a></main></body></html>`;
};
