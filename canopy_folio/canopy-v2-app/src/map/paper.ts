/* The map as a drawing somebody can keep: letters stay letters, and it stays sharp at any size. */
import type { Seen, World } from './main.ts';

type Now = {
  w: number;
  h: number;
  W: World;
  seen: Seen[];
  mid: Seen;
  has: (i: number) => boolean;
  size: (i: number) => number;
  tint: Record<string, string>;
  back: string;
};
const X = (t: string) =>
  t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const n1 = (v: number) => v.toFixed(1);

export const drawing = ({ w, h, W, seen, mid, has, size, tint, back }: Now): string => {
  const all = W.dots.map((_, i) => i).filter(has);
  const took: number[][] = [[mid.x - 36, mid.y - 36, mid.x + 36, mid.y + 36]];
  const names = [...all]
    .sort((a, b) => seen[b]!.z - seen[a]!.z)
    .filter((i) => {
      const q = seen[i]!;
      const half = Math.min(26, W.dots[i]!.t.length) * 3.4 + 4;
      const y = q.y + (size(i) / 2) * q.s + 2;
      const r = [q.x - half, y, q.x + half, y + 18];
      if (
        r[0]! < 0 ||
        r[2]! > w ||
        took.some((t) => t[0]! < r[2]! && t[2]! > r[0]! && t[1]! < r[3]! && t[3]! > r[1]!)
      )
        return false;
      took.push(r);
      return true;
    });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.round(w)} ${Math.round(h)}" width="${Math.round(w)}" height="${Math.round(h)}" font-family="Host Grotesk,Segoe UI,Helvetica,Arial,sans-serif"><title>${X(W.n)}</title><defs><radialGradient id="b" cx=".5" cy=".5" r=".7"><stop stop-color="${X(back)}" stop-opacity=".55"/><stop offset="1" stop-color="#1b0710"/></radialGradient></defs><rect width="100%" height="100%" fill="#1b0710"/><rect width="100%" height="100%" fill="url(#b)"/><g stroke="#fff" fill="none">${W.ties
    .filter((t) => has(t[0]) && has(t[1]))
    .map(
      ([a, b, n]) =>
        `<line x1="${n1(seen[a]!.x)}" y1="${n1(seen[a]!.y)}" x2="${n1(seen[b]!.x)}" y2="${n1(seen[b]!.y)}" stroke-width="${n1(0.8 + n * 0.45)}" opacity=".3"/>`,
    )
    .join('')}${all
    .map(
      (i) =>
        `<line x1="${n1(mid.x)}" y1="${n1(mid.y)}" x2="${n1(seen[i]!.x)}" y2="${n1(seen[i]!.y)}" opacity=".1"/>`,
    )
    .join('')}</g>${[...all]
    .sort((a, b) => seen[a]!.z - seen[b]!.z)
    .map(
      (i) =>
        `<circle cx="${n1(seen[i]!.x)}" cy="${n1(seen[i]!.y)}" r="${n1((size(i) / 2) * seen[i]!.s)}" fill="${tint[W.dots[i]!.g]}" opacity="${n1(Math.min(1, 0.75 + seen[i]!.z * 0.25))}"/>`,
    )
    .join(
      '',
    )}<circle cx="${n1(mid.x)}" cy="${n1(mid.y)}" r="29" fill="${X(back)}" stroke="#fff" stroke-width="3"/><text x="${n1(mid.x)}" y="${n1(mid.y + 9)}" text-anchor="middle" font-size="26" font-weight="600" fill="#fff">${X((W.n.match(/[\p{L}\p{N}]/u) || ['•'])[0]!.toUpperCase())}</text><g font-size="13" font-weight="500" fill="#fff" text-anchor="middle">${names
    .map((i) => {
      const t = W.dots[i]!.t;
      return `<text x="${n1(seen[i]!.x)}" y="${n1(seen[i]!.y + (size(i) / 2) * seen[i]!.s + 15)}">${X(t.length > 26 ? t.slice(0, 25).trimEnd() + '…' : t)}</text>`;
    })
    .join('')}</g></svg>`;
};
