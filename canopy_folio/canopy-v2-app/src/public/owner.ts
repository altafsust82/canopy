/* The owner's bar: only the owner gets it. Edit and Public view are the same switch as in the editor. */
import { say } from './dom.ts';

/** What the app left behind when it opened the page after publishing. */
interface Landed {
  first?: boolean;
  link?: number;
  moved?: boolean;
  pro?: boolean;
  more?: boolean;
}

const ico = (d: string) =>
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
  d +
  '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
export const owner = (fb: HTMLElement, o: { changed?: boolean }) => {
  const top = fb.closest<HTMLElement>('.ptop')!;
  const sh = top.querySelector<HTMLElement>('[data-share]')!;
  const b = document.createElement('nav');
  b.className = 'own';
  b.setAttribute('aria-label', 'Your page');
  b.innerHTML =
    '<a class="oi" href="/" aria-label="Home">' +
    ico('M4.500 11L12 4.500 19.500 11M6.500 9.500V19.500h11V9.500') +
    '</a><div class="os"><a href="/?edit">Edit</a><b aria-current="page">Public view</b></div>';
  const s = sh.cloneNode(true) as HTMLElement;
  s.className = 'oi';
  b.append(s);
  if (o.changed) {
    const n = document.createElement('a');
    n.className = 'oc';
    n.href = '/?edit';
    n.textContent = 'Visitors do not see your newest changes yet';
    document.body.append(n);
  }
  top.classList.add('mine');
  top.inert = true;
  document.body.prepend(b);
  let v: Landed | null = null;
  try {
    v = JSON.parse(sessionStorage.getItem('canopy-live')!);
    sessionStorage.removeItem('canopy-live');
  } catch {}
  if (!v) {
    return;
  }
  const url = location.origin + location.pathname;
  const c = document.createElement('section');
  const hurray = v.first || v.link;
  c.className = 'lvc';
  c.setAttribute('aria-labelledby', 'lvh');
  c.innerHTML =
    '<svg class="lvp" viewBox="0 0 400 300" aria-hidden="true"><g transform="translate(200 288)">' +
    ['#ff5c8a', '#ffb26b', '#ffffff']
      .map(
        (f) =>
          '<path fill="' +
          f +
          '" d="M-7 -52C-33.6 -106 -56 -150 -56 -206A56 56 0 0 1 56 -206C56 -150 33.600 -106 7 -52A8 8 0 0 1 -7 -52Z"/>',
      )
      .join('') +
    '</g></svg><h2 id="lvh" tabindex="-1">' +
    (v.first ? 'You’re live' : v.link ? 'Your new link works' : 'Your changes are online') +
    '</h2><p>' +
    (/^(localhost|127\.)/.test(location.host)
      ? 'This is what visitors see. The link opens only on this computer for now.'
      : /^\d+\.\d/.test(location.host)
        ? 'This is what visitors see. The link works on your own network for now.'
        : 'This is what visitors see.') +
    '</p><div class="lvu"><span></span><button data-c1>Copy</button></div><div class="lvb"><button data-s1>' +
    ico('M12 15V4M8 7.500L12 3.500l4 4M6 11.500v7.500h12v-7.500') +
    'Share</button><a href="/?code">' +
    ico('M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2M20 14v6h-6v-1') +
    'QR code</a><button data-d1>' +
    ico('M5 12.500l4.500 4.500L19 7.500') +
    'Done</button></div>' +
    (v.moved
      ? '<p class="lvm">One last step: open your Start Page in Buffer. If its moving tool lets you set a new address, paste this link. Then change it in your profiles too.' +
        (v.pro ? ' Your free first year of Canopy Pro is saved.' : '') +
        '</p>'
      : v.more
        ? '<a class="lvm" href="/?edit=about">Next: add a line about you</a>'
        : '');
  c.querySelector('.lvu span')!.textContent = url.replace(/^https?:\/\//, '');
  document.body.append(c);
  const h = c.querySelector('h2')!;
  h.focus({ preventScroll: true });
  const shut = () => {
    c.classList.add('bye');
    setTimeout(() => c.remove(), 260);
    b.querySelector<HTMLElement>('.oi')!.focus({ preventScroll: true });
  };
  c.querySelector('[data-d1]')!.addEventListener('click', shut);
  c.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      shut();
    }
  });
  c.querySelector('[data-s1]')!.addEventListener('click', () => s.click());
  c.querySelector('[data-c1]')!.addEventListener('click', async (e) => {
    const t = e.target as HTMLElement;
    try {
      await navigator.clipboard.writeText(url);
      t.textContent = 'Copied';
      setTimeout(() => (t.textContent = 'Copy'), 2200);
    } catch {
      say('Press and hold the link to copy it.');
    }
  });
  if (!hurray && !v.more) {
    setTimeout(() => {
      if (c.isConnected && !c.matches(':hover,:focus-within:has(:focus-visible)')) {
        shut();
      }
    }, 7000);
  }
};
