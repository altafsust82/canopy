/* The fixed words of a published page in the language of its visitor. What the owner wrote stays as it is.
   The words themselves are in data/words.txt. The server uses this for the page, and the page for text that appears later. */

/** The languages, by the name their own speakers use. */
export const TONGUES: Readonly<Record<string, string>> = {
  en: 'English',
  es: 'Español',
  pt: 'Português',
  hi: 'हिन्दी',
  id: 'Bahasa Indonesia',
  fr: 'Français',
  de: 'Deutsch',
};
/** English to one language. A star stands for what changes. */
export type Words = Record<string, string>;

const MONTH = 'Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sept?|Oct|Nov|Dec';
const LONG = 'January|February|March|April|May|June|July|August|September|October|November|December'.split(
  '|',
);
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const at = (m: string) => LONG.findIndex((x) => x.startsWith(m.slice(0, 3)));
const D1 = new RegExp(
  `^(?:[A-Z][a-z]{2}, 0?)?(\\d{1,2}) (${MONTH}|${LONG.join('|')})(?: (\\d{4})( \\d\\d:\\d\\d.*)?)?$`,
);
const D2 = new RegExp(`^(${MONTH}|${LONG.join('|')})(?: (\\d{4}))?$`);

/** A day, a month or a weekday written the English way. */
const dated = (tongue: string, t: string): string => {
  const f = (d: number, o: Intl.DateTimeFormatOptions) =>
    new Date(d).toLocaleDateString(tongue, { ...o, timeZone: 'UTC' });
  let g = D1.exec(t);
  if (g) {
    const day = f(Date.UTC(+(g[3] || 2024), at(g[2]!), +g[1]!), {
      day: 'numeric',
      month: g[2]!.length > 4 ? 'long' : 'short',
      ...(g[3] ? { year: 'numeric' as const } : {}),
    });
    return day + (g[4] || '');
  }
  g = D2.exec(t);
  if (g) {
    return f(Date.UTC(+(g[2] || 2024), at(g[1]!), 1), {
      month: g[1]!.length > 4 || g[2] ? 'long' : 'short',
      ...(g[2] ? { year: 'numeric' as const } : {}),
    });
  }
  /* "Saturday 18:00, the hall" */
  const h = /^([A-Z][a-z]+day) (\d\d:\d\d.*)$/s.exec(t);
  if (h && DAYS.includes(h[1]!)) return `${dated(tongue, h[1]!)} ${h[2]}`;
  const w = DAYS.indexOf(t);
  return w < 0 ? '' : f(Date.UTC(2023, 0, 1 + w), { weekday: 'long' });
};

/**
 * Makes the function that says one piece of text in another language, or '' when it should stay.
 * `own` is what the owner wrote: it is never touched.
 */
export const teller = (tongue: string, words: Words, own: ReadonlySet<string>) => {
  const open: [RegExp, string][] = [];
  for (const [k, v] of Object.entries(words)) {
    if (!k.includes('*') || k.startsWith('!')) continue;
    const r = k
      .split('*')
      .map((s) => s.replace(/[.?+^$()[\]{}|\\]/g, '\\$&'))
      .join('(.+?)');
    open.push([new RegExp(`^${r}$`), v]);
  }
  /* the longest first, so "* of *" never takes what a whole sentence is for */
  open.sort((a, b) => b[0].source.length - a[0].source.length);
  return (text: string): string => {
    const t = text.trim();
    if (!t || own.has(t) || !/[a-z]/i.test(t)) return '';
    const all = Object.hasOwn(words, t) ? words[t]! : dated(tongue, t);
    if (all) return text.replace(t, () => all);
    for (const [r, v] of open) {
      const g = r.exec(t);
      if (!g) continue;
      let i = 1;
      const said = v.replace(/\*/g, () => {
        const x = g[i++] || '';
        return dated(tongue, x) || x;
      });
      return text.replace(t, () => said);
    }
    return '';
  };
};
