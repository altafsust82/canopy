/* A year of the page as a picture for stories: 1080 by 1920, only with numbers that Canopy really counted. */
import { esc, type Trouble } from '../dom.ts';
import { I, svg } from '../icons.ts';
import { api } from '../api.ts';
import { say } from '../say.ts';
import { S } from '../state.ts';
import { give } from '../hand.ts';
import { fit, flower, tone } from './poster.ts';

type Year = {
  year: number;
  views: number;
  taps: number;
  asked: number;
  booked: number;
  fans: number;
  claps: number;
  top: string;
  best: number;
  months: number[];
  first?: string;
};
const MONTH = 'January February March April May June July August September October November December'.split(
  ' ',
);
const W = 1080;
const H = 1920;

const paint = (d: Year, web: string): HTMLCanvasElement => {
  const c = document.createElement('canvas');
  const x = c.getContext('2d')!;
  const t = tone();
  c.width = W;
  c.height = H;
  const g = x.createLinearGradient(0, 0, W * 0.55, H);
  g.addColorStop(0, t.g2);
  g.addColorStop(0.38, t.g1);
  g.addColorStop(0.72, t.c);
  g.addColorStop(1, '#1c0510');
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
  /* the light of the card */
  const s = x.createRadialGradient(W * 0.9, 120, 0, W * 0.9, 120, 900);
  s.addColorStop(0, '#ffffff4d');
  s.addColorStop(1, '#ffffff00');
  x.fillStyle = s;
  x.fillRect(0, 0, W, H);
  x.fillStyle = '#2a0714';
  flower(x, 134, 196, 0.5, ['#7a0e3c', '#ffffff', '#2a0714']);
  const first = S.name.trim().split(/\s+/)[0] || S.job;
  const who = S.name.trim().length < 14 ? S.name.trim() : first;
  x.fillStyle = '#23060f';
  x.fillText(fit(x, `${who}${/s$/i.test(who) ? '’' : '’s'} ${d.year}`, W - 160, 124, 60), 80, 420);
  /* how the year went, month by month */
  const most = Math.max(...d.months, 1);
  const now = d.year === new Date().getFullYear() ? new Date().getMonth() : 11;
  d.months.forEach((n, i) => {
    const h = i > now ? 8 : Math.max(14, (n / most) * 210);
    x.fillStyle = i > now ? '#ffffff40' : n === most ? '#ffffff' : '#ffffff9e';
    x.beginPath();
    x.roundRect(80 + i * 78, 760 - h, 50, h, 25);
    x.fill();
  });
  x.fillStyle = '#fff';
  x.fillText(fit(x, d.views.toLocaleString('en-GB'), W - 160, 330, 120), 70, 1100);
  x.font = '500 50px HostG,sans-serif';
  x.letterSpacing = '-1.5px';
  x.fillText(d.views === 1 ? 'visit to my page' : 'visits to my page', 82, 1180);
  const rows = (
    [
      [d.asked, d.asked === 1 ? 'person wrote' : 'people wrote'],
      [d.booked, d.booked === 1 ? 'booking' : 'bookings'],
      [d.fans, d.fans === 1 ? 'new follower' : 'new followers'],
      [d.taps, d.taps === 1 ? 'tap' : 'taps'],
    ] as [number, string][]
  )
    .filter((r) => r[0] > 0)
    .slice(0, 3)
    .map(([n, w]): [string, string] => [n.toLocaleString('en-GB'), w]);
  if (d.top) rows.push([d.top, 'opened the most']);
  else if (d.best) rows.push([MONTH[d.best - 1]!, 'the best month']);
  let y = 1300;
  for (const [n, w] of rows.slice(0, 4)) {
    x.fillStyle = '#ffffff3d';
    x.fillRect(82, y - 62, W - 164, 2);
    x.fillStyle = '#fff';
    x.font = '500 42px HostG,sans-serif';
    x.letterSpacing = '-1px';
    const right = x.measureText(w).width;
    x.fillText(w, W - 82 - right, y);
    x.fillText(fit(x, n, W - 220 - right, 50, 30), 82, y);
    y += 104;
  }
  /* the address, white on the dark end */
  x.font = '600 42px HostG,sans-serif';
  x.letterSpacing = '-1px';
  const a = fit(x, web, W - 260, 42, 26);
  const w = x.measureText(a).width + 96;
  x.fillStyle = '#fff';
  x.beginPath();
  x.roundRect(80, H - 186, w, 98, 49);
  x.fill();
  x.fillStyle = '#23060f';
  x.fillText(a, 128, H - 122);
  return c;
};

let box: HTMLDialogElement | undefined;
let made: HTMLCanvasElement | undefined;
const show = async (y: number): Promise<void> => {
  const spot = box!.querySelector<HTMLElement>('.yrp')!;
  try {
    const d = (await api('GET', '/api/year?y=' + y)) as unknown as Year;
    await document.fonts.load('600 40px HostG');
    made = paint(d, S.page!.url.replace(/^https?:\/\//, ''));
    made.setAttribute('role', 'img');
    made.setAttribute(
      'aria-label',
      `Your ${y}: ${d.views} visits, ${d.asked} messages, ${d.booked} bookings`,
    );
    spot.replaceChildren(made);
    const from = Number(d.first) || y;
    const now = new Date().getFullYear();
    const years = Array.from({ length: Math.min(4, now - from + 1) }, (_, i) => now - i);
    box!.querySelector('.yrs')!.innerHTML =
      years.length > 1
        ? years.map((n) => `<button data-y="${n}" aria-pressed="${n === y}">${n}</button>`).join('')
        : '';
  } catch (e) {
    spot.innerHTML = `<p>${esc((e as Trouble).message)}</p>`;
  }
};
/** Shows the picture first, then gives it. */
export const yearCard = (): void => {
  if (!box) {
    box = document.createElement('dialog');
    box.className = 'yrd';
    box.setAttribute('aria-label', 'Your year as a picture');
    document.body.append(box);
    box.addEventListener('click', (e) => {
      const b = (e.target as Element).closest<HTMLElement>('button');
      if (e.target === box || b?.dataset.x) return box!.close();
      if (b?.dataset.y) return void show(Number(b.dataset.y));
      if (b?.dataset.g && made) {
        made.toBlob((p) => {
          if (p)
            give(p, `${S.page!.slug}-year.png`, 'Picture saved').catch(() =>
              say('That did not work. Try again.'),
            );
        }, 'image/png');
      }
    });
  }
  box.innerHTML = `<header><h2>Your year</h2><button class="ico" data-x="1" aria-label="Close">${svg(I.x, 22, 2.1)}</button></header><div class="yrp"><i class="sk"></i></div><div class="yrs" role="group" aria-label="Year"></div><button class="btn" data-g="1">Share or save it</button><p class="hint">Made for stories. Your own visits are not in it.</p>`;
  box.showModal();
  void show(new Date().getFullYear());
};
