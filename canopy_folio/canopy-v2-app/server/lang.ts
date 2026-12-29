/* A page in the language of its visitor: the words Canopy puts there, never what the owner wrote.
   The list is data/words.txt, one line for each phrase. */
import fs from 'node:fs';
import type { IncomingMessage } from 'node:http';
import { TITLE } from '../src/page/blocks.ts';
import { E } from '../src/page/html.ts';
import { teller, TONGUES, type Words } from '../src/words.ts';
import type { Public } from './clean.ts';
import { jobs } from '../src/page/library.ts';

const ORDER = ['es', 'pt', 'hi', 'id', 'fr', 'de'];
let all: Record<string, Words> | undefined;
/** Every phrase, by language. */
export const books = (): Record<string, Words> => {
  if (all) return all;
  all = Object.fromEntries(ORDER.map((k) => [k, {}]));
  for (const row of fs.readFileSync(new URL('../data/words.txt', import.meta.url), 'utf8').split(/\r?\n/)) {
    if (!row || row[0] === '#') continue;
    const [en, ...said] = row.split('|');
    ORDER.forEach((k, i) => (all![k]![en!] = said[i]!));
  }
  /* the big button has the words of one of 250 kinds of work, so it is said by what it does */
  for (const j of jobs()) {
    const b = j.button;
    if (b) for (const k of ORDER) all[k]![b] ??= all[k]!['!' + does(b)]!;
  }
  return all;
};
const does = (b: string): string =>
  /quote/i.test(b)
    ? 'quote'
    : /^(book|reserve|request a visit|save (me|a)|find an hour|rsvp)/i.test(b)
      ? 'book'
      : /^(order|buy|get tickets)/i.test(b)
        ? 'order'
        : /^(see|visit|watch|play|walk|meet|come)/i.test(b)
          ? 'see'
          : /^(join|try|run with)/i.test(b)
            ? 'join'
            : 'ask';

/** The language for this visitor: what they chose, or the first one their browser asks for that Canopy knows. */
export const tongueOf = (q: IncomingMessage): string => {
  const own = /(?:^|;\s*)canopy-lang=([a-z]{2})/.exec(q.headers.cookie || '')?.[1];
  if (own && Object.hasOwn(TONGUES, own)) return own;
  const asked = (q.headers['accept-language'] || '')
    .slice(0, 300)
    .split(',')
    .map((x) => {
      const [k, w] = x.trim().split(/;\s*q=/);
      return { k: k!.slice(0, 2).toLowerCase(), w: w ? +w || 0 : 1 };
    })
    .filter((x) => x.w && Object.hasOwn(TONGUES, x.k))
    .sort((a, b) => b.w - a.w);
  return asked[0]?.k || 'en';
};

/* everything the owner typed, so none of it is taken for a word of Canopy */
const typed = (l: Public, more: unknown): Set<string> => {
  const s = new Set<string>();
  const walk = (x: unknown): void => {
    if (typeof x === 'string') {
      const t = x.replace(/\s+/g, ' ').trim();
      if (t) s.add(t);
    } else if (Array.isArray(x)) x.forEach(walk);
    else if (x && typeof x === 'object') Object.values(x).forEach(walk);
  };
  walk(l.extra?.map((b) => b.l));
  /* a title that Canopy suggested and nobody changed is still a word of Canopy */
  for (const t of Object.values(TITLE)) s.delete(t);
  walk([l.name, l.line, l.town, l.services, l.info, l.pics, l.more, l.bye, more]);
  walk(l.facts.map((f) => f[1]));
  return s;
};

const TAG =
  /<(script|style|pre)\b[\s\S]*?<\/\1>|<!--[\s\S]*?-->|<(\/?)([a-z][\w-]*)((?:"[^"]*"|'[^']*'|[^"'>])*)>|[^<]+/gi;
const EMPTY = /^(?:area|br|col|hr|img|input|link|meta|source|wbr)$/;
const plain = (t: string) =>
  t.replace(/&(?:#(\d+)|amp|lt|gt|quot|nbsp);/g, (x, n: string) =>
    n ? String.fromCodePoint(+n) : { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"' }[x] || '\u00a0',
  );
const back = (t: string) => E(t).replace(/\u00a0/g, '&nbsp;');

/** The small choice of languages at the foot of a page. It works without a script. */
const choice = (tongue: string, word: string, un: string): string =>
  `<details class="lng"><summary>${word === 'Language' ? '' : E(word) + ' · '}Language:<span lang="${tongue}">${TONGUES[tongue]}</span></summary><nav aria-label="Language">${Object.entries(
    TONGUES,
  )
    .map(
      ([k, n]) =>
        `<a href="/${un}?lang=${k}" lang="${k}" hreflang="${k}" rel="nofollow"${k === tongue ? ' aria-current="true"' : ''}>${n}</a>`,
    )
    .join('')}</nav></details>`;

/** A piece of another page that a visitor sees, such as where an order is. `own`: what people wrote themselves. */
export const pieceIn = (html: string, tongue: string, name: string, own?: unknown): string =>
  inTongue('<body>' + html, tongue, { name, facts: [] } as unknown as Public, '', own).replace(
    /^<body[^>]*>/,
    '',
  );

/** The finished page, said again in another language. Each piece gets its language, so a screen reader says it right. */
export const inTongue = (html: string, tongue: string, l: Public, un: string, more?: unknown): string => {
  const words = books()[tongue];
  const foot = (h: string) =>
    h.replace(/<\/footer>/, () => choice(tongue, words?.['!lang'] || 'Language', un) + '</footer>');
  if (!words) return foot(html);
  const say = teller(tongue, words, typed(l, more));
  const cut = html.indexOf('<body');
  const out: string[] = [];
  const nest: number[] = [];
  for (const g of html.slice(cut).matchAll(TAG)) {
    let x = g[0];
    if (g[3]) {
      const name = g[3].toLowerCase();
      if (g[2]) nest.pop();
      else {
        if (/ (?:aria-label|placeholder|title|alt)="/.test(x)) {
          x = x.replace(/ (aria-label|placeholder|title|alt)="([^"]+)"/g, (a, k: string, v: string) => {
            const t = say(plain(v));
            const en = k === 'aria-label' && /^(?:My w|W)ebsite$/.test(v) ? ' data-en="Website"' : '';
            return t ? `${en} ${k}="${E(t)}"` : a;
          });
        }
        if (!EMPTY.test(name) && !g[4]!.endsWith('/')) nest.push(out.length);
      }
    } else if (!g[1] && x[0] !== '<') {
      const x0 = plain(x).trim();
      const t = say(plain(x));
      if (t) {
        x = back(t);
        const up = nest.at(-1);
        if (up && !/ lang=/.test(out[up]!)) {
          /* the counter of taps knows a website by its English name */
          const en = /^(?:My w|W)ebsite$/.test(x0) ? ' data-en="Website"' : '';
          out[up] = out[up]!.replace(/>$/, `${en} lang="${tongue}">`);
        }
      }
    }
    out.push(x);
  }
  return html.slice(0, cut) + foot(out.join('').replace('<body', `<body data-lang="${tongue}"`));
};
