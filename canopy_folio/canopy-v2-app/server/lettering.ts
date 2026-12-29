/* Which kind of lettering the headings of a page have, so letters to clients can follow it. */
import { setCss } from '../src/page/four-css.ts';
import { SETS } from '../src/page/shade.ts';

type Kind = 'serif' | 'poster' | 'mono' | '';
const known = new Map<string, Kind>();
/** Read once from the look itself, so a new look needs nothing here. */
const ofLook = (look: string): Kind => {
  let k = known.get(look);
  if (k === undefined) {
    const css = SETS.includes(look as never) ? setCss(look as never) : '';
    const f = css.match(/font-family:(Gelasio|Instrument|Oswald|Bangers|Anton|JetBrains)\b/)?.[1] || '';
    k =
      look === 'trade'
        ? 'poster'
        : /Gel|Ins/.test(f)
          ? 'serif'
          : /Osw|Ban|Ant/.test(f)
            ? 'poster'
            : f
              ? 'mono'
              : '';
    known.set(look, k);
  }
  return k;
};
export const lettering = (l: { look: string; font?: string; face?: string }): Kind =>
  l.face ? '' : (l.font as Kind) || ofLook(l.look);
