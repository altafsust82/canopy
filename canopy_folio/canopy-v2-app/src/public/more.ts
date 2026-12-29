/* The second round of parts on a published page: pins, a slider, a first price, an area, the shop, demos and copying. */
import { cash } from './cash.ts';
import { covers } from '../reads.ts';
import { $$, hit, say } from './dom.ts';

/* homes: a pin brings its card, and a card lights its pin */
for (const row of $$('.yhm')) {
  const box = row.closest<HTMLElement>('.xs')!;
  const pins = [...box.querySelectorAll<HTMLElement>('[data-pin]')];
  const cards = [...row.querySelectorAll<HTMLElement>('[data-home]')];
  const light = (i: string) => {
    for (const p of pins) {
      if (p.dataset.pin === i) p.setAttribute('aria-current', 'true');
      else p.removeAttribute('aria-current');
    }
  };
  let by = 0;
  box.addEventListener('click', (e) => {
    const p = hit(e).closest<HTMLElement>('[data-pin]');
    const c = p && cards.find((x) => x.dataset.home === p.dataset.pin);
    if (!p || !c) return;
    by = Date.now();
    light(p.dataset.pin!);
    const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
    row.scrollTo({ left: c.offsetLeft - cards[0]!.offsetLeft, behavior: calm ? 'auto' : 'smooth' });
  });
  let t: ReturnType<typeof setTimeout> | undefined;
  row.addEventListener(
    'scroll',
    () => {
      clearTimeout(t);
      t = setTimeout(() => {
        /* a card that a pin asked for stays the one that is lit, also when it cannot come all the way to the left */
        if (Date.now() - by < 900) return;
        const x = row.scrollLeft + cards[0]!.offsetLeft;
        const c = cards.reduce((a, b) => (Math.abs(b.offsetLeft - x) < Math.abs(a.offsetLeft - x) ? b : a));
        light(c.dataset.home!);
      }, 90);
    },
    { passive: true },
  );
}

const TICK =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M5 12.500l4.500 4.500L19 7.500"/></svg>';

/* a first price: every tap adds it up again */
const total = (f: HTMLFormElement) => {
  const on = [...f.querySelectorAll<HTMLInputElement>('input:checked')];
  const lo = on.reduce((a, x) => a + Number(x.dataset.lo), 0);
  const hi = on.reduce((a, x) => a + Number(x.dataset.hi), 0);
  const money = f.dataset.yca!;
  const words = hi ? (lo === hi ? cash(lo, money) : `${cash(lo, money)} to ${cash(hi, money)}`) : '';
  return { on, words };
};
document.addEventListener('input', (e) => {
  const t = hit(e) as HTMLInputElement;
  const f = t.closest<HTMLFormElement>('[data-yca]');
  if (f) {
    const { on, words } = total(f);
    f.querySelector('output')!.textContent = words || (on.length ? 'Nothing yet' : 'Choose above');
  } else if (t.closest('.ysw')) {
    t.parentElement!.style.setProperty('--at', t.value + '%');
  } else if (t.name === 'yg') {
    const g = t.value;
    const s = t.closest('.xs')!;
    s.querySelector('.ysh')!.classList.toggle('all', g !== '0' || !s.querySelector('[data-yal]'));
    for (const x of s.querySelectorAll<HTMLElement>('.ysh>[data-g]'))
      x.classList.toggle('hid', g !== '0' && x.dataset.g !== g);
    const all = s.querySelector<HTMLElement>('[data-yal]');
    if (all) all.hidden = g !== '0';
  } else if (t.closest('.yar')) {
    const y = t.closest('.yar')!;
    y.querySelector('.yay')!.textContent = '';
    y.querySelector<HTMLElement>('.yaw')?.setAttribute('hidden', '');
  }
});

