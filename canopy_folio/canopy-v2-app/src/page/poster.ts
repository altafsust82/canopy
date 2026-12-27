/* Names in tall Anton capitals: how wide a line will be, so the name fills the page and never leaves it. */

const wide = (line: string): number =>
  [...line].reduce((sum, c) => {
    if (/[MW]/.test(c)) return sum + 0.62;
    if (/[I1.,'’|!:]/.test(c)) return sum + 0.25;
    if (c === ' ') return sum + 0.2;
    return sum + (/[^\x00-\u024f]/.test(c) ? 1 : 0.47);
  }, 0);
const widest = (lines: string[]): number => Math.max(...lines.map(wide));

/** Tries every way to break the name into at most three lines, and keeps the one that comes out largest. */
export const lines = (name: string, width: number, largest: number): { l: string[]; s: number } => {
  const words = name.split(/\s+/);
  const gaps = Math.min(words.length - 1, 6);
  let best = [name];
  let most = 0;
  for (let breaks = 0; breaks < 1 << gaps; breaks++) {
    const l = [words[0]!];
    for (let i = 1; i < words.length; i++) {
      if (i <= 6 && (breaks >> (i - 1)) & 1) l.push(words[i]!);
      else l[l.length - 1] += ' ' + words[i];
    }
    if (l.length > 3) continue;
    const worth = Math.min(largest, width / widest(l)) * (1 - 0.17 * (l.length - 1));
    if (worth > most) {
      most = worth;
      best = l;
    }
  }
  return { l: best, s: Math.max(30, Math.min(largest, width / widest(best))) };
};
