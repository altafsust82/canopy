/* A shared draft: tap a part to leave a note, or say that it looks good. Nothing else on the page does anything. */
import { $$, hit, post, say } from './dom.ts';

interface Pin {
  id: string;
  at: string;
  body: string;
  name: string;
  done: boolean;
}
const data = document.getElementById('room');
if (data) {
  const o = JSON.parse(data.textContent!) as {
    code: string;
    who: string;
    n: string;
    okay: string;
    pins: Pin[];
  };
  const E = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  let me = '';
  try {
    me = localStorage.getItem('canopy-note-name') || '';
  } catch {}
  /* what a note can hang on, from the smallest to the largest */
  const PARTS =
    'main .xs[data-k],main a,main button,main details,main h1,main .hero,main section,main article';
  const label = (e: HTMLElement): string => {
    const part = e.closest<HTMLElement>('.xs[data-k]');
    const t = (
      part?.querySelector('h1,h2,h3')?.textContent ||
      e.querySelector('b')?.firstChild?.textContent ||
      e.textContent ||
      ''
    )
      .replace(/\s+/g, ' ')
      .trim();
    return t.slice(0, 60) || 'The top of the page';
  };
  const target = (e: HTMLElement): HTMLElement | null => {
    const x = e.closest<HTMLElement>(PARTS);
    return x?.closest<HTMLElement>('.xs[data-k]') || x || null;
  };
  const place = (at: string): HTMLElement | undefined =>
    $$(PARTS)
      .filter((e) => e.offsetWidth)
      .find((e) => target(e) === e && label(e) === at);

  const bar = document.createElement('div');
  bar.className = 'drb';
  const sheet = document.createElement('dialog');
  sheet.className = 'drs';
  const dots = document.createElement('div');
  dots.className = 'drd';
  document.body.append(dots, bar, sheet);

  const paint = () => {
    bar.innerHTML = o.okay
      ? `<p><b>${E(o.okay)} says it looks good</b>You can still leave a note: tap any part.</p>`
      : `<p><b>Tap any part to leave a note</b>Only ${E(o.n)} and people with this link see them.</p><button type="button" class="b" data-okay>Looks good</button>`;
    dots.innerHTML = '';
    const used = new Map<HTMLElement, number>();
    o.pins.forEach((p, i) => {
      const e = place(p.at);
      if (!e) return;
      const r = e.getBoundingClientRect();
      const n = used.get(e) || 0;
      used.set(e, n + 1);
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = String(i + 1);
      b.className = p.done ? 'ok' : '';
      b.setAttribute('aria-label', `Note ${i + 1} on ${p.at}: ${p.body}`);
      const x = Math.min(r.right - 26 - n * 34, document.documentElement.clientWidth - 44 - n * 34);
      b.style.cssText = `left:${x + scrollX}px;top:${r.top + scrollY - 12}px`;
      b.addEventListener('click', () => read(p.at));
      dots.append(b);
    });
  };
  const shut = () => {
    sheet.close();
    $$('.drl').forEach((e) => e.classList.remove('drl'));
  };
  const NAME = () =>
    `<label><span>Your name</span><input name="name" autocomplete="name" maxlength="40" value="${E(me)}"></label>`;
  const X = '<button type="button" class="mx" aria-label="Close">×</button>';
  const send = async (url: string, b: Record<string, string>, then: (r: { pins?: Pin[] }) => void) => {
    const err = sheet.querySelector('.me')!;
    try {
      const r = await post<{ pins?: Pin[] }>(url, { code: o.code, ...b });
      me = b.name!;
      try {
        localStorage.setItem('canopy-note-name', me);
      } catch {}
      then(r);
      shut();
      paint();
    } catch (x) {
      const e = x as Error & { at?: string };
      err.textContent = e.message;
      sheet.querySelector<HTMLElement>(`[name=${e.at || 'name'}]`)?.focus();
    }
  };
  const read = (at: string, e = place(at)) => {
    e?.classList.add('drl');
    const had = o.pins.filter((p) => p.at === at);
    sheet.innerHTML = `<form novalidate>${X}<h2 tabindex="-1">Note on “${E(at)}”</h2>${had.length ? `<ul>${had.map((p) => `<li${p.done ? ' class="ok"' : ''}><b>${E(p.name)}${p.done ? ', done' : ''}</b>${E(p.body)}</li>`).join('')}</ul>` : ''}<label><span>${had.length ? 'Add to it' : 'What would you change?'}</span><textarea name="body" rows="3" maxlength="500"></textarea></label>${NAME()}<p class="me" role="alert"></p><button class="b">Leave this note</button></form>`;
    sheet.showModal();
    const f = sheet.querySelector('form')!;
    f.querySelector('textarea')!.focus();
    f.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const v = (k: string) => (f.elements.namedItem(k) as HTMLInputElement).value;
      void send('/api/pin', { at, body: v('body'), name: v('name') }, (r) => {
        o.pins = r.pins!;
        say('Your note is there');
      });
    });
  };
  const okay = () => {
    sheet.innerHTML = `<form novalidate>${X}<h2 tabindex="-1">It looks good</h2><p>${E(o.n)} hears that you are happy with this page as it is now.</p>${NAME()}<p class="me" role="alert"></p><button class="b">Say so</button></form>`;
    sheet.showModal();
    const f = sheet.querySelector('form')!;
    (me ? f.querySelector<HTMLElement>('.b') : f.querySelector('input'))!.focus();
    f.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const name = (f.elements.namedItem('name') as HTMLInputElement).value.trim();
      void send('/api/pin/okay', { name }, () => {
        o.okay = name;
        say('Thank you');
      });
    });
  };
  sheet.addEventListener('close', () => $$('.drl').forEach((e) => e.classList.remove('drl')));
  addEventListener(
    'click',
    (e) => {
      const t = hit(e);
      if (t.closest('.drs')) {
        if (t.closest('.mx') || t === sheet) {
          e.preventDefault();
          shut();
        }
        return;
      }
      if (t.closest('.drd')) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (t.closest('[data-okay]')) return okay();
      if (t.closest('.drb')) return;
      const x = target(t);
      if (x) read(label(x), x);
    },
    true,
  );
  /* a form in the page can still be reached with a keyboard: it sends nothing */
  addEventListener(
    'submit',
    (e) => {
      if (hit(e).closest('.drs')) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      say('This is a draft. Nothing is sent.');
    },
    true,
  );
  paint();
  let wait = 0;
  new ResizeObserver(() => {
    clearTimeout(wait);
    wait = window.setTimeout(paint, 120);
  }).observe(document.body);
}
