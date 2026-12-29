/* What an owner wants assistants to keep to, and prices a program can read without guessing. */
import { amount } from './rules.ts';

export const NEEDS = ['day', 'budget', 'reply'] as const;
export type Need = (typeof NEEDS)[number];
/** The currencies an owner can choose. "$" alone does not say which dollar it is. */
export const MONEYS = 'USD CAD GBP EUR AUD NZD INR IDR SGD ZAR CHF SEK NOK DKK PLN BRL MXN JPY AED'.split(
  ' ',
);
export type Terms = {
  /** Which money the prices are in. */
  money?: string;
  /** Smaller jobs than this are not taken. */
  least?: number;
  /** How many days before the work somebody has to ask. */
  notice?: number;
  /** What an assistant has to ask first. */
  need?: Need[];
  /** How many days a price holds. */
  holds?: number;
  /** Paid at the start, in percent. */
  down?: number;
  /** What happens when somebody cancels, in the owner's words. */
  off?: string;
};
const whole = (v: unknown, most: number): number => {
  const n = Math.round(Number(v));
  return n > 0 ? Math.min(most, n) : 0;
};
export const termsOf = (v: unknown): Terms | undefined => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined;
  const d = v as Record<string, unknown>;
  const [least, notice, holds, down] = [
    whole(d.least, 1e7),
    whole(d.notice, 365),
    whole(d.holds, 180),
    whole(d.down, 100),
  ];
  const need = NEEDS.filter((k) => Array.isArray(d.need) && d.need.includes(k));
  const off =
    typeof d.off === 'string'
      ? d.off
          .replace(/[\p{Cc}\p{Cf}]/gu, ' ')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 160)
          .toWellFormed()
      : '';
  const o: Terms = {
    ...(MONEYS.includes(d.money as string) ? { money: d.money as string } : {}),
    ...(least ? { least } : {}),
    ...(notice ? { notice } : {}),
    ...(need.length ? { need } : {}),
    ...(holds ? { holds } : {}),
    ...(down ? { down } : {}),
    ...(off ? { off } : {}),
  };
  return Object.keys(o).length ? o : undefined;
};

const SIGNS: [RegExp, string][] = [
  [/\b(CA|C)\$|\bCAD\b/i, 'CAD'],
  [/\b(AU|A)\$|\bAUD\b/i, 'AUD'],
  [/\bNZ\$|\bNZD\b/i, 'NZD'],
  [/\bS\$|\bSGD\b/i, 'SGD'],
  [/\bUS\$|\bUSD\b/i, 'USD'],
  [/\bR\$|\bBRL\b/i, 'BRL'],
  [/£|\bGBP\b/i, 'GBP'],
  [/€|\bEUR\b/i, 'EUR'],
  [/₹|\bINR\b|\bRs\b/i, 'INR'],
  [/\bRp\b|\bIDR\b/i, 'IDR'],
  [/\bCHF\b/i, 'CHF'],
  [/\bz[łl]\b|\bPLN\b/i, 'PLN'],
];
export type Price = {
  /** As the owner wrote it. */
  say: string;
  amount: number;
  /** The higher end of "£40 to £60". */
  to?: number;
  /** The price starts there and can be more. */
  from?: true;
  per?: string;
  currency?: string;
};
const NUM = /\d[\d.,\s]*\d|\d/g;
/** Reads "from £1,200 per day". Nothing when there is no number, or when it is a percentage. */
export const priceOf = (say: string | undefined, money = ''): Price | null => {
  const t = (say || '').replace(/\s+/g, ' ').trim();
  if (!t || /\d\s*%/.test(t)) return null;
  const free = /^(free|gratis|kostenlos|gratuit|grátis)$/i.test(t);
  const l = [...t.matchAll(NUM)].map((m) => amount(m[0])).filter((n) => n > 0);
  if (!l.length && !free) return null;
  const range = l.length > 1 && l[1]! > l[0]! && /\d\s*(?:-|–|—|to|bis|à|a)\s*\D{0,3}\d/i.test(t);
  const per =
    /(?:\bper|\ban?|\/)\s*(hour|hr|h|day|night|week|month|year|person|head|guest|page|word|session|class|item|piece|room|sq ?ft|m2|km|mile)\b/i
      .exec(t)?.[1]
      ?.toLowerCase();
  const m = SIGNS.find((x) => x[0].test(t))?.[1] || money;
  return {
    say: t,
    amount: l[0] || 0,
    ...(range ? { to: l[1]! } : {}),
    ...(/\bfrom\b|\bab\b|\bdesde\b|\bà partir\b|\d\s*\+/i.test(t) ? { from: true as const } : {}),
    ...(per ? { per: { hr: 'hour', h: 'hour', head: 'person', guest: 'person' }[per] || per } : {}),
    ...(m ? { currency: m } : {}),
  };
};
