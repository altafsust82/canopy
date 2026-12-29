/* The work map: dots in a space that turns, six shapes, one card. No library and no 3D card in the phone is needed:
   the lines are one small canvas, and every dot is a real button, so a keyboard and a screen reader reach it too. */
import { fan, cube, layers, sphere, spiral, web, type P, type Shape } from './shapes.ts';
import { drawing } from './paper.ts';

type Dot = { t: string; g: string; d?: string; u?: string; p?: string; y?: number };
export type World = {
  n: string;
  un: string;
  p?: string;
  base: string;
  dots: Dot[];
  ties: [number, number, number][];
  groups: Record<string, string>;
};
export const TINT: Record<string, string> = {
  work: '#ffb056',
  people: '#ff7fab',
  places: '#86d6c6',
  words: '#c9afff',
  offer: '#ffe08f',
  time: '#f3e4ea',
  nets: '#93c0ff',
};
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
const E = (t: string) =>
  t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const W: World = JSON.parse($('#wmd').textContent!);
const N = W.dots.length;
const stage = $('#stage');
const pen = document.createElement('canvas');
pen.setAttribute('aria-hidden', 'true');
$('#lines').replaceWith(pen);
const ink = pen.getContext('2d')!;
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const near: Set<number>[] = W.dots.map(() => new Set());
for (const [a, b] of W.ties) {
  near[a]!.add(b);
  near[b]!.add(a);
}
const most = Math.max(1, ...near.map((x) => x.size));

/* ---- the shapes ---- */
const SHAPES: [id: Shape, name: string][] = [
  ['sphere', 'Sphere'],
  ['spiral', 'Spiral'],
  ['cube', 'Cube'],
  ['fan', 'Fan'],
  ['web', 'Web'],
  ['layers', 'Layers'],
];
let shape: Shape = 'sphere';
const now: P[] = W.dots.map(() => [0, 0, 0]);
let goal: P[] = [];
const net = web(W.dots, W.ties);
let tilt = 0.2;
let gap = 0.85;
const place = () => {
  goal =
    shape === 'sphere'
      ? sphere(W.dots)
      : shape === 'spiral'
        ? spiral(W.dots)
        : shape === 'cube'
          ? cube(W.dots)
          : shape === 'fan'
            ? fan(W.dots)
            : shape === 'web'
              ? net.at
              : layers(W.dots, Object.keys(W.groups), gap);
};

/* ---- the camera ---- */
const HOME = { yaw: 0.5, pitch: 0.18, zoom: 1, x: 0, y: 0 };
const cam = { ...HOME };
let aim: Partial<typeof cam> | null = null;
let still = calm.matches || !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
let open = -1;
let over = -1;
let find = '';
const off = new Set<string>();
let w = 0;
let h = 0;
const turns = () => shape === 'sphere' || shape === 'spiral' || shape === 'cube';

/* ---- the dots ---- */
const size = (i: number) => 15 + 15 * Math.sqrt(near[i]!.size / most) + (W.dots[i]!.p ? 10 : 0);
const me = document.createElement('button');
me.className = 'wd me';
me.setAttribute('aria-label', W.n);
me.innerHTML = W.p
  ? `<img alt="" src="${E(W.p)}">`
  : `<b>${E((W.n.match(/[\p{L}\p{N}]/u) || ['•'])[0]!.toUpperCase())}</b>`;
