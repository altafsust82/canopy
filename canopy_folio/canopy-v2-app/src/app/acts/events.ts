/* What buttons do: badges for an event. */
import { api } from '../api.ts';
import { $, $$, app, el, type Trouble } from '../dom.ts';
import { draw } from '../draw.ts';
import { go } from '../flow.ts';
import { give } from '../hand.ts';
import { say } from '../say.ts';
import { badges, slips } from '../share/badge.ts';
import { S } from '../state.ts';

type Got = { events?: typeof S.evs } & Partial<NonNullable<typeof S.evt>>;
const got = (o: Got): void => {
  if (o.events) S.evs = o.events;
  if (o.event && o.seats) S.evt = { event: o.event, seats: o.seats };
  if (S.step === 'events' || S.step === 'event') draw(null);
};
const oops = (e: Trouble): void => say(e.message);
export const events = (): Promise<void> => api('GET', '/api/events').then(got, oops);
/** After coming back to one event, or after a refresh, the newest list. */
export const event = (): Promise<void> => {
  const id = S.evt?.event.id;
  if (id) return api('GET', '/api/events/one?id=' + id).then(got, oops);
  go('events');
  return Promise.resolve();
};

app.addEventListener(
  'submit',
  (e) => {
    const f = el(e).id;
    if (f !== 'evn' && f !== 'eva') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const b = $<HTMLButtonElement>('#' + f + ' .btn')!;
    void (async () => {
      b.disabled = true;
      try {
        if (f === 'evn') {
          const o = await api('POST', '/api/events', {
            ...{ name: $('#evt')!.value, day: $('#evd')!.value },
            ...{ place: $('#evw')!.value, guests: $('#evg')!.value },
          });
          got(o);
          go('event');
        } else {
          const o = await api('POST', '/api/events/add', { id: S.evt!.event.id, guests: $('#evg')!.value });
          $('#evg')!.value = '';
          $<HTMLDetailsElement>('.evn')!.open = false;
          got(o);
          say(o.added ? `${o.added} added` : 'They are already on the list');
        }
      } catch (x) {
        const t = x as Trouble;
        $('#evx')!.textContent = t.message;
        $({ name: '#evt', day: '#evd', guests: '#evg' }[t.at || ''] || '#evg')?.focus();
      } finally {
        b.disabled = false;
      }
    })();
  },
  true,
);
app.addEventListener('input', (e) => {
  const x = el(e);
  if (['evt', 'evd', 'evg'].includes(x.id)) $('#evx')!.textContent = '';
  if (x.id !== 'evq') return;
  const w = x.value.trim().toLowerCase().split(/\s+/);
  for (const l of $$('.evg li')) l.hidden = !w.every((y) => l.dataset.f!.includes(y));
});
const file = (t: string) =>
  t
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'event';
app.addEventListener('click', (e) => {
  const b = el(e).closest<HTMLButtonElement>('[data-ev]');
  if (!b || b.disabled) return;
  const [how, k] = b.dataset.ev!.split(':');
  if (how === 'open') {
    const x = S.evs?.find((y) => y.id === k);
    if (!x) return;
    if (S.evt?.event.id !== k) S.evt = null;
    return void api('GET', '/api/events/one?id=' + k).then((o) => {
      got(o);
      go('event');
    }, oops);
  }
  const o = S.evt;
  if (!o) return;
  const id = o.event.id;
  const one = o.seats.find((x) => x.code === k);
  const post = (d: string) => api('POST', '/api/events/seat', { id, code: k, do: d }).then(got, oops);
  if (how === 'link' && one)
    return void navigator.clipboard.writeText(one.own).then(
      () => say(`Private link of ${one.name} copied`),
      () => say(one.own),
    );
  if (how === 'free' && one) {
    if (confirm(`Take the badge of ${one.name} away from this page? They get a new private link.`))
      void post('free');
    return;
  }
  if (how === 'drop' && one) {
    if (confirm(`Remove ${one.name}? A badge that is already printed stops working.`)) void post('drop');
    return;
  }
  if (how === 'gone') {
    if (confirm(`Remove “${o.event.name}”? All its badges stop working.`))
      api('POST', '/api/events/drop', { id }).then((x) => {
        got(x);
        S.evt = null;
        go('events');
      }, oops);
    return;
  }
  void (async () => {
    b.disabled = true;
    try {
      const n = file(o.event.name);
      if (how === 'csv') {
        const { csv } = await api('GET', '/api/events/csv?id=' + id);
        await give(new Blob([csv], { type: 'text/csv' }), n + '-links.csv', 'List saved');
      } else {
        say('Making the sheets…');
        const f = how === 'slips' ? slips : badges;
        await give(await f(o.event.name, o.seats), `${n}-${how}.pdf`, 'Sheets saved');
      }
    } catch (x) {
      oops(x as Trouble);
    } finally {
      b.disabled = false;
    }
  })();
});

export const eventActs = {
  events() {
    go('events');
  },
};
