/* The logo and the drawings on buttons. */
export const svg = (d: string | undefined, w = 24, s = 2) =>
  `<svg viewBox="0 0 24 24" width="${w}" height="${w}" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="${s}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

export const I = {
  grid: 'M5 4.500h6v7H5zM14 4.500h5v4h-5zM14 11.500h5v8h-5zM5 14.500h6v5H5z',
  drop: 'M12 3.500c4 5 6 8 6 10.500a6 6 0 0 1-12 0c0-2.500 2-5.500 6-10.500z',
  let: 'M3.500 18L8.500 6l5 12M5.200 14h6.600M20 18v-6.500M20 14.800a2.700 2.700 0 1 0-5.400 0 2.700 2.700 0 0 0 5.400 0z',
  shape:
    'M4.500 9V7A2.500 2.500 0 0 1 7 4.500h2M15 4.500h2A2.500 2.500 0 0 1 19.500 7v2M19.500 15v2a2.500 2.500 0 0 1-2.500 2.500h-2M9 19.500H7A2.500 2.500 0 0 1 4.500 17v-2',
  you: 'M12 11.500a3.800 3.800 0 1 0 0-7.600 3.800 3.800 0 0 0 0 7.600zM4.500 20c.8-4 3.800-5.300 7.500-5.300s6.700 1.300 7.500 5.300',
  fit: 'M4.500 9V4.500H9M19.500 9V4.500H15M4.500 15v4.500H9M19.500 15v4.500H15',
  go: 'M5 12h14M13 6l6 6-6 6',
  back: 'M15 5l-7 7 7 7',
  img: 'M5.500 4.500h13a1.500 1.500 0 0 1 1.500 1.500v12a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 18V6a1.500 1.500 0 0 1 1.500-1.500zM4.500 16.500l4.500-4.500 4 4 2.500-2.500 4 4M15 8.800h.01',
  down: 'M12 4v11M7.500 10.500L12 15l4.500-4.500M5 19.500h14',
  card: 'M5 5.500h14a1.500 1.500 0 0 1 1.500 1.500v10a1.500 1.500 0 0 1-1.500 1.500H5A1.500 1.500 0 0 1 3.500 17V7A1.500 1.500 0 0 1 5 5.500zM7 14.500h5M7 11.500h3',
  ok: 'M5 12.500l4.500 4.500L19 7.500',
  x: 'M7 7l10 10M17 7L7 17',
  plus: 'M12 5v14M5 12h14',
  lock: 'M7.500 10.500V8a4.500 4.500 0 0 1 9 0v2.500M8 10.500h8a2.500 2.500 0 0 1 2.500 2.500v4.500A2.500 2.500 0 0 1 16 20H8a2.500 2.500 0 0 1-2.500-2.500V13A2.500 2.500 0 0 1 8 10.500z',
  eye: 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM12 14.800a2.800 2.800 0 1 0 0-5.600 2.800 2.800 0 0 0 0 5.600z',
  tel: 'M6.500 4h3l1.500 4-2 1.500a11 11 0 0 0 5.500 5.500l1.500-2 4 1.500v3A2 2 0 0 1 18 19.500 14.500 14.500 0 0 1 4.500 6a2 2 0 0 1 2-2z',
  mail: 'M6 5.500h12A2.500 2.500 0 0 1 20.500 8v8a2.500 2.500 0 0 1-2.500 2.500H6A2.500 2.500 0 0 1 3.500 16V8A2.500 2.500 0 0 1 6 5.500zM4.500 7.500l7.500 5.500 7.500-5.500',
  pin: 'M12 21c4.500-4.800 6.800-8.300 6.800-11.200a6.800 6.800 0 0 0-13.600 0C5.200 12.700 7.500 16.200 12 21zM12 12.300a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
  globe:
    'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3.600 6 3.600 9s-.6 6-3.600 9c-3-3-3.600-6-3.600-9s.6-6 3.600-9z',
  chat: 'M5.500 5.500h13A2.500 2.500 0 0 1 21 8v6.500a2.500 2.500 0 0 1-2.500 2.500H12l-5 4v-4H5.500A2.500 2.500 0 0 1 3 14.500V8a2.500 2.500 0 0 1 2.500-2.500z',
  two: 'M9 11.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 19.500c.6-3.500 3.200-5 6.500-5s5.900 1.500 6.500 5M16 5a3.300 3.300 0 0 1 0 6.300M18 14.800c2 .6 3.200 2.200 3.600 4.700',
  qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2M20 14v6h-6v-1M17 17h.01',
  bin: 'M5 7h14M10 7V4.500h4V7M7 7l.8 12.500h8.400L17 7',
  pal: 'M12 3.500a8.500 8.500 0 1 0 0 17c1.500 0 2-1 1.600-2.100-.5-1.400.3-2.400 1.700-2.400h1.900a3.300 3.300 0 0 0 3.300-3.300C20.500 7.300 16.700 3.500 12 3.500zM7.800 12.500h.01M9.300 8.300h.01M14.200 7.800h.01',
  share: 'M12 15V4M8 7.500L12 3.500l4 4M6 11.500v7.500h12v-7.500',
  link: 'M10 13.500a3.500 3.500 0 0 0 5 0l3-3a3.500 3.500 0 0 0-5-5l-1 1M14 10.500a3.500 3.500 0 0 0-5 0l-3 3a3.500 3.500 0 0 0 5 5l1-1',
  pen: 'M5 19l1-4L16.500 4.500l3 3L9 18zM14.500 6.500l3 3',
  cal: 'M5.500 6h13A1.500 1.500 0 0 1 20 7.500v11a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 18.500v-11A1.500 1.500 0 0 1 5.500 6zM4 10.500h16M8.500 3.500v4M15.500 3.500v4',
  bars: 'M5 19.500v-6M12 19.500v-15M19 19.500v-10',
  spark: 'M12 3.500l2 6.500 6.500 2-6.500 2-2 6.500-2-6.500-6.500-2 6.500-2z',
  star: 'M12 3.800l2.500 5.300 5.700.8-4.200 4 1 5.800-5-2.800-5 2.800 1-5.800-4.200-4 5.700-.8z',
  grip: 'M9 6.500h.01M15 6.500h.01M9 12h.01M15 12h.01M9 17.500h.01M15 17.500h.01',
  dots: 'M5 12h.01M12 12h.01M19 12h.01',
  cam: 'M4.500 8.500h3l1.500-2.500h6l1.500 2.500h3v10h-15zM12 16a2.800 2.800 0 1 0 0-5.600 2.800 2.800 0 0 0 0 5.600z',
  paste:
    'M9.500 5H9a3 3 0 0 0-3 3v9.500a3 3 0 0 0 3 3h6a3 3 0 0 0 3-3V8a3 3 0 0 0-3-3h-.5M9.500 3.500h5v3h-5z',
};

export const PET =
  'M-7 -52C-33.6 -106 -56 -150 -56 -206A56 56 0 0 1 56 -206C56 -150 33.600 -106 7 -52A8 8 0 0 1 -7 -52Z';

export const petals = (mid: string, c = '') =>
  `<svg class="petals ${c}" viewBox="0 0 400 300" aria-hidden="true"><g transform="translate(200 288)"><path class="pl" d="${PET}" fill="#ff5c8a"/><path class="pr" d="${PET}" fill="#ffb26b"/><path class="pm" d="${PET}" fill="${mid}"/></g></svg>`;

let opened = false;

export const LOGO = () => {
  const o = !opened;
  opened = true;
  return `<span class="logo">${petals('#b3124f', o ? 'open' : '')}Canopy</span>`;
};

export const BACK = `<button class="ico" data-a="back" aria-label="Back">${svg(I.back, 24, 2.2)}</button>`;

/** The top line of a place in the menu. The menu itself leads back, so the arrow shows only where there is none. */
export const head = (right = '') =>
  `<header class="bar tp${right ? ' has' : ''}">${BACK}${right || '<span></span>'}</header>`;

/** Shapes that stand in for what is still on its way. They show only when that takes a moment. */
export const soon = (words: string, n: number, cls = '') =>
  `<div class="skl ${cls}" role="status"><span class="vh">${words}</span>${'<i></i>'.repeat(n)}</div>`;

export const seg = (
  label: string,
  l: [key: string | number, words: string][],
  on: string | number,
  at: string,
) =>
  `<div class="seg" role="group" aria-label="${label}">${l.map(([k, t]) => `<button data-${at}="${k}" aria-pressed="${on === k}">${t}</button>`).join('')}</div>`;

export const since = (t: number) => {
  const d = (Date.now() - t) / 6e4;
  const f = (n: number, w: string) => n + ' ' + w + (n === 1 ? '' : 's') + ' ago';
  return d < 1
    ? 'Just now'
    : d < 60
      ? f(Math.floor(d), 'minute')
      : d < 1440
        ? f(Math.floor(d / 60), 'hour')
        : d < 10080
          ? f(Math.floor(d / 1440), 'day')
          : new Date(t).toLocaleDateString('en', { day: 'numeric', month: 'short' });
};

export const soc = (id: string) => globalThis.CanopyProfiles?.SOC.find((x) => x.id === id);

export const netName = (id: string): string => (id === 'web' ? 'Website' : soc(id)?.n || id);

export const netIcon = (id: string, w = 23) =>
  id === 'web'
    ? svg(I.globe, w, 1.9)
    : `<svg viewBox="0 0 24 24" width="${w}" height="${w}" aria-hidden="true"><path fill="currentColor" d="${soc(id)?.d || ''}"/></svg>`;
