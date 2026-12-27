/* Public holidays, worked out here so nothing has to be looked up. The owner sees every date before it is added. */
import { DF, addDays, icon, lang } from '../shared/html.ts';
import { opts, type Desk } from './state.ts';

export type Holiday = { date: string; name: string };
const iso = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10);
const day = (d: string) => new Date(d + 'T00:00:00Z').getUTCDay();
/** The first, second… Monday of a month. n = -1 is the last one. */
const nth = (y: number, m: number, wd: number, n: number): string => {
  if (n < 0) {
    const end = iso(y, m + 1, 0);
    return addDays(end, -((day(end) - wd + 7) % 7));
  }
  const first = iso(y, m, 1);
  return addDays(first, ((wd - day(first) + 7) % 7) + (n - 1) * 7);
};
/** Easter Sunday in the western churches (the "anonymous Gregorian" rule). */
export const easter = (y: number): string => {
  const a = y % 19,
    b = Math.floor(y / 100),
    c = y % 100,
    h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30,
    l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7,
    m = Math.floor((a + 11 * h + 22 * l) / 451),
    x = h + l - 7 * m + 114;
  return iso(y, Math.floor(x / 31), (x % 31) + 1);
};
type Rule = [name: string, when: (y: number, e: string) => string];
const on =
  (m: number, d: number) =>
  (y: number): string =>
    iso(y, m, d);
const mon =
  (m: number, n: number, wd = 1) =>
  (y: number): string =>
    nth(y, m, wd, n);
const after =
  (n: number) =>
  (_: number, e: string): string =>
    addDays(e, n);
const NEW: Rule = ['New Year’s Day', on(1, 1)],
  EPI: Rule = ['Epiphany', on(1, 6)],
  GOOD: Rule = ['Good Friday', after(-2)],
  EMON: Rule = ['Easter Monday', after(1)],
  MAY: Rule = ['Labour Day', on(5, 1)],
  ASC: Rule = ['Ascension Day', after(39)],
  WHIT: Rule = ['Whit Monday', after(50)],
  AUG: Rule = ['Assumption', on(8, 15)],
  SAINTS: Rule = ['All Saints’ Day', on(11, 1)],
  IMM: Rule = ['Immaculate Conception', on(12, 8)],
  XMAS: Rule = ['Christmas Day', on(12, 25)],
  DEC26: Rule = ['Second day of Christmas', on(12, 26)],
  BOX: Rule = ['Boxing Day', on(12, 26)];

