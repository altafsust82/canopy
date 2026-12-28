/* What buttons do: messages. */
import type { Message, Stage } from '../types.ts';
import { api, took } from '../api.ts';
import { $, type Trouble } from '../dom.ts';
import { draw } from '../draw.ts';
import { mark } from '../road.ts';
import { say } from '../say.ts';
import { S } from '../state.ts';

/** Draws the messages again and stays where the person was. */
export const again = (focus?: string) => {
  const was = [
    $<HTMLElement>('.ml')?.scrollTop || 0,
    $<HTMLElement>('.md')?.scrollTop || 0,
    $<HTMLElement>('.ibx')?.scrollTop || 0,
  ];
  draw();
  ['.ml', '.md', '.ibx'].forEach((s, i) => {
    const e = $<HTMLElement>(s);
    if (e) e.scrollTop = was[i]!;
  });
  if (focus) $(focus)?.focus({ preventScroll: true });
};

/** Keeps a note, a day to come back or a stage. */
export const keep1 = async (m: Message, o: { note?: string; later?: number; stage?: Stage }) => {
  const r = took(await api('POST', '/api/messages/keep', { id: m.id, ...o }));
  Object.assign(m, (r as unknown as { now: Partial<Message> }).now);
};

export const failed = (e: Trouble) => say(e.message);

let top = 0;
/** Opens one message, or closes it with ''. */
export const openMessage = (id: string) => {
  const e = $<HTMLElement>('.ibx');
  if (!S.mo) top = e?.scrollTop || 0;
  const was = S.mo;
  S.mo = id;
  S.rn = null;
  S.rx = false;
  draw(id ? 1 : -1);
  if (id) {
    $('#mdh')?.focus({ preventScroll: true });
    mark('replace', 'inbox');
  } else {
    $<HTMLElement>('.ibx')!.scrollTop = top;
    $(`[data-mo="${CSS.escape(was)}"]`)?.focus({ preventScroll: true });
  }
};

export const inboxActs = {
  rnew() {
    S.rn = '';
    again('#rn');
  },
  rcut() {
    S.rx = !S.rx;
    again('[data-a=rcut]');
  },
};
