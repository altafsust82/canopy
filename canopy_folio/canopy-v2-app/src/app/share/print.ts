/* A business card as a PDF for a printer: 85 by 55 mm, and 3 mm more on every side that is cut off. */
import { hue } from '../../page/index.ts';
import { S } from '../state.ts';
import { fit, flower, grid, wash } from './poster.ts';
import { pdf } from './pdf.ts';

export const MM = { w: 85, h: 55, bleed: 3 };
/* 600 dots per inch */
const DOT = 600 / 25.4;
const W = Math.round((MM.w + 2 * MM.bleed) * DOT);
const H = Math.round((MM.h + 2 * MM.bleed) * DOT);
const mm = (n: number) => n * DOT;
/* nothing that matters comes nearer to the cut than 5 mm */
const IN = mm(MM.bleed + 5);
const paper = () => {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  return [c, c.getContext('2d')!] as const;
};
const jpg = async (c: HTMLCanvasElement) =>
  new Uint8Array(
    await (await new Promise<Blob>((ok) => c.toBlob((b) => ok(b!), 'image/jpeg', 0.95))).arrayBuffer(),
  );

const front = () => {
  const [c, x] = paper();
  const t = hue(S.job, S.tone);
  wash(x, W, H, t.c, t.g1, t.g2);
  flower(x, mm(MM.bleed + 5) + mm(4), IN + mm(6.4), mm(9) / 382, ['#ffffff', '#ffffffb0', '#ffffffd9']);
  x.fillStyle = '#fff';
  const wide = W - 2 * IN;
  const n = S.name.trim();
  const words = n.split(/\s+/);
  const half = Math.ceil(words.length / 2);
  const rows =
    words.length > 1 && n.length > 11 ? [words.slice(0, half).join(' '), words.slice(half).join(' ')] : [n];
  let big = mm(11);
  for (const r of rows) {
    fit(x, r, wide, big, mm(4));
    big = Math.min(big, parseFloat(x.font.split(' ')[1]!));
  }
  let y = H - IN - mm(6.4) - (rows.length - 1) * big;
  for (const r of rows) {
    x.fillText(fit(x, r, wide, big, mm(3)), IN - big * 0.04, y);
    y += big;
  }
  x.fillText(
    fit(x, [S.job, S.town.trim()].filter(Boolean).join(', '), wide, mm(3.9), mm(2.6), 500),
    IN,
    H - IN,
  );
  return c;
};
const back = () => {
  const [c, x] = paper();
  x.fillStyle = '#fff';
  x.fillRect(0, 0, W, H);
  const q = H - 2 * IN;
  grid(x, S.page!.url, W - IN - q, IN, q, '#7a0e3c');
  const wide = W - 2 * IN - q - mm(4);
  const facts = [
    S.call && S.phone,
    S.mail && S.email,
    S.page!.url.replace(/^https?:\/\/(www\.)?/, ''),
  ].filter((v): v is string => !!v);
  x.textAlign = 'left';
  x.fillStyle = '#180b12';
  let y = H - IN;
  for (const f of facts.reverse()) {
    x.fillText(fit(x, f, wide, mm(3.5), mm(2.1), 500), IN, y);
    y -= mm(5.6);
  }
  const say = S.page!.cal?.on ? 'see and book' : 'see my page';
  fit(x, say, wide, mm(6.4), mm(3));
  x.fillText('Scan to', IN, IN + mm(4.4));
  x.fillText(say, IN, IN + mm(4.4) + parseFloat(x.font.split(' ')[1]!) * 1.08);
  return c;
};
export const cards = async (): Promise<Blob> => {
  await document.fonts.load('600 40px HostG');
  await document.fonts.load('500 40px HostG');
  const pages = [];
  for (const c of [front(), back()]) pages.push({ jpg: await jpg(c), w: W, h: H });
  return new Blob([pdf(pages, MM) as BlobPart], { type: 'application/pdf' });
};
