/* The poster and the picture with a QR code. */
import { CanopyQR } from '../../qr.ts';
import { hue } from '../../page/index.ts';
import { $ } from '../dom.ts';
import { PET } from '../icons.ts';
import { S } from '../state.ts';
import { PART } from '../../page/blocks.ts';
import { EXTRA } from '../extra.ts';

/* pictures drawn here: the QR poster, and the card people see when a link is shared */
export const tone = () => hue(S.job, S.tone);

export const QS: [string, () => [string, string, string]][] = [
  [
    'Page colour',
    () => {
      const t = tone();
      return [t.c, t.g1, t.g2];
    },
  ],
  ['Berry and amber', () => ['#9d0f45', '#f0326f', '#ffb26b']],
  ['Night', () => ['#25060f', '#3d0b1c', '#7a0e3c']],
  ['White, best for print', () => ['#ffffff', '#ffffff', '#ffffff']],
];

type Paper = CanvasRenderingContext2D;

const box = (x: Paper, a: number, b: number, w: number, h: number, r: number) => {
  x.beginPath();
  x.roundRect(a, b, w, h, r);
  x.fill();
};

export const flower = (x: Paper, cx: number, cy: number, s: number, c: [string, string, string]) => {
  x.save();
  x.translate(cx, cy);
  x.scale(s, s);
  (
    [
      [-41, c[0]],
      [41, c[1]],
      [0, c[2]],
    ] as [number, string][]
  ).forEach(([a, f]) => {
    x.save();
    x.rotate((a * Math.PI) / 180);
    x.fillStyle = f;
    x.fill(new Path2D(PET));
    x.restore();
  });
  x.restore();
};

export const wash = (x: Paper, w: number, h: number, c: string, g1: string, g2: string) => {
  x.fillStyle = c;
  x.fillRect(0, 0, w, h);
  for (const [k, a, b, r] of [
    [g2, 0.92, 0.04, 0.85],
    [g1, 0.02, 0.46, 0.8],
  ] as [string, number, number, number][]) {
    const g = x.createRadialGradient(w * a, h * b, 0, w * a, h * b, Math.max(w, h) * r);
    g.addColorStop(0, k);
    g.addColorStop(1, k + '00');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
  }
};

export const fit = (x: Paper, t: string, w: number, max: number, min: number, wt = 600) => {
  let s = max;
  do {
    x.font = wt + ' ' + s + 'px HostG,sans-serif';
    x.letterSpacing = -s * 0.045 + 'px';
    s -= 2;
  } while (s > min && x.measureText(t).width > w);
  if (x.measureText(t).width > w) {
    while (t.length > 3 && x.measureText(t + '…').width > w) {
      t = t.slice(0, -1);
    }
    t += '…';
  }
  return t;
};

