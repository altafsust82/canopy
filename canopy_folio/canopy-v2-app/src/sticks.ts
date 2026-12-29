/* Stickers on a page: which one, where, how it is turned, how large, and the words on it. Kept as one short line of text. */
export type Stick = { k: string; x: number; y: number; r: number; s: number; t?: string };
/** Those with words on them. */
export const WORDY = ['tape', 'burst', 'pill'];
export const STICKS = [
  'star',
  'heart',
  'smile',
  'flower',
  'bolt',
  'spark',
  'cherry',
  'eye',
  'sun',
  'swirl',
  'leaf',
  'cup',
  'moon',
  ...WORDY,
];
export const STICK_MOST = 12;
const near = (v: unknown, lo: number, hi: number, or: number): number => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(Math.max(lo, Math.min(hi, n)) * 10) / 10 : or;
};
/** x and y in hundredths of the width of the page, so they stay in place on every phone. */
export const sticksOf = (v: unknown): Stick[] =>
  (typeof v === 'string' ? v.slice(0, 2000).split(';') : [])
    .map((x) => x.split(','))
    .filter(([k]) => STICKS.includes(k!))
    .slice(0, STICK_MOST)
    .map(([k, x, y, r, s, t]) => {
      let words = '';
      try {
        words = decodeURIComponent(t || '')
          .replace(/[\p{Cc}\p{Cf}]/gu, '')
          .trim()
          .slice(0, 16);
      } catch {}
      return {
        ...{
          k: k!,
          x: near(x, 0, 100, 50),
          y: near(y, 0, 260, 30),
          r: near(r, -180, 180, 0),
          s: near(s, 8, 60, 18),
        },
        ...(WORDY.includes(k!) ? { t: words || 'Hello' } : {}),
      };
    });
export const stickText = (l: readonly Stick[]): string =>
  l.map((x) => [x.k, x.x, x.y, x.r, x.s, ...(x.t ? [encodeURIComponent(x.t)] : [])].join(',')).join(';');
