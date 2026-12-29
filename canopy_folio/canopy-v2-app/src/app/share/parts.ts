/* Pictures for the parts of a page: what other apps show when somebody shares one service instead of the whole page. */
import { api } from '../api.ts';
import { S } from '../state.ts';
import { shown } from '../page.ts';
import type { SharePart } from '../types.ts';
import { fit, flower, picture, tone, wash } from './poster.ts';

/** Words over as many lines as needed, at most three, as large as fits. */
const rows = (x: CanvasRenderingContext2D, t: string, w: number): { l: string[]; s: number } => {
  for (let s = 108; ; s -= 6) {
    x.font = `600 ${s}px HostG,sans-serif`;
    x.letterSpacing = -s * 0.045 + 'px';
    const l: string[] = [];
    for (const v of t.trim().split(/\s+/)) {
      const last = l.at(-1);
      if (last !== undefined && x.measureText(last + ' ' + v).width <= w) l[l.length - 1] = last + ' ' + v;
      else l.push(v);
    }
    const ok = l.length <= 3 && l.every((r) => x.measureText(r).width <= w);
    if (ok || s <= 48) return { l: ok ? l : [...l.slice(0, 2), l.slice(2).join(' ')], s };
  }
};

export const partCard = async (p: SharePart): Promise<HTMLCanvasElement> => {
  await document.fonts.load('600 40px HostG');
  const [W, H] = [1200, 630];
  const c = document.createElement('canvas');
  const x = c.getContext('2d')!;
  const t = tone();
  c.width = W;
  c.height = H;
  wash(x, W, H, t.c, t.g1, t.g2);
  const photo = p.w || S.photo || shown().work[0];
  let w = 1070;
  if (photo) {
    const i = await picture(photo);
    const [bw, bh] = [400, 530];
    const z = Math.max(bw / i.width, bh / i.height);
    w = 630;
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
  }
  /* whose it is, small and at the top */
  flower(x, 94, 112, 0.24, ['#ff8fb0', '#ffc48c', '#ffffff']);
  x.fillStyle = '#fff';
  x.fillText(fit(x, S.name.trim(), w - 100, 38, 24), 152, 102);
  /* what it is, large and at the bottom */
  const { l, s } = rows(x, p.t, w);
  let y = H - (p.small ? 172 : 78) - (l.length - 1) * s;
  for (const r of l) {
    x.fillText(fit(x, r, w, s, 30), 60, y);
    y += s;
  }
  if (p.small) {
    const words = fit(x, p.small, w - 64, 38, 24);
    const wide = x.measureText(words).width + 60;
    x.fillStyle = '#ffffff';
    x.beginPath();
    x.roundRect(60, H - 122, wide, 72, 36);
    x.fill();
    x.fillStyle = t.c;
    x.fillText(words, 90, H - 73);
  }
  return c;
};

let busy = false;
/** Waits until nobody is tapping or scrolling: a picture for sharing is never worth a screen that stops. */
const quiet = () =>
  new Promise<void>((ok) =>
    'requestIdleCallback' in window
      ? requestIdleCallback(() => ok(), { timeout: 3000 })
      : setTimeout(ok, 120),
  );
/** Draws what is missing. It stops after `most` milliseconds and goes on the next time Canopy opens. */
export const partCards = async (most: number): Promise<void> => {
  /* drawn from what is on this screen, so only while that is what visitors see */
  if (busy || !S.page?.live || S.page.changed || !S.name) return;
  busy = true;
  const end = Date.now() + most;
  try {
    const l = ((await api('GET', '/api/parts')).parts as SharePart[]).filter((p) => !p.had);
    /* after publishing they are wanted at once. Otherwise they are drawn one by one, in quiet moments. */
    const calm = most > 1500;
    const next = async () => {
      for (let p = l.shift(); p && Date.now() < end; p = l.shift()) {
        if (calm) await quiet();
        const c = await partCard(p);
        const b = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/jpeg', 0.84));
        if (b) {
          await api('POST', `/api/partcard?key=${encodeURIComponent(p.key)}&sign=${p.sign}`, b);
        }
      }
    };
    await Promise.all(calm ? [next()] : [next(), next(), next()]);
  } catch {
    /* without them, the picture of the whole page is shown */
  } finally {
    busy = false;
  }
};
