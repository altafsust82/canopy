/* A small sheet over the page, made when it is needed: a request, a waiting list, the guest book. */
import { hit } from './dom.ts';

const X =
  '<button type="button" class="mx" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>';
/** Makes words safe to put in a page. */
export const E = (t: string): string => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const HIDDEN =
  '<label class="mz" aria-hidden="true">Leave this empty<input name="site" tabindex="-1" autocomplete="off"></label>';
export const field = (name: string, words: string, more = ''): string =>
  `<label><span>${words}</span><input name="${name}" ${more}></label>`;
export const NAME = 'autocomplete="name" maxlength="60"';
export const REPLY = 'autocomplete="email" autocapitalize="off" spellcheck="false" maxlength="120"';

type About = {
  n: string;
  w?: string[];
  d?: string[];
  bye?: { d?: string; t?: string; u?: string; g?: string };
};
let told: About | undefined;
/** Who the page is about, and what the owner wants to say afterwards. */
export const about = (): About => {
  if (!told) {
    try {
      told = JSON.parse(document.getElementById('about')!.textContent!) as About;
    } catch {
      told = { n: document.querySelector('h1')?.textContent || 'The owner' };
    }
  }
  return told;
};
export const to = document.querySelector<HTMLElement>('[data-report]')?.dataset.report || '';

/** Asks Canopy whether a prepared link is still as an assistant made it, and says so above the form. */
export const prepared = async (made: string): Promise<{ ok: boolean; say: string }> => {
  let o: { ok?: boolean; by?: string } = {};
  try {
    o = (await (
      await fetch('/api/prepared', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ to, made }),
      })
    ).json()) as typeof o;
  } catch {}
  return {
    ok: !!o.ok,
    say: `<p class="byw" role="status">${
      o.ok
        ? `<b>Prepared ${o.by === 'An assistant' ? 'by an assistant' : 'with ' + E(o.by || '')} for you to check</b>Nothing is sent yet.`
        : '<b>This link does not work any more</b>It is too old, or it was changed. Ask your assistant for a new one, or write here yourself.'
    }</p>`,
  };
};

export type Sheet = { box: HTMLDialogElement; form: HTMLFormElement; shut: () => void };
/** Opens a sheet with this inside. It is gone when it closes. */
export const sheet = (inner: string, cls = '', onShut?: () => void): Sheet => {
  const from = document.activeElement as HTMLElement | null;
  const box = document.createElement('dialog');
  box.className = 'sh1 ' + cls;
  box.innerHTML = `<form novalidate>${X}${inner}</form>`;
  box.setAttribute('aria-label', box.querySelector('h2')?.textContent || 'Form');
  document.body.append(box);
  const shut = () => box.close();
  box.addEventListener('close', () => {
    box.remove();
    onShut?.();
    from?.focus({ preventScroll: true });
  });
  box.addEventListener('click', (e) => {
    if (e.target === box || hit(e).closest('.mx')) shut();
  });
  box.showModal();
  return { box, form: box.querySelector('form')!, shut };
};
/** The owner wants people to go on to a page of theirs: a moment to read, then on. A tap anywhere stops it. */
export const goOn = (f: HTMLElement, b?: { u?: string; g?: string }): void => {
  if (!b?.g || !b.u) return;
  const u = b.u;
  f.querySelector('h2')!.insertAdjacentHTML(
    'afterend',
    `<p>You go on to ${E(new URL(u).hostname.replace(/^www\./, ''))} in a moment.</p>`,
  );
  const t = setTimeout(() => location.assign(u), 3500);
  f.addEventListener('click', () => clearTimeout(t), { once: true });
};
/** The last screen: it worked, and what the owner wants to add. */
export const done = (s: Sheet, title: string, words: string, own = false): void => {
  const b = own ? about().bye : undefined;
  s.form.innerHTML = `${X}<h2 tabindex="-1">${E(title)}</h2><p>${E(b?.d || words)}</p>${b?.d ? `<p>${E(words)}</p>` : ''}${b?.u ? `<a class="b" href="${E(b.u)}" target="_blank" rel="noopener">${E(b.t!)}</a>` : ''}<button type="button" class="${b?.u ? 'lkt' : 'b'} mx">Done</button>`;
  goOn(s.form, b);
  s.form.querySelector('h2')!.focus();
};
