/* Changing the order of things by dragging or with the keyboard. */
import { $, app, el, kids } from './dom.ts';
import { S } from './state.ts';
import { fill } from './frame.ts';
import { redo } from './sheet.ts';
import { save } from './api.ts';
import { say } from './say.ts';

/* moving rows: drag the grip, or use the arrow keys on it */
/** The lists whose rows can be moved. */
type List = 'on' | 'more_' | 'story' | 'path' | 'badge';

const order = (n: List, a: number, b: number) => {
  if (a === b) {
    return;
  }
  const l = S[n] as unknown[];
  l.splice(b, 0, l.splice(a, 1)[0]);
  fill();
  save();
};

export const shift = (g: HTMLElement, n: number) => {
  const r = g.closest<HTMLElement>('.rw');
  const k = r!.parentElement!.dataset.srt as List;
  const i = +r!.dataset.i!;
  const j = i + n;
  if (j < 0 || j >= S[k].length) {
    return;
  }
  order(k, i, j);
  const y = $('.ctl')!.scrollTop;
  redo(`[data-srt="${k}"] [data-i="${j}"] .grip`);
  $('.ctl')!.scrollTop = y;
  say(`Now number ${j + 1} of ${S[k].length}`);
};

app.addEventListener('pointerdown', (e) => {
  const g = el(e).closest<HTMLElement>('[data-grip]');
  if (!g || e.button) {
    return;
  }
  e.preventDefault();
  g.focus({ preventScroll: true });
  const r = g.closest<HTMLElement>('.rw')!;
  const box = r.parentElement;
  const l = kids(box);
  const from = l.indexOf(r);
  const h = r.offsetHeight;
  const y0 = e.clientY;
  let to = from;
  try {
    g.setPointerCapture(e.pointerId);
  } catch {}
  r.classList.add('lift');
  box!.classList.add('moving');
  const mv = (q: { clientY: number }) => {
    const dy = Math.max(-from * h - 6, Math.min((l.length - 1 - from) * h + 6, q.clientY - y0));
    r.style.transform = `translateY(${dy}px) rotate(-1deg)`;
    to = Math.max(0, Math.min(l.length - 1, from + Math.round(dy / h)));
    l.forEach((x, i) => {
      if (x !== r) {
        x.style.transform =
          i > from && i <= to ? `translateY(${-h}px)` : i < from && i >= to ? `translateY(${h}px)` : '';
      }
    });
  };
  const up = () => {
    removeEventListener('pointermove', mv);
    removeEventListener('pointerup', up);
    removeEventListener('pointercancel', up);
    order(box!.dataset.srt as List, from, to);
    const y = $('.ctl')!.scrollTop;
    redo();
    $('.ctl')!.scrollTop = y;
  };
  addEventListener('pointermove', mv);
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);
});
