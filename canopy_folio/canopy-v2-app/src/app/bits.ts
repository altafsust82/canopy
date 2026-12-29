/* Which parts of the page people look at, and parts kept to use again. */
import { BLOCKS } from '../rules.ts';
import type { Block, BlockKind } from '../types.ts';
import { api, push, save } from './api.ts';
import { $, $$, app, el, esc, type Trouble, num } from './dom.ts';
import { blockOf, EXTRA } from './extra.ts';
import { fill } from './frame.ts';
import { I, svg } from './icons.ts';
import { say } from './say.ts';
import { redo } from './sheet.ts';
import { S } from './state.ts';
import type { Bit1, Read } from './types.ts';

const FIXED: Record<string, string> = {
  svc: 'What you do',
  pj: 'Projects',
  tml: 'Timeline',
  msg: 'Message box',
};
/** Every part in the order of the page, also the ones nobody reached. */
const order = (): [k: string, name: string][] => [
  ...(S.on.length ? [['svc', FIXED.svc!] as [string, string]] : []),
  ...S.extra.map((b): [string, string] => [b.k, EXTRA[b.k].name]),
  ...(S.story.length ? [['pj', FIXED.pj!] as [string, string]] : []),
  ...(S.path.length ? [['tml', FIXED.tml!] as [string, string]] : []),
  ...(S.msg ? [['msg', FIXED.msg!] as [string, string]] : []),
];
const pc = (r: Read, k: string): number =>
  Math.round(((r.l.find((x) => x.k === k)?.seen || 0) / Math.max(1, r.n)) * 100);
const tapped = (r: Read, k: string): number => r.l.find((x) => x.k === k)?.taps || 0;
const taps = (n: number): string => (n ? `${num(n)} ${n === 1 ? 'tap' : 'taps'}` : '');

/** On the Visitors screen. */
export const readBars = (r?: Read): string => {
  const l = order();
  if (!r || r.n < 1 || !l.length) return '';
  return `<section class="cdx"><h2>How far people read</h2><div class="brs">${l
    .map(([k, t]) => {
      const p = pc(r, k);
      const n = taps(tapped(r, k));
      return `<div><span><b>${t}</b><em>${p} %</em></span><i><s style="width:${p}%"></s></i>${n ? `<small>${n}</small>` : ''}</div>`;
    })
    .join(
      '',
    )}</div><p class="hint">In the order of your page, from ${num(r.n)} ${r.n === 1 ? 'visit' : 'visits'} that stayed a moment.${r.n < 20 ? ' Few visits yet, so take it lightly.' : ''}</p></section>`;
};
/** Next to a part in the editor. */
export const readWords = (k: string): string => {
  const r = S.page?.read;
  return r && S.page!.live ? `, ${pc(r, k)} % see it` : '';
};
export const heatRow = (): string =>
  S.page?.live && S.page.read
    ? `<label class="tg ms"><span><b>Show what people look at</b><small>On the preview, from the last 30 days.</small></span><input type="checkbox" role="switch" data-heat${S.heat ? ' checked' : ''}></label>`
    : '';

const CSS =
  '[data-heat]{position:relative}[data-heat]::after{content:attr(data-heat);position:absolute;z-index:5;top:-6px;right:0;padding:6px 12px;border-radius:16px;font:600 14px/1.2 HostG,system-ui,sans-serif;letter-spacing:-.01em;color:#fff;background:#4a0a2a;box-shadow:0 6px 14px -6px #18060d99}[data-heat][data-hot="1"]::after{background:#b3124f}[data-heat][data-hot="2"]::after{background:#ffb26b;color:#3a0a1e}';
/** Little numbers on the preview: brighter where more people look. */
export const heat = (): void => {
  const r = S.page?.read;
  const on = !!(S.heat && r && S.step === 'draft');
  $$('.pv [data-look]').forEach((h) => {
    const root = h.shadowRoot;
    if (!root) return;
    root.querySelectorAll<HTMLElement>('[data-heat]').forEach((x) => {
      delete x.dataset.heat;
      delete x.dataset.hot;
    });
    if (!on) return;
    if (!root.querySelector('style[data-ht]')) {
      const st = document.createElement('style');
      st.dataset.ht = '';
      st.textContent = CSS;
      root.append(st);
    }
    for (const [k] of order()) {
      const x = root.querySelector<HTMLElement>(
        k === 'svc'
          ? '.sx'
          : k === 'pj'
            ? '.pj'
            : k === 'tml'
              ? '.tml'
              : k === 'msg'
                ? '#message'
                : `section[data-k=${k}]`,
      );
      if (!x) continue;
      const p = pc(r!, k);
      const n = taps(tapped(r!, k));
      x.dataset.heat = `${p} % see it${n ? ' · ' + n : ''}`;
      x.dataset.hot = p >= 60 ? '2' : p >= 30 ? '1' : '0';
    }
  });
};