/** A code with the petals in the middle, in a square. */
export const grid = (x: Paper, url: string, X: number, Y: number, Q: number, end: string) => {
  const M = CanopyQR(url);
  const n = M!.length;
  const u = Q / n;
  let m = Math.round(n * 0.25);
  if (m % 2 === 0) {
    m--;
  }
  const lo = (n - m) / 2;
  const hi = lo + m;
  const eye = (r: number, q: number) => (r < 7 && q < 7) || (r < 7 && q >= n - 7) || (r >= n - 7 && q < 7);
  const on = (r: number, q: number) =>
    r >= 0 &&
    q >= 0 &&
    r < n &&
    q < n &&
    M![r]![q] &&
    !eye(r, q) &&
    !(r >= lo && r < hi && q >= lo && q < hi);
  const g = x.createLinearGradient(X, Y, X + Q, Y + Q);
  g.addColorStop(0, '#180b12');
  g.addColorStop(1, end);
  x.fillStyle = g;
  for (let r = 0; r < n; r++) {
    for (let q = 0; q < n; q++) {
      if (on(r, q)) {
        const l = X + q * u;
        const t = Y + r * u;
        x.beginPath();
        x.arc(l + u / 2, t + u / 2, u * 0.5, 0, 7);
        x.fill();
        if (on(r, q + 1)) {
          x.fillRect(l + u / 2, t, u + 0.5, u);
        }
        if (on(r + 1, q)) {
          x.fillRect(l, t + u / 2, u, u + 0.5);
        }
      }
    }
  }
  for (const [q, r] of [
    [0, 0],
    [n - 7, 0],
    [0, n - 7],
  ]) {
    const l = X + q! * u;
    const t = Y + r! * u;
    x.fillStyle = '#180b12';
    x.beginPath();
    x.roundRect(l, t, 7 * u, 7 * u, 2.2 * u);
    x.roundRect(l + u, t + u, 5 * u, 5 * u, 1.4 * u);
    x.fill('evenodd');
    x.fillStyle = '#b3124f';
    box(x, l + 2 * u, t + 2 * u, 3 * u, 3 * u, 0.95 * u);
  }
  {
    const z = (m * u * 0.86) / 382;
    flower(x, X + Q / 2, Y + Q / 2 + 134 * z, z, ['#ff5c8a', '#ffb26b', '#b3124f']);
  }
};

/** `to`: another address with other small words, for an event. */
export const poster = (k: number, full: boolean, to?: { url: string; small: string }) => {
  const W = 1080;
  const H = 1440;
  const c = document.createElement('canvas');
  const white = k === 3;
  c.width = W;
  c.height = full ? H : 1080;
  const x = c.getContext('2d')!;
  const oy = full ? 150 : 0;
  const [a, b, d] = QS[k]![1]();
  if (full) {
    if (white) {
      x.fillStyle = '#fff';
      x.fillRect(0, 0, W, H);
    } else {
      wash(x, W, H, a, b, d);
    }
  }
  x.fillStyle = '#fff';
  box(x, 90, oy, 900, 1080, 100);
  const Q = 690;
  const Y = oy + 92;
  grid(
    x,
    to?.url || S.page!.url + (S.qp ? '#' + PART[S.qp] : ''),
    (W - Q) / 2,
    Y,
    Q,
    k === 0 ? a : '#7a0e3c',
  );
  x.textAlign = 'center';
  x.fillStyle = '#180b12';
  const N = fit(x, S.page!.draft.name || S.name, 780, 86, 40);
  x.fillText(N, W / 2, Y + Q + 148);
  x.fillStyle = '#5d4f57';
  x.font = '500 44px HostG,sans-serif';
  x.letterSpacing = '-1px';
  x.fillText(fit(x, to?.small || '@' + S.page!.slug, 780, 44, 28, 500), W / 2, Y + Q + 216);
  if (full) {
    x.fillStyle = white ? '#5d4f57' : '#fff';
    x.font = '500 34px HostG,sans-serif';
    x.letterSpacing = '-.5px';
    x.fillText(S.qp ? 'Scan for ' + EXTRA[S.qp].name.toLowerCase() : 'Scan to see my page', W / 2, 1340);
  }
  return c;
};

export const paint = async () => {
  try {
    await document.fonts.load('600 40px HostG');
  } catch {}
  const i = $('#qi');
  if (!i) {
    return;
  }
  const q = QS[S.qs]![1]();
  const s = $('.s-code');
  i.src = poster(S.qs, false).toDataURL('image/png');
  s!.style.setProperty('--qa', q[0]);
  s!.style.setProperty('--qb', q[1]);
  s!.style.setProperty('--qc', q[2]);
  s!.classList.toggle('lite', S.qs === 3);
  s!.classList.toggle('dk', S.qs !== 3);
  document.documentElement.classList.toggle('dark', S.qs !== 3);
  $<HTMLMetaElement>('meta[name=theme-color]')!.content = q[0];
};

export const picture = async (u: string) => {
  const i = new Image();
  i.src = u;
  await i.decode();
  return i;
};
