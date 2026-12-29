/* What the cards are made of, how the top of a photo page is laid out, and which point of a picture stays in sight. */
import { E } from './html.ts';
import { mix } from './mix.ts';
import type { Me } from './types.ts';

/* everything that lies on the page like a card. Main buttons, highlighted rows and photos keep their own colours. */
const CARDS =
  ':is(.r,.t,.rw,.inf,.gs>*,.pj,.sl,.wg,.pkg,.qa,.fl,.sy,.cd0 span,.plc,.lkd,.rqf,.nwf,.nms div,.tp1,.rt1,.kt1,.gvj)' +
  ':not(.star,.gl)';
/** The grain of paper: a small drawing that repeats, half darker and half lighter than what it lies on. */
const GRAIN = `url("data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220"><filter id="n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8 .62" numOctaves="3" seed="7" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .16 0 0 0 0 .1 0 0 0 0 .07 0 0 0 -1.5 .92"/></filter><rect width="220" height="220" filter="url(#n)"/></svg>',
)}")`;

const SKIN: Record<string, string> = {
  matte: `.fnt ${CARDS}{background-image:none!important;box-shadow:inset 0 0 0 1px ${mix(10)}!important;text-shadow:none}`,
  glass:
    `.fnt ${CARDS}{-webkit-backdrop-filter:blur(16px) saturate(1.5);backdrop-filter:blur(16px) saturate(1.5);` +
    'box-shadow:inset 0 1.5px 0 #ffffffb3,inset 0 0 0 1px #ffffff52,inset 0 -14px 22px -18px #ffffff33,0 16px 34px -20px #180b1299!important}' +
    '.fnt.live .xs :is(small,dt){opacity:1;color:inherit}.fnt.live :is(.un,.sxb p){color:inherit;opacity:1}' +
    `.fnt .tp1{background:${mix(4)}!important}`,
  paper:
    `.w{position:relative}.w::after{content:"";position:absolute;inset:0;z-index:3;pointer-events:none;border-radius:inherit;background:${GRAIN};opacity:.2}` +
    `.fnt ${CARDS}{box-shadow:0 1px 0 #ffffff59 inset,0 1px 2px #180b1240,0 7px 12px -9px #180b1280!important}`,
  wire:
    `.fnt ${CARDS}{background:none!important;color:inherit!important;box-shadow:none!important;outline:2px solid ${mix(82)};outline-offset:-2px}` +
    `.fnt ${CARDS} :is(b,small,em,span,p,dt,dd,summary,div):not(.sxa,.sxa *,.ptg,.mc,.ply,.ply *,.vt,.vt *){color:inherit!important}` +
    `.fnt ${CARDS}:is(a,button):focus-visible{outline-offset:3px}`,
};
/* Lines only, on the styles whose services are dark in light and in dark */
const LINES: Record<string, string> = {
  'cut-steel':
    '.fnt .ls1 .sl.sl.sl{color:#f4f6f7!important;outline-color:#f4f6f7b3}.fnt .ls1 .sl.sl.sl :is(span,b):not(.sxa,.sxa *){background:none}',
  'tube-amp':
    '.fnt .ls1{background:#14100c}.fnt .ls1 .sl.sl.sl:not(.star){color:#f3e3bd!important;outline-color:#c79a45}',
  pegboard:
    '.fnt .sl.sl.sl:not(.star){background:var(--cd)!important;color:#f6f3ea!important;outline-color:var(--am)}',
  'neon-lime':
    '.fnt .sl.sl:not(.star){clip-path:none}.fnt .sl.sl:not(.star) :is(.no9,.pr1,svg){color:inherit!important}',
};
export const skin = ({ skin = '' }: Me, look = ''): string =>
  (Object.hasOwn(SKIN, skin) ? SKIN[skin]! : '') +
  (skin === 'wire' && Object.hasOwn(LINES, look) ? LINES[look]! : '');

/* ---- the top of a photo page: the same words and picture, laid out in four other ways ---- */

