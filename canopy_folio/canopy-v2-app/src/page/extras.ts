/* What every newer style shares: services with details, badges, projects and a timeline. */
import type { Moment, Project } from '../types.ts';
import { blocks, BLOCKS_CSS } from './blocks.ts';
import { CLAP_CSS, claps } from './clap.ts';
import { L } from './html.ts';
import { mix } from './mix.ts';
import { website } from './person.ts';
import type { Escape, Maker, Me } from './types.ts';

const OK = L('M5 12.500l4.500 4.500L19 7.500', 3);
const HAND = L(
  'M7 12.500V7.200a1.500 1.500 0 0 1 3 0V11M10 10.500V5a1.500 1.500 0 0 1 3 0v5.500M13 10.500V6.200a1.500 1.500 0 0 1 3 0v5.300M16 11.500V9a1.500 1.500 0 0 1 3 0v5.500a6 6 0 0 1-6 6h-1.200a6 6 0 0 1-4.600-2.200L4 14.300a1.500 1.500 0 0 1 2.300-1.900L7.500 14',
);
const DOWN = L('M6 9.500l6 6 6-6');
const UP = L('M7 17L17 7M8.500 7H17v8.500');

export type ServiceLook = { mk: Maker; cls?: string; name: string; arrow?: string };
/** One service. With details it opens in place: the part, the service, then what to do. */
export const service = (E: Escape, me: Me, o: { t: string; u: string }, look: ServiceLook): string => {
  const { mk, cls = '', name, arrow = '' } = look;
  const info = me.info?.[o.t] || {};
  const price = info.p ? `<em class="pr1">${E(info.p)}</em>` : '';
  const about = o.u === '#message' ? ` data-about="${E(o.t)}"` : '';
  if (!me.live || !info.d) return mk(o.u, name + price + (me.live && !o.u ? '' : arrow), cls, about);
  const next = /\/book\?/.test(o.u) ? 'Book this' : 'Ask about this';
  return (
    `<details class="sx ${cls}" data-sx="${E(o.t)}"><summary>${name}${price}${DOWN}</summary>` +
    `<div class="sxb"><p>${E(info.d)}</p>${o.u ? mk(o.u, `<b>${next}</b>`, 'sxa', about) : ''}</div></details>`
  );
};

const brief = (n: number): string =>
  n.toLocaleString('en', { notation: 'compact', maximumFractionDigits: 1 });
/** Proof and certificates. Nothing shows until there are some. */
export const badges = (E: Escape, me: Me, real?: boolean): string => {
  if (!me.live || (!me.badge?.length && !me.sure && !me.hand && !me.tied?.length)) return '';
  const site = me.sure ? website(me) : '';
  const proof = site ? [site + (me.sure === 'mail' ? ' email, verified' : ', verified')] : [];
  const all = [...proof, ...(me.badge || [])].map((b) => `<li>${OK}${E(b)}</li>`);
  for (const x of me.tied || []) {
    if (x.k === 'spotify') {
      if (x.show && real) all.push('<li class="npl" data-npl hidden></li>');
      continue;
    }
    /* the tick says that it is verified. In words only where there is room for them. */
    const n =
      x.show && x.n ? `, ${brief(x.n)} ${x.k === 'youtube' ? 'subscribers' : 'followers'}` : ', verified';
    all.push(
      `<li title="Verified by ${E(x.net)}">${OK}${E(x.net)}${x.k === 'orcid' ? '' : ' ' + E(x.who)}${n}</li>`,
    );
  }
  if (me.hand) all.push(`<li class="hnd">${HAND}Made by people, not AI</li>`);
  return `<ul class="bdg">${all.join('')}</ul>`;
};

/** The parts somebody added, then projects and the timeline. */
export const extras = (E: Escape, me: Me, real?: boolean): string => {
  if (!me.live) return '';
  const h = real ? 'h2' : 'h3';
  const project = (x: Project): string => {
    const steps = [
      ['What was needed', x.a],
      ['What was done', x.b],
    ].filter((s): s is [string, string] => !!s[1]);
    const how = steps.map(([title, text]) => `<small>${title}</small><p>${E(text)}</p>`).join('');
    return (
      '<article class="pj">' +
      (x.w ? `<img loading="lazy" alt="" src="${E(x.w)}">` : '') +
      `<div><b>${E(x.t)}</b>` +
      (x.c ? `<p>${E(x.c)}</p>` : '') +
      (how ? `<details class="pjd"><summary>How it went${DOWN}</summary>${how}</details>` : '') +
      (x.u
        ? real
          ? `<a class="pju" href="${E(x.u)}" data-post target="_blank" rel="noopener">Read all of it${UP}</a>`
          : `<span class="pju">Read all of it${UP}</span>`
        : '') +
      claps(E, me, 'project:' + x.t, real) +
      '</div></article>'
    );
  };
  const moment = (x: Moment): string => `<li><b>${E(x.y as string)}</b><span>${E(x.t)}</span></li>`;
  const story = me.story || [];
  const path = me.path || [];
  const title = story.length > 1 ? 'Projects' : 'A project';
  return (
    blocks(E, me, real) +
    (story.length
      ? `<section class="xs"><${h}>${title}</${h}>${story.map(project).join('')}</section>`
      : '') +
    (path.length
      ? `<section class="xs"><${h}>Timeline</${h}><ol class="tml">${path.map(moment).join('')}</ol></section>`
      : '')
  );
};

