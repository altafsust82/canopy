/* Which website is asked. Tests ask a small server of their own instead. */
import type { Post } from '../src/types.ts';

/** Something new on a page elsewhere, with the address of its picture. */
export type Raw = Post & { pic: string };
export const host = (h: string): string => {
  const t = process.env.CANOPY_URL ? '' : process.env.CANOPY_IMPORT_TEST;
  return t ? `http://${t}/${h}` : 'https://' + h;
};
export const inTest = (u: URL): string =>
  u.host === process.env.CANOPY_IMPORT_TEST && !process.env.CANOPY_URL
    ? u.pathname.slice(1)
    : u.hostname.replace(/^www\./, '') + u.pathname;
