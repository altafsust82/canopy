/* One picture: which point of it always stays in sight, and what is on it. */
import { spot } from '../../rules.ts';
import { $, app, el, esc } from '../dom.ts';
import { I, svg } from '../icons.ts';
import { S } from '../state.ts';
import { picHelp } from '../mind.ts';
import { called } from './photo.ts';

/** The picture that is open: -1 is the portrait or logo. */
export const picOf = (i: number): string => (i < 0 ? S.photo : S.work[i] || '');
/** A line to start from: the project it belongs to, or the name the file had. */
const idea = (w: string): string => S.story.find((x) => x.w === w)?.t || called(w);

export const picForm = (): string => {
  const F = S.form!;
  const i = F.i as number;
  const u = esc(picOf(i));
  const at = spot(F.v.at) || '50 50';
  const [x, y] = at.split(' ');
  const tip = idea(picOf(i));
  const see = (cls: string) =>
    `<i class="${cls}"><img alt="" src="${u}" style="object-position:${x}% ${y}%"></i>`;
  return `<h2 id="st" tabindex="-1">${i < 0 ? 'Your picture' : 'Photo ' + (i + 1)}</h2><p class="hint">Tap what must always be in sight, such as a face. Small screens cut the edges, never that point.</p><div class="fcs" data-fcs><img alt="" src="${u}" draggable="false"><b style="left:${x}%;top:${y}%" aria-hidden="true"></b><input type="range" min="0" max="100" value="${x}" data-fcx="0" aria-label="From left to right"><input type="range" min="0" max="100" value="${y}" data-fcx="1" aria-label="From top to bottom"></div><div class="fcp" aria-hidden="true">${see('')}${see('sq')}${see('wd')}</div><label class="nf hr"><span>What is on it?</span><textarea data-fm="d" rows="2" maxlength="160" placeholder="A blue bowl on a wooden table">${esc(F.v.d || '')}</textarea></label>${
    tip && !F.v.d
      ? `<div class="chips"><button data-pd="${esc(tip)}">${svg(I.plus, 18, 2.6)}<span>${esc(tip)}</span></button></div>`
      : ''
  }${picHelp()}<p class="hint">Read aloud to people who cannot see it. It also helps search engines.</p><p class="err" id="fx1" role="alert"></p>`;
};
/** Keeps what was chosen. The middle needs no note. */
export const savePic = (): void => {
  const F = S.form!;
  const w = picOf(F.i as number);
  const at = spot(F.v.at);
  const d = (F.v.d || '').replace(/\s+/g, ' ').trim();
  if (w && ((at && at !== '50 50') || d))
    S.pics[w] = { ...(at && at !== '50 50' ? { at } : {}), ...(d ? { d } : {}) };
  else delete S.pics[w];
};

/* only the dot and the small pictures move: nothing is drawn again while a finger is on it */
const move = (x: number, y: number): void => {
  const v = [x, y].map((n) => Math.max(0, Math.min(100, Math.round(n)))) as [number, number];
  S.form!.v.at = v.join(' ');
  const b = $('.fcs b');
  if (b) {
    b.style.left = v[0] + '%';
    b.style.top = v[1] + '%';
  }
  document.querySelectorAll<HTMLInputElement>('[data-fcx]').forEach((r, i) => (r.value = String(v[i])));
  document
    .querySelectorAll<HTMLElement>('.fcp img')
    .forEach((e) => (e.style.objectPosition = `${v[0]}% ${v[1]}%`));
};
const point = (e: PointerEvent, box: HTMLElement): void => {
  const r = box.querySelector('img')!.getBoundingClientRect();
  if (r.width) move(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100);
};
let held: HTMLElement | null = null;
app.addEventListener('pointerdown', (e) => {
  const box = el(e).closest<HTMLElement>('[data-fcs]');
  if (!box) return;
  held = box;
  point(e, box);
});
addEventListener('pointermove', (e) => {
  if (held?.isConnected) point(e, held);
});
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => (held = null));
app.addEventListener('input', (e) => {
  if (el(e).dataset.fcx === undefined) return;
  const l = [...document.querySelectorAll<HTMLInputElement>('[data-fcx]')].map((x) => +x.value);
  move(l[0]!, l[1]!);
});
