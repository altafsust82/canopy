/* The same page for different people: what shows today, in this country, through this link, in which order, and on which address. */
import type { IncomingMessage as Req } from 'node:http';
import { PART } from '../src/page/blocks.ts';
import { fits, inOrder, lensOf } from '../src/reads.ts';
import type { BlockKind } from '../src/types.ts';
import type { Public } from './clean.ts';

/** Two letters for the country of a visitor. The host in front of Canopy knows it; at home the language of the browser is the best guess. */
export const landOf = (q: Req): string => {
  const h = process.env.CANOPY_PROXY === '1' ? String(q.headers['cf-ipcountry'] || '') : '';
  if (/^[A-Z]{2}$/.test(h) && h !== 'XX' && h !== 'T1') return h;
  return (
    /^[a-z]{2,3}(?:-[A-Za-z]{4})?-([A-Z]{2})\b/.exec(String(q.headers['accept-language'] || ''))?.[1] || ''
  );
};
/** Only the parts that show for this visitor, in the order that suits them. */
export const seenBy = <T extends Pick<Public, 'extra'>>(
  l: T,
  w: { land?: string; word?: string; lens?: string | null } = {},
): T =>
  l.extra
    ? {
        ...l,
        extra: inOrder(
          l.extra.filter((b) => fits(b.when, { land: w.land || '', word: (w.word || '').slice(0, 20) })),
          lensOf(w.lens),
        ),
      }
    : l;
/** Which part has this word as its own address. */
export const ownPart = (l: Pick<Public, 'extra'>, word: string): BlockKind | '' =>
  l.extra?.find((b) => b.own && !b.lock && PART[b.k] === word)?.k || '';
