/* Things that open or play on a tap: highlights, a map, the shape of a sound, and code to copy. */
import { $$, hit, say } from './dom.ts';
import { E } from './sheet.ts';

/* highlights: one picture after another, over the whole screen */
const high = (from: HTMLElement) => {
  const l = [...from.closest('.hls')!.querySelectorAll<HTMLAnchorElement>('.hl')];
  let i = l.indexOf(from as HTMLAnchorElement);
  const d = document.createElement('dialog');
  d.className = 'hig';
  d.setAttribute('aria-label', 'Highlights');
  const go = (n: number) => {
    if (n < 0 || n >= l.length) return d.close();
    i = n;
    const a = l[i]!;
    const t = a.querySelector('b')!.textContent;
    d.innerHTML = `<div class="hbr" role="img" aria-label="${i + 1} of ${l.length}">${l.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div><img src="${E(a.getAttribute('href')!)}" alt="${E(t)}"><div class="hwd"><h2 tabindex="-1">${E(t)}</h2>${a.dataset.d ? `<p>${E(a.dataset.d)}</p>` : ''}</div><button class="hp" data-go="${i - 1}" aria-label="Back"${i ? '' : ' disabled'}></button><button class="hn" data-go="${i + 1}" aria-label="${i + 1 < l.length ? 'Next' : 'Close'}"></button><button class="hx" data-go="-1" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>`;
    d.querySelector('h2')!.focus();
  };
  d.addEventListener('click', (e) => {
    const b = hit(e).closest<HTMLElement>('[data-go]');
    if (b) go(+b.dataset.go!);
  });
  d.addEventListener('keydown', (e) => {
    const n = { ArrowRight: i + 1, ArrowLeft: Math.max(0, i - 1) }[e.key];
    if (n !== undefined) go(n);
  });
  d.addEventListener('close', () => {
    d.remove();
    from.focus({ preventScroll: true });
  });
  document.body.append(d);
  d.showModal();
  go(i);
};

document.addEventListener('click', async (e) => {
  const t = hit(e);
  const h = t.closest<HTMLElement>('a[data-high]');
  const m = t.closest<HTMLElement>('a[data-map]');
  const c = t.closest<HTMLElement>('[data-copy]');
  if ((e as MouseEvent).ctrlKey || (e as MouseEvent).metaKey) return;
  if (h) {
    e.preventDefault();
    high(h);
  } else if (m) {
    /* the map company hears nothing before this tap */
    e.preventDefault();
    const f = document.createElement('iframe');
    f.className = 'mpf';
    f.title = 'Map: ' + m.dataset.map;
    f.src = 'https://www.google.com/maps?q=' + encodeURIComponent(m.dataset.map!) + '&output=embed';
    f.referrerPolicy = 'no-referrer-when-downgrade';
    m.closest('.plc')!.append(f);
    m.remove();
    f.focus();
  } else if (c) {
    try {
      await navigator.clipboard.writeText(c.closest('.nte')!.querySelector('code')!.textContent);
      say('Copied');
    } catch {
      getSelection()?.selectAllChildren(c.closest('.nte')!.querySelector('code')!);
      say('Selected. Now copy it');
    }
  }
});

/* a sound with its own shape: tap a place in it to start there */
const clock = (n: number) => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, '0')}`;
const PAUSE =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 5h3.500v14H7zM13.500 5H17v14h-3.500z"/></svg>';
const waves = () => {
  for (const w of $$('.wv[hidden]')) {
    const a = w.parentElement!.querySelector('audio')!;
    const b = w.querySelector<HTMLButtonElement>('.wvp')!;
    const s = w.querySelector<SVGElement>('.wvs')!;
    const t = w.querySelector('.wvt')!;
    const play = b.innerHTML;
    const name = b.getAttribute('aria-label')!;
    a.controls = false;
    w.hidden = false;
    const look = () => {
      const p = a.duration ? (a.currentTime / a.duration) * 100 : 0;
      s.style.maskImage = `linear-gradient(90deg,#000 ${p}%,#0006 ${p}%)`;
      t.textContent = a.duration ? clock(a.currentTime || a.duration) : '';
    };
    b.addEventListener('click', () =>
      a.paused ? void a.play().catch(() => say('This sound cannot play now')) : a.pause(),
    );
    for (const k of ['play', 'pause', 'ended']) {
      a.addEventListener(k, () => {
        b.innerHTML = a.paused ? play : PAUSE;
        b.setAttribute('aria-label', a.paused ? name : name.replace(/^Play/, 'Pause'));
        if (!a.paused) $$('audio').forEach((x) => x !== a && (x as unknown as HTMLAudioElement).pause());
      });
    }
    a.addEventListener('timeupdate', look);
    a.addEventListener('loadedmetadata', look);
    s.addEventListener('click', (e) => {
      const r = s.getBoundingClientRect();
      const to = ((e as unknown as MouseEvent).clientX - r.left) / r.width;
      const go = () => {
        a.currentTime = to * a.duration;
        look();
      };
      if (a.duration) go();
      else a.addEventListener('loadedmetadata', go, { once: true });
      void a.play().catch(() => {});
    });
    look();
  }
};
waves();
/* a private part can bring sounds with it */
addEventListener('opened', waves);
