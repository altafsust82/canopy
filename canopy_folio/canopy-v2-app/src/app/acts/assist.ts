/* What the owner allows assistants. It works at once, also on the page that is online. */
import type { Trouble } from '../dom.ts';
import { $ } from '../dom.ts';
import { api, keep, took } from '../api.ts';
import { draw } from '../draw.ts';
import { say } from '../say.ts';
import { S } from '../state.ts';

export const assist = async (what: object, undo?: () => void): Promise<void> => {
  try {
    const o = took(await api('POST', '/api/assist', what));
    const d = o.page.draft;
    S.ai = d.ai !== false;
    S.shy = !!d.shy;
    S.less = !!d.less;
    S.hint = d.hint || '';
    S.mute = d.mute || [];
    keep(false);
    say('Saved');
    if ('shy' in what) return;
    const x = await api('GET', '/api/calls');
    S.sees = x.sees || null;
    if (S.step === 'ai') draw();
  } catch (err) {
    const e = err as Trouble;
    undo?.();
    const at = e.at === 'hint' && $('#hx');
    if (at) {
      at.textContent = e.message;
      $('#ht')?.focus();
    } else {
      say(e.message);
    }
  }
};
