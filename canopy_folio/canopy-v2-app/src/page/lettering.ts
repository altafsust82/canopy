/* The lettering an owner can pick, and the small status label under the name. */
import { STATS } from '../rules.ts';
import type { Status } from '../types.ts';
import { E } from './html.ts';
import type { Me } from './types.ts';

const FACE: Record<string, { family: string; weight: number; spacing: string; more?: string }> = {
  serif: { family: "'Playfair Display',Georgia,serif", weight: 600, spacing: '-.03em' },
  poster: {
    family: 'Anton,Impact,sans-serif',
    weight: 400,
    spacing: '.002em',
    more: ';text-transform:uppercase',
  },
  mono: { family: "'JetBrains','JetBrains Mono',ui-monospace,monospace", weight: 500, spacing: '-.07em' },
};
/** Only the name changes, so everything else stays easy to read. */
export const lettering = (font = ''): string => {
  const f = Object.hasOwn(FACE, font) ? FACE[font] : undefined;
  if (!f) return '';
  return (
    `.id :is(h1,h2),.nm,.tt .nm{font-family:${f.family}!important;font-weight:${f.weight}!important;` +
    `letter-spacing:${f.spacing}!important;line-height:1.06!important${f.more ?? ''}}`
  );
};

export const PILL =
  '.pill{display:inline-flex;align-items:center;gap:8px;width:fit-content;margin-top:12px!important;padding:6px 14px 6px 11px;border-radius:17px;font-size:15px!important;font-weight:500;line-height:1.35;background:color-mix(in srgb,currentColor 14%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,currentColor 26%,transparent)}.pill i{width:9px;height:9px;border-radius:50%;background:#35c27f;flex:none}.pill.busy i{background:#ffb04a}.pill.few i{background:#ffb04a}.pill.away i,.pill.shut i,.pill.full i{background:#a79aa1}';
/** "Taking new work", "Open now" and the like. */
export const pill = (me: Me): string => {
  let label: [cls: string, words: string] | null = null;
  if (me.stat === 'auto') label = me.open ? (me.open.now ? ['', 'Open now'] : ['shut', 'Closed now']) : null;
  else if (me.stat) label = [me.stat, STATS[me.stat as Status]];
  return label ? `<p class="pill ${label[0]}"><i></i>${E(label[1])}</p>` : '';
};
