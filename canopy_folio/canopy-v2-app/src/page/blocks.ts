/* The parts somebody can add to their page: prices, packages, questions, video, files, reviews, press, a countdown and places.
   They take their colours from the page around them, so one drawing fits every style. */
import * as Rules from '../rules.ts';
import type { Bit, Block, BlockKind } from '../types.ts';
import { HR, ICONS, L } from './html.ts';
import { mix } from './mix.ts';
import { wayTo } from './person.ts';
import type { Escape, Me } from './types.ts';

/** The name of each part in an address: canopy.example/nora#prices. */
export const PART: Readonly<Record<BlockKind, string>> = {
  price: 'prices',
  pack: 'packages',
  ask: 'questions',
  video: 'video',
  file: 'files',
  say: 'reviews',
  seen: 'seen-in',
  count: 'countdown',
  place: 'places',
};
export const TITLE: Readonly<Record<BlockKind, string>> = {
  price: 'Prices',
  pack: 'Packages',
  ask: 'Questions',
  video: 'Watch',
  file: 'Files',
  say: 'What people say',
  seen: 'As seen in',
  count: 'Coming up',
  place: 'Where to find me',
};

const TICK = L('M5 12.500l4.500 4.500L19 7.500', 2.6);
const PLUS = L('M12 5v14M5 12h14');
const LOCK = L(
  'M7.500 10.500V8a4.500 4.500 0 0 1 9 0v2.500M8 10.500h8a2.500 2.500 0 0 1 2.500 2.500v4.500A2.500 2.500 0 0 1 16 20H8a2.500 2.500 0 0 1-2.500-2.500V13A2.500 2.500 0 0 1 8 10.500z',
);
const SHEET = L('M7 3.500h7l4 4v13H7zM14 3.500v4h4M9.500 12h5M9.500 15.500h5', 1.9);
const PLAY =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.200v13.600a.8.8 0 0 0 1.200.7l11-6.800a.8.8 0 0 0 0-1.400l-11-6.800a.8.8 0 0 0-1.200.7z"/></svg>';
const STAR =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.800l2.800 5.800 6.300.9-4.600 4.400 1.100 6.300-5.600-3-5.600 3 1.100-6.300L2.900 9.500l6.300-.9z"/></svg>';

const size = (n: string): string => {
  const b = Number(n) || 0;
  return b > 1e6 ? (b / 1e6).toFixed(1) + ' MB' : b ? Math.max(1, Math.round(b / 1e3)) + ' KB' : '';
};
/** Days, hours and minutes until then. */
export const left = (at: string, now = Date.now()): [n: number, word: string][] => {
  const m = Math.max(0, Math.floor((Date.parse(at) - now) / 6e4));
  const one = (n: number, w: string): [number, string] => [n, n === 1 ? w : w + 's'];
  return [one(Math.floor(m / 1440), 'day'), one(Math.floor(m / 60) % 24, 'hour'), one(m % 60, 'minute')];
};
export const ticking = (at: string): string =>
  left(at)
    .map(([n, w]) => `<span><b>${n}</b>${w}</span>`)
    .join('');

