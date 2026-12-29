/* Help from Claude, when this Canopy has a key: words for a picture, one line in three voices, and whether an
   assistant names you. Every answer is a suggestion to tap, and nothing is asked before a tap. */
import { $, esc, type Trouble } from './dom.ts';
import { api, pack } from './api.ts';
import { again } from './acts/inbox.ts';
import { I, svg } from './icons.ts';
import { picOf } from './forms/pic.ts';
import { S } from './state.ts';

type Seen = { busy: boolean; next: number; word?: string; l: { at: number; l: Asked[] }[] };
type Asked = { q: string; named: boolean; sites: string[] };
const have = (): boolean => S.mind && !!S.user;
/** What was said and is not chosen yet. It goes when another line is written. */
let lines: [string, string][] = [];
let lineFor = '';
let seen: Seen | null = null;
let wait: ReturnType<typeof setTimeout> | undefined;

const FROM =
  'What you see here goes to Claude, made by Anthropic, when you tap. Read the answer before you use it.';

/** Beside the box for what is on a picture. */
export const picHelp = (): string =>
  have() && /^\/p\//.test(picOf(S.form!.i as number) || '')
    ? `<button class="adx sol" data-mi="pic">${svg(I.spark, 20, 1.9)}Describe it for me</button><p class="hint">The picture goes to Claude, made by Anthropic, when you tap. Read the answer before you save it.</p>`
    : '';
/** Under the line about somebody's work. */
export const lineHelp = (): string =>
  !have() || !S.job
    ? ''
    : `<div id="mil">${
        lines.length && lineFor === S.line
          ? lines
              .map(
                ([n, t]) => `<button class="sug" data-tw="${esc(t)}"><small>${n}</small>${esc(t)}</button>`,
              )
              .join('')
          : ''
      }<button class="adx sol" data-mi="line">${svg(I.spark, 20, 1.9)}${lines.length && lineFor === S.line ? 'Try again' : 'Write three versions'}</button><p class="hint">${FROM}</p></div>`;

/** Under the box for an answer: a draft that nobody has seen yet. */
export const replyHelp = (id: string, note = false): string =>
  !have()
    ? ''
    : `<div class="mir"><button class="adx sol" data-mi="reply" data-${note ? 'note' : 'msg'}="${esc(id)}">${svg(I.spark, 20, 1.9)}Write a draft for me</button><p class="hint">Claude, made by Anthropic, reads this message and your page, without the email or phone number. You change it, and only you send it.</p></div>`;
/** Beside the list of prices they have. */
export const priceHelp = (): string =>
  !have()
    ? ''
    : `<label class="fil">${svg(I.spark, 22, 1.9)}<b>A PDF or a photo of your price list</b><input type="file" accept="application/pdf,.pdf,image/*" data-mpl aria-label="Choose a PDF or a photo of your price list"></label><p class="err mie" id="mpx" role="alert"></p><p class="hint">Claude, made by Anthropic, reads it when you choose it. Look through every price afterwards.</p>`;

const day = (t: number) =>
  new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
/** On the screen for AI assistants: what one of them says when somebody asks. */
export const seenCard = (): string => {
  if (!have()) return '';
  if (!seen) void load();
  const now = seen?.l[0];
  const n = now?.l.filter((x) => x.named).length || 0;
  const sites = [...new Set((now?.l || []).flatMap((x) => x.sites))].slice(0, 8);
  return `<section class="rdy sny" id="sny"><h2>Do they name you?</h2><p>Claude searches the web and answers what a customer would ask. ChatGPT and Gemini may answer differently.</p>${
    now
      ? `<ul class="chk">${now.l
          .map(
            (x) =>
              `<li class="${x.named ? 'ok' : 'add'}"><i>${svg(x.named ? I.ok : I.x, 18, 3)}</i><span><b>${esc(x.q)}</b><small>${x.named ? 'You were named' : 'You were not named'}</small></span></li>`,
          )
          .join('')}</ul>${
          sites.length && n < now.l.length
            ? `<p>It read ${esc(sites.join(', '))}. Being listed there with a link to your page helps.</p>`
            : ''
        }${
          seen!.l.length > 1
            ? `<p>${seen!.l.map((x) => `${day(x.at)}: ${x.l.filter((y) => y.named).length} of ${x.l.length}`).join('<br>')}</p>`
            : ''
        }`
      : ''
  }${seen?.word ? `<p role="alert">${esc(seen.word)}</p>` : ''}${
    seen?.busy
      ? '<p class="bzy" role="status"><i aria-hidden="true"></i>Claude is searching. This takes a minute or two, and you can leave this screen.</p>'
      : seen && Date.now() > seen.next
        ? `<button class="btn w" data-mi="seen">${now ? 'Ask again' : 'Ask now'}</button>`
        : now
          ? `<p>You can ask again on ${day(seen!.next)}.</p>`
          : ''
  }</section>`;
};
const load = async () => {
  clearTimeout(wait);
  try {
    seen = (await api('GET', '/api/mind/seen')).seen;
  } catch {
    seen = { busy: false, next: 0, l: [] };
  }
  if (S.step !== 'ai') return;
  again();
  if (seen!.busy) wait = setTimeout(load, 5000);
};
export const mindDo = async (what: string, b: HTMLButtonElement) => {
  const was = b.innerHTML;
  b.disabled = true;
  b.classList.add('bz');
  b.innerHTML = what === 'seen' ? 'Asking…' : 'Claude is writing…';
  const back = (word: string) => {
    if (!b.isConnected) return;
    b.disabled = false;
    b.classList.remove('bz');
    b.innerHTML = was;
    let p = b.parentElement!.querySelector<HTMLElement>('.mie');
    if (!p) {
      p = document.createElement('p');
      p.className = 'err mie';
      p.setAttribute('role', 'alert');
      b.after(p);
    }
    p.textContent = word;
  };
  try {
    if (what === 'pic') {
      const F = S.form!;
      const o: { d: string } = await api('POST', '/api/mind/pic', { u: picOf(F.i as number) });
      if (S.form !== F) return;
      F.v.d = o.d;
      const t = $('[data-fm=d]') as HTMLTextAreaElement | null;
      if (t) {
        t.value = o.d;
        t.focus({ preventScroll: true });
      }
      back('');
    } else if (what === 'reply') {
      const { msg, note } = b.dataset;
      const t = $(
        note ? `[data-na="${CSS.escape(note)}"]` : `[data-nt="${CSS.escape(msg!)}"]`,
      ) as unknown as HTMLTextAreaElement;
      if (t.value.trim() && !confirm('Write over the words in the box?')) return back('');
      const o: { t: string; odd?: string[] } = await api(
        'POST',
        '/api/mind/reply',
        note ? { note } : { id: msg },
      );
      if (!t.isConnected) return;
      t.value = o.t;
      t.dispatchEvent(new Event('input', { bubbles: true }));
      t.focus({ preventScroll: true });
      back(o.odd ? `Check ${o.odd.join(', ')}: that is not on your page.` : '');
    } else if (what === 'line') {
      const at = S.line;
      const o: { l: [string, string][] } = await api('POST', '/api/mind/line', { draft: pack() });
      if (S.line !== at) return back('');
      lines = o.l;
      lineFor = at;
      const e = $('#mil');
      if (e) e.outerHTML = lineHelp();
      $('#mil .sug')?.focus({ preventScroll: true });
    } else {
      seen = (await api('POST', '/api/mind/seen', {})).seen;
      again();
      wait = setTimeout(load, 4000);
    }
  } catch (e) {
    back((e as Trouble).message);
  }
};
