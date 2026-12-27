/* A meeting poll: tick what suits, leave a name, change it later. After it is decided, the time itself. */
import { DF, E, Fault, ask, icon, lang } from '../shared/html.ts';
import { find, lasts, root, say, top } from './state.ts';

type Poll = {
  title: string;
  mins: number;
  note: string;
  done: number;
  people: number;
  with: string;
  times: { start: number; n: number; past: boolean }[];
  name: string;
  mine: number[];
  key?: string;
};
const p = root?.dataset.poll || '',
  KEEP = 'cal-poll-' + p;
let P: Poll,
  name = '',
  picks = new Set<number>();
const w = (o: Intl.DateTimeFormatOptions, t: number) => DF(lang, o).format(t);
const time = (t: number) => w({ hour: 'numeric', minute: '2-digit' }, t);
/* the browser may refuse to keep things. Then the answer can only not be changed later. */
const kept = (v?: string): string => {
  try {
    if (v) localStorage.setItem(KEEP, v);
    return localStorage.getItem(KEEP) || '';
  } catch {
    return '';
  }
};
const note = (): string => {
  const z = E(Intl.DateTimeFormat().resolvedOptions().timeZone.replace(/_/g, ' '));
  return `<p class="cc-note">Times are in your time zone (${z}).</p>`;
};

const decided = (): string => {
  const link = P.note.match(/https:\/\/\S+/)?.[0];
  return `<h1 tabindex="-1">It is decided</h1><div class="cc-tick"><div class="cc-t1"><i>${icon.ok}</i><p class="cc-big">${w({ weekday: 'short' }, P.done)} ${w({ day: 'numeric' }, P.done)}<br>${time(P.done)}</p><p class="cc-hour">${w({ month: 'long', year: 'numeric' }, P.done)}, until ${time(P.done + P.mins * 6e4)}</p></div><div class="cc-t2"><dl><div><dt>What</dt><dd>${E(P.title)}</dd></div>${P.with ? `<div><dt>With</dt><dd>${E(P.with)}</dd></div>` : ''}${P.note ? `<div><dt>Where</dt><dd>${link ? `<a href="${E(link)}" target="_blank" rel="noopener noreferrer">${E(P.note)}</a>` : E(P.note)}</dd></div>` : ''}</dl><a class="cc-btn" href="/cal/poll/${p}.ics" download>${icon.date}Add to my calendar</a></div></div>${note()}`;
};
const sent = (): string =>
  `<h1 tabindex="-1">Thank you, ${E(P.name)}</h1><p class="cc-sub">${P.mine.length ? `You can make ${P.mine.length} of ${P.times.length} times.` : 'You said none of these times suit you.'} Come back to this page to see which one it will be.</p><button class="cc-btn cc-w" data-a="change">Change my answer</button>`;
const row = (t: Poll['times'][number]): string => {
  const on = picks.has(t.start),
    /* somebody's own earlier answer is not counted twice */
    n = t.n - (P.mine.includes(t.start) ? 1 : 0) + (on ? 1 : 0),
    all = P.people + (P.name ? 0 : 1);
  return `<button data-pick="${t.start}" aria-pressed="${on}"${t.past ? ' disabled' : ''}><span><b>${w({ weekday: 'short' }, t.start)}</b><small>${w({ day: 'numeric', month: 'short' }, t.start)}</small></span><span><b>${time(t.start)}</b><i aria-hidden="true"><s style="width:${Math.round((n / all) * 100)}%"></s></i><small>${t.past ? 'Over' : n ? `${n} can` : 'Nobody yet'}</small></span><em aria-hidden="true">${icon.ok}</em></button>`;
};
const rows = () => P.times.map(row).join('');
const form = (): string =>
  `<h1 tabindex="-1">Which times suit you?</h1><p class="cc-sub">${E(P.title)}, ${lasts(P.mins)}</p>${P.note ? `<p class="cc-note">${E(P.note)}</p>` : ''}<div class="cc-poll" role="group" aria-label="Times">${rows()}</div>${note()}<div class="cc-low"><form id="cc-f" novalidate><label><span>Your name</span><input name="name" autocomplete="name" maxlength="60" value="${E(name)}"></label><label class="cc-hp" aria-hidden="true">Leave empty<input name="site" tabindex="-1" autocomplete="off"></label></form><p class="cc-err" role="alert"></p><button class="cc-btn" data-a="vote">${button()}</button></div>`;
const button = () => (picks.size ? 'Send my times' : 'None of these suit me');

const draw = (view: 'form' | 'sent' | 'done') => {
  root.className = view === 'done' ? 'cc-end' : 'cc-solo cc-ask';
  root.innerHTML = view === 'done' ? decided() : view === 'sent' ? sent() : form();
};
const take = (o: Poll) => {
  P = o;
  name = o.name || name;
  picks = new Set(o.mine);
};
const vote = async (b: HTMLButtonElement) => {
  b.disabled = true;
  say('');
  try {
    const key = kept(),
      o = await ask<Poll>('POST', 'vote', {
        ...{ p, name, picks: [...picks], site: find<HTMLInputElement>('[name=site]')?.value },
        ...(key ? { key } : {}),
      });
    if (!o.times) return;
    if (o.key) kept(o.key);
    take(o);
    draw('sent');
    top();
  } catch (e) {
    const x = e as Fault;
    if (x.code === 409) return void open();
    b.disabled = false;
    say(x.message, x.at);
  }
};
const open = async (): Promise<void> => {
  try {
    take(await ask<Poll>('GET', `poll?p=${p}&key=${kept()}`));
    draw(P.done ? 'done' : P.name ? 'sent' : 'form');
  } catch (e) {
    root.innerHTML = `<h1 tabindex="-1">${(e as Fault).code === 404 ? 'This poll is over' : 'Something went wrong'}</h1><p class="cc-sub">${E((e as Error).message)}</p>`;
  }
};

export const poll = (): void => {
  root.addEventListener('click', (e) => {
    const b = (e.target as Element).closest('button'),
      d = b?.dataset;
    if (!b || !d || b.disabled) return;
    if (d.pick) {
      const t = +d.pick;
      if (!picks.delete(t)) picks.add(t);
      find('.cc-poll')!.innerHTML = rows();
      find(`[data-pick="${t}"]`)?.focus({ preventScroll: true });
      find('[data-a=vote]')!.textContent = button();
    } else if (d.a === 'vote') void vote(b);
    else if (d.a === 'change') {
      draw('form');
      top();
    }
  });
  root.addEventListener('input', (e) => {
    const t = e.target as HTMLInputElement;
    if (t.name === 'name') name = t.value;
    say('');
  });
  root.addEventListener('submit', (e) => {
    e.preventDefault();
    find('[data-a=vote]')?.click();
  });
  void open();
};
