/* A way back. Somebody who came from inside Canopy gets an arrow to where they were, signed in or not.
   Somebody signed in who came from elsewhere gets a door to their own Canopy. A visitor from outside sees
   neither: for them this is simply the website of this person. */
const KEEP = 'canopy-from';
const top = document.querySelector<HTMLElement>('.ptop');
const first = (path: string): string => path.split('/')[1]!.replace(/^@/, '').toLowerCase();

/** Where they were before this person's pages, and whether that is one step back. */
const before = (): { from: string; near: boolean } => {
  try {
    const u = new URL(document.referrer);
    if (u.origin !== location.origin) throw 0;
    /* back from the booking page or the easy page of the same person: what counts is where they were before */
    if (first(u.pathname) === first(location.pathname))
      return { from: sessionStorage.getItem(KEEP) || '', near: false };
    const from = u.pathname + u.search;
    sessionStorage.setItem(KEEP, from);
    return { from, near: history.length > 1 };
  } catch {
    try {
      sessionStorage.removeItem(KEEP);
    } catch {}
    return { from: '', near: false };
  }
};
const { from, near } = before();

const put = (href: string, name: string, d: string): HTMLAnchorElement => {
  const a = document.createElement('a');
  a.className = 'bk0';
  a.href = href;
  a.setAttribute('aria-label', name);
  a.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  top!.prepend(a);
  return a;
};

if (top && from)
  put(from, 'Back', 'M14.5 5.5L8 12l6.500 6.500').addEventListener('click', (e) => {
    /* one step back keeps their search and how far they had scrolled */
    if (!near || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    history.back();
  });

/** Once it is known who looks. */
export const door = (): void => {
  if (top && !from) put('/', 'Your Canopy', 'M4.500 11L12 4.500 19.500 11M6.500 9.500V19.500h11V9.500');
};
