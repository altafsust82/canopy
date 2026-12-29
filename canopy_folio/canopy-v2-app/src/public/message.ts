/* Message: a small sheet over the page. The address #message opens it too. */
import { hit, post } from './dom.ts';
import type { Refused } from './dom.ts';
import { about as who, E, goOn, prepared } from './sheet.ts';
import { forget, half, keepHalf } from './later.ts';
import { came, camp, event } from './visits.ts';

const box = document.getElementById('message') as HTMLDialogElement | null;
if (box) {
  const f = box.querySelector('form')!;
  const err = f.querySelector('.me')!;
  const field = (k: string) => f.elements.namedItem(k) as HTMLInputElement | null;
  const btn = f.querySelector<HTMLButtonElement>('.b')!;
  let about = '';
  let sent = false;
  let made = '';
  let camper = '';
  const open = (a?: string) => {
    if (sent) {
      location.hash = 'message';
      return location.reload();
    }
    about = a || '';
    const m = box.querySelector<HTMLElement>('.ma')!;
    m.hidden = !about;
    m.textContent = about ? 'About: ' + about : '';
    const old = half();
    const words = field('body')!;
    if (old && !old.form && !words.value) words.value = old.got[0] || '';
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
  /* the tick for one reminder shows once there is an email to send it to */
  const tick = f.querySelector<HTMLElement>('[data-half]');
  if (tick) {
    const nudge = field('nudge')!;
    const mail = () => /^\S+@\S+\.\S+$/.test(field('reply')!.value.trim());
    const ask = (off?: true) =>
      void post('/api/half', {
        ...{ to: f.dataset.to, reply: field('reply')!.value.trim(), name: field('name')!.value },
        ...(off ? { off } : {}),
      }).catch(() => {});
    f.addEventListener('input', () => (tick.hidden = !mail()));
    nudge.addEventListener('change', () => mail() && ask(nudge.checked ? undefined : true));
  }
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
        camp: camper || camp(),
        made,
        news: !!field('news')?.checked,
      });
      sent = true;
      forget();
      const to = v('reply').trim();
      const n = f.dataset.n || who().n;
      f.innerHTML =
        '<h2 id="mh" tabindex="-1">Message sent</h2><p></p><button type="button" class="b mx">Done</button>';
      f.querySelector('p')!.textContent = n + ' can reply to ' + to + '.';
      const b = who().bye;
      if (b?.d) f.querySelector('p')!.insertAdjacentHTML('beforebegin', `<p>${E(b.d)}</p>`);
      if (b?.u) {
        f.querySelector('.b')!.insertAdjacentHTML(
          'beforebegin',
          `<a class="b" href="${E(b.u)}" target="_blank" rel="noopener">${E(b.t!)}</a>`,
        );
        f.querySelector('button.b')!.className = 'lkt mx';
        goOn(f, b);
      }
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
  f.addEventListener('input', (e) => {
    err.textContent = '';
    if (hit(e) === field('body')) keepHalf('', [field('body')!.value]);
  });
  if (location.hash === '#message') {
    open();
  }
  /* they just met: the card says so, keeps the contact, and asks for a name */
  const at = event();
  if (at) {
    history.replaceState(null, '', location.pathname);
    const n = who().n;
    open();
    box.classList.add('met');
    box.querySelector('h2')!.textContent = 'Nice to meet you';
    const m = box.querySelector<HTMLElement>('.ma')!;
    m.hidden = false;
    m.textContent = `${n} is at ${at} too. Leave your name, so you find each other again.`;
    field('body')!.value = `We met at ${at}.`;
    btn.textContent = `Send to ${n.split(' ')[0]}`;
    const card = document.querySelector<HTMLElement>('[data-vcf]');
    if (card) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'lkt';
      b.textContent = `Save ${n.split(' ')[0]} to my contacts`;
      b.addEventListener('click', () => card.click());
      btn.after(b);
    }
    f.addEventListener('submit', () => (camper = 'Met at ' + at), { capture: true });
  }
  /* an assistant can prepare a message. The person sees it here and sends it, or not. */
  const drafted = async () => {
    const w = new URLSearchParams(location.hash.slice(1));
    if (w.get('write')) {
      const link = location.hash.slice(1);
      history.replaceState(null, '', location.pathname);
      const x = await prepared(link);
      open();
      box.querySelector('.byw')?.remove();
      f.querySelector('.ma')!.insertAdjacentHTML('beforebegin', x.say);
      if (!x.ok) return;
      for (const [k, n] of [
        ['body', 'write'],
        ['name', 'name'],
        ['reply', 'reply'],
      ] as const) {
        field(k)!.value = (w.get(n) || '').slice(0, 1000);
      }
      made = link;
      err.textContent = '';
    }
  };
  void drafted();
  addEventListener('hashchange', () => void drafted());
}
