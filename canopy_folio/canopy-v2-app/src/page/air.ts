/* How much a page moves, what lies quietly over it, a font of the owner's own, and their own style rules. */
import { cssOf, faceOf } from '../rules.ts';
import { STICK_CSS, STICK_LAYER } from './stick.ts';
import type { Me } from './types.ts';

/* still: nothing moves. Lively: parts rise as they come into view, and buttons give way like a spring. */
const PACE: Record<string, string> = {
  still: `.fnt *,.fnt ::before,.fnt ::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}`,
  lively: `@media(prefers-reduced-motion:no-preference){.fnt :is(a,button,summary){transition:scale .5s linear(0,.36 8%,.86 18%,1.09 28%,1.1 34%,1.02 48%,.99 58%,1)}.fnt :is(a,button,summary):active{scale:.955;transition-duration:.09s}@supports(animation-timeline:view()){.fnt.live .xs{animation:pcu linear both;animation-timeline:view();animation-range:entry 0% entry 62%}@keyframes pcu{from{opacity:.15;translate:0 46px;scale:.965}}}}`,
};
/* only shapes and noise made by the browser: no file is fetched */
const MOOD: Record<string, string> = {
  grain: `.mdg{background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 1.1 -.15'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)'/%3E%3C/svg%3E");opacity:.2;mix-blend-mode:overlay;animation:mdg 1.1s steps(1) infinite}@keyframes mdg{0%{background-position:0 0}20%{background-position:41px -63px}40%{background-position:-77px 29px}60%{background-position:18px 88px}80%{background-position:-52px -34px}}`,
  drift: `.mdg{background:radial-gradient(42% 30% at 24% 18%,color-mix(in oklab,var(--mdc) 60%,transparent),transparent),radial-gradient(48% 34% at 82% 64%,color-mix(in oklab,var(--mdd) 55%,transparent),transparent);background-size:150% 150%;mix-blend-mode:soft-light;opacity:.8;animation:mdg 26s ease-in-out infinite alternate}@keyframes mdg{from{background-position:0 0,100% 100%}to{background-position:100% 60%,0 10%}}`,
  dust: `.mdg{--q:radial-gradient(circle,color-mix(in oklab,var(--mdc) 55%,#fff) 0 1.2px,transparent 2px);background-image:var(--q),var(--q),var(--q);background-size:173px 211px,239px 283px,317px 367px;opacity:.5;animation:mdg 46s linear infinite}@keyframes mdg{to{background-position:173px -422px,-239px -566px,317px -734px}}`,
};
/* foil: a metal sheen that moves when the phone is tilted, the mouse moves or the page is scrolled */
MOOD.foil = `@property --fs{syntax:"<percentage>";inherits:true;initial-value:0%}.fnt .mdg{inset:0 0 auto;height:min(100%,100svh);--p:calc(var(--fx,30%) + var(--fs)) 0;background:linear-gradient(112deg,transparent 34%,#ff9ac1 41%,#ffe28a 45%,#a8f5c4 49%,#8fd3ff 53%,#cba6ff 57%,transparent 64%) var(--p)/300% 100%,repeating-linear-gradient(112deg,#fff0 0 5px,#ffffff2e 6px 7px,#fff0 8px 12px) var(--p)/160% 100%;mix-blend-mode:soft-light;opacity:.85;-webkit-mask-image:linear-gradient(#000 62%,transparent);mask-image:linear-gradient(#000 62%,transparent);transition:background-position .25s ease-out}.fnt .mdg::after{content:"";position:absolute;inset:0;background:linear-gradient(112deg,transparent 44%,#ffffff70 50%,transparent 56%) var(--p)/300% 100%;mix-blend-mode:overlay}@supports(animation-timeline:scroll()){@media(prefers-reduced-motion:no-preference){.fnt .mdg{animation:mdg linear both;animation-timeline:scroll();animation-range:0 90vh}@keyframes mdg{to{--fs:60%}}}}`;
const OVER = `.fnt{position:relative}.mdg{position:absolute;inset:0;z-index:3;display:block;pointer-events:none;border-radius:inherit}@media(prefers-reduced-motion:reduce){.fnt .mdg{animation:none!important}}`;

/** Styles that come after everything else. */
export const airCss = (me: Me, real?: boolean): string => {
  const f = faceOf(me.face);
  /* in the editor the name is an h2: the screen around it has the h1 */
  const own = real ? cssOf(me.css) : cssOf(me.css).replace(/(?<![\w.#-])h1(?![\w-])/g, ':is(h1,.nm,.id h2)');
  return (
    (f
      ? `@font-face{font-family:Own;src:url(${f.f}) format("woff2");font-display:swap;size-adjust:100%}.fnt .id :is(h1,h2),.fnt .nm,.fnt .tt .nm,.fnt .xs h2{font-family:Own,HostG,system-ui,sans-serif!important;letter-spacing:-.01em!important}`
      : '') +
    (me.pace && Object.hasOwn(PACE, me.pace) ? PACE[me.pace]! : '') +
    (me.mood && Object.hasOwn(MOOD, me.mood) ? OVER + MOOD[me.mood]! : '') +
    (me.stick
      ? STICK_LAYER +
        STICK_CSS +
        (real ? '' : '.stk.sel{outline:2px dashed #b3124f;outline-offset:4px;border-radius:12px}')
      : '') +
    /* the rules of an owner count only inside the page. The buttons to report it and to read it more easily are outside. */
    (own ? `.fnt{contain:paint}.fnt{${own}}` : '') +
    (real ? 'body.calm .fnt *{animation:none!important}' : '')
  );
};
export const airHtml = (me: Me, c: string, d: string): string =>
  me.mood && Object.hasOwn(MOOD, me.mood)
    ? `<i class="mdg" aria-hidden="true" style="--mdc:${c};--mdd:${d}"></i>`
    : '';