export const EXTRAS_CSS = `${CLAP_CSS}.sx{display:block!important;cursor:default}.sx summary{display:flex;align-items:center;gap:15px;min-height:46px;list-style:none;cursor:pointer}.sx summary::-webkit-details-marker,.pjd summary::-webkit-details-marker{display:none}.sx summary>span,.sx summary>div{flex:1;min-width:0}.sx summary>svg:last-child,.pjd summary>svg{width:20px;height:20px;transition:rotate .2s;flex:none}.sx[open]>summary>svg:last-child,.pjd[open]>summary>svg{rotate:180deg}.pr1{font-style:normal;font-size:16px;font-weight:600;letter-spacing:-.01em;white-space:nowrap;max-width:52%;overflow:hidden;text-overflow:ellipsis}@container(max-width:350px){.fnt :is(summary,.sl,.li1,.rw,.r,.ls>*,.sv>*,.gs>*):has(>.pr1){flex-wrap:wrap;row-gap:2px}.fnt :is(summary,.sl,.li1,.rw,.r,.ls>*,.sv>*,.gs>*):has(>.pr1)>span{flex:1 1 40%}.fnt .pr1{order:9;flex:1 0 100%;max-width:100%;margin:0!important}}.fnt summary:has(>.sp)+.sxb{padding-left:59px}.fnt summary:has(>.cp)+.sxb{padding-left:67px}.sxb{padding:2px 0 10px;font-size:16.5px;line-height:1.45;font-weight:400;letter-spacing:0}.sxb p{margin:0;white-space:pre-line}.fnt .sxa{display:inline-flex;align-items:center;min-height:46px;margin-top:12px;padding:8px 20px;border-radius:23px;box-shadow:inset 0 0 0 1.5px ${mix(45)};font-size:16.500px;text-decoration:none;color:inherit}.sxa b{font-weight:600!important;font-size:inherit!important}
.bdg{list-style:none;display:flex;flex-wrap:wrap;gap:9px;padding:0;margin:16px var(--xp,0) 4px}.bdg li{display:flex;align-items:center;gap:8px;min-height:38px;padding:7px 15px 7px 11px;border-radius:19px;font-size:15.500px;font-weight:500;line-height:1.2;background:${mix(9)};box-shadow:inset 0 0 0 1px ${mix(16)}}.bdg svg{width:17px!important;height:17px!important}
.bdg .npl{gap:10px;max-width:100%}.bdg .npl[hidden]{display:none}.bdg .npl a{color:inherit;text-decoration:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.npl i{display:flex;align-items:flex-end;gap:2px;height:15px;flex:none}.npl i::before,.npl i::after,.npl i b{content:"";width:3px;height:100%;border-radius:2px;background:var(--xa,currentColor);transform-origin:bottom;animation:npl 1.1s ease-in-out infinite alternate}.npl i b{animation-delay:-.5s;animation-duration:.8s}.npl i::after{animation-delay:-.9s}@keyframes npl{from{transform:scaleY(.3)}}@media(prefers-reduced-motion:reduce){.npl :is(i::before,i::after,i b){animation:none}}
.xs{margin:30px var(--xp,0) 0}.xs>:is(h2,h3){font-size:22px!important;line-height:1.15!important;letter-spacing:-.035em!important;font-weight:600;font-synthesis:none;margin:0 0 14px}.pj{border-radius:24px;overflow:hidden;background:var(--xb,${mix(8)});box-shadow:inset 0 0 0 1px ${mix(14)};margin-bottom:12px}.pj img{display:block;width:100%;height:auto!important;aspect-ratio:16/10;object-fit:cover}.pj>div{padding:16px 18px}.pj b{display:block;font-size:19px;font-weight:600;letter-spacing:-.025em;line-height:1.2}.pj p{margin:6px 0 0;font-size:16.500px;line-height:1.45;overflow-wrap:anywhere}.pj small{display:block;margin-top:12px;font-size:14.500px;opacity:.85}.pj small+p{margin-top:2px}.fnt .pju{display:flex;align-items:center;gap:6px;min-height:44px;margin:4px 0 -8px;width:fit-content;font-size:16px;font-weight:600;color:inherit;text-decoration:none}.fnt .pju svg{width:18px;height:18px;flex:none}.pjd summary{display:flex;align-items:center;gap:7px;min-height:44px;margin:4px 0 -8px;font-size:16px;font-weight:600;list-style:none;cursor:pointer;width:fit-content}
.tml{list-style:none;padding:0;margin:0}.tml li{position:relative;padding:0 0 20px 26px}.tml li::before{content:"";position:absolute;left:0;top:6px;width:11px;height:11px;border-radius:50%;background:var(--xa,currentColor)}.tml li:not(:last-child)::after{content:"";position:absolute;left:5px;top:22px;bottom:-1px;width:1px;background:${mix(35)}}.tml b{display:block;font-size:16px;font-weight:600}.tml span{display:block;font-size:17px;line-height:1.4;overflow-wrap:anywhere}
${BLOCKS_CSS}`;