stage.append(me);
const el = W.dots.map((d, i) => {
  const b = document.createElement('button');
  b.className = 'wd';
  b.dataset.i = String(i);
  b.style.setProperty('--t', TINT[d.g]!);
  b.style.setProperty('--s', size(i) + 'px');
  b.setAttribute('aria-label', `${d.t}, ${W.groups[d.g]}, ${near[i]!.size} linked`);
  b.innerHTML = `<i>${d.p ? `<img alt="" loading="lazy" src="${E(d.p)}">` : ''}</i><span>${E(d.t.length > 26 ? d.t.slice(0, 25).trimEnd() + '…' : d.t)}</span>`;
  stage.append(b);
  return b;
});
const wide = el.map(() => 0);
const has = (i: number) => {
  const d = W.dots[i]!;
  return !off.has(d.g);
};
const hot = (i: number) => {
  const at = over >= 0 ? over : open;
  if (at >= 0) return i === at || near[at]!.has(i);
  return !find || (W.dots[i]!.t + ' ' + (W.dots[i]!.d || '')).toLowerCase().includes(find);
};

const size2 = () => {
  const r = stage.getBoundingClientRect();
  w = r.width;
  h = r.height;
  const k = Math.min(2.5, devicePixelRatio || 1);
  pen.width = w * k;
  pen.height = h * k;
  ink.setTransform(k, 0, 0, k, 0, 0);
  el.forEach((b, i) => (wide[i] = b.lastElementChild!.getBoundingClientRect().width || 80));
  wake();
};

/* ---- one picture ---- */
export type Seen = { x: number; y: number; z: number; s: number };
let seen: Seen[] = [];
let mid: Seen = { x: 0, y: 0, z: 0, s: 1 };
const radius = () =>
  Math.min(
    w * (shape === 'fan' ? 0.47 : shape === 'layers' ? 0.35 : 0.41),
    h * (shape === 'spiral' ? 0.43 : shape === 'layers' ? 0.32 : 0.41),
  );
const project = (p: P): Seen => {
  const flat = shape === 'web' || shape === 'fan';
  const a = flat ? cam.yaw * 0.12 : cam.yaw;
  const b = shape === 'layers' ? 0.35 + tilt * 0.95 : flat ? 0 : cam.pitch;
  const x = p[0] * Math.cos(a) + p[2] * Math.sin(a);
  const z0 = p[2] * Math.cos(a) - p[0] * Math.sin(a);
  const y = p[1] * Math.cos(b) - z0 * Math.sin(b);
  const z = z0 * Math.cos(b) + p[1] * Math.sin(b);
  const s = 3.4 / (3.4 - z);
  const r = radius() * cam.zoom;
  return {
    x: w / 2 + cam.x + x * r * s,
    y: h / 2 + cam.y + y * r * s,
    z,
    s: s * (0.72 + 0.28 * Math.min(1.8, cam.zoom)),
  };
};
const middle = (): P =>
  shape === 'fan' ? [0, 0.62, 0.35] : shape === 'layers' ? [0, -gap * 1.12, 0] : [0, 0, 0];
