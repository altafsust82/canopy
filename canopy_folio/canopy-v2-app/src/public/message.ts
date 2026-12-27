/* Message: a small sheet over the page. The address #message opens it too. */
import { hit, post, say } from './dom.ts';
import type { Refused } from './dom.ts';

const box = document.getElementById('message') as HTMLDialogElement | null;
if (box) {
  const f = box.querySelector('form')!;
  const err = f.querySelector('.me')!;
  const field = (k: string) => f.elements.namedItem(k) as HTMLInputElement | null;
  const btn = f.querySelector<HTMLButtonElement>('.b')!;
  let about = '';
  let sent = false;
  /* which website led here, so the owner knows what works. Not told when the visitor asks not to be followed. */
  const came = () => {
    if (
      (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl ||
      navigator.doNotTrack === '1'
    ) {
      return '';
    }
    try {
      const u = new URL(document.referrer);
      return u.host === location.host ? '' : u.hostname;
    } catch {
      return '';
    }
  };
  const open = (a?: string) => {
    if (sent) {
      location.hash = 'message';
      return location.reload();
    }
    about = a || '';
    const m = box.querySelector<HTMLElement>('.ma')!;
    m.hidden = !about;
    m.textContent = about ? 'About: ' + about : '';
    if (!box.open) {
      box.showModal();
    }
    box.querySelector('h2')!.focus();
  };
  const shut = () => {
    box.close();
    if (location.hash === '#message') {
      history.replaceState(null, '', location.pathname);
    }
  };
  document.addEventListener('click', (e) => {
    const a = hit(e).closest<HTMLElement>('a[href="#message"]');
    if (a) {
      e.preventDefault();
      open(a.dataset.about);
    } else if (e.target === box || hit(e).closest('.mx')) {
      shut();
    }
  });
  box.addEventListener('cancel', () => {
    if (location.hash === '#message') {
      history.replaceState(null, '', location.pathname);
    }
  });
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (btn.disabled) {
      return;
    }
    btn.disabled = true;
    err.textContent = '';
    const v = (k: string) => field(k)!.value;
    try {
      await post('/api/message', {
        to: f.dataset.to,
        name: v('name'),
        reply: v('reply'),
        body: v('body'),
        site: v('site'),
        about,
        soon: f.querySelector<HTMLInputElement>('[name=soon]:checked')?.value || '',
        via: came(),
      });
      sent = true;
      const to = v('reply').trim();
      const n = box.querySelector('h2')!.textContent.replace(/^Message /, '');
      f.innerHTML =
        '<h2 id="mh" tabindex="-1">Message sent</h2><p></p><button type="button" class="b mx">Done</button>';
      f.querySelector('p')!.textContent = n + ' can reply to ' + to + '.';
      const w = document.createElement('a');
      w.href = '/?like=' + encodeURIComponent(f.dataset.to!);
      w.textContent = 'Get a page like this';
      w.className = 'lkt';
      f.append(w);
      f.querySelector('h2')!.focus();
    } catch (e) {
      const x = e as Refused;
      err.textContent = x.message;
      field(x.at || '')?.focus();
    } finally {
      btn.disabled = false;
    }
  });
  f.addEventListener('input', () => (err.textContent = ''));
  if (location.hash === '#message') {
    open();
  }
  /* an assistant can prepare a message. The person sees it here and sends it, or not. */
  const drafted = () => {
    const w = new URLSearchParams(location.hash.slice(1));
    if (w.get('write')) {
      for (const [k, n] of [
        ['body', 'write'],
        ['name', 'name'],
        ['reply', 'reply'],
      ] as const) {
        field(k)!.value = (w.get(n) || '').slice(0, 1000);
      }
      history.replaceState(null, '', location.pathname);
      open();
      err.textContent = '';
      say('Check this message, then tap Send');
    }
  };
  drafted();
  addEventListener('hashchange', drafted);
}
