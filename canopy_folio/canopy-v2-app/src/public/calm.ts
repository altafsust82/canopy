/* A page that moves by itself can always be told to stop. This browser remembers it. */
const b = document.querySelector<HTMLElement>('[data-calm]');
const KEEP = 'canopy-calm';
const set = (on: boolean) => {
  document.body.classList.toggle('calm', on);
  b!.setAttribute('aria-pressed', String(on));
  b!.textContent = on ? 'Let it move' : 'Stop the movement';
};
if (b) {
  try {
    if (localStorage[KEEP]) set(true);
  } catch {}
  b.addEventListener('click', () => {
    const on = !document.body.classList.contains('calm');
    set(on);
    try {
      if (on) localStorage[KEEP] = '1';
      else delete localStorage[KEEP];
    } catch {}
  });
}
/* "Print, or save as a PDF" */
document.querySelector('[data-print]')?.addEventListener('click', () => print());
