/* Stickers: choose one, then move it on the page with a finger, the mouse or the arrow keys. */
import { STICK_CSS, stickPic } from '../page/stick.ts';
import { STICK_MOST, STICKS, sticksOf, stickText, WORDY, type Stick } from '../sticks.ts';
import { $, app, el, esc } from './dom.ts';
import { fill } from './frame.ts';
import { I, svg } from './icons.ts';
import { say } from './say.ts';
import { S } from './state.ts';
import { save } from './api.ts';
import { retool } from './tools.ts';

const NAME: Record<string, string> = {
  ...{ star: 'Star', heart: 'Heart', smile: 'Smile', flower: 'Flower', bolt: 'Lightning', spark: 'Sparkle' },
  ...{ cherry: 'Cherries', eye: 'Eye', sun: 'Sun', swirl: 'Swirl', leaf: 'Leaf', cup: 'Cup', moon: 'Moon' },
  ...{ tape: 'Tape with words', burst: 'Burst with words', pill: 'Label with words' },
};
let at = -1;
const range = (k: 'x' | 'y' | 'r' | 's', words: string, lo: number, hi: number, v: number) =>
  `<label class="skr"><span>${words}</span><input type="range" min="${lo}" max="${hi}" value="${v}" data-skv="${k}"></label>`;

export const stickers = (): string => {
  const l = sticksOf(S.stick);
  if (at >= l.length) at = -1;
  const x = l[at];
  return `<details class="pss skd"${l.length || S.sko ? ' open' : ''} data-sko><summary>${svg('M4.500 6.500a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v7l-6 6h-7a2 2 0 0 1-2-2zM19.500 13.500h-4a2 2 0 0 0-2 2v4', 22, 1.9)}<b>Stickers</b>${l.length ? `<small>${l.length}</small>` : ''}</summary><style>${STICK_CSS}</style><p class="hint">Tap one, then drag it on your page.</p><div class="skg">${STICKS.map((k) => `<button data-skn="${k}" aria-label="${NAME[k]}"${l.length >= STICK_MOST ? ' disabled' : ''}>${stickPic(k)}</button>`).join('')}</div>${
    l.length
      ? `<div class="chips skl" role="group" aria-label="On your page">${l.map((s, i) => `<button data-skp="${i}" aria-pressed="${i === at}"><span>${esc(s.t || NAME[s.k]!)}</span></button>`).join('')}</div>`
      : ''
  }${
    x
      ? `${x.t ? `<label class="nf"><span>Words on it</span><input data-skt maxlength="16" value="${esc(x.t)}"></label>` : ''}<div class="skz">${range('s', 'Size', 8, 60, x.s)}${range('r', 'Turn', -180, 180, x.r)}${range('x', 'Left and right', 0, 100, x.x)}${range('y', 'Up and down', 0, 260, x.y)}</div><button class="txt rmv" data-skx>${svg(I.bin || I.x, 18, 2)}Remove it</button>`
      : ''
  }</details>`;
};

/* the sticker itself lives inside the picture of the page, which has a document of its own */
const shown = (i: number): HTMLElement[] =>
  [...document.querySelectorAll<HTMLElement>('.looks [data-look]')].flatMap((p) => [
    ...(p.shadowRoot?.querySelectorAll<HTMLElement>(`[data-sk="${i}"]`) || []),
  ]);
const paint = (i: number, x: Stick) => {
  for (const e of shown(i)) {
    e.style.left = x.x + '%';
    e.style.top = x.y + 'cqw';
    e.style.setProperty('--w', x.s + 'cqw');
    e.style.setProperty('--r', x.r + 'deg');
  }
};
const put = (l: Stick[], again = true) => {
  S.stick = stickText(l);
  save();
  if (again) {
    fill();
    mark();
  }
};
const mark = () => {
  document
    .querySelectorAll<HTMLElement>('.looks [data-look]')
    .forEach((p) =>
      p.shadowRoot
        ?.querySelectorAll('[data-sk]')
        .forEach((e) => e.classList.toggle('sel', (e as HTMLElement).dataset.sk === String(at))),
    );
};
const pickOne = (i: number) => {
  at = i;
  mark();
  retool();
};