/* ---- parts kept to use again ---- */
let asked = false;
const got = (o: { list: Bit1[] }): void => {
  S.bits = o.list;
  if (S.step === 'draft' && S.part === 'extra' && !S.mode) redo();
};
/** What they kept, under the parts that can be added. Asked for once. */
export const kept = (): string => {
  if (!S.user) return '';
  if (!S.bits) {
    if (!asked) {
      asked = true;
      void api('GET', '/api/bits').then(got, () => {
        asked = false;
      });
    }
    return '';
  }
  return S.bits.length
    ? `<h3>Kept to use again</h3><div class="ktl">${S.bits
        .map(
          (x) =>
            `<div><button data-ku="${x.id}"><i>${svg(EXTRA[x.k].icon, 22, 1.9)}</i><span><b>${esc(x.name)}</b><small>${EXTRA[x.k].name}, ${x.n} ${EXTRA[x.k].one}${x.n === 1 ? '' : 's'}</small></span></button><button class="ico" data-kd="${x.id}" aria-label="Remove ${esc(x.name)}">${svg(I.x, 18, 2.4)}</button></div>`,
        )
        .join('')}</div>`
    : '';
};
export const keepRow = (k: BlockKind): string =>
  S.user && S.page
    ? `<details class="pss"><summary>${svg(I.star, 22, 1.9)}<b>Keep this part to use again</b></summary><p class="hint">For another season, or another page. It waits for you under “Add to your page”.</p><form data-kf="${k}" novalidate><label class="nf hr"><span>Name</span><input id="kfn" maxlength="40" autocomplete="off" placeholder="${EXTRA[k].name} for summer"></label><p class="err" id="kfx" role="alert"></p><button class="btn w">Keep it</button></form></details>`
    : '';

const use = async (id: string): Promise<void> => {
  const { block } = (await api('POST', '/api/bits/use', { id })) as { block: Block };
  const had = blockOf(block.k);
  const name = EXTRA[block.k].name;
  if (!had) {
    S.extra.push(block);
    say(name + ' added');
  } else {
    /* what is there stays; only new rows come in, as many as fit */
    const has = new Set(had.l.map((x) => JSON.stringify(x)));
    const more = block.l.filter((x) => !has.has(JSON.stringify(x)));
    const fit = more.slice(0, BLOCKS[block.k].max - had.l.length);
    had.l.push(...fit);
    say(
      !more.length
        ? 'Everything in it is on your page already'
        : fit.length < more.length
          ? `${fit.length} of ${more.length} added. More does not fit in this part.`
          : `Added to ${name}`,
    );
  }
  redo('#st');
  fill();
  save();
};

app.addEventListener('submit', (e) => {
  const f = el(e).closest<HTMLElement>('[data-kf]');
  if (!f) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  const i = $<HTMLInputElement>('#kfn')!;
  void (async () => {
    try {
      /* what was typed a moment ago belongs in it too */
      await push();
      const o = await api('POST', '/api/bits', { k: f.dataset.kf, name: i.value });
      S.bits = o.list;
      i.value = '';
      f.closest('details')!.open = false;
      say('Kept. Find it under “Add to your page”.');
    } catch (x) {
      $('#kfx')!.textContent = (x as Trouble).message;
      i.focus();
    }
  })();
});
app.addEventListener('click', (e) => {
  const b = el(e).closest<HTMLElement>('[data-ku],[data-kd]');
  if (!b) return;
  const no = (x: Trouble) => say(x.message);
  if (b.dataset.ku) void use(b.dataset.ku).catch(no);
  else
    void api('POST', '/api/bits/drop', { id: b.dataset.kd }).then((o) => {
      got(o);
      say('Removed. Your page did not change.');
    }, no);
});
app.addEventListener('change', (e) => {
  const c = el(e) as HTMLInputElement;
  if (!('heat' in c.dataset)) return;
  S.heat = c.checked;
  heat();
});
