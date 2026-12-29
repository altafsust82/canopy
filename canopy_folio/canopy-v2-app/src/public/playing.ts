/* The song the owner listens to right now, if they show it. Nothing appears when no song plays. */
const box = document.querySelector<HTMLElement>('[data-npl]');
let had = '';
const look = async () => {
  if (!box || document.hidden) return;
  try {
    const r = await fetch('/api/playing?of=' + encodeURIComponent(location.pathname.split('/')[1]!));
    const o: { t?: string; by?: string; u?: string } = r.ok ? await r.json() : {};
    const on = !!o.t && /^https:\/\/open\.spotify\.com\//.test(o.u || '');
    box.hidden = !on;
    if (!on || had === o.u) return;
    had = o.u!;
    const i = document.createElement('i');
    i.append(document.createElement('b'));
    i.setAttribute('aria-hidden', 'true');
    const a = document.createElement('a');
    a.href = o.u!;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = o.t + (o.by ? ', ' + o.by : '');
    a.setAttribute('aria-label', 'Listening now: ' + a.textContent + '. Opens Spotify');
    box.replaceChildren(i, a);
  } catch {
    box.hidden = true;
  }
};
if (box) {
  void look();
  setInterval(look, 6e4);
  document.addEventListener('visibilitychange', look);
}