const ON = '.fnt.live';
const TOP: Record<string, string> = {
  /* words on a strip of colour beside the picture, the name across the foot of both */
  split:
    `${ON}:not(.card) .hero{min-height:0;padding-top:348px}${ON} .hero>img{inset:0 0 auto auto;width:74%;height:368px;border-radius:0 0 0 72px}` +
    `${ON} .hero::after{display:none}${ON} .hero .id{padding:0 22px 24px}` +
    `${ON} .id :is(h1,h2){position:relative;font-size:54px;text-shadow:0 1px 22px color-mix(in srgb,var(--c) 80%,transparent)}${ON} .id .m{font-size:43px}${ON} .id .l{font-size:33px}` +
    '.vt1{position:absolute;z-index:1;left:0;top:26px;width:26%;height:300px;display:flex;align-items:center;justify-content:flex-start;padding-left:26px;writing-mode:vertical-rl;rotate:180deg;font-size:16px;font-weight:500;letter-spacing:.02em;overflow:hidden}',
  /* the picture fills the first screen */
  poster:
    `${ON}:not(.card) .hero{min-height:660px}${ON} .hero::after{background:linear-gradient(transparent 46%,color-mix(in srgb,var(--c) 70%,transparent) 72%,var(--c) 97%)}` +
    `${ON} .id :is(h1,h2){font-size:66px;line-height:.92;letter-spacing:-.06em}${ON} .id .m{font-size:52px}${ON} .id .l{font-size:38px}`,
  /* a round picture on a white card in the middle */
  card:
    `${ON}:not(.card) .hero{min-height:0;padding:84px 18px 22px;background:radial-gradient(circle at 88% 4%,color-mix(in srgb,var(--g2) 74%,transparent),transparent 52%),radial-gradient(circle at 4% 34%,color-mix(in srgb,var(--g1) 62%,transparent),transparent 58%),var(--c)}` +
    `${ON} .hero::after,${ON} .hero .ini{display:none}${ON} .hero.bare{padding-top:76px}` +
    `${ON} .hero>img,${ON} .hero .tile{position:relative;z-index:2;inset:auto;width:136px;height:136px;margin:0 auto -68px;border-radius:50%;box-shadow:0 0 0 5px #fff,0 20px 36px -12px #0009}` +
    `${ON} .hero .id{display:flex;flex-direction:column;align-items:center;padding:86px 22px 26px;border-radius:34px;text-align:center;color:#180b12;background:#fff;box-shadow:0 30px 60px -26px #0009}` +
    `${ON} .hero.bare .id{padding-top:30px}${ON} .bare .tile{margin:-90px auto 20px}` +
    `${ON} .id :is(h1,h2){font-size:42px}${ON} .id .m{font-size:36px}${ON} .so{justify-content:center}`,
  /* a narrow strip down the side holds the accounts, everything else stands beside it */
  rail:
    `${ON}:not(.card){display:grid;grid-template:auto 1fr/70px minmax(0,1fr);background:linear-gradient(90deg,var(--c) 70px,var(--s) 70px)}` +
    `${ON} .hero{grid-area:1/2;min-height:400px;border-radius:0 0 0 38px}${ON} .hero .id{padding:170px 18px 20px}` +
    `${ON} .id :is(h1,h2){font-size:42px}${ON} .id .m{font-size:34px}${ON} .id .l{font-size:27px}` +
    `${ON} .so{grid-area:1/1/3/2;display:flex;flex-direction:column;align-items:center;gap:11px;padding:18px 0;background:none}` +
    `${ON} .bd{grid-area:2/2;padding:14px 14px 28px;background:none}${ON}.brief .bd{background:none}${ON}.brief{background:var(--c)}` +
    '.vt1{grid-area:1/1/3/2;justify-self:center;margin-top:22px;writing-mode:vertical-rl;rotate:180deg;color:#fff;font-size:17px;font-weight:600;letter-spacing:-.01em;white-space:nowrap;height:fit-content}',
};
/** Split and poster are nothing without a picture. */
export const topOf = (me: Me, picture: boolean): string =>
  me.live && me.top && Object.hasOwn(TOP, me.top) && (picture || !['split', 'poster'].includes(me.top))
    ? me.top
    : '';
export const topCss = (top: string): string => TOP[top] ?? '';

/** Every picture keeps the point the owner chose in sight, and says what is on it. */
export const aim = (html: string, me: Me): string =>
  me.pics && Object.keys(me.pics).length
    ? html.replace(/<img\b[^>]*>/g, (tag) => {
        const src = /\bsrc="([^"]*)"/.exec(tag)?.[1] ?? '';
        const p = Object.hasOwn(me.pics!, src) ? me.pics![src]! : undefined;
        if (!p) return tag;
        const at = p.at?.split(' ');
        const said = p.d ? tag.replace(/\balt="[^"]*"/, () => `alt="${E(p.d!)}"`) : tag;
        return at ? said.replace(/^<img/, `<img style="object-position:${at[0]}% ${at[1]}%"`) : said;
      })
    : html;
