/* The metal sheen over a page: it follows the mouse, and the way a phone is held where the phone tells without asking. */
const m = document.querySelector<HTMLElement>('.mdg');
if (
  m &&
  getComputedStyle(m).getPropertyValue('--p') &&
  !matchMedia('(prefers-reduced-motion:reduce)').matches
) {
  let next = 0;
  let to = 30;
  const move = (v: number) => {
    to = Math.max(0, Math.min(100, v));
    next ||= requestAnimationFrame(() => {
      next = 0;
      m.style.setProperty('--fx', to.toFixed(1) + '%');
    });
  };
  addEventListener(
    'pointermove',
    (e) => e.pointerType === 'mouse' && move((e.clientX / innerWidth) * 80 + 10),
    {
      passive: true,
    },
  );
  let level: number | undefined;
  addEventListener('deviceorientation', (e) => {
    if (e.gamma === null || document.body.classList.contains('calm')) return;
    level ??= e.gamma;
    move(45 + (e.gamma - level) * 1.8);
  });
}
