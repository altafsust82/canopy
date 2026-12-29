/* What buttons do: showing a draft to somebody. */
import type { Room1 } from '../types.ts';
import { api, push } from '../api.ts';
import { $, app, el, type Trouble } from '../dom.ts';
import { draw } from '../draw.ts';
import { go } from '../flow.ts';
import { say } from '../say.ts';
import { S } from '../state.ts';

const got = (o: { rooms: Room1[] }): void => {
  S.rooms = o.rooms;
  if (S.page) S.page.talked = 0;
  if (S.step === 'rooms') draw(null);
};
export const rooms = (): Promise<void> => api('GET', '/api/rooms').then(got, (e: Trouble) => say(e.message));
const send = async (code: string): Promise<void> => {
  const url = `${location.origin}/draft/${code}`;
  try {
    if (navigator.share && matchMedia('(pointer:coarse)').matches)
      await navigator.share({ title: 'My page, not public yet', url });
    else {
      await navigator.clipboard.writeText(url);
      say('Link copied');
    }
  } catch (e) {
    if ((e as Error).name !== 'AbortError') prompt('Copy this link', url);
  }
};
app.addEventListener(
  'submit',
  (e) => {
    if (el(e).id !== 'rmf') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const i = $('#rmn')!;
    void (async () => {
      try {
        /* what was typed a moment ago belongs in the draft they see */
        await push();
        const o = await api('POST', '/api/rooms', { name: i.value });
        i.value = '';
        got(o);
        await send(o.rooms[0].code);
      } catch (x) {
        $('#rmx')!.textContent = (x as Trouble).message;
        i.focus();
      }
    })();
  },
  true,
);
app.addEventListener('input', (e) => {
  if (el(e).id === 'rmn') $('#rmx')!.textContent = '';
});
app.addEventListener('click', (e) => {
  const b = el(e).closest<HTMLElement>('[data-rm]');
  if (!b) return;
  const [how, id] = b.dataset.rm!.split(':') as [string, string];
  if (how === 'send') return void send(id);
  const x = S.rooms?.find((y) => y.code === id);
  if (how === 'shut' && !confirm(`Close the link for ${x?.name}? Their notes go too.`)) return;
  api(
    'POST',
    how === 'shut' ? '/api/rooms/close' : '/api/rooms/done',
    how === 'shut' ? { code: id } : { id, done: how === 'done' },
  ).then(got, (t: Trouble) => say(t.message));
});
export const roomActs = {
  rooms() {
    go('rooms');
  },
};
