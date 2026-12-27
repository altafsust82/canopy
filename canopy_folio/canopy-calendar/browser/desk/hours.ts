/* Opening hours as bars. Tap a day to change it. */
import { DF, E, icon, lang } from '../shared/html.ts';
import { holidayForm } from './holidays.ts';
import { mm, opts, span, type Desk } from './state.ts';
import type { Off } from '../../src/types.ts';

const DAYS = [1, 2, 3, 4, 5, 6, 0];
export const dayName = (i: number, w: 'long' | 'short' = 'long'): string =>
  DF(lang, { weekday: w, timeZone: 'UTC' }).format(Date.UTC(2023, 0, 1 + i));

export const bars = (K: Desk): string => {
  const w = K.week(),
    all = Object.values(w)
      .flat()
      .flatMap((r) => [mm(r[0]), mm(r[1])]),
    a = Math.min(420, ...all),
    b = Math.max(1260, ...all),
    pc = (n: number) => ((n / (b - a)) * 100).toFixed(2) + '%';
  return `<div class="cd-days">${DAYS.map((i) => {
    const l = w[i] || [],
      open = K.S.edit === i && l.length > 0,
      time = (k: number, p: 0 | 1, v: string) =>
        `<input type="time" data-h="${i},${k},${p}" value="${v === '24:00' ? '00:00' : v}" aria-label="${dayName(i)} ${p ? 'until' : 'from'}">`;
    return `<div class="cd-d${l.length ? '' : ' shut'}"><label class="cd-sw"><input type="checkbox" role="switch" data-on="${i}"${l.length ? ' checked' : ''} aria-label="Work on ${dayName(i)}"></label><button class="cd-bar" data-ed="${i}" aria-expanded="${open}"${l.length ? '' : ' disabled'}><span><b>${dayName(i)}</b><small>${l.length ? l.map(span).join(', ') : 'Closed'}</small></span><i>${l.map((r) => `<s style="left:${pc(mm(r[0]) - a)};width:${pc(mm(r[1]) - mm(r[0]))}"></s>`).join('')}</i></button>${
      open
        ? `<div class="cd-rs">${l.map((r, k) => `<div class="cd-r">${time(k, 0, r[0])}<span>to</span>${time(k, 1, r[1])}${l.length > 1 ? `<button data-less="${i},${k}" aria-label="Remove this time">${icon.x}</button>` : ''}</div>`).join('')}<div class="cd-mini">${l.length < 4 ? `<button data-more="${i}">${icon.plus}Add a break</button>` : ''}<button data-same="${i}">Same for all open days</button></div></div>`
        : ''
    }</div>`;
  }).join('')}</div>`;
};

/** Days off, for everybody or for one person. path is where they are kept. */
export const daysOff = (K: Desk, l: Off[], path: string): string => {
  const min = K.ymd(Date.now());
  return `${l.map((o, i) => `<div class="cd-off"><span><b>${o.from === o.to ? K.dateText(o.from) : K.dateText(o.from) + ' to ' + K.dateText(o.to)}</b>${o.why ? `<small>${E(o.why)}</small>` : ''}</span><button data-cut="${path}.${i}" aria-label="Remove these days off">${icon.x}</button></div>`).join('')}<form data-f="off" data-path="${path}" class="cd-2"><label><span>From</span><input type="date" name="f" min="${min}"></label><label><span>Until</span><input type="date" name="t" min="${min}"></label><button class="cd-btn w">Add days off</button><p class="cd-err" role="alert"></p></form>`;
};

export const hoursTab = (K: Desk): string => {
  const { R } = K.S,
    min = K.ymd(Date.now());
  return `<h2>When do you work?</h2>${bars(K)}
  <h2>Other hours on one date</h2><p class="cd-p">For a late evening, a short day or an extra Sunday.</p>${R.special
    .map(
      (s, i) =>
        `<div class="cd-off"><span><b>${K.dateText(s.date)}</b><small>${s.spans.map(span).join(', ')}</small></span><button data-cut="special.${i}" aria-label="Remove these hours">${icon.x}</button></div>`,
    )
    .join(
      '',
    )}<form data-f="special" class="cd-3"><label><span>Date</span><input type="date" name="d" min="${min}"></label><label><span>From</span><input type="time" name="a" value="10:00"></label><label><span>Until</span><input type="time" name="b" value="14:00"></label><button class="cd-btn w">Add this date</button><p class="cd-err" role="alert"></p></form>
  <h2>Days off</h2>${daysOff(K, R.off, 'off')}${holidayForm(K)}
  <label class="cd-f"><span>Your time zone</span><select data-r="tz">${opts(
    [...new Set([R.tz, ...(Intl.supportedValuesOf?.('timeZone') || [])])].map((t) => [
      t,
      t.replace(/_/g, ' '),
    ]),
    R.tz,
  )}</select></label>`;
};
