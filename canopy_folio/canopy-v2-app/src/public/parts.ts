/* The parts an owner added: a video that starts on a tap, files, a private part with a code, and a countdown. */
import { ticking } from '../page/blocks.ts';
import type { Refused } from './dom.ts';
import { $$, hit, post, say } from './dom.ts';
import { me } from './visits.ts';

/* nothing is asked from the film service before somebody taps */
document.addEventListener('click', (e) => {
  const v = hit(e).closest<HTMLElement>('a[data-video]');
  if (!v || (e as MouseEvent).ctrlKey || (e as MouseEvent).metaKey) return;
  e.preventDefault();
  const src = v.dataset.video!;
  const own = /\.(mp4|webm)([?#]|$)/i.test(src);
  const f = document.createElement(own ? 'video' : 'iframe') as HTMLVideoElement & HTMLIFrameElement;
  f.className = 'vf';
  if (v.dataset.shape) f.dataset.shape = v.dataset.shape;
  f.src = own ? src : src + (src.includes('?') ? '&' : '?') + 'autoplay=1';
  if (own) {
    f.controls = f.playsInline = f.autoplay = true;
  } else {
    f.title = v.querySelector('b')!.textContent;
    f.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media';
    f.allowFullscreen = true;
    f.referrerPolicy = 'strict-origin-when-cross-origin';
  }
  v.replaceWith(f);
  f.tabIndex = -1;
  f.focus({ preventScroll: true });
});

/* a file the owner lends to people who say who they are */
const gate = document.getElementById('gate') as HTMLDialogElement | null;
if (gate) {
  const f = gate.querySelector('form')!;
  const err = f.querySelector<HTMLElement>('.me')!;
  const btn = f.querySelector<HTMLButtonElement>('.b')!;
  const field = (k: string) => f.elements.namedItem(k) as HTMLInputElement | null;
  let file = '';
  document.addEventListener('click', (e) => {
    const a = hit(e).closest<HTMLElement>('a[href="#file"]');
    if (a) {
      e.preventDefault();
      file = a.dataset.file!;
      gate.querySelector('h2')!.textContent = a.dataset.name!;
      gate.querySelector('a.b')?.remove();
      btn.hidden = false;
      err.textContent = '';
      gate.showModal();
      gate.querySelector('h2')!.focus();
    } else if (e.target === gate || (gate.open && hit(e).closest('#gate .mx'))) {
      gate.close();
    }
  });
  f.addEventListener('input', () => (err.textContent = ''));
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (btn.disabled) return;
    btn.disabled = true;
    try {
      const o = await post<{ file?: string }>('/api/lend', {
        to: f.dataset.to,
        file,
        name: field('name')!.value,
        reply: field('reply')!.value,
        site: field('site')!.value,
      });
      if (o.file) {
        /* a real link: a window that opens by itself is stopped by many phones */
        const a = document.createElement('a');
        a.className = 'b';
        a.href = o.file;
        a.target = '_blank';
        a.rel = 'noopener';
        a.textContent = 'Ready. Tap to open';
        btn.after(a);
        btn.hidden = true;
        a.focus();
      }
    } catch (x) {
      err.textContent = (x as Refused).message;
      field((x as Refused).at || '')?.focus();
    } finally {
      btn.disabled = false;
    }
  });
}

/* one code opens every private part */
document.addEventListener('submit', async (e) => {
  const f = hit(e) as HTMLFormElement;
  if (!f.matches('.lkd')) return;
  e.preventDefault();
  const i = f.elements.namedItem('pin') as HTMLInputElement;
  const b = f.querySelector('button')!;
  const err = f.querySelector('.lke')!;
  err.textContent = '';
  if (!i.value.trim()) return i.focus();
  if (b.disabled) return;
  b.disabled = true;
  try {
    const { parts } = await post<{ parts: Record<string, string> }>('/api/open', { name: me, pin: i.value });
    const mine = f.dataset.open!;
    for (const o of $$('.lkd')) {
      const html = parts[o.dataset.open!];
      if (html) o.closest('.xs')!.outerHTML = html;
    }
    const h = document.querySelector<HTMLElement>(`.xs[data-k="${mine}"] :is(h2,h3)`);
    if (h) {
      h.tabIndex = -1;
      h.focus({ preventScroll: true });
    }
    say('Open');
    clock();
    dispatchEvent(new Event('opened'));
  } catch (x) {
    err.textContent = (x as Refused).message;
    i.select();
  } finally {
    b.disabled = false;
  }
});

let t: ReturnType<typeof setInterval> | undefined;
const clock = () => {
  const tick = () => {
    const l = $$('.cd0');
    for (const c of l) {
      if (Date.parse(c.dataset.until!) > Date.now()) {
        const s = ticking(c.dataset.until!);
        if (c.innerHTML !== s) c.innerHTML = s;
      } else {
        const p = document.createElement('p');
        p.className = 'cdn';
        p.textContent = c.dataset.then || 'It is here.';
        c.replaceWith(p);
      }
    }
    if (!l.length) clearInterval(t);
  };
  clearInterval(t);
  t = setInterval(tick, 10_000);
  tick();
};
clock();
