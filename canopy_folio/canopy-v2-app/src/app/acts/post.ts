/* What buttons do: automatic letters and news. */
import type { NewsDraft, Post1 } from '../types.ts';
import { api } from '../api.ts';
import { $, app, el, type Trouble } from '../dom.ts';
import { draw } from '../draw.ts';
import { go } from '../flow.ts';
import { say } from '../say.ts';
import { S } from '../state.ts';
import { patch } from '../../page/patch.ts';
import { preview } from '../views/post.ts';

const here = () => S.step === 'auto' || S.step === 'news' || S.step === 'write';
let look: ReturnType<typeof setTimeout> | undefined;
const got = (o: Post1): void => {
  S.post = o;
  clearTimeout(look);
  if (!here()) return;
  draw(null);
  /* while news is on its way, the numbers move by themselves */
  if (S.step === 'news' && o.letters.some((x) => x.state === 'send')) look = setTimeout(letters, 15e3);
};
/** The newest state of letters. What somebody is writing stays as it is. */
export const letters = async (): Promise<void> => {
  const had = !!S.post;
  try {
    const o: Post1 = await api('GET', '/api/mail');
    if (!had && !S.nw.body && !S.nw.subject && o.draft) S.nw = o.draft;
    if (S.step === 'write' && had && document.activeElement?.closest('.wrt')) {
      S.post = o;
      return;
    }
    got(o);
  } catch (e) {
    say((e as Trouble).message);
  }
};
const keepAuto = (auto: Partial<Post1['auto']>): Promise<void> =>
  api('POST', '/api/mail', { auto }).then(got, (e: Trouble) => {
    say(e.message);
    draw(null);
  });

let t: ReturnType<typeof setTimeout> | undefined;
const saveDraft = () => {
  clearTimeout(t);
  t = setTimeout(() => {
    api('POST', '/api/mail', { draft: S.nw }).catch(() => {});
  }, 900);
};
const wrong = (e: Trouble): void => {
  const at = $('#nwy') || $('#nwx');
  if (at) at.textContent = e.message;
  else say(e.message);
  const f = $(`[data-nw="${e.at}"]`);
  f?.closest('details')?.setAttribute('open', '');
  f?.focus();
};

const busy = async (b: HTMLButtonElement, words: string, f: () => Promise<void>): Promise<void> => {
  if (b.disabled) return;
  const was = b.textContent;
  b.disabled = true;
  b.textContent = words;
  try {
    await f();
  } catch (e) {
    wrong(e as Trouble);
  } finally {
    b.disabled = false;
    b.textContent = was;
  }
};

app.addEventListener('change', (e) => {
  const x = el(e);
  const k = x.dataset?.au;
  if (k) {
    void keepAuto({ [k]: x.checked });
  } else if (x.dataset?.aw) {
    void keepAuto({ [x.dataset.aw]: x.value });
  }
});
app.addEventListener('input', (e) => {
  const x = el(e);
  if (x.dataset?.nw) {
    S.nw = { ...S.nw, [x.dataset.nw as keyof NewsDraft]: x.value };
    $('#nwy')!.textContent = '';
    const p = $('#ltp');
    const n = document.createElement('template');
    n.innerHTML = preview();
    if (p) patch(p, (n.content.firstElementChild as HTMLElement).innerHTML);
    saveDraft();
  } else if (x.dataset?.aw === 'words') {
    const p = $('#lth')?.querySelector('p');
    if (p) p.textContent = x.value.trim() || S.post!.said;
  }
});
app.addEventListener(
  'submit',
  (e) => {
    if (el(e).id === 'nwf') {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  },
  true,
);
app.addEventListener('click', (e) => {
  const b = el(e).closest<HTMLButtonElement>('[data-pt1],[data-ld]');
  if (!b) return;
  const { pt1, ld } = b.dataset;
  if (pt1) {
    void busy(b, 'Sending…', async () => {
      const o = await api('POST', '/api/mail/test', { what: pt1, ...(pt1 === 'news' ? S.nw : {}) });
      say(`Sent to ${o.to}. Look in your inbox`);
    });
  } else if (ld) {
    const [how, id] = ld.split(':');
    if (
      !confirm(
        how === 'stop'
          ? 'Stop sending? Those who have it keep it. The others do not get it.'
          : 'Take this person off the list? They get no more news, unless they sign up again.',
      )
    )
      return;
    api('POST', '/api/mail/' + how, { id }).then(got, (x: Trouble) => say(x.message));
  }
});

export const postActs = {
  auto() {
    go('auto');
  },
  news() {
    go('news');
  },
  write() {
    go('write');
  },
  mailbox() {
    go('mailbox');
  },
  async sendnews() {
    const n = S.post!.subs.filter((x) => x.state === 'yes').length;
    if (!confirm(`Send “${S.nw.subject || 'your news'}” to ${n === 1 ? '1 person' : n + ' people'} now?`))
      return;
    await busy($('[data-a=sendnews]') as HTMLButtonElement, 'Sending…', async () => {
      const o: Post1 = await api('POST', '/api/mail/send', S.nw);
      S.nw = { subject: '', body: '', url: '', label: '' };
      clearTimeout(t);
      S.post = o;
      go('news');
      say('Your news is on its way');
    });
  },
};
