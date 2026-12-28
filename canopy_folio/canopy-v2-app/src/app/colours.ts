/* Colours from somebody's own pictures: the strongest hues in their photo or logo, as a choice for the page. */
import { lch } from '../page/colour.ts';
import type { Trouble } from './dom.ts';
import { S } from './state.ts';
import { picture } from './share/poster.ts';
import { retool } from './tools.ts';
import { say } from './say.ts';

/** The strongest colours of some pixels (red, green, blue, see-through), different from each other. Most of it first. */
export const strongest = (px: ArrayLike<number>, most = 4): string[] => {
  /* how much of each hue there is, in 24 parts of the circle. Strong colours count more than dull ones. */
  const pile = Array.from({ length: 24 }, () => ({ n: 0, r: 0, g: 0, b: 0 }));
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3]! < 200) continue;
    const [r, g, b] = [px[i]!, px[i + 1]!, px[i + 2]!];
    if (Math.max(r, g, b) - Math.min(r, g, b) < 24) continue;
    const [l, c, h] = lch('#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join(''));
    if (c < 0.05 || l < 0.2 || l > 0.95) continue;
    const w = c * c;
    const p = pile[Math.floor((((h + 2 * Math.PI) % (2 * Math.PI)) / (2 * Math.PI)) * 24) % 24]!;
    p.n += w;
    p.r += r * w;
    p.g += g * w;
    p.b += b * w;
  }
  const all = pile.reduce((s, p) => s + p.n, 0);
  const out: number[] = [];
  for (const [i] of [...pile.entries()].sort((a, b) => b[1].n - a[1].n)) {
    if (!pile[i]!.n || pile[i]!.n < all * 0.04 || out.length === most) break;
    if (out.every((k) => Math.min(Math.abs(k - i), 24 - Math.abs(k - i)) > 1)) out.push(i);
  }
  return out.map((i) => {
    const p = pile[i]!;
    return (
      '#' +
      [p.r, p.g, p.b]
        .map((v) =>
          Math.round(v / p.n)
            .toString(16)
            .padStart(2, '0'),
        )
        .join('')
    );
  });
};

const look = (i: CanvasImageSource): Uint8ClampedArray => {
  const c = document.createElement('canvas');
  c.width = c.height = 72;
  const x = c.getContext('2d', { willReadFrequently: true })!;
  x.drawImage(i, 0, 0, 72, 72);
  return x.getImageData(0, 0, 72, 72).data;
};
const HUES: [number, string][] = [
  [0.35, 'Rose'],
  [0.75, 'Red'],
  [1.2, 'Copper'],
  [1.95, 'Gold'],
  [2.75, 'Green'],
  [3.6, 'Sea'],
  [4.6, 'Sky'],
  [5.3, 'Violet'],
  [5.95, 'Purple'],
  [7, 'Rose'],
];
export const hueName = (c: string): string => {
  const [, c1, h] = lch(c);
  const a = (h + 2 * Math.PI) % (2 * Math.PI);
  return c1 < 0.03 ? 'Grey' : HUES.find((x) => a < x[0])![1];
};

let from = '';
/** Looks at the photo and the first work picture, once. */
export const ownColours = async () => {
  const l = [S.photo, ...S.work.slice(0, 2)].filter(Boolean);
  if (!l.length || from === l.join()) return;
  from = l.join();
  const got: string[] = [];
  for (const u of l) {
    try {
      got.push(...strongest(look(await picture(u)), 3));
    } catch {}
  }
  S.pals = apart(got);
  if (S.pals.length && S.step === 'look' && S.tool === 'tone') retool();
};
const apart = (l: string[]) => {
  const out: string[] = [];
  for (const c of l) {
    const h = lch(c)[2];
    if (out.every((o) => Math.abs(Math.atan2(Math.sin(lch(o)[2] - h), Math.cos(lch(o)[2] - h))) > 0.35))
      out.push(c);
  }
  return out.slice(0, 4);
};
/** A logo: only its colours are used, the file stays on the device. */
export const logo = async (f?: Blob): Promise<string> => {
  if (!f) return '';
  try {
    const l = strongest(look(await createImageBitmap(f)));
    if (!l.length) {
      say('That picture is black, white or grey. Try Ink.');
      return '';
    }
    S.pals = apart([...l, ...(S.pals || [])]);
    return l[0]!;
  } catch (e) {
    say(
      (e as Trouble).name === 'InvalidStateError'
        ? 'That file did not open as a picture.'
        : 'That did not work.',
    );
    return '';
  }
};
