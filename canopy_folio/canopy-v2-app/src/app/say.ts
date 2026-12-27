/* Short messages to the person using the app. */
import { $, $$, calm, esc } from './dom.ts';
import { I, svg } from './icons.ts';
import { S } from './state.ts';
import { fill } from './frame.ts';
import { looks } from './page.ts';
import { retool } from './tools.ts';
import { viewNote } from './sheet.ts';

let tSay: ReturnType<typeof setTimeout> | undefined;

export let note1 = '';

/* in the editor a short word goes in the line under the button, where it covers nothing */
export const say = (t: string) => {
  const v = S.step === 'draft' && !S.pub && $('#vn');
  if (v && (v.offsetParent || S.form) && t.length < 44) {
    note1 = `<span class="oks">${svg(I.ok, 17, 3)}${esc(t)}</span>`;
    v.innerHTML = note1;
    $('#say')!.textContent = '';
    clearTimeout(tSay);
    tSay = setTimeout(() => {
      note1 = '';
      const n = $('#vn');
      if (n) {
        n.innerHTML = viewNote();
      }
    }, 2600);
    return;
  }
  $('#say')!.textContent = t;
  clearTimeout(tSay);
  tSay = setTimeout(() => ($('#say')!.textContent = ''), 3600);
};

/* the small picture of the chosen look stays in sight */
export const small1 = (b?: ScrollBehavior) => {
  const t = $('.lth[aria-pressed=true]');
  const y = t?.parentElement;
  const z = $('#tool');
  if (!t) {
    return;
  }
  const o = { behavior: b || (calm() ? 'auto' : 'smooth') };
  y!.scrollTo({ left: t.offsetLeft - (y!.clientWidth - t.offsetWidth) / 2, ...o });
  z!.scrollTo({ top: t.offsetTop - (z!.clientHeight - t.offsetHeight) / 2, ...o });
};

export const mark = (n: number) => {
  if (n === S.look) {
    return;
  }
  S.look = n;
  $$('[data-l]').forEach((b) => {
    const on = +b.dataset.l! === n;
    if (b.matches('button')) {
      b.setAttribute('aria-pressed', String(on));
    } else {
      b.dataset.on = String(on);
      b.setAttribute('aria-label', `Look ${+b.dataset.l! + 1} of ${looks().length}${on ? ', chosen' : ''}`);
    }
  });
  small1();
  if (['tone', 'font', 'shape'].includes(S.tool)) {
    retool();
  }
  fill(true);
};