app.addEventListener('click', (e) => {
  const b = el(e).closest<HTMLElement>('[data-skn],[data-skp],[data-skx]');
  if (!b) return;
  const l = sticksOf(S.stick);
  const d = b.dataset;
  if (d.skn) {
    const n = l.length;
    const wordy = WORDY.includes(d.skn);
    l.push({
      ...{ k: d.skn, x: [78, 22, 84, 16][n % 4]!, y: 14 + (n % 5) * 13, r: [-8, 10, 6, -12][n % 4]! },
      ...{
        s: wordy ? 26 : 18,
        ...(wordy ? { t: { tape: 'Hello', burst: 'New', pill: 'Open' }[d.skn] } : {}),
      },
    });
    at = n;
    S.sko = true;
    put(l);
    retool();
    say(`${NAME[d.skn]} added. Drag it on your page`);
  } else if (d.skp) pickOne(+d.skp === at ? -1 : +d.skp);
  else {
    l.splice(at, 1);
    at = -1;
    put(l);
    retool();
  }
});
app.addEventListener('input', (e) => {
  const t = el(e) as HTMLInputElement;
  const k = t.dataset.skv as 'x' | undefined;
  const l = sticksOf(S.stick);
  const x = l[at];
  if (!x || (!k && t.dataset.skt === undefined)) return;
  if (k) x[k] = +t.value;
  else x.t = t.value;
  if (k) paint(at, x);
  put(l, !k);
});

/* The page in the editor does not answer to taps, so the place of the finger says which sticker is meant. */
const under = (px: number, py: number): HTMLElement | undefined => {
  if (S.step !== 'look' || S.pub || !S.stick) return;
  for (const h of document.querySelectorAll<HTMLElement>('.looks .page[data-on=true] [data-look]')) {
    const v = h.closest('.page')!.getBoundingClientRect();
    if (px < v.left || px > v.right || py < v.top || py > v.bottom) continue;
    return [...(h.shadowRoot?.querySelectorAll<HTMLElement>('[data-sk]') || [])].reverse().find((s) => {
      const r = s.getBoundingClientRect();
      const more = Math.max(0, (44 - r.width) / 2);
      return px > r.left - more && px < r.right + more && py > r.top - more && py < r.bottom + more;
    });
  }
  return;
};
document.addEventListener(
  'touchstart',
  (e) => {
    const p = e.touches[0]!;
    if (e.touches.length === 1 && el(e).closest?.('.looks') && under(p.clientX, p.clientY))
      e.preventDefault();
  },
  { passive: false },
);
document.addEventListener('pointerdown', (e) => {
  const s = el(e).closest?.('.looks') ? under(e.clientX, e.clientY) : undefined;
  if (!s) return;
  const i = +s.dataset.sk!;
  const box = s.parentElement!.getBoundingClientRect();
  const l = sticksOf(S.stick);
  const x = l[i];
  if (!x || !box.width) return;
  const dx = e.clientX - (box.left + (x.x / 100) * box.width);
  const dy = e.clientY - (box.top + (x.y / 100) * box.width);
  at = i;
  mark();
  const go = (m: PointerEvent) => {
    x.x = Math.round(Math.max(0, Math.min(100, ((m.clientX - dx - box.left) / box.width) * 100)) * 10) / 10;
    x.y = Math.round(Math.max(0, Math.min(260, ((m.clientY - dy - box.top) / box.width) * 100)) * 10) / 10;
    paint(i, x);
  };
  const end = () => {
    removeEventListener('pointermove', go);
    removeEventListener('pointerup', end);
    removeEventListener('pointercancel', end);
    put(l);
    if (S.tool === 'shape' && $('#tool')) retool();
  };
  addEventListener('pointermove', go);
  addEventListener('pointerup', end);
  addEventListener('pointercancel', end);
});