let beat = 0;
const draw = () => {
  mid = project(middle());
  seen = now.map(project);
  ink.clearRect(0, 0, w, h);
  const one = over >= 0 ? over : open;
  if (shape === 'layers') {
    const g = Object.keys(W.groups).filter((k) => W.dots.some((d) => d.g === k) && !off.has(k));
    const all = Object.keys(W.groups).filter((k) => W.dots.some((d) => d.g === k));
    for (const k of g) {
      const y = (all.indexOf(k) - (all.length - 1) / 2) * ((gap * 2) / Math.max(1, all.length - 1));
      const c = (
        [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ] as const
      ).map((q) => project([q[0] * 0.98, y, q[1] * 0.98]));
      ink.beginPath();
      c.forEach((q, i) => (i ? ink.lineTo(q.x, q.y) : ink.moveTo(q.x, q.y)));
      ink.closePath();
      ink.globalAlpha = 0.09;
      ink.fillStyle = TINT[k]!;
      ink.fill();
      ink.globalAlpha = 0.4;
      ink.strokeStyle = TINT[k]!;
      ink.lineWidth = 1;
      ink.stroke();
    }
  }
  if (shape === 'cube') {
    ink.globalAlpha = 0.2;
    ink.strokeStyle = '#fff';
    ink.lineWidth = 1;
    const c = [0, 1, 2, 3, 4, 5, 6, 7].map((k) =>
      project([(k & 1 ? 1 : -1) * 0.74, (k & 2 ? 1 : -1) * 0.74, (k & 4 ? 1 : -1) * 0.74]),
    );
    for (let a = 0; a < 8; a++)
      for (const b of [1, 2, 4])
        if (!(a & b)) {
          ink.beginPath();
          ink.moveTo(c[a]!.x, c[a]!.y);
          ink.lineTo(c[a | b]!.x, c[a | b]!.y);
          ink.stroke();
        }
  }
  ink.strokeStyle = '#fff';
  for (let i = 0; i < N; i++) {
    if (!has(i) || (one >= 0 && one !== i) || shape === 'layers' || shape === 'spiral') continue;
    const a = seen[i]!;
    ink.globalAlpha = (one === i ? 0.5 : hot(i) ? 0.13 : 0.04) * (0.5 + (a.z + 1) / 2);
    ink.lineWidth = 1;
    ink.beginPath();
    ink.moveTo(mid.x, mid.y);
    ink.lineTo(a.x, a.y);
    ink.stroke();
  }
  for (const [i, j, n] of W.ties) {
    if (!has(i) || !has(j)) continue;
    const mine = one >= 0 && (one === i || one === j);
    if (one >= 0 && !mine) continue;
    const a = seen[i]!;
    const b = seen[j]!;
    ink.globalAlpha = mine ? 0.95 : hot(i) && hot(j) ? 0.24 + (a.z + b.z) * 0.08 : 0.06;
    ink.strokeStyle = mine ? TINT[W.dots[one === i ? j : i]!.g]! : '#fff';
    ink.lineWidth = (mine ? 1.4 : 0.8) + n * 0.45;
    ink.beginPath();
    ink.moveTo(a.x, a.y);
    ink.lineTo(b.x, b.y);
    ink.stroke();
  }
  ink.globalAlpha = 1;
  me.style.transform = `translate(${mid.x}px,${mid.y}px) translate(-50%,-50%) scale(${Math.min(1.5, mid.s)})`;
  me.style.zIndex = '200';
  el.forEach((b, i) => {
    const q = seen[i]!;
    const lit = hot(i);
    b.style.transform = `translate(${q.x}px,${q.y}px) translate(-50%,-50%) scale(${Math.max(0.4, Math.min(2.2, q.s)).toFixed(3)})`;
    b.style.zIndex = String(Math.round(q.z * 100) + 200 + (i === one ? 400 : 0));
    b.style.opacity = has(i) ? String(lit ? Math.min(1, 0.72 + q.z * 0.3) : 0.12) : '0';
  });
  if (!(beat++ % 9)) names();
};
/* only names that have room: nothing is written over anything else */
const names = () => {
  const one = over >= 0 ? over : open;
  const took: [number, number, number, number][] = [[mid.x - 38, mid.y - 38, mid.x + 38, mid.y + 38]];
  const rank = W.dots
    .map((_, i) => i)
    .filter((i) => has(i) && hot(i) && (i === one || seen[i]!.z > -0.15 || !turns()))
    .sort(
      (a, b) =>
        (b === one ? 1 : 0) - (a === one ? 1 : 0) ||
        seen[b]!.z * 3 + near[b]!.size - seen[a]!.z * 3 - near[a]!.size,
    );
  const show = new Set<number>();
  const cap = one >= 0 || find ? 40 : w < 700 ? 9 : 26;
  for (const i of rank) {
    if (show.size >= cap) break;
    const q = seen[i]!;
    const x = q.x - wide[i]! / 2 - 5;
    const y = q.y + (size(i) / 2) * q.s + 2;
    const r: [number, number, number, number] = [x, y, x + wide[i]! + 10, y + 21];
    if (r[0] < 2 || r[2] > w - 2 || r[3] > h) continue;
    if (took.some((t) => t[0] < r[2] && t[2] > r[0] && t[1] < r[3] && t[3] > r[1])) continue;
    took.push(r);
    show.add(i);
  }
  el.forEach((b, i) => b.classList.toggle('nm', show.has(i)));
};

