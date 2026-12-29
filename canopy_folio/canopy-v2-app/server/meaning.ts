/* What somebody means with a few words: "jazz guitarist in Toronto under $200 on Saturday". Word lists and counting,
   nothing is sent anywhere. Knows the town, the price and the day, other words for the same work, and small typing mistakes. */
import { jobs } from '../src/page/library.ts';

const FILL = new Set(
  'a an the in near around at for of and or to on by with from who that can does do is are be i we you it my our me us somebody someone anybody person people good best great top cheap find need want looking look please any some next this my'.split(
    ' ',
  ),
);
export const plain = (t: string): string => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
export const split = (t: string): string[] => plain(t).match(/[\p{L}\p{N}]+/gu) || [];
/** "photographers", "photography" and "photographer" are one word here, and so are "plumber" and "plumbing". */
export const root = (w: string): string => {
  if (w.length < 5) return w.replace(/(?<=\w\w)s$/, '');
  const r = w
    .replace(/(?:ies)$/, 'y')
    .replace(/(?<!s)s$/, '')
    .replace(/(?:ists?|ers?|ors?|ings?|ians?|ery|ies|y|e)$/, '');
  return r.length > 2 ? r : w;
};
const near = (a: string, b: string): boolean => {
  /* one letter wrong, missing, too many or swapped; two in a long word */
  const most = a.length > 7 ? 2 : 1;
  if (Math.abs(a.length - b.length) > most || a[0] !== b[0]) return false;
  let p: number[] = [];
  let l = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const n = [i];
    for (let j = 1; j <= b.length; j++) {
      n[j] = Math.min(l[j]! + 1, n[j - 1]! + 1, l[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        n[j] = Math.min(n[j]!, p[j - 2]! + 1);
    }
    [p, l] = [l, n];
  }
  return l[b.length]! <= most;
};

export type Asked = { words: string[]; town: string; max: number; on: string };
const DAYS = 'sunday monday tuesday wednesday thursday friday saturday'.split(' ');
const iso = (t: number): string => new Date(t).toISOString().slice(0, 10);
/** Takes the town, the highest price and the day out of a sentence. What is left is what they look for. */
export const asked = (text: string, towns: ReadonlySet<string>, now = Date.now()): Asked => {
  let t = ' ' + plain(text.slice(0, 160)) + ' ';
  let max = 0;
  let on = '';
  t = t.replace(
    /\b(?:under|below|up to|max(?:imum)?|less than|cheaper than|at most|not more than)\s*(?:[^\s\d]{1,3}\s?)?(\d{1,3}(?:[ ,]\d{3})+|\d{1,7})(?:\s?(?:[£$€₹]|dollars?|pounds?|euros?|rupees?|cad|usd|gbp|eur))?/,
    (_, n: string) => {
      max = Number(n.replace(/\D/g, ''));
      return ' ';
    },
  );
  t = t.replace(/\b(\d{4}-\d\d-\d\d)\b/, (x) => {
    if (Date.parse(x)) on = x;
    return ' ';
  });
  t = t.replace(
    new RegExp(`\\b(?:on |this |next )?(today|tomorrow|${DAYS.join('|')})\\b`),
    (x, d: string) => {
      if (on) return x;
      const k = DAYS.indexOf(d);
      const add = d === 'today' ? 0 : d === 'tomorrow' ? 1 : (k - new Date(now).getUTCDay() + 7) % 7;
      on = iso(now + add * 864e5);
      return ' ';
    },
  );
  let w = split(t);
  let town = '';
  for (let n = 3; n > 0 && !town; n--)
    for (let i = 0; i + n <= w.length; i++) {
      const x = w.slice(i, i + n).join(' ');
      if (!towns.has(x)) continue;
      town = x;
      w = [...w.slice(0, i), ...w.slice(i + n)];
      break;
    }
  w = [...new Set(w.filter((x) => !FILL.has(x)))].slice(0, 6);
  return { words: w, town, max, on };
};

/** One page, ready to be looked through. */
export type Shelf = Map<string, number>;
/** `fields`: what is written, and how much it says about somebody. */
export const shelf = (fields: [text: string, weight: number][]): Shelf => {
  const m: Shelf = new Map();
  for (const [t, n] of fields)
    for (const w of split(t)) {
      const r = root(w);
      if ((m.get(r) || 0) < n) m.set(r, n);
    }
  return m;
};
let same: Map<string, Map<string, number>> | undefined;
/** Other words for the same work, from the list of kinds of work: "removals" also finds a mover. */
const kin = (r: string): Map<string, number> => {
  if (!same) {
    same = new Map();
    for (const j of jobs()) {
      const name = split(j.name).map(root);
      const also = split(j.also).map(root);
      const put = (from: string, to: string, n: number) => {
        if (from === to) return;
        const m = same!.get(from) || same!.set(from, new Map()).get(from)!;
        if ((m.get(to) || 0) < n) m.set(to, n);
      };
      /* only the main word of a name stands for the work: "teacher" in "guitar teacher" is not about guitars */
      const main = name.length === 1 ? name : name.slice(0, -1);
      for (const a of also)
        for (const x of main) {
          put(a, x, 0.7);
          put(x, a, 0.5);
        }
    }
  }
  return same.get(r) || new Map();
};
/** Every root that counts for a word, and how much. `all`: the roots that exist on the pages. */
export const reach = (
  word: string,
  all: Iterable<string>,
  has: (r: string) => boolean,
): Map<string, number> => {
  const r = root(word);
  const m = new Map([[r, 1]]);
  for (const [k, n] of kin(r)) m.set(k, n);
  if (!has(r) && r.length > 3 && ![...m.keys()].some(has)) {
    for (const x of all) if (x.length > 3 && near(r, x)) m.set(x, 0.8);
  }
  return m;
};
/** How well a page fits, from 0. `all`: every word has to be there. */
export const fits = (s: Shelf, words: Map<string, number>[]): { n: number; all: boolean } => {
  let n = 0;
  let hit = 0;
  /* a word on the page answers one word of the question: a photographer alone is no wedding photographer */
  const used = new Set<string>();
  const take = (w: Map<string, number>, from: number, to: number): boolean => {
    let best = 0;
    let by = '';
    for (const [r, k] of w) {
      const v = k >= from && k < to && !used.has(r) ? k * (s.get(r) || 0) : 0;
      if (v > best) [best, by] = [v, r];
    }
    if (!by) return false;
    used.add(by);
    hit++;
    n += best;
    return true;
  };
  const left = words.filter((w) => !take(w, 0.8, 2));
  for (const w of left) take(w, 0, 0.8);
  return { n: hit ? n * (hit / words.length) : 0, all: hit === words.length };
};
