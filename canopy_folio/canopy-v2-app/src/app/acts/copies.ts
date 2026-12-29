/* What buttons do: copies of my page, and what each service costs. */
import { amount } from '../../rules.ts';
import type { Copy1 } from '../types.ts';
import { api, keep, push, took } from '../api.ts';
import { $, app, el, type Trouble } from '../dom.ts';
import { draw } from '../draw.ts';
import { go, load } from '../flow.ts';
import { say } from '../say.ts';
import { S } from '../state.ts';

const got = (o: { list: Copy1[] }): void => {
  S.copies = o.list;
  if (S.step === 'copies') draw(null);
};
export const copies = (): Promise<void> =>
  api('GET', '/api/editions').then(got, (e: Trouble) => say(e.message));

app.addEventListener(
  'submit',
  (e) => {
    if (el(e).id !== 'cpf') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const i = $('#cpn')!;
    void (async () => {
      try {
        /* what was typed a moment ago belongs in the copy too */
        await push();
        const o = await api('POST', '/api/editions', { name: i.value });
        i.value = '';
        got(o);
        say('Kept');
      } catch (x) {
        $('#cpx')!.textContent = (x as Trouble).message;
        i.focus();
      }
    })();
  },
  true,
);
app.addEventListener('input', (e) => {
  if (el(e).id === 'cpn') $('#cpx')!.textContent = '';
});
app.addEventListener('click', (e) => {
  const b = el(e).closest<HTMLElement>('[data-ce]');
  if (!b) return;
  const [how, id] = b.dataset.ce!.split(':');
  const x = S.copies?.find((y) => y.id === id);
  if (!x) return;
  if (how === 'drop') {
    if (confirm(`Remove “${x.name}”? This copy cannot be brought back.`))
      api('POST', '/api/editions/drop', { id }).then(got, (t: Trouble) => say(t.message));
    return;
  }
  void (async () => {
    try {
      await push();
      const o = await api('POST', '/api/editions/use', { id });
      took(o);
      load(o.page.draft);
      keep(false);
      S.copies = o.list;
      go('draft');
      say(x.past ? 'The page as it was is in your editor' : `“${x.name}” is in your editor`);
    } catch (t) {
      say((t as Trouble).message);
    }
  })();
});
/* costs, on the screen with the numbers */
app.addEventListener('change', (e) => {
  const x = el(e);
  const t = x.dataset?.cost;
  if (t === undefined) return;
  const cost = amount(x.value);
  api('POST', '/api/costs', { what: t, cost }).then(
    () => {
      const r = S.num?.earned?.find((y) => y.t === t);
      if (r) r.cost = cost;
      draw(null);
    },
    (y: Trouble) => say(y.message),
  );
});

export const copyActs = {
  copies() {
    go('copies');
  },
};
