/* The photo and pictures of work. */
import { job } from '../../page/library.ts';
import { $, type Trouble } from '../dom.ts';
import { S } from '../state.ts';
import { fill } from '../frame.ts';
import { fit, picture } from '../share/poster.ts';
import { keep, push, save, upload } from '../api.ts';
import { redo, words } from '../sheet.ts';
import { say } from '../say.ts';

export const face = () => `profiles/img/${(job(S.job) || {}).face || 'camila-reyemar'}-face.webp`;

/* The name a file had often says what is on it: "red-bowl-2.jpg". Names that a camera gives say nothing. */
const names = new Map<string, string>();
const named = (f: Blob): string => {
  const n = ('name' in f ? String(f.name) : '')
    .replace(/\.[^.]+$/, '')
    .replace(/[_\-.]+/g, ' ')
    .replace(/\s*\(?\d+\)?$/, '')
    .trim();
  return /^(img|dsc|dscf|pxl|photo|image|screenshot|whatsapp|signal|picture|untitled|unnamed|download|file)\b|\d{4,}|^[\da-f ]{12,}$/i.test(
    n,
  ) || !/\p{L}{3}/u.test(n)
    ? ''
    : n.charAt(0).toUpperCase() + n.slice(1, 80);
};
export const called = (u: string): string => names.get(u) || '';
export const renamed = (was: string, now: string): void => {
  const n = names.get(was);
  if (n) names.set(now, n);
};

export const photo = async (f?: Blob) => {
  if (!f) {
    return;
  }
  try {
    const b = await createImageBitmap(f);
    const z = Math.max(800 / b.width, 1000 / b.height);
    const c = document.createElement('canvas');
    c.width = 800;
    c.height = 1000;
    c.getContext('2d')!.drawImage(
      b,
      (800 - b.width * z) / 2,
      (1000 - b.height * z) / 2.6,
      b.width * z,
      b.height * z,
    );
    delete S.pics[S.photo];
    S.photo = c.toDataURL('image/jpeg', 0.84);
    const im = $('.pic img');
    if (im) {
      im.hidden = false;
      im.src = S.photo;
      $('.pic .cm')?.remove();
    }
    $('.nologo')?.classList.remove('nologo');
    if ($('.ph1 b')) {
      $('.ph1 b')!.textContent = words().add;
    }
    if (S.step === 'look') {
      const n = $('#tool .note');
      if (n) {
        n.textContent = words().note;
      }
    } else {
      save();
    }
    fill();
  } catch {
    say('That file did not open as a picture. Try a JPG or PNG.');
  }
};

export const works = async (l: Blob[]) => {
  let bad = 0;
  const room = 6 - S.work.length;
  for (const f of l.slice(0, room)) {
    try {
      const b = await createImageBitmap(f);
      const z = Math.min(1, 1200 / Math.max(b.width, b.height));
      const c = document.createElement('canvas');
      c.width = Math.round(b.width * z);
      c.height = Math.round(b.height * z);
      const x = c.getContext('2d')!;
      x.fillStyle = '#fff';
      x.fillRect(0, 0, c.width, c.height);
      x.drawImage(b, 0, 0, c.width, c.height);
      const u = c.toDataURL('image/jpeg', 0.82);
      S.work.push(u);
      if (named(f)) names.set(u, named(f));
    } catch {
      bad++;
    }
  }
  /* photos that came with a page from elsewhere are saved together with the rest of it */
  if (S.step === 'keep') {
    return;
  }
  redo('[data-f6]');
  $('.ctl')!.scrollTop = 1e4;
  fill();
  save();
  if (S.mark && S.user) {
    marks().catch((e: Trouble) => say(e.message));
  }
  if (bad) {
    say('One of those files did not open as a picture. Try a JPG or PNG.');
  } else if (l.length > room) {
    say('Six photos is the most for now.');
  }
};

/* a name on a picture: a copy is made for the page, the clean one stays private */
const signed1 = async (u: string, by: string) => {
  await document.fonts.load('600 40px HostG').catch(() => {});
  const i = await picture(u);
  const c = document.createElement('canvas');
  const x = c.getContext('2d')!;
  const W = (c.width = i.width);
  const H = (c.height = i.height);
  const s = Math.max(17, Math.min(W, H) * 0.052);
  const p = s * 0.95;
  x.drawImage(i, 0, 0);
  const g = x.createLinearGradient(0, H - s * 4, 0, H);
  g.addColorStop(0, '#00000000');
  g.addColorStop(1, '#0000008c');
  x.fillStyle = g;
  x.fillRect(0, H - s * 4, W, s * 4);
  x.fillStyle = '#fff';
  x.shadowColor = '#000a';
  x.shadowBlur = s * 0.35;
  const t = fit(x, '© ' + by, W - p * 2, s, 12);
  x.fillText(t, p, H - p);
  return c.toDataURL('image/jpeg', 0.86);
};

let marking: Promise<void> | null = null;

export const marks = () =>
  (marking ||= (async () => {
    try {
      await push();
      const by = S.name.trim();
      if (!by) {
        return;
      }
      if (S.markBy !== by) {
        S.marked = {};
        S.markBy = by;
      }
      let n = 0;
      for (const w of [...S.work]) {
        if (w.startsWith('/p/') && !S.marked[w]) {
          S.marked[w] = await upload(await signed1(w, by));
          n++;
        }
      }
      for (const k in S.marked) {
        if (!S.work.includes(k)) {
          delete S.marked[k];
        }
      }
      if (n) {
        fill();
        keep(true);
        await push();
      }
    } finally {
      marking = null;
    }
  })());