/** move: a holiday on a weekend is taken on the next working day. */
export const LANDS: Record<string, { rules: Rule[]; move?: boolean; note?: string }> = {
  US: {
    rules: [
      NEW,
      ['Martin Luther King Jr. Day', mon(1, 3)],
      ['Presidents’ Day', mon(2, 3)],
      ['Memorial Day', mon(5, -1)],
      ['Juneteenth', on(6, 19)],
      ['Independence Day', on(7, 4)],
      ['Labor Day', mon(9, 1)],
      ['Columbus Day', mon(10, 2)],
      ['Veterans Day', on(11, 11)],
      ['Thanksgiving', mon(11, 4, 4)],
      XMAS,
    ],
  },
  CA: {
    rules: [
      NEW,
      GOOD,
      ['Victoria Day', (y) => addDays(iso(y, 5, 24), -((day(iso(y, 5, 24)) + 6) % 7))],
      ['Canada Day', on(7, 1)],
      ['Labour Day', mon(9, 1)],
      ['National Day for Truth and Reconciliation', on(9, 30)],
      ['Thanksgiving', mon(10, 2)],
      ['Remembrance Day', on(11, 11)],
      XMAS,
      BOX,
    ],
    note: 'Provinces differ. Untick what is not a holiday where you are.',
  },
  GB: {
    rules: [
      NEW,
      GOOD,
      EMON,
      ['Early May bank holiday', mon(5, 1)],
      ['Spring bank holiday', mon(5, -1)],
      ['Summer bank holiday', mon(8, -1)],
      XMAS,
      BOX,
    ],
    move: true,
    note: 'For England and Wales. Scotland and Northern Ireland differ.',
  },
  IE: {
    rules: [
      NEW,
      ['St Brigid’s Day', (y) => (day(iso(y, 2, 1)) === 5 ? iso(y, 2, 1) : nth(y, 2, 1, 1))],
      ['St Patrick’s Day', on(3, 17)],
      EMON,
      ['May holiday', mon(5, 1)],
      ['June holiday', mon(6, 1)],
      ['August holiday', mon(8, 1)],
      ['October holiday', mon(10, -1)],
      XMAS,
      ['St Stephen’s Day', on(12, 26)],
    ],
  },
  AU: {
    rules: [NEW, ['Australia Day', on(1, 26)], GOOD, EMON, ['Anzac Day', on(4, 25)], XMAS, BOX],
    note: 'Only the national ones. Your state has more.',
  },
  DE: {
    rules: [NEW, GOOD, EMON, MAY, ASC, WHIT, ['German Unity Day', on(10, 3)], XMAS, DEC26],
    note: 'Only the national ones. Your state may have more.',
  },
  AT: {
    rules: [
      ...[NEW, EPI, EMON, MAY, ASC, WHIT, ['Corpus Christi', after(60)] as Rule, AUG],
      ...[['National Day', on(10, 26)] as Rule, SAINTS, IMM, XMAS, DEC26],
    ],
  },
  NL: {
    rules: [
      NEW,
      EMON,
      ['King’s Day', (y) => (day(iso(y, 4, 27)) === 0 ? iso(y, 4, 26) : iso(y, 4, 27))],
      ...[ASC, WHIT, XMAS, DEC26],
    ],
  },
  BE: {
    rules: [
      ...[NEW, EMON, MAY, ASC, WHIT, ['National Day', on(7, 21)] as Rule, AUG, SAINTS],
      ...[['Armistice Day', on(11, 11)] as Rule, XMAS],
    ],
  },
  FR: {
    rules: [
      ...[NEW, EMON, MAY, ['Victory Day', on(5, 8)] as Rule, ASC, WHIT],
      ...[['Bastille Day', on(7, 14)] as Rule, AUG, SAINTS, ['Armistice Day', on(11, 11)] as Rule, XMAS],
    ],
  },
  ES: {
    rules: [
      ...[NEW, EPI, GOOD, MAY, AUG, ['National Day', on(10, 12)] as Rule, SAINTS],
      ...[['Constitution Day', on(12, 6)] as Rule, IMM, XMAS],
    ],
    note: 'Only the national ones. Your region and town have more.',
  },
  IT: {
    rules: [
      ...[NEW, EPI, EMON, ['Liberation Day', on(4, 25)] as Rule, MAY, ['Republic Day', on(6, 2)] as Rule],
      ...[
        AUG,
        ['St Francis’ Day', on(10, 4)] as Rule,
        SAINTS,
        IMM,
        XMAS,
        ['St Stephen’s Day', on(12, 26)] as Rule,
      ],
    ],
  },
};
/** The holidays of the next twelve months. */
export const holidays = (land: string, from: string): Holiday[] => {
  const L = LANDS[land],
    y = +from.slice(0, 4),
    last = addDays(from, 365),
    out: Holiday[] = [];
  if (!L) return [];
  for (const year of [y, y + 1]) {
    const e = easter(year),
      l = L.rules.map(([name, f]): Holiday => ({ date: f(year, e), name })),
      taken = new Set(l.map((x) => x.date).filter((d) => ![0, 6].includes(day(d))));
    if (L.move)
      for (const x of l) {
        if (![0, 6].includes(day(x.date))) continue;
        while ([0, 6].includes(day(x.date)) || taken.has(x.date)) x.date = addDays(x.date, 1);
        taken.add(x.date);
        x.name += ' (moved)';
      }
    out.push(...l);
  }
  return out.filter((x) => x.date >= from && x.date <= last).sort((a, b) => (a.date < b.date ? -1 : 1));
};

const guess = (): string => {
  const r = lang.split('-')[1]?.toUpperCase() || '';
  return LANDS[r] ? r : '';
};
export const holidayForm = (K: Desk): string => {
  const land = K.S.land ?? guess(),
    names = new Intl.DisplayNames(lang, { type: 'region' }),
    today = K.ymd(Date.now()),
    has = (d: string) => K.S.R.off.some((o) => d >= o.from && d <= o.to),
    l = holidays(land, today).filter((x) => !has(x.date)),
    word = (d: string) =>
      DF(lang, { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(
        Date.parse(d),
      ),
    note = LANDS[land]?.note;
  return `<details class="cd-opt"${K.S.land !== undefined ? ' open' : ''}><summary>Add public holidays</summary><form data-f="holidays" class="cd-form"><label><span>Country</span><select name="land" data-land>${opts([['', 'Choose one'], ...Object.keys(LANDS).map((k): [string, string] => [k, names.of(k) || k])], land)}</select></label>${
    land
      ? l.length
        ? `<div class="cd-ticks cd-hol">${l.map((x) => `<label><input type="checkbox" name="day" value="${x.date}" data-why="${x.name}" checked><span><b>${x.name}</b><small>${word(x.date)}</small></span></label>`).join('')}</div>${note ? `<p class="cd-h">${note}</p>` : ''}<p class="cd-err" role="alert"></p><button class="cd-btn w">${icon.plus}Add as days off</button>`
        : '<p class="cd-h">All holidays of the next twelve months are already in your days off.</p>'
      : '<p class="cd-h">You see every date before it is added. Is your country not here? Add its days off by hand.</p>'
  }</form></details>`;
};