/** One part, with its title. A locked one shows only a box for the code. */
export const block = (E: Escape, me: Me, b: Block, real?: boolean): string => {
  const h = real ? 'h2' : 'h3';
  const li = b.l;
  const title =
    b.k === 'place' && me.kind === 'business'
      ? 'Where to find us'
      : b.k === 'count'
        ? li[0]?.t || TITLE.count
        : TITLE[b.k];
  const wrap = (inner: string, cls = ''): string =>
    `<section class="xs bx-${b.k}${cls}" ${real ? `id="${PART[b.k]}" ` : ''}data-k="${b.k}"><${h}>${E(title)}</${h}>${inner}</section>`;
  /** A link on a published page, a plain box while somebody edits. */
  const a = (url: string, html: string, cls: string, attributes = ''): string =>
    real && url
      ? `<a class="${cls}"${HR(url)}${attributes}>${html}</a>`
      : `<div class="${cls}">${html}</div>`;
  const ask = (about: string, words: string): string => {
    const u = wayTo(me, about);
    return u ? a(u, words, 'bxb', u === '#message' ? ` data-about="${E(about)}"` : '') : '';
  };
  const each = (f: (x: Bit, i: number) => string): string => li.map(f).join('');

  switch (b.k) {
    case 'price': {
      const groups = [...new Set(li.map((x) => (x.g || '').trim()).filter(Boolean))].slice(0, 6);
      const rest = groups.length > 1;
      const at = (x: Bit): number => groups.indexOf((x.g || '').trim()) + 1;
      const tabs = rest
        ? `<div class="pgr" role="group" aria-label="Kinds">${['All', ...groups]
            .map(
              (g, i) =>
                `<label><input type="radio" name="xg" class="g${i}"${i ? '' : ' checked'}><span>${E(g)}</span></label>`,
            )
            .join('')}</div>`
        : '';
      return wrap(
        `${tabs}<ul class="pls">${each(
          (x) =>
            `<li${rest ? ` data-g="${at(x)}"` : ''}><p><b>${E(x.t!)}${x.n ? ` <span class="ptg">${E(x.n)}</span>` : ''}</b><i></i>${x.p ? `<em>${E(x.p)}</em>` : ''}</p>${x.d ? `<small>${E(x.d)}</small>` : ''}</li>`,
        )}</ul>`,
      );
    }
    case 'pack':
      return wrap(
        each((x) => {
          const lines = (x.d || '')
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean);
          return `<article class="pkg${x.b ? ' best' : ''}">${x.b ? '<small class="mc">Most chosen</small>' : ''}<p><b>${E(x.t!)}</b>${x.p ? `<em>${E(x.p)}</em>` : ''}</p>${lines.length ? `<ul>${lines.map((s) => `<li>${TICK}<span>${E(s)}</span></li>`).join('')}</ul>` : ''}${ask(x.t!, 'Ask for this')}</article>`;
        }),
      );
    case 'ask':
      return wrap(
        each(
          (x) =>
            `<details class="qa"><summary><span>${E(x.t!)}</span>${PLUS}</summary><p>${E(x.d!)}</p></details>`,
        ),
      );
    case 'video':
      return wrap(
        each((x) => {
          const v = Rules.videoOf(x.u!)!;
          const inner = `<span class="ply">${PLAY}</span><span class="vt"><b>${E(x.t || 'Play the video')}</b><small>From ${E(v.from)}</small></span>`;
          return a(
            /^https?:/i.test(x.u!) ? x.u! : 'https://' + x.u,
            inner,
            'vd',
            ` data-video="${E(v.src)}" aria-label="Play: ${E(x.t || 'video')}"`,
          );
        }),
      );
    case 'file':
      return wrap(
        each((x) => {
          const kind = x.f!.endsWith('.pdf') ? 'PDF' : 'Sound';
          if (kind === 'Sound' && !x.b)
            return `<div class="fl snd"><b>${E(x.t!)}</b>${real ? `<audio controls preload="none" src="${E(x.f!)}"></audio>` : '<span class="bar1"></span>'}</div>`;
          const words = x.b ? 'Name and email first' : [kind, size(x.n || '')].filter(Boolean).join(', ');
          return a(
            x.b ? '#file' : x.f!,
            `<i>${SHEET}</i><span><b>${E(x.t!)}</b><small>${x.b ? LOCK : ''}${words}</small></span>${ICONS.GO}`,
            'fl',
            x.b ? ` data-file="${E(x.f!)}" data-name="${E(x.t!)}"` : ' target="_blank" rel="noopener"',
          );
        }),
      );
    case 'say':
      return wrap(
        each((x) => {
          const r = Math.max(0, Math.min(5, Number(x.r) || 0));
          return `<figure class="sy">${r ? `<div class="srs" role="img" aria-label="${r} out of 5">${STAR.repeat(r)}</div>` : ''}<blockquote>“${E(x.d!)}”</blockquote><figcaption><b>${E(x.t!)}</b>${x.s ? `<small>From ${E(x.s)}</small>` : ''}</figcaption></figure>`;
        }),
      );
    case 'seen':
      return wrap(
        `<div class="sn">${each((x) => a(x.u && !Rules.risky(x.u) ? (/^https?:/i.test(x.u) ? x.u : 'https://' + x.u) : '', E(x.t!), 'sn1'))}</div>`,
      );
    case 'count': {
      const x = li[0]!;
      if (Date.parse(x.at!) <= Date.now()) return x.d ? wrap(`<p class="cdn">${E(x.d)}</p>`) : '';
      return wrap(
        `<div class="cd0" data-until="${E(x.at!)}" data-then="${E(x.d || '')}" role="timer">${ticking(x.at!)}</div>${ask(x.t!, 'Tell me more')}`,
      );
    }
    case 'place':
      return wrap(
        each((x) => {
          const to =
            'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(x.d!.toWellFormed());
          return `<article class="plc">${x.t ? `<b>${E(x.t)}</b>` : ''}<p>${ICONS.PIN}<span>${E(x.d!)}</span></p>${x.h ? `<p>${ICONS.CLK}<span>${E(x.h)}</span></p>` : ''}${x.n ? `<p class="nt">${E(x.n)}</p>` : ''}${a(to, 'Directions', 'bxb', ' data-tap="Directions"')}</article>`;
        }),
      );
  }
};