/* ---- time ---- */
let on = 0;
let last = 0;
let quiet = 0;
let slow = 0;
const frame = (t: number) => {
  on = 0;
  const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
  if (last && t - last > 45 && t - last < 400) slow++;
  else slow = Math.max(0, slow - 0.4);
  last = t;
  let busy = false;
  const k = calm.matches ? 1 : 1 - Math.exp(-dt * 6.5);
  if (shape === 'web' && net.step(held)) busy = true;
  for (let i = 0; i < N; i++)
    for (const a of [0, 1, 2] as const) {
      const d = goal[i]![a] - now[i]![a];
      if (Math.abs(d) > 0.0015) busy = true;
      now[i]![a] += d * k;
    }
  if (aim) {
    let far = 0;
    for (const x of Object.keys(aim) as (keyof typeof cam)[]) {
      const d = aim[x]! - cam[x];
      far = Math.max(far, Math.abs(d) / (x === 'x' || x === 'y' ? 200 : 1));
      cam[x] += d * k;
    }
    if (far < 0.002) aim = null;
    busy = true;
  }
  if (!still && !hands.size && open < 0 && over < 0 && !find) {
    if (turns()) {
      cam.yaw += dt * 0.13;
      busy = true;
    }
  }
  draw();
  /* a phone that cannot keep up gets a picture that stands still */
  if (slow > 26 && !still) {
    stay(true);
    tell('It stands still now, to go easy on this device.');
  }
  quiet = busy ? 0 : quiet + 1;
  if (quiet < 12) wake();
  else names();
};
const wake = () => {
  if (!on) on = requestAnimationFrame(frame);
};
const go = () => {
  quiet = 0;
  if (!on) last = 0;
  wake();
};

/* ---- the card ---- */
const card = $('#wcd');
const TELL = $('#said');
let hush = 0;
const tell = (t: string) => {
  TELL.textContent = t;
  clearTimeout(hush);
  hush = window.setTimeout(() => (TELL.textContent = ''), 2800);
};
const out = (u: string) => (u.startsWith('/') ? '' : ' target="_blank" rel="noopener noreferrer"');
const pick = (i: number, focus = false) => {
  open = i;
  el.forEach((b, k) => b.classList.toggle('on', k === i));
  document.body.classList.toggle('cd', i >= 0);
  if (i < 0) {
    card.hidden = true;
    aim = { x: 0, y: 0, ...(turns() ? { pitch: HOME.pitch } : {}) };
    go();
    return;
  }
  const d = W.dots[i]!;
  const l = [...near[i]!].filter(has).sort((a, b) => near[b]!.size - near[a]!.size);
  card.innerHTML = `<button class="wx" data-w="shut" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>${d.p ? `<img alt="" src="${E(d.p)}">` : ''}<p class="wk" style="--t:${TINT[d.g]}">${E(W.groups[d.g]!)}${d.y ? ', ' + d.y : ''}</p><h2 tabindex="-1">${E(d.t)}</h2>${d.d && d.d !== String(d.y) ? `<p>${E(d.d)}</p>` : ''}${
    l.length
      ? `<h3>Linked to</h3><div class="wl2">${l
          .slice(0, 8)
          .map((k) => `<button data-to="${k}" style="--t:${TINT[W.dots[k]!.g]}">${E(W.dots[k]!.t)}</button>`)
          .join('')}</div>`
      : ''
  }<a class="wb" href="${E(d.u || '/' + W.un)}"${d.u ? out(d.u) : document.body.classList.contains('in') ? ' target="_blank" rel="noopener"' : ''}>${d.u ? (d.g === 'people' ? 'See their page' : 'Open it') : 'Ask about this'}</a>`;
  card.hidden = false;
  card.scrollTop = 0;
  const [x, y, z] = goal[i]!;
  if (turns()) {
    const to = -Math.atan2(x, z);
    const turn = Math.round((cam.yaw - to) / (2 * Math.PI)) * 2 * Math.PI;
    aim = { yaw: to + turn - 0.5, pitch: Math.max(-1.1, Math.min(1.1, Math.atan2(y, Math.hypot(x, z)))) };
  } else aim = {};
  /* keep the chosen dot clear of the card */
  if (w > 900) aim.x = -170;
  else aim.y = -h * 0.16;
  if (!turns()) {
    const q = project(goal[i]!);
    aim.x = cam.x + (w > 900 ? w / 2 - 170 : w / 2) - q.x;
    aim.y = cam.y + (w > 900 ? h / 2 : h * 0.3) - q.y;
  }
  if (focus) card.querySelector<HTMLElement>('h2')!.focus({ preventScroll: true });
  go();
};

