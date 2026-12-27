/* A whole price list at once: what somebody pastes from a note, a menu or an old website becomes rows. */
import type { Bit } from './types.ts';

const MONEY = '(?:[$£€¥₹₽]|kr|chf|usd|eur|gbp|cad|aud)';
/* "Haircut ....... £40", "Haircut - from 40", "Haircut 40.00 €", "Haircut: ask" */
const ROW = new RegExp(
  `^(.*?[\\p{L})\\d])[\\s.,·…_:–—-]*?(?:[\\s.,·…_:–—-]+)((?:from\\s+|ab\\s+|dès\\s+|desde\\s+)?${MONEY}?\\s?\\d[\\d.,]*\\s?${MONEY}?(?:\\s?(?:\\/|per|an?|pro|par|por)\\s?\\p{L}+)?\\+?|free|ask|on request)$`,
  'iu',
);
const tidy = (s: string): string => s.replace(/\s+/g, ' ').trim();
const calm = (s: string): string =>
  s === s.toUpperCase() && /\p{L}{3}/u.test(s) ? s[0] + s.slice(1).toLowerCase() : s;

/** Rows with a name, a price, words under it and the group they are in. A line without a price above a priced one is a group. */
export const readPrices = (text: string): Bit[] => {
  const lines = text
    .split(/\r?\n/)
    .map((l) => tidy(l.replace(/^[\s•*·▪‣\-–—]+/, '').replace(/\t+/g, '  ')))
    .filter(Boolean)
    .slice(0, 200);
  const out: Bit[] = [];
  let group = '';
  lines.forEach((l, i) => {
    const m = l.match(ROW);
    if (m) {
      out.push({ t: tidy(m[1]!).slice(0, 60), p: tidy(m[2]!).slice(0, 24), ...(group ? { g: group } : {}) });
      return;
    }
    const last = out.at(-1);
    const next = lines[i + 1]?.match(ROW);
    const title = /:$/.test(l) || (l === l.toUpperCase() && /\p{L}{2}/u.test(l));
    /* words between two prices belong to the one above, unless they look like a title */
    if (next && l.length < 32 && (title || !last || !/[.,!]|\s\p{Ll}+\s\p{Ll}+/u.test(l))) {
      group = calm(l.replace(/:$/, '')).slice(0, 30);
    } else if (last && !last.d) {
      last.d = l.slice(0, 140);
    } else {
      out.push({ t: l.slice(0, 60), ...(group ? { g: group } : {}) });
    }
  });
  return out.slice(0, 40);
};