/** The locked look of a part: its name, and a box for the code. */
const shut = (E: Escape, b: Block, real?: boolean): string => {
  const h = real ? 'h2' : 'h3';
  const id = 'pin-' + b.k;
  return `<section class="xs bx-lock" ${real ? `id="${PART[b.k]}" ` : ''}data-k="${b.k}"><form class="lkd" data-open="${b.k}" novalidate>${LOCK}<div><${h}>${E(TITLE[b.k])}</${h}><label for="${id}">Type the code to open</label></div><p><input id="${id}" name="pin" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="24"><button>Open</button></p><small class="lke" role="alert"></small></form></section>`;
};

export const blocks = (E: Escape, me: Me, real?: boolean): string =>
  (me.extra || []).map((b) => (b.lock ? shut(E, b, real) : b.l.length ? block(E, me, b, real) : '')).join('');

const CARD = `border-radius:22px;background:var(--xb,${mix(8)});box-shadow:inset 0 0 0 1px ${mix(14)}`;
const G = [1, 2, 3, 4, 5, 6]
  .map((i) => `.bx-price:has(.g${i}:checked) [data-g]:not([data-g="${i}"])`)
  .join(',');
export const BLOCKS_CSS = `.xs{scroll-margin-top:76px}.xs :is(ul,figure,blockquote){margin:0;padding:0;list-style:none}.xs em{font-style:normal}.xs :is(b,p,span,small,blockquote){overflow-wrap:anywhere}
.fnt .bxb{display:flex;align-items:center;justify-content:center;min-height:50px;margin-top:14px;padding:8px 20px;border-radius:25px;font-size:17px;font-weight:600;text-decoration:none;color:inherit;background:${mix(12)};box-shadow:inset 0 0 0 1.5px ${mix(45)}}
.pgr{display:flex;gap:7px;overflow-x:auto;scrollbar-width:none;margin:0 calc(-1*var(--xp,0px)) 8px;padding:3px var(--xp,0px)}.pgr label{position:relative;flex:none;cursor:pointer}.pgr input{position:absolute;inset:0;opacity:0;cursor:pointer}.pgr span{display:flex;align-items:center;min-height:44px;padding:0 17px;border-radius:22px;font-size:16px;font-weight:500;box-shadow:inset 0 0 0 1px ${mix(28)}}.pgr :checked+span{background:${mix(18)};box-shadow:inset 0 0 0 2px currentColor;font-weight:600}.pgr :focus-visible+span{outline:3px solid currentColor;outline-offset:2px}${G}{display:none}
.pls li{padding:13px 0;border-bottom:1px solid ${mix(14)}}.pls li:last-child{border:0}.pls p{display:flex;align-items:baseline;gap:9px;margin:0}.pls b{font-size:18px;font-weight:600;letter-spacing:-.02em;line-height:1.25}.pls i{flex:1;min-width:14px;border-bottom:2px dotted ${mix(38)};translate:0 -4px}.pls em{font-size:18px;font-weight:600;white-space:nowrap;max-width:46%;overflow:hidden;text-overflow:ellipsis}.ptg{display:inline-block;margin-left:5px;padding:2px 9px;border-radius:11px;font-size:13.500px;font-weight:600;letter-spacing:0;vertical-align:2px;background:${mix(14)}}.pls small{display:block;margin-top:3px;font-size:15.500px;line-height:1.4;opacity:.86}
.pkg{position:relative;padding:18px;margin-bottom:12px;${CARD}}.pkg.best{box-shadow:inset 0 0 0 2.5px var(--xa,currentColor);padding-top:16px}.pkg>p{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin:0;font-size:22px;letter-spacing:-.03em;font-weight:600}.pkg>p b{font-weight:600}.pkg>p em{white-space:nowrap}.fnt .mc{display:flex;width:fit-content;align-items:center;min-height:28px;margin-bottom:10px;padding:3px 12px;border-radius:14px;font-size:14px;font-weight:600;background:${mix(16)};box-shadow:inset 0 0 0 1px ${mix(40)}}.pkg li{display:flex;gap:10px;padding:5px 0;font-size:16.500px;line-height:1.35}.pkg ul{margin-top:10px}.pkg li svg{width:19px;height:19px;flex:none;margin-top:2px}
.qa{margin-bottom:9px;${CARD}}.qa summary{display:flex;align-items:center;gap:14px;min-height:58px;padding:11px 18px;font-size:17.500px;font-weight:600;letter-spacing:-.015em;line-height:1.3;list-style:none;cursor:pointer}.qa summary::-webkit-details-marker{display:none}.qa summary span{flex:1}.qa summary svg{width:21px;height:21px;flex:none;transition:rotate .2s}.qa[open] summary svg{rotate:45deg}.qa p{margin:0;padding:0 18px 17px;font-size:16.500px;line-height:1.5;white-space:pre-line}
.fnt .vd{position:relative;display:flex;flex-direction:column;justify-content:flex-end;aspect-ratio:16/9;margin-bottom:12px;padding:16px;overflow:hidden;color:#fff;text-decoration:none;border-radius:22px;background:radial-gradient(circle at 84% 8%,color-mix(in srgb,var(--g2,#ffb26b) 78%,transparent),transparent 56%),radial-gradient(circle at 6% 96%,color-mix(in srgb,var(--g1,#ff5c8a) 72%,transparent),transparent 60%),#25060f}.vd .ply{position:absolute;left:50%;top:37%;translate:-50% -50%;width:66px;height:66px;border-radius:50%;display:grid;place-items:center;background:#ffffff2e;box-shadow:inset 0 0 0 1.5px #ffffff80;backdrop-filter:blur(8px)}.vd .ply svg{width:29px;height:29px}.vt b{display:block;font-size:18px;font-weight:600;letter-spacing:-.02em;line-height:1.25;text-shadow:0 1px 10px #0009}.vt small{font-size:14.500px;text-shadow:0 1px 8px #0009}.vf{display:block;width:100%;aspect-ratio:16/9;border:0;margin-bottom:12px;border-radius:22px;background:#000}
.fnt .fl{display:flex;align-items:center;gap:14px;min-height:70px;margin-bottom:9px;padding:11px 16px 11px 12px;color:inherit;text-decoration:none;${CARD}}.fl>i{width:46px;height:46px;border-radius:15px;display:grid;place-items:center;flex:none;background:${mix(15)}}.fl>span{flex:1;min-width:0}.fl b{display:block;font-size:17.500px;font-weight:600;letter-spacing:-.02em;line-height:1.25}.fl small{display:flex;align-items:center;gap:5px;font-size:15px;opacity:.88}.fl small svg{width:15px;height:15px}.fnt .snd{flex-direction:column;align-items:stretch;gap:10px;padding:15px 16px}.snd audio{width:100%;height:44px}.bar1{height:44px;border-radius:22px;background:${mix(14)}}
.sy{margin-bottom:12px!important;padding:19px 18px!important;${CARD}}.srs{display:flex;gap:4px;margin-bottom:10px;color:var(--xs,#e08a1e)}.srs svg{width:19px;height:19px}.sy blockquote{font-size:19px;font-weight:500;line-height:1.4;letter-spacing:-.02em}.sy figcaption{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-top:13px;font-size:16px}.sy figcaption b{font-weight:600}.sy small{padding:4px 12px;border-radius:13px;font-size:14.500px;background:${mix(11)}}
.sn{display:flex;flex-wrap:wrap;gap:4px 24px}.fnt .sn1{display:flex;align-items:center;min-height:44px;font-size:20px;font-weight:700;letter-spacing:-.03em;color:inherit;text-decoration:none;opacity:.86}.fnt a.sn1{text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:5px}
.cd0{display:grid;grid-template-columns:repeat(3,1fr);gap:9px}.cd0 span{display:flex;flex-direction:column;align-items:center;padding:14px 6px 12px;font-size:15px;${CARD}}.cd0 b{font-size:36px;line-height:1;font-weight:600;letter-spacing:-.05em;font-variant-numeric:tabular-nums}.fnt .cdn{font-size:19px;margin:0}
.plc{padding:17px 18px;margin-bottom:12px;${CARD}}.plc>b{display:block;margin-bottom:7px;font-size:19px;font-weight:600;letter-spacing:-.025em}.plc p{display:flex;gap:10px;margin:5px 0;font-size:16.500px;line-height:1.4}.plc p svg{width:20px;height:20px;flex:none;margin-top:2px}.plc .nt{opacity:.88}
.lkd{display:grid;grid-template-columns:auto 1fr;gap:4px 14px;align-items:center;padding:18px;${CARD}}.lkd>svg{width:30px;height:30px}.fnt .lkd :is(h2,h3){margin:0;font-size:19px;letter-spacing:-.025em;line-height:1.2;font-weight:600}.lkd label{font-size:15.500px}.lkd p{grid-column:1/-1;display:flex;gap:9px;margin:10px 0 0}.lkd input{flex:1;min-width:0;height:50px;padding:0 17px;border:0;border-radius:25px;font:inherit;font-size:18px;color:inherit;background:${mix(7)};box-shadow:inset 0 0 0 1.5px ${mix(45)}}.lkd button{min-height:50px;padding:0 22px;border:0;border-radius:25px;font:inherit;font-weight:600;color:inherit;background:${mix(16)};box-shadow:inset 0 0 0 1.5px ${mix(45)};cursor:pointer}.lkd .lke{grid-column:1/-1;font-size:15.500px;font-weight:600}.lkd .lke:empty{display:none}
`;
