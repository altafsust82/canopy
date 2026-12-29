/* Questions before something is removed, and what happens after signing in. */
import { $, esc, type Trouble } from './dom.ts';
import { S, now } from './state.ts';
import { api, keep, pack, push } from './api.ts';
import { go, load } from './flow.ts';
import { publish } from './publish.ts';
import { say } from './say.ts';

/* the assistant demo asks the same tools real assistants use, and puts the answer in a sentence */
export const ask1 = async (b: HTMLButtonElement) => {
  const t = b.dataset.ask1;
  S.chat.push(['q', b.textContent]);
  b.disabled = true;
  const put = () => {
    const c = $('#ch');
    if (c) {
      c.innerHTML = S.chat.map(([w, x]) => `<p class="${w}">${esc(x)}</p>`).join('');
      c.lastElementChild!.scrollIntoView({ block: 'nearest' });
    }
  };
  put();
  try {
    const { answer: a } = await api('POST', '/api/agent', {
      tool: t,
      args:
        t === 'draft_message'
          ? { message: 'Hello! I would like to know more about your work.' }
          : t === 'get_available_slots'
            ? { days: 14 }
            : {},
    });
    const n = S.name.split(' ')[0];
    const l = (x: string[]) => (x.length > 1 ? x.slice(0, -1).join(', ') + ' and ' + x.at(-1) : x[0] || '');
    S.chat.push([
      'a',
      t === 'get_tree_summary'
        ? `${a.name}: ${a.about}.${a.summary ? ' ' + a.summary : ''}${a.parts[0]?.names?.length ? ' Offers ' + l(a.parts[0].names) + '.' : ''}${a.status ? ' ' + a.status + '.' : ''}`
        : t === 'get_available_slots'
          ? a.free.length
            ? `${n} is free ${l(
                a.free
                  .filter(
                    (x: { start: string | any[] }, i: any, z: any[]) =>
                      z.findIndex(
                        (y: { start: string | any[] }) => y.start.slice(0, 10) === x.start.slice(0, 10),
                      ) === i,
                  )
                  .slice(0, 3)
                  .map((x: { local: any }) => x.local),
              )}. Shall I prepare one for you to confirm?`
            : `${n} has nothing free in the next two weeks.`
          : 'I wrote it for you. Open the link and tap Send yourself. Nothing is sent until you do.',
    ]);
  } catch (err) {
    const e = err as Trouble;
    S.chat.push(['a', e.message]);
  }
  b.disabled = false;
  put();
};

/* what happens once somebody is signed in */
export const after = async () => {
  if (S.after === 'publish') {
    return publish();
  }
  try {
    await push();
    go(S.job ? 'draft' : 'ask');
  } catch (err) {
    const e = err as Trouble;
    say(e.message);
    go('draft');
  }
};

export const follow = async () => {
  const n = S.follow;
  S.follow = S.after = '';
  try {
    sessionStorage.removeItem('canopy-follow');
  } catch {}
  try {
    await api('POST', '/api/follow', { name: n, on: true });
  } catch (err) {
    const e = err as Trouble;
    if (e.code !== 400) {
      go('me');
      return say(e.message);
    }
  }
  location.href = '/' + n;
};

export const signed = () => {
  if (S.after === 'follow' && S.follow) {
    return follow();
  }
  /* the private link of a badge was opened before they signed in */
  try {
    const seat = localStorage.getItem('canopy-seat');
    if (seat && S.page?.live) {
      localStorage.removeItem('canopy-seat');
      api('POST', '/api/seat', { seat }).then(
        () => say('Your badge now leads to your page'),
        () => {},
      );
    }
  } catch {}
  if (S.after && /^(ideas|programs|pages|join\/)/.test(S.after)) {
    return location.replace(S.after === 'pages' ? '/?in=pages' : '/' + S.after);
  }
  const p = S.page;
  const local = S.job && (!now.kept?.who || now.kept.who !== S.user!.id);
  if (p && local) {
    const d = pack();
    const t = p.draft;
    if (
      (['job', 'name', 'town', 'email', 'phone'] as const).some((k) => (d[k] || '') !== (t[k] || '')) ||
      JSON.stringify(d.links) !== JSON.stringify(t.links)
    ) {
      return go('which');
    }
  }
  if (p && !local) {
    load(p.draft);
    keep(false);
    return S.after === 'publish' ? publish() : go('home');
  }
  if (p) {
    S.force = true;
  }
  return S.job ? after() : go('ask');
};
