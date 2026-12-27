/* The picture to share. */
import { S } from '../state.ts';
import { fit, flower, picture, tone, wash } from './poster.ts';
import { shown } from '../page.ts';

export const shareCard = async () => {
  await document.fonts.load('600 40px HostG');
  const W = 1200;
  const H = 630;
  const c = document.createElement('canvas');
  const x = c.getContext('2d')!;
  const t = tone();
  c.width = W;
  c.height = H;
  wash(x, W, H, t.c, t.g1, t.g2);
  const p = S.photo || shown().work[0];
  const at = [S.job, S.town.trim()].filter(Boolean).join(', ');
  let w = 1060;
  if (p) {
    const i = await picture(p);
    const bw = 430;
    const bh = 530;
    const z = Math.max(bw / i.width, bh / i.height);
    w = 600;
    x.save();
    x.beginPath();
    x.roundRect(W - bw - 50, 50, bw, bh, 48);
    x.clip();
    x.fillStyle = '#fff';
    x.fillRect(W - bw - 50, 50, bw, bh);
    x.drawImage(
      i,
      W - bw - 50 + (bw - i.width * z) / 2,
      50 + (bh - i.height * z) * 0.3,
      i.width * z,
      i.height * z,
    );
    x.restore();
  } else {
    x.fillStyle = '#ffffff22';
    x.font = '600 760px HostG,sans-serif';
    x.textAlign = 'right';
    x.fillText((S.name.match(/[\p{L}\p{N}]/u) || [''])[0], W + 30, 560);
    x.textAlign = 'left';
  }
  flower(x, 112, 138, 0.36, ['#ff8fb0', '#ffc48c', '#ffffff']);
  x.fillStyle = '#fff';
  const words = S.name.trim().split(/\s+/);
  const two = words.length > 1 && S.name.length > 9;
  const rows = two
    ? [
        words.slice(0, Math.ceil(words.length / 2)).join(' '),
        words.slice(Math.ceil(words.length / 2)).join(' '),
      ]
    : [S.name.trim()];
  const big = rows.reduce((a, r) => {
    fit(x, r, w, p ? 104 : 128, 44);
    return Math.min(a, parseFloat(x.font.split(' ')[1]!));
  }, 128);
  let y = H - 140 - (rows.length - 1) * big * 0.98;
  for (const r of rows) {
    const s = fit(x, r, w, big, 40);
    x.fillText(s, 60, y);
    y += big * 0.98;
  }
  x.fillText(fit(x, at, w, 40, 24, 500), 62, H - 72);
  return c;
};
