/* A round picture with initials, in the colours of the page. */
import { hue } from '../../page/index.ts';
import { S } from '../state.ts';

export const initials = async (): Promise<Blob> => {
  await document.fonts.load('600 40px HostG');
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const x = c.getContext('2d')!;
  const t = hue(S.job, S.tone);
  const g = x.createLinearGradient(120, 60, 900, 980);
  g.addColorStop(0, t.g1);
  g.addColorStop(0.75, t.c);
  x.beginPath();
  x.arc(512, 512, 512, 0, 7);
  x.clip();
  x.fillStyle = t.c;
  x.fillRect(0, 0, 1024, 1024);
  x.globalAlpha = 0.6;
  x.fillStyle = g;
  x.fillRect(0, 0, 1024, 1024);
  x.globalAlpha = 1;
  const w = S.name.trim().split(/\s+/);
  const first = (s = '') => (s.match(/[\p{L}\p{N}]/u) || [''])[0]!.toUpperCase();
  const l = first(w[0]) + (w.length > 1 ? first(w.at(-1)) : '') || '•';
  x.fillStyle = '#fff';
  x.textAlign = 'center';
  x.font = `600 ${l.length > 1 ? 470 : 600}px HostG,sans-serif`;
  x.letterSpacing = '-24px';
  const m = x.measureText(l);
  x.fillText(l, 500, 512 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  return new Promise((ok) => c.toBlob((b) => ok(b!), 'image/png'));
};