/** Puts words in the message before it opens. What somebody already wrote stays. */
const prefill = (words: string, start: string) => {
  const f = document.querySelector<HTMLTextAreaElement>('#message textarea[name=body]');
  if (f && (!f.value.trim() || f.value.startsWith(start))) f.value = words.slice(0, 1000);
};
/** The same words in a WhatsApp link. */
const carry = (a: HTMLAnchorElement, words: string) => {
  if (/^https:\/\/wa\.me\//.test(a.href))
    a.href = a.href.split('?')[0] + '?text=' + encodeURIComponent(words);
};
document.addEventListener(
  'click',
  (e) => {
    const a = hit(e).closest<HTMLAnchorElement>('[data-yca] a.bxb,.yaw a.bxb');
    if (!a) return;
    const f = a.closest<HTMLFormElement>('[data-yca]');
    if (f) {
      const { on, words } = total(f);
      if (!on.length) return;
      const l = [...f.querySelectorAll('fieldset')].flatMap((s) => {
        const v = [...s.querySelectorAll<HTMLInputElement>('input:checked')].map((x) => x.dataset.t);
        return v.length ? [s.querySelector('legend')!.textContent + ' ' + v.join(', ')] : [];
      });
      const start = 'I looked at your first price:';
      const t = [start, ...l, ...(words ? ['Roughly ' + words] : []), '', 'Could you send me a quote?'].join(
        '\n',
      );
      prefill(t, start);
      carry(a, t);
    } else {
      const v = a.closest('.yar')!.querySelector('input')!.value.trim();
      const start = 'I am in ';
      const t = `${start}${v}. When could you come?`;
      prefill(t, start);
      carry(a, t);
    }
  },
  { capture: true },
);

document.addEventListener('submit', (e) => {
  const f = hit(e).closest<HTMLFormElement>('.yar,.yca');
  if (!f) return;
  e.preventDefault();
  if (!f.matches('.yar')) return;
  const v = f.querySelector('input')!;
  const p = f.querySelector<HTMLElement>('.yay')!;
  if (!v.value.trim()) return v.focus();
  const yes = covers(f.dataset.yar!, v.value);
  p.textContent = yes ? p.dataset.y! : p.dataset.n!;
  if (yes) p.insertAdjacentHTML('afterbegin', TICK);
  f.querySelector<HTMLElement>('.yaw')?.removeAttribute('hidden');
});

/* a 3D model: the small viewer and the file load after this tap */
const turn = async (a: HTMLElement) => {
  if (a.ariaBusy) return;
  a.ariaBusy = 'true';
  const small = a.querySelector('small')!;
  const was = small.textContent;
  small.textContent = 'One moment…';
  const g = globalThis as unknown as {
    CanopyGlb?: (box: HTMLElement, url: string, name: string) => Promise<void>;
  };
  const box = document.createElement('div');
  box.className = 'y3v';
  try {
    if (!g.CanopyGlb)
      await new Promise<void>((ok, no) => {
        const s = document.createElement('script');
        s.src = '/build/glb.js';
        s.onload = () => ok();
        s.onerror = () => no(Error());
        document.head.append(s);
      });
    a.after(box);
    await g.CanopyGlb!(box, a.dataset['3d']!, a.querySelector('b')!.textContent);
    a.remove();
  } catch {
    box.remove();
    a.ariaBusy = null;
    small.textContent = was;
    say('It did not open here. Try another browser.');
  }
};

document.addEventListener('click', async (e) => {
  const t = hit(e);
  if ((e as MouseEvent).ctrlKey || (e as MouseEvent).metaKey) return;
  const all = t.closest<HTMLElement>('[data-yal]');
  const copy = t.closest<HTMLElement>('[data-yco]');
  const demo = t.closest<HTMLElement>('a[data-try]');
  const solid = t.closest<HTMLElement>('a[data-3d]');
  if (all) {
    const s = all.closest('.xs')!.querySelector('.ysh')!;
    const first = s.querySelector<HTMLElement>('.ylt');
    s.classList.add('all');
    all.remove();
    first?.focus({ preventScroll: true });
  } else if (copy) {
    try {
      await navigator.clipboard.writeText(copy.dataset.yco!);
      say('Copied');
    } catch {
      say('Hold the words to copy them.');
    }
  } else if (solid) {
    e.preventDefault();
    turn(solid);
  } else if (demo) {
    /* nothing of a demo loads before this tap */
    e.preventDefault();
    const f = document.createElement('iframe');
    f.className = 'yfr';
    f.title = demo.querySelector('b')!.textContent;
    f.setAttribute(
      'sandbox',
      'own' in demo.dataset ? 'allow-scripts' : 'allow-scripts allow-same-origin allow-popups allow-forms',
    );
    f.allow = 'fullscreen; accelerometer; gyroscope; xr-spatial-tracking';
    f.referrerPolicy = 'no-referrer-when-downgrade';
    f.src = demo.dataset.try!;
    demo.replaceWith(f);
    f.tabIndex = -1;
    f.focus({ preventScroll: true });
  }
});
