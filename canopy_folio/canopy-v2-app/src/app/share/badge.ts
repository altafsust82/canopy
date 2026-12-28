/* Sheets for the printer at an event: name badges, and a private slip for every guest. A4, eight on each sheet. */
import type { Seat1 } from '../types.ts';
import { fit, flower, grid } from './poster.ts';
import { pdf } from './pdf.ts';

const MM = { w: 210, h: 297, bleed: 0 };
/* 220 dots per inch: sharp for a code, and small enough for hundreds of guests */
const DOT = 220 / 25.4;
const mm = (n: number) => Math.round(n * DOT);
const ACROSS = 2;
const DOWN = 4;
/* 92 by 66 mm: fits the usual holders for 90 by 60 mm and larger once it is cut */
const [BW, BH] = [92, 66];
const [LEFT, TOP] = [(210 - ACROSS * BW) / 2, (297 - DOWN * BH) / 2];

const sheet = () => {
  const c = document.createElement('canvas');
  c.width = mm(210);
  c.height = mm(297);
  const x = c.getContext('2d')!;
  x.fillStyle = '#fff';
  x.fillRect(0, 0, c.width, c.height);
  /* where to cut */
  x.strokeStyle = '#b9aeb4';
  x.lineWidth = 1;
  for (let i = 0; i <= ACROSS; i++) line(x, LEFT + i * BW, TOP - 6, LEFT + i * BW, TOP + DOWN * BH + 6);
  for (let i = 0; i <= DOWN; i++) line(x, LEFT - 6, TOP + i * BH, LEFT + ACROSS * BW + 6, TOP + i * BH);
  return [c, x] as const;
};
const line = (x: CanvasRenderingContext2D, a: number, b: number, c: number, d: number) => {
  x.beginPath();
  x.moveTo(mm(a), mm(b));
  x.lineTo(mm(c), mm(d));
  x.stroke();
};
const PETALS: [string, string, string] = ['#ff5c8a', '#ffb26b', '#b3124f'];
type Draw = (x: CanvasRenderingContext2D, s: Seat1, X: number, Y: number) => void;

const oneBadge =
  (event: string): Draw =>
  (x, s, X, Y) => {
    const w = mm(BW);
    x.textAlign = 'left';
    x.fillStyle = '#7d0b36';
    x.fillText(fit(x, event, w - mm(12), mm(4.2), mm(3)), X + mm(6), Y + mm(10));
    const q = mm(27);
    grid(x, s.badge, X + w - q - mm(6), Y + mm(BH) - q - mm(6), q, '#7a0e3c');
    x.fillStyle = '#180b12';
    /* a long name takes two lines before it gets small */
    const words = s.name.split(' ');
    const half = Math.ceil(words.length / 2);
    const rows =
      words.length > 1 && s.name.length > 9
        ? [words.slice(0, half).join(' '), words.slice(half).join(' ')]
        : [s.name];
    let big = mm(12);
    for (const r of rows) {
      fit(x, r, w - mm(12), big, mm(5));
      big = Math.min(big, parseFloat(x.font.split(' ')[1]!));
    }
    let y = Y + mm(14) + big * 0.86;
    for (const r of rows) {
      x.fillText(fit(x, r, w - mm(12), big, mm(4)), X + mm(6) - big * 0.04, y);
      y += big * 0.98;
    }
    const side = w - q - mm(16);
    let foot = Y + mm(BH) - mm(7);
    x.fillStyle = '#4c3f46';
    for (const [t, wt] of [
      [s.firm, 600],
      [s.job, 500],
    ] as const) {
      if (!t) continue;
      x.fillText(fit(x, t, side, mm(4.4), mm(2.7), wt), X + mm(6), foot);
      foot -= mm(5.6);
    }
  };
const oneSlip =
  (event: string): Draw =>
  (x, s, X, Y) => {
    const q = mm(33);
    const side = mm(BW) - q - mm(15);
    x.textAlign = 'left';
    flower(x, X + mm(9.4), Y + mm(14), mm(9) / 382, PETALS);
    x.fillStyle = '#180b12';
    const n = fit(x, s.name, side, mm(6.4), mm(3.6));
    x.fillText(n, X + mm(6), Y + mm(24));
    const say = [
      'Your badge can lead',
      'to your own page.',
      'Scan this to make it.',
      'Only for you: do not',
      'show it to others.',
    ];
    say.forEach((t, i) => {
      x.fillStyle = i > 2 ? '#7d0b36' : '#4c3f46';
      fit(x, 'Your badge can lead to', side, mm(3.9), mm(2.8), i > 2 ? 600 : 500);
      x.fillText(t, X + mm(6), Y + mm(31) + i * mm(5));
    });
    x.fillStyle = '#4c3f46';
    x.fillText(fit(x, event, mm(BW) - mm(12), mm(3.2), mm(2.4), 500), X + mm(6), Y + mm(BH) - mm(5));
    grid(x, s.own, X + mm(BW) - q - mm(6), Y + mm(13), q, '#7a0e3c');
  };

const sheets = async (l: Seat1[], draw: Draw): Promise<Blob> => {
  await Promise.all(['500', '600'].map((w) => document.fonts.load(w + ' 40px HostG')));
  const out = [];
  for (let i = 0; i < l.length; i += ACROSS * DOWN) {
    const [c, x] = sheet();
    l.slice(i, i + ACROSS * DOWN).forEach((s, k) =>
      draw(x, s, mm(LEFT + (k % ACROSS) * BW), mm(TOP + Math.floor(k / ACROSS) * BH)),
    );
    const b = await new Promise<Blob>((ok) => c.toBlob((y) => ok(y!), 'image/jpeg', 0.9));
    out.push({ jpg: new Uint8Array(await b.arrayBuffer()), w: c.width, h: c.height });
  }
  return new Blob([pdf(out, MM) as BlobPart], { type: 'application/pdf' });
};
export const badges = (event: string, l: Seat1[]) => sheets(l, oneBadge(event));
/** Only for guests whose badge does not lead anywhere yet. */
export const slips = (event: string, l: Seat1[]) =>
  sheets(
    l.filter((s) => s.own),
    oneSlip(event),
  );
