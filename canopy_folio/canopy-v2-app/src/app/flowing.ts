/* From where to what: bands that run from each post or website to the messages and bookings it led to. */
import { esc, num } from './dom.ts';

type Led = { t: string; msgs: number; books: number };
const [W, L, R, GAP, TOP] = [340, 132, 238, 12, 6];
/** Up to six sources. The rest is one band, so nothing is left out. Under two there is nothing to compare. */
export const flowing = (all: readonly Led[]): string => {
  const l = all.filter((x) => x.msgs + x.books > 0);
  if (l.length < 2) return '';
  const rest = l.slice(6);
  const rows = l.slice(0, 6).map((x) => ({ t: x.t, a: x.books, b: x.msgs }));
  if (rest.length)
    rows.push({
      t: `${rest.length} more`,
      a: rest.reduce((n, x) => n + x.books, 0),
      b: rest.reduce((n, x) => n + x.msgs, 0),
    });
  const sum = rows.reduce((n, x) => n + x.a + x.b, 0);
  const H = Math.max(170, rows.length * 42);
  const k = (H - GAP * (rows.length - 1)) / sum;
  const thick = (n: number) => n * k;
  const books = rows.reduce((n, x) => n + x.a, 0);
  const msgs = sum - books;
  const free = H - sum * k;
  /* the two ends on the right share the height in the same measure */
  let ya = TOP + (books && msgs ? free / 3 : free / 2);
  let yb = ya + thick(books) + free / 3;
  const ends = [
    ['Bookings', books, ya, 'a'],
    ['Messages', msgs, yb, 'b'],
  ] as const;
  const band = (y: number, z: number, n: number, c: string, words: string) => {
    const h = Math.max(thick(n), 1.5);
    const m = (L + R) / 2;
    return `<path class="${c}" d="M${L + 6} ${y.toFixed(1)}C${m} ${y.toFixed(1)} ${m} ${z.toFixed(1)} ${R - 6} ${z.toFixed(1)}v${h.toFixed(1)}C${m} ${(z + h).toFixed(1)} ${m} ${(y + h).toFixed(1)} ${L + 6} ${(y + h).toFixed(1)}z"><title>${esc(words)}</title></path>`;
  };
  let y = TOP;
  const cut = (t: string) => (t.length > 17 ? t.slice(0, 16).trimEnd() + '…' : t);
  const left = rows
    .map((x) => {
      const h = thick(x.a + x.b);
      const at = y;
      let o = '';
      if (x.a) o += band(y, ya, x.a, 'a', `${x.t}: ${x.a} ${x.a === 1 ? 'booking' : 'bookings'}`);
      ya += thick(x.a);
      if (x.b)
        o += band(y + thick(x.a), yb, x.b, 'b', `${x.t}: ${x.b} ${x.b === 1 ? 'message' : 'messages'}`);
      yb += thick(x.b);
      y += h + GAP;
      const c = at + h / 2;
      return `${o}<rect x="${L}" y="${at.toFixed(1)}" width="5" height="${Math.max(h, 2).toFixed(1)}" rx="2.500"/><text x="${L - 9}" y="${(c + 4.5).toFixed(1)}" text-anchor="end">${esc(cut(x.t))}</text>`;
    })
    .join('');
  const right = ends
    .filter((x) => x[1])
    .map(
      ([t, n, y, c]) =>
        `<rect class="${c}" x="${R - 5}" y="${y.toFixed(1)}" width="5" height="${Math.max(thick(n), 2).toFixed(1)}" rx="2.500"/><text x="${R + 9}" y="${(y + thick(n) / 2 - 2).toFixed(1)}"><tspan class="n">${num(n)}</tspan><tspan x="${R + 9}" dy="17">${n === 1 ? t.slice(0, -1) : t}</tspan></text>`,
    )
    .join('');
  return `<svg class="flw" viewBox="0 0 ${W} ${H + TOP * 2}" role="img" aria-label="${esc(`From ${rows.map((x) => x.t).join(', ')} to ${books} bookings and ${msgs} messages. The list below has every number.`)}">${left}${right}</svg>`;
};
