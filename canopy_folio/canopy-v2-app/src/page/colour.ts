/* Colours are mixed in OKLCH: lightness, strength and hue the way people see them, so every hue is equally easy to read. */
import { job, profiles } from './library.ts';
import type { Tint } from './types.ts';

type RGB = [number, number, number];
const parts = (hex: string): RGB => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as RGB;
/* between the numbers on a screen and amounts of light */
const toLight = (v: number): number => {
  const x = v / 255;
  return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
};
const toScreen = (v: number): number =>
  Math.round(255 * Math.max(0, Math.min(1, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)));

/** A colour like #b3124f as [lightness, strength, hue]. */
export const lch = (colour: string): [number, number, number] => {
  const [r, g, b] = parts(colour).map(toLight) as RGB;
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(A, B), Math.atan2(B, A)];
};

/** The other way: lightness, strength and hue to a colour like #b3124f. */
export const hex = (light: number, strength: number, hue: number): string => {
  const a = strength * Math.cos(hue);
  const b = strength * Math.sin(hue);
  const l = (light + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (light - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (light - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return (
    '#' +
    [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ]
      .map((v) => toScreen(v).toString(16).padStart(2, '0'))
      .join('')
  );
};

/* the hues an owner can pick */
const TONE: Record<string, number> = {
  berry: 0.05,
  plum: 5.76,
  indigo: 4.92,
  blue: 4.42,
  teal: 3.42,
  forest: 2.62,
  amber: 0.85,
  ink: 0.3,
};

const tint = (h: number, strength: number): Tint => {
  const amber = h === 0.85;
  const glow = Math.max(strength, 0.5);
  return {
    h,
    c: hex(0.27, 0.066 * strength, h),
    soft: hex(0.966, 0.011 * strength, h),
    g1: hex(0.6, 0.17 * glow, amber ? 0.45 : h + 0.35),
    g2: hex(0.7, 0.13 * glow, amber ? 1.1 : h - 0.7),
  };
};

/** A colour of their own, from a logo or a photo. */
export const OWN = /^#[0-9a-f]{6}$/;
/** The colours of a page: the hue its owner picked, or else the one that suits the work. */
export const hue = (work: string, picked = ''): Tint => {
  const own = Object.hasOwn(TONE, picked) ? TONE[picked] : undefined;
  if (own !== undefined) return tint(own, picked === 'ink' ? 0.16 : 1);
  if (OWN.test(picked)) {
    /* only the hue is taken: how light and strong it is stays ours, so words on it are always easy to read */
    const [, strength, h] = lch(picked);
    const full = (h + 2 * Math.PI) % (2 * Math.PI);
    return strength < 0.03 ? tint(TONE.ink!, 0.16) : tint(full > 0.85 && full < 2.1 ? 0.85 : full, 1);
  }
  const strongest = (profiles().FV[job(work)?.tint || 'two-tabs'] || [])
    .filter((c) => /^#[0-9a-f]{6}$/i.test(c))
    .map(lch)
    .sort((a, b) => b[1] - a[1])[0];
  if (!strongest || strongest[1] <= 0.03) return tint(0.1, 0.25);
  const h = strongest[2];
  return tint(h > 0.85 && h < 2.1 ? 0.85 : h, 1); // yellow turns to mud when it is dark, so it leans to amber
};

/* ---- light and dark for the older designs: the same hue, turned over, and every colour moved until it is easy to read ---- */

const brightness = (colour: string): number => {
  const [r, g, b] = parts(colour).map(toLight) as RGB;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** How far apart two colours are. Text needs 4.5. */
export const ratio = (a: string, b: string): number => {
  const x = brightness(a);
  const y = brightness(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
/* makes a colour lighter or darker, a little at a time, until it stands out enough */
const reach = (colour: string, behind: string, enough: number, lighter: boolean): string => {
  let [l, c, h] = lch(colour);
  let out = colour;
  for (let i = 0; i < 60 && ratio(out, behind) < enough; i++) {
    l = Math.max(0, Math.min(1, l + (lighter ? 0.015 : -0.015)));
    out = hex(l, c * (l > 0.93 || l < 0.12 ? 0.4 : 1), h);
  }
  return out;
};

/** The colours of an older design in light or dark: [page, words, panel, accent, words on the accent, …]. */
export const pair = (v: string[], mode?: string): string[] => {
  if (!v.length || (mode !== 'light' && mode !== 'dark')) return v;
  const [page, words, , accent] = v as [string, string, string, string];
  const dark = mode === 'dark';
  if (brightness(page) < 0.2 === dark) return v;
  const [, strength, pageHue] = lch(page);
  const [, wordStrength, wordHue] = lch(words);
  const h = strength > 0.02 ? pageHue : wordStrength > 0.02 ? wordHue : lch(accent)[2];
  const some = Math.max(strength, wordStrength * 0.5);
  const back = dark ? hex(0.17, Math.min(0.045, some * 0.5), h) : hex(0.968, Math.min(0.022, some * 0.25), h);
  const text = dark
    ? hex(0.95, Math.min(0.03, wordStrength), wordHue)
    : hex(0.24, Math.min(0.07, wordStrength), wordHue);
  const panel = dark
    ? hex(0.235, Math.min(0.05, some * 0.55), h)
    : hex(0.925, Math.min(0.03, some * 0.35), h);
  const button = reach(accent, back, 3.2, dark);
  const onButton = ratio('#ffffff', button) >= 4.5 ? '#ffffff' : '#0c0c0c';
  return [
    back,
    reach(text, back, 9, dark),
    panel,
    ratio(onButton, button) < 4.5 ? reach(button, onButton, 4.5, onButton === '#0c0c0c') : button,
    onButton,
    ...v.slice(5),
  ];
};
