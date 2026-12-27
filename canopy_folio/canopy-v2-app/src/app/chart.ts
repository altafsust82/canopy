/* Visits day by day: one line for people and one for AI assistants, on one scale. */
import type { Numbers } from './types.ts';
import { $, app, el } from './dom.ts';
import { S } from './state.ts';

/** A round number for the top of the scale, always even so the middle line is a whole number. */
const top = (n: number): number => {
  if (n <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(n));
  return [1, 2, 4, 6, 8, 10].map((x) => x * p).find((x) => x >= n && x % 2 === 0)!;
};
const day = (d: string, long?: 1): string =>
  new Date(d + 'T12:00').toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    ...(long ? { weekday: 'short' } : {}),
  });

const LINES = [
  ['p', 'People', 1],
  ['b', 'AI assistants', 2],
] as const;

/** Which line is which, with the numbers of all days or of the day that is pointed at. */
const keys = (title: string, n: { p: number; b: number }): string =>
  `<b>${title}</b>${LINES.map(([k, t]) => `<span class="${k}"><i></i>${t} <b>${n[k].toLocaleString()}</b></span>`).join('')}`;

export const chart = (d: Numbers): string => {
  const l = d.each;
  const max = top(Math.max(...l.flatMap((x) => [x[1], x[2]])));
  const x = (i: number) => (l.length > 1 ? (i / (l.length - 1)) * 100 : 50);
  const y = (n: number) => 100 - (n / max) * 100;
  const mid = l[Math.floor((l.length - 1) / 2)]!;
  const sum = { p: d.views, b: d.bots };
  return `<section class="cdx lch"><h2>Day by day</h2><div class="lgd">${keys(`Last ${d.days} days`, sum)}</div><div class="lcw"><div class="lcy" aria-hidden="true">${[max, max / 2, 0].map((n) => `<span>${n.toLocaleString()}</span>`).join('')}</div><div class="lc" tabindex="0" role="img" aria-label="Visits day by day: ${sum.p} by people and ${sum.b} by AI assistants. Use the left and right keys to go through the days, or open the table below."><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="gr" d="M0 0H100M0 50H100M0 100H100"/>${LINES.map(
    ([k, , c]) =>
      `<path class="${k}" d="${l.map((e, i) => `${i ? 'L' : 'M'}${x(i).toFixed(2)} ${y(e[c]).toFixed(2)}`).join('')}"/>`,
  )
    .reverse()
    .join('')}</svg>${LINES.map(
    ([k, , c]) => `<i class="dt ${k}" style="left:100%;top:${y(l.at(-1)![c]).toFixed(1)}%"></i>`,
  )
    .reverse()
    .join(
      '',
    )}<div class="tip" hidden></div></div></div><div class="dyl"><span>${day(l[0]![0])}</span>${l.length > 10 ? `<span>${day(mid[0])}</span>` : ''}<span>Today</span></div><details class="tbv"><summary>Show as a table</summary><div><table><thead><tr><th scope="col">Day</th><th scope="col">People</th><th scope="col">AI assistants</th></tr></thead><tbody>${[
    ...l,
  ]
    .reverse()
    .map((e) => `<tr><th scope="row">${day(e[0], 1)}</th><td>${e[1]}</td><td>${e[2]}</td></tr>`)
    .join(
      '',
    )}</tbody></table></div></details><a class="txt dlb" href="/api/numbers.csv" download>Download the numbers</a></section>`;
};

let at = -1;
const point = (i: number) => {
  const box = $<HTMLElement>('.lc');
  const l = S.num?.each;
  const tip = box?.querySelector<HTMLElement>('.tip');
  if (!box || !l || !tip) return;
  at = Math.max(-1, Math.min(l.length - 1, i));
  const e = l[at];
  tip.hidden = !e;
  const d = S.num!;
  $('.lgd')!.innerHTML = e
    ? keys(day(e[0], 1), { p: e[1], b: e[2] })
    : keys(`Last ${d.days} days`, { p: d.views, b: d.bots });
  if (!e) return;
  const f = l.length > 1 ? at / (l.length - 1) : 0.5;
  const max = top(Math.max(...l.flatMap((x) => [x[1], x[2]])));
  tip.style.left = f * 100 + '%';
  tip.innerHTML = `${LINES.map(
    ([k, , c]) => `<i class="dt ${k}" style="top:${(100 - (e[c] / max) * 100).toFixed(1)}%"></i>`,
  )
    .reverse()
    .join('')}`;
};
const near = (e: PointerEvent) => {
  const box = el(e).closest?.<HTMLElement>('.lc');
  if (!box) {
    if (at >= 0) point(-1);
    return;
  }
  const r = box.getBoundingClientRect();
  point(Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * (S.num!.each.length - 1)));
};
app.addEventListener('pointermove', near);
app.addEventListener('pointerdown', near);
app.addEventListener('focusout', (e) => {
  if (el(e).matches?.('.lc')) point(-1);
});
app.addEventListener('keydown', (e) => {
  const n = ({ ArrowLeft: -1, ArrowRight: 1 } as Record<string, number>)[e.key];
  if (n && el(e).matches?.('.lc')) {
    e.preventDefault();
    point(at < 0 ? S.num!.each.length - 1 : Math.max(0, at + n));
  }
});
