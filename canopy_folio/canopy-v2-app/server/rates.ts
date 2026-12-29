/* What one kind of money is worth in another, once a day from the European Central Bank. Nothing about a visitor is sent anywhere:
   Canopy fetches the whole list, and the page asks Canopy. */
import { get } from './import.ts';
import { host } from './where.ts';

type Rates = { day: string; r: Record<string, number> };
let kept: Rates | null = null;
let tried = 0;
let now: Promise<void> | null = null;

/** Reads the list: how much of each money is worth one euro. */
export const readRates = (xml: string): Rates | null => {
  const day = /time=['"](20\d\d-\d\d-\d\d)['"]/.exec(xml.slice(0, 5000))?.[1];
  const r: Record<string, number> = { EUR: 1 };
  for (const m of xml.slice(0, 2e4).matchAll(/currency=['"]([A-Z]{3})['"]\s+rate=['"](\d+(?:\.\d+)?)['"]/g)) {
    if (Number(m[2]) > 0) r[m[1]!] = Number(m[2]);
  }
  return day && Object.keys(r).length > 5 ? { day, r } : null;
};
/** The newest list Canopy has. Asks again twice a day at most, and keeps the old one when nobody answers. */
export const rates = async (): Promise<Rates | null> => {
  if (Date.now() - tried > (kept ? 12 : 0.2) * 36e5) {
    tried = Date.now();
    now = get(host('www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml'), {
      accept: 'application/xml,text/xml',
      max: 2e5,
      ms: 6000,
    })
      .then((x) => {
        kept = readRates(x.body.toString('utf8')) || kept;
      })
      .catch(() => {})
      .finally(() => (now = null));
  }
  if (!kept && now) await now;
  /* a list from two weeks ago is not a price any more */
  return kept && Date.now() - Date.parse(kept.day) < 14 * 864e5 ? kept : null;
};
