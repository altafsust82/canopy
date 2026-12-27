/* Small pieces every style uses: safe text, links and icons. */

export const E = (text: string): string => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Where a link goes. Other websites open in a tab of their own. */
export const HR = (url: string): string =>
  ` href="${E(url)}"` + (/^https?:/.test(url) ? ' target="_blank" rel="noopener noreferrer"' : '');

/** Text for inside a link. Half an emoji cannot go in one, so a cut one is left out. */
export const enc = (text: string): string =>
  encodeURIComponent(text.replace(/[\ud800-\udbff](?![\udc00-\udfff])/g, ''));

/** An icon made of lines. */
export const L = (d: string, width = 2): string =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="${width}" ` +
  `stroke-linecap="round" stroke-linejoin="round" d="${d}"/></svg>`;
/** A filled icon: the mark of a network. */
export const mark = (d: string): string =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="${d}"/></svg>`;

const SAVE = L('M12 4v11M7.500 10.500L12 15l4.500-4.500M5 19.500h14');
const WEBI = L(
  'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3.600 6 3.600 9s-.6 6-3.600 9c-3-3-3.600-6-3.600-9s.6-6 3.600-9z',
);
const GO = L('M5 12h14M13 6l6 6-6 6');
const UP = L('M7 17L17 7M9 7h8v8');
const TEL = L(
  'M6.500 4h3l1.500 4-2 1.500a11 11 0 0 0 5.500 5.500l1.500-2 4 1.500v3A2 2 0 0 1 18 19.500 14.500 14.500 0 0 1 4.500 6a2 2 0 0 1 2-2z',
);
export const ICONS = {
  PIN: L(
    'M12 21c4.500-4.800 6.800-8.300 6.800-11.200a6.800 6.800 0 0 0-13.600 0C5.200 12.700 7.500 16.200 12 21zM12 12.300a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
  ),
  CLK: L('M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17zM12 7.500V12l3 2'),
  CAL: L(
    'M5.500 6h13A1.500 1.500 0 0 1 20 7.500v11a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 18.500v-11A1.500 1.500 0 0 1 5.500 6zM4 10.500h16M8.500 3.500v4M15.500 3.500v4',
  ),
  MSG: L(
    'M5.500 5.500h13A2.500 2.500 0 0 1 21 8v6.500a2.500 2.500 0 0 1-2.500 2.500H12l-5 4v-4H5.500A2.500 2.500 0 0 1 3 14.500V8a2.500 2.500 0 0 1 2.500-2.500z',
  ),
  TEL,
  GO,
  UP,
  SAVE,
  WEBI,
  STAR: L('M12 3.800l2.500 5.300 5.700.8-4.200 4 1 5.800-5-2.800-5 2.800 1-5.800-4.200-4 5.700-.8z'),
};