/* ---- fingers, mouse and keys ---- */
const hands = new Map<number, { x: number; y: number }>();
let held = -1;
let moved = 0;
let span = 0;
stage.addEventListener('pointerdown', (e) => {
  hands.set(e.pointerId, { x: e.clientX, y: e.clientY });
  moved = 0;
  aim = null;
  span = 0;
  const b = (e.target as HTMLElement).closest<HTMLElement>('.wd[data-i]');
  held = shape === 'web' && b ? +b.dataset.i! : -1;
  go();
});
addEventListener('pointermove', (e) => {
  const p = hands.get(e.pointerId);
  if (!p) return;
  const dx = e.clientX - p.x;
  const dy = e.clientY - p.y;
  p.x = e.clientX;
  p.y = e.clientY;
  moved += Math.abs(dx) + Math.abs(dy);
  if (moved > 6 && !stage.hasPointerCapture(e.pointerId)) stage.setPointerCapture(e.pointerId);
  if (hands.size > 1) {
    const [a, b] = [...hands.values()];
    const far = Math.hypot(a!.x - b!.x, a!.y - b!.y);
    if (span) zoom(far / span);
    span = far;
  } else if (held >= 0) {
    const r = radius() * cam.zoom;
    net.move(held, dx / r, dy / r);
  } else if (turns()) {
    cam.yaw += dx * 0.0062;
    cam.pitch = Math.max(-1.3, Math.min(1.3, cam.pitch - dy * 0.0062));
  } else {
    cam.x += dx;
    cam.y += dy;
  }
  go();
});
const up = (e: PointerEvent) => {
  hands.delete(e.pointerId);
  held = -1;
  span = 0;
  go();
};
addEventListener('pointerup', up);
addEventListener('pointercancel', up);
const zoom = (by: number) => {
  cam.zoom = Math.max(0.6, Math.min(3.2, cam.zoom * by));
  go();
};
stage.addEventListener(
  'wheel',
  (e) => {
    /* inside another website the page itself keeps the wheel, unless Ctrl is held */
    if (document.body.classList.contains('in') && !e.ctrlKey) return;
    e.preventDefault();
    zoom(Math.exp(-e.deltaY * 0.0014));
  },
  { passive: false },
);
stage.addEventListener('pointerover', (e) => {
  if (e.pointerType !== 'mouse' || hands.size) return;
  const b = (e.target as HTMLElement).closest<HTMLElement>('.wd[data-i]');
  over = b ? +b.dataset.i! : -1;
  go();
});
stage.addEventListener('pointerleave', () => {
  over = -1;
  go();
});
stage.addEventListener('focusin', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('.wd[data-i]');
  if (b && b.matches(':focus-visible')) {
    over = +b.dataset.i!;
    go();
  }
});
stage.addEventListener('focusout', () => {
  over = -1;
  go();
});
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && open >= 0) pick(-1);
  if ((e.target as HTMLElement).tagName === 'INPUT') return;
  if (e.key === '+' || e.key === '=') zoom(1.2);
  else if (e.key === '-') zoom(1 / 1.2);
  else if (/^Arrow/.test(e.key) && (e.target as HTMLElement).closest('#stage')) {
    e.preventDefault();
    aim = null;
    const x = e.key === 'ArrowLeft' ? 1 : e.key === 'ArrowRight' ? -1 : 0;
    const y = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0;
    if (turns()) {
      cam.yaw += x * 0.2;
      cam.pitch = Math.max(-1.3, Math.min(1.3, cam.pitch - y * 0.2));
    } else {
      cam.x += x * 40;
      cam.y += y * 40;
    }
    go();
  }
});

