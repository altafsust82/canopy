/* Writing the questions of a request form. */
import { asked, asks, type Ask, type AskKind } from '../rules.ts';
import type { Form } from './types.ts';
import { esc } from './dom.ts';
import { I, svg } from './icons.ts';

const KIND: [AskKind, string][] = [
  ['short', 'A short answer'],
  ['long', 'A longer answer'],
  ['pick', 'Choose one'],
  ['yes', 'Yes or no'],
  ['date', 'A day'],
  ['num', 'A number'],
];
const WORD = Object.fromEntries(KIND) as Record<AskKind, string>;

/* what is being typed: kept as it is, because the saved form leaves out what is not finished */
let of: Form | null = null;
let list: Ask[] = [];
let open = -1;
const now = (F: Form): Ask[] => {
  if (of !== F) {
    of = F;
    list = asks(F.v.q || '');
    open = -1;
  }
  return list;
};
const keep = (F: Form): void => {
  F.v.q = asked(list);
};

export const askList = (F: Form): string => {
  const l = now(F);
  return `<h3>Questions</h3><ol class="qe">${l
    .map((a, i) =>
      i === open
        ? `<li class="on"><label class="nf"><span>Question ${i + 1}</span><input data-aq="${i}:t" maxlength="120" value="${esc(a.t)}" placeholder="What do you need?"></label><label class="nf"><span>How do they answer?</span><select data-aq="${i}:k">${KIND.map(([k, w]) => `<option value="${k}"${a.k === k ? ' selected' : ''}>${w}</option>`).join('')}</select></label>${a.k === 'pick' ? `<label class="nf"><span>The choices, one on each line</span><textarea data-aq="${i}:l" rows="3" maxlength="330">${esc(a.l.join('\n'))}</textarea></label>` : ''}<label class="tg"><span><b>They must answer this</b></span><input type="checkbox" role="switch" data-aqn="${i}"${a.need ? ' checked' : ''}></label><div class="qeb"><button data-aqm="${i}:-1" aria-label="Move up"${i ? '' : ' disabled'}>${svg('M12 19V5M6 11l6-6 6 6', 20, 2.2)}</button><button data-aqm="${i}:1" aria-label="Move down"${i < l.length - 1 ? '' : ' disabled'}>${svg('M12 5v14M6 13l6 6 6-6', 20, 2.2)}</button><button data-aqm="${i}:0">Remove</button><button data-aqo="${i}" class="dn">Done</button></div></li>`
        : `<li><button data-aqo="${i}"><b>${esc(a.t || 'New question')}</b><small>${WORD[a.k]}${a.need ? '' : ', can be skipped'}</small>${svg(I.pen, 19, 1.9)}</button></li>`,
    )
    .join(
      '',
    )}</ol>${l.length < 12 ? `<button class="adx" data-aqo="new">${svg(I.plus, 20, 2.4)}Add a question</button>` : ''}${l.length > 6 ? '<p class="hint">Long forms are left half way. Three to five questions is best.</p>' : ''}`;
};
/** Opens a question, closes it, or makes a new one. Gives back what to focus. */
export const askOpen = (F: Form, v: string): string => {
  const l = now(F);
  if (v === 'new') {
    if (open >= 0 && !l[open]?.t.trim()) l.splice(open, 1);
    l.push({ k: 'short', t: '', need: false, l: [] });
    open = l.length - 1;
  } else if (open === +v) {
    if (!l[open]!.t.trim()) l.splice(open, 1);
    open = -1;
  } else {
    open = +v;
  }
  keep(F);
  return open >= 0 ? `[data-aq="${open}:t"]` : '.qe + .adx';
};
export const askMove = (F: Form, v: string): void => {
  const l = now(F);
  const [i = 0, by = 0] = v.split(':').map(Number);
  const [a] = l.splice(i, 1);
  open = by ? i + by : -1;
  if (by) l.splice(open, 0, a!);
  keep(F);
};
export const askType = (F: Form, v: string, typed: string): void => {
  const [i = '0', f] = v.split(':');
  const a = now(F)[+i]!;
  if (f === 't') a.t = typed;
  else if (f === 'k') a.k = typed as AskKind;
  else a.l = typed.split('\n').map((x) => x.trim());
  keep(F);
};
export const askNeed = (F: Form, i: number, on: boolean): void => {
  now(F)[i]!.need = on;
  keep(F);
};