/* ---- the buttons ---- */
const stay = (v: boolean) => {
  still = v;
  const b = $('[data-w=still]');
  b.setAttribute('aria-pressed', String(v));
  b.setAttribute('aria-label', v ? 'Let it move' : 'Stop moving');
  b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${v ? 'M8.500 6l9 6-9 6z' : 'M9 6v12M15 6v12'}" fill="${v ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
};
const bar = $('#wvw');
const views = () => {
  bar.innerHTML =
    SHAPES.map(([k, n]) => `<button data-v="${k}" aria-pressed="${k === shape}">${n}</button>`).join('') +
    (shape === 'web' ? '<button data-w="again" class="wag">Settle again</button>' : '');
  $('#wly').hidden = shape !== 'layers';
};
const groups = () => {
  $('#wfl').innerHTML = Object.entries(W.groups)
    .map(([k, n]) => [k, n, W.dots.filter((d) => d.g === k).length] as const)
    .filter((x) => x[2])
    .map(
      ([k, n, c]) =>
        `<button data-g="${k}" aria-pressed="${!off.has(k)}" style="--t:${TINT[k]}"><i></i>${n}<small>${c}</small></button>`,
    )
    .join('');
};
const count = () => {
  const l = W.dots.filter((_, i) => has(i)).length;
  const t = W.ties.filter((x) => has(x[0]) && has(x[1])).length;
  $('#wmn').textContent = `${l} ${l === 1 ? 'thing' : 'things'}, ${t} ${t === 1 ? 'link' : 'links'}`;
};
const save = (name: string, b: Blob) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(b);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
};
const paper = () =>
  drawing({
    w,
    h,
    W,
    seen,
    mid,
    has,
    size,
    tint: TINT,
    back: getComputedStyle(document.body).getPropertyValue('--c').trim() || '#3b1022',
  });
const menu = $('#wmo');
const more = (v: boolean) => {
  menu.hidden = !v;
  $('[data-w=more]').setAttribute('aria-expanded', String(v));
};
const best = near.reduce((a, x, i) => (x.size > near[a]!.size ? i : a), 0);
if (near[best]!.size > 1)
  menu.insertAdjacentHTML(
    'afterbegin',
    `<button data-to="${best}"><small>Linked the most</small>${E(W.dots[best]!.t)}, ${near[best]!.size} links</button>`,
  );
const DO: Record<string, () => void> = {
  still: () => {
    stay(!still);
    go();
  },
  in: () => zoom(1.3),
  out: () => zoom(1 / 1.3),
  reset: () => {
    pick(-1);
    aim = { ...HOME, yaw: cam.yaw };
    find = '';
    $<HTMLInputElement>('#wq').value = '';
    off.clear();
    groups();
    count();
    go();
  },
  full: () => {
    const m = document.querySelector('main')!;
    if (document.fullscreenElement) void document.exitFullscreen();
    else if (m.requestFullscreen)
      m.requestFullscreen().catch(() => tell('This browser keeps it in the page.'));
    else tell('This browser keeps it in the page.');
  },
  more: () => more(!!menu.hidden),
  svg: () => save(W.un + '-map.svg', new Blob([paper()], { type: 'image/svg+xml' })),
  png: () => {
    const i = new Image();
    i.onload = () => {
      const c = document.createElement('canvas');
      c.width = w * 2;
      c.height = h * 2;
      c.getContext('2d')!.drawImage(i, 0, 0, c.width, c.height);
      c.toBlob((b) => b && save(W.un + '-map.png', b));
    };
    i.onerror = () => tell('That did not work. Try the drawing.');
    i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(paper());
  },
  embed: () => {
    const t = `<iframe src="${W.base}/map?in=1" title="The world of ${E(W.n)}" width="100%" height="620" style="border:0;border-radius:24px" loading="lazy"></iframe>`;
    navigator.clipboard?.writeText(t).then(
      () => tell('Copied. Paste it into your website.'),
      () => prompt('Copy these words into your website', t),
    ) ?? prompt('Copy these words into your website', t);
  },
  list: () => {
    const l = $('#wls');
    l.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' });
    l.tabIndex = -1;
    l.focus({ preventScroll: true });
  },
  shut: () => {
    const i = open;
    pick(-1);
    el[i]?.focus({ preventScroll: true });
    over = -1;
  },
  again: () => {
    net.shake();
    go();
  },
};
document.addEventListener('click', (e) => {
  const t = (e.target as HTMLElement).closest<HTMLElement>('button,a');
  if (!menu.hidden && !t?.closest('#wmo,[data-w=more]')) more(false);
  if (!t) {
    if ((e.target as HTMLElement).closest('#stage') && moved < 6 && open >= 0) pick(-1);
    return;
  }
  const { w: a, v, g, i, to } = t.dataset;
  if (a) {
    DO[a]!();
    if (t.closest('#wmo')) more(false);
  } else if (v) {
    shape = v as Shape;
    if (shape === 'web') net.shake();
    place();
    views();
    pick(-1);
    bar.querySelector<HTMLElement>(`[data-v=${v}]`)!.focus({ preventScroll: true });
    aim = { ...HOME, yaw: turns() ? HOME.yaw : shape === 'layers' ? 0.72 : 0 };
    go();
  } else if (g) {
    if (off.has(g)) off.delete(g);
    else off.add(g);
    t.setAttribute('aria-pressed', String(!off.has(g)));
    if (open >= 0 && !has(open)) pick(-1);
    el.forEach((b, k) => (b.hidden = !has(k)));
    count();
    go();
  } else if (to) {
    more(false);
    over = -1;
    pick(+to, true);
  } else if (i && moved < 6) {
    over = -1;
    pick(open === +i ? -1 : +i, e.detail === 0);
  } else if (t === me && moved < 6) DO.reset!();
});
$('#wq').addEventListener('input', (e) => {
  const v = (e.target as HTMLInputElement).value.trim().toLowerCase();
  find = v;
  if (open >= 0) pick(-1);
  const i = W.dots.findIndex((d) => d.t.toLowerCase() === v);
  if (i >= 0 && has(i)) {
    find = '';
    pick(i);
  }
  go();
});
$('#wq').addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || !find) return;
  const i = W.dots.findIndex((d, k) => has(k) && (d.t + ' ' + (d.d || '')).toLowerCase().includes(find));
  if (i < 0) tell('Nothing with that name.');
  else {
    find = '';
    pick(i, true);
  }
});
for (const [id, set] of [
  ['#wti', (v: number) => (tilt = v)],
  ['#wsp', (v: number) => ((gap = v), place())],
] as const)
  $(id).addEventListener('input', (e) => {
    set(+(e.target as HTMLInputElement).value / 100);
    go();
  });
new ResizeObserver(size2).observe(stage);
document.addEventListener('visibilitychange', () => !document.hidden && go());
place();
now.forEach((p, i) => goal[i]!.forEach((v, a) => (p[a as 0] = v * (calm.matches ? 1 : 0.25))));
stay(still);
views();
groups();
size2();
void document.fonts?.ready.then(size2);
go();
