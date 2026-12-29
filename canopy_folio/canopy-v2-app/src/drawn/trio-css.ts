/* How the three styles for writers, trades and care look. The rules are kept short because every page carries its own copy. */
import { picture, TOP } from './next-css.ts';
import type { TrioId } from './types.ts';

const GEL = 'font-family:Gelasio,Georgia,serif';
const OSW = 'font-family:Oswald,Impact,sans-serif';
const PLAIN = 'font-family:HostG,system-ui,sans-serif';
const mask = (m: string): string => `-webkit-mask:${m};mask:${m}`;
/* cloth: threads both ways */
const CLOTH =
  'repeating-linear-gradient(90deg,#ffffff12 0 1px,#0000 1px 3px),repeating-linear-gradient(0deg,#00000014 0 1px,#0000 1px 3px)';
/* the light on a cover, and the groove beside the spine */
const COVER =
  'linear-gradient(90deg,#0004 0,#0000 3.500%,#0000 6%,#0005 7.500%,#fff3 9.500%,#0000 13%),linear-gradient(120deg,#fff2,#0000 42%,#0003)';
const screw = (x: string, y: string): string =>
  `linear-gradient(35deg,#0000 44%,#0c1319 45% 55%,#0000 56%) ${x} ${y}/7px 7px no-repeat,radial-gradient(circle closest-side,#4d5e6c 60%,#1b2833 92%,#0000) ${x} ${y}/12px 12px no-repeat`;
const screws = (g: number): string =>
  [`${g}px`, `calc(100% - ${g}px)`]
    .flatMap((x) => [`${g}px`, `calc(100% - ${g}px)`].map((y) => screw(x, y)))
    .join(',');
const PLATE = 'linear-gradient(168deg,#ffffff4d,#fff0 36%,#0000 70%,#0000001f) var(--am)';
const WAVE = picture(
  '0 0 340 12',
  "<path fill='none' stroke='#000' stroke-width='2' stroke-linecap='round' d='M2 8C44-1 70 2 108 6s66 6 104 0 74-7 126 1'/>",
);
/* the top of a hook over a card */
const PEG = 'linear-gradient(90deg,#eef2f5,#8b97a1 60%,#56636e)';

const CSS: Record<TrioId, string> = {
  'first-edition':
    `.fnt{padding:calc(var(--tp) + 6px) 28px 0;${GEL};background-image:linear-gradient(90deg,#0000000d,#0000 26px),repeating-linear-gradient(96deg,#80604008 0 2px,#0000 2px 6px)}` +
    `.bk7{position:relative;width:min(74%,272px);aspect-ratio:300/366;margin:0 auto;translate:-6px 0;flex:none}.cv7{position:absolute;left:20%;top:12%;width:65.300%;height:80.900%;transform:skewY(-7deg);transform-origin:0 0;border-radius:0 3px 3px 0;overflow:hidden;background:var(--cl)}.cv7::after{content:"";position:absolute;inset:0;background:${COVER}}.cv7.no::after{background:${COVER},${CLOTH}}.cp7{position:absolute;inset:0 0 0 7.500%}.cp7 img{filter:saturate(.86) contrast(1.040)}` +
    `.cv7.no{display:grid;place-items:center;color:var(--gd)}.cv7.no::before{content:"";position:absolute;inset:7% 8% 7% 15%;border:1.500px solid var(--gd);outline:1px solid var(--gd);outline-offset:-6px}.cv7 b{padding-left:7%;font-family:Instrument,Gelasio,Georgia,serif;font-weight:400;font-size:64px;font-size:calc(21cqw - 4px);letter-spacing:.02em;line-height:1}` +
    `.sp7{position:absolute;left:6.700%;top:10.400%;width:13.300%;height:80.900%;transform:skewY(13.700deg);transform-origin:0 0;display:grid;place-items:center;overflow:hidden;padding:42px 0;color:var(--gd);font-size:13.500px;letter-spacing:.09em;line-height:1}.sp7 span{writing-mode:vertical-rl;max-height:100%;overflow:hidden;white-space:nowrap}` +
    `.ti7{width:fit-content;min-width:min(76%,270px);max-width:100%;margin:22px auto 0;padding-bottom:15px;border-bottom:4px double var(--ink)}.nm{font-family:Instrument,Gelasio,Georgia,serif;font-weight:400;letter-spacing:-.022em;line-height:.96;text-wrap:balance}.jb{margin-top:15px;font-size:19px;letter-spacing:.07em}.un{${PLAIN}}.fnt .ln{font-style:italic;font-size:21px;line-height:1.42;margin-top:16px}` +
    `.mb{border-radius:3px;min-height:60px;${GEL};font-weight:500;font-size:19px;letter-spacing:0;box-shadow:none}.mb.two{background:none;color:var(--ink)!important;box-shadow:inset 0 0 0 1.500px var(--ink)}` +
    `.ls1{margin-top:28px;border-top:1px solid var(--hl);padding-top:6px}.sl{min-height:60px;margin:0!important;padding:9px 0!important;gap:9px;border-radius:0;background:none;${GEL};font-size:20.500px;font-weight:400;letter-spacing:-.005em;line-height:1.3}.sl:not(details)>span,.sl>summary>span{flex:0 1 auto!important}.sl:not(details)::before,.sl>summary::before{content:"";order:2;flex:1;align-self:flex-start;margin-top:19px;min-width:16px;height:3px;background:radial-gradient(circle,var(--soft) 1px,#0000 1.300px) 0 100%/7px 3px repeat-x;opacity:.8}.sl>summary{gap:9px!important}.fnt .sl.sl>summary{flex-wrap:nowrap}.fnt .sl.sl.sl .pr1.pr1{order:3;flex:none;width:auto;max-width:42%;padding:0}.sl .no7,.sl .pr1,.sl svg:last-child{order:3}.no7{order:4!important;flex:none;min-width:26px;font-style:normal;color:var(--rb);text-align:right;font-variant-numeric:lining-nums tabular-nums}.sl:has(>.no7)>svg:last-child{display:none}.sl>summary>svg:last-child{order:5}.sl .pr1{font-weight:400;font-size:18px}.sl small{font-size:16px}.sl>svg:first-child{width:22px;height:22px;margin-right:5px}.sl .sxb{font-size:18px;padding:2px 0 12px}` +
    `.fnt .ls1 .star.sl{margin:6px 0!important;padding:11px 14px!important;background:var(--ink)!important;color:var(--bg)!important;border-radius:3px;box-shadow:none!important}.fnt .star.sl :is(small,.pr1){color:inherit!important;opacity:.9}.star.sl::before,.star.sl>summary::before{background:none!important}` +
    `.fnt .st7{width:90px;height:16px;margin:26px auto 0}.so>*{width:52px;height:52px;box-shadow:inset 0 0 0 1.500px var(--ink)}.gal{gap:12px}.gal>*{border-radius:2px;box-shadow:0 1px 3px #0003,0 14px 18px -14px #0008}.fnt .xs>:is(h2,h3){font-family:Instrument,Gelasio,Georgia,serif;font-weight:400;font-size:34px!important;letter-spacing:-.015em!important}.xs{${PLAIN}}.pj{border-radius:3px}dl{${GEL}}` +
    `.fo7{height:160px;margin:auto -28px 0;padding-top:10px;display:flex;justify-content:flex-end;flex:none}.fnt .cl7{width:150px;height:150px;filter:drop-shadow(-5px -3px 7px #0000002b)}`,

  pegboard:
    `.fnt{--xb:color-mix(in srgb,var(--ink) 9%,#0000);padding-top:calc(var(--tp) + 2px);background-image:radial-gradient(circle at 50% 44%,var(--pg7) 2.600px,#0000 3.400px),radial-gradient(circle at 50% 60%,var(--ps) 3px,#0000 3.700px);background-size:26px 26px;background-position:0 4px}` +
    `.hp7{position:relative;margin:14px 6px 0;padding:7px;border-radius:16px;background:#f6f3ea;box-shadow:0 18px 24px -14px #000b,0 3px 5px #0005;flex:none}.hp7>div{aspect-ratio:350/262;border-radius:10px;overflow:hidden}.hp7.p>div{aspect-ratio:1/1.020}.hp7.p img{object-position:50% 25%}.fnt .hk7{position:absolute;left:0;top:-15px;width:100%;height:auto}.fnt .bn7{height:auto;flex:none;margin-top:4px}` +
    `.pl7{position:relative;margin:20px 0 0;padding:22px 30px 20px;border-radius:7px;background:${screws(9)},${PLATE};color:var(--ai);--ink:var(--ai);--soft:var(--ai);box-shadow:inset 0 0 0 1px #ffffff52,inset 0 -2px 3px #0003,0 16px 20px -12px #000c,0 3px 4px #0005;flex:none}.pl7.up{margin:-34px -5px 10px;rotate:-3.500deg}.nm{${OSW};font-weight:700;text-transform:uppercase;letter-spacing:-.005em;line-height:1.040;text-wrap:balance}.pl7 .jb{${OSW};font-weight:500;font-size:22px;letter-spacing:.02em;text-transform:uppercase;margin-top:4px}.pl7 .un{font-weight:600}` +
    `.fnt .ln{width:fit-content;margin-top:20px;padding:10px 16px 11px;border-radius:4px;background:linear-gradient(#0000,#0000000d) #f6f3ea;color:#16212b;font-size:19px;font-weight:500;line-height:1.36;box-shadow:0 5px 8px -4px #0009}.fnt .bdg li{background:var(--cd);color:var(--ct)}.fnt>:is(.xs,dl){background:var(--bg);box-shadow:0 0 0 9px var(--bg)}.bs{gap:14px;margin-top:22px}.mb{min-height:76px;border-radius:38px;${OSW};font-weight:600;font-size:25px;letter-spacing:.015em;text-transform:uppercase;background:${PLATE};color:var(--ai)!important;box-shadow:inset 0 0 0 1px #ffffff4d,inset 0 -2px 3px #0003,0 14px 18px -10px #000b}.mb svg{width:29px;height:29px}.mb.two{background:var(--cd);color:var(--ct)!important;box-shadow:inset 0 0 0 2.500px #f6f3ea,0 14px 18px -10px #000b}.bs.two .mb{padding-inline:16px;font-size:clamp(17px,5.200cqw,22px)}` +
    `.ls1{margin-top:30px}.sl{position:relative;min-height:84px;margin-top:22px;padding:10px 18px 10px 11px!important;gap:16px;border-radius:9px;background:linear-gradient(#ffffff12,#0000 40%) var(--cd);color:var(--ct);box-shadow:inset 0 0 0 1px #ffffff26,0 12px 14px -9px #000b,0 2px 3px #0005;${OSW};font-weight:500;font-size:23px;letter-spacing:.015em}.fnt .ls1 .sl:first-child{margin-top:0!important}.sl::before,.sl::after{content:"";position:absolute;top:-9px;width:5px;height:19px;border-radius:3px;background:${PEG};box-shadow:1px 3px 2px #0007}.sl::before{left:23px}.sl::after{right:21px}.sl:not(:has(.to7)){min-height:72px;padding-left:22px!important}.sl small,.sl .sxb,.sl .pr1{${PLAIN};letter-spacing:0}.sl small{font-size:16px}.sl .pr1{color:var(--am);font-size:17px}.sl>svg:last-child,.sl>summary>svg:last-child{color:var(--am);width:24px;height:24px;opacity:1}.sl>svg:first-child{color:var(--am)}.sl .sxb{padding-left:78px;color:var(--ct)}.sl .sxb :is(p,b){color:inherit;opacity:1}` +
    `.to7{flex:none;display:grid;place-items:center;width:62px;height:62px;border-radius:7px;background:${PLATE};color:#1d2a35;--hole:var(--am);box-shadow:inset 0 0 0 1px #ffffff40}.fnt .to7 svg{width:52px;height:52px}` +
    `.fnt .ls1 .star.sl{background:${PLATE}!important;color:var(--ai)!important;box-shadow:inset 0 0 0 1px #ffffff4d,0 12px 14px -9px #000b!important}.fnt .star.sl :is(small,.pr1,svg,.sxb){color:var(--ai)!important}` +
    `.hz7{height:26px;margin:32px -20px 0;background:linear-gradient(#ffffff2e,#0000 50%,#0003),repeating-linear-gradient(120deg,var(--am) 0 24px,#1d2a35 24px 48px);box-shadow:0 5px 8px -4px #0008;flex:none}` +
    `.so>*{border-radius:9px;width:58px;height:58px;background:var(--cd);color:var(--ct);box-shadow:inset 0 0 0 2.500px var(--am)}.gal{gap:14px}.gal>*{border-radius:10px;border:5px solid #f6f3ea;box-shadow:0 12px 14px -9px #000b}.fnt .xs>:is(h2,h3){${OSW};font-weight:600;font-size:29px!important;letter-spacing:.01em!important;text-transform:uppercase}.pj{border-radius:9px}@container(max-width:350px){.fnt .sl.sl>.pr1,.fnt .sl.sl>summary>.pr1{padding-left:78px}}`,

  'river-stones':
    `.fnt{--xb:var(--sb);padding:calc(var(--tp) + 8px) 24px 0;font-family:Nunito,HostG,system-ui,sans-serif;font-size:18px;line-height:1.55}` +
    `.pb7{position:relative;isolation:isolate;width:min(100%,336px);aspect-ratio:336/284;margin:0 auto;flex:none}.pb7 i{position:absolute;z-index:-1;bottom:2%;width:53%;aspect-ratio:1.180;filter:drop-shadow(0 12px 12px #2c3a2826)}.pb7 i:nth-child(1){left:0;border-radius:52% 48% 46% 54%/50% 54% 46% 50%;background:linear-gradient(150deg,var(--s1),var(--s2))}.pb7 i:nth-child(2){right:0;border-radius:46% 54% 52% 48%/54% 48% 52% 46%;background:linear-gradient(150deg,var(--sb),var(--s3))}.pp7{position:absolute;left:15%;top:0;width:70%;height:90%;border-radius:62% 38% 52% 48%/54% 46% 54% 46%;overflow:hidden;background:var(--cd);box-shadow:0 0 0 6px var(--bg)}.pp7 img{filter:saturate(.88)}` +
    `.cn7{margin:-6px -24px 0;flex:none}.nm{font-weight:400;letter-spacing:-.025em;line-height:1.080;margin-top:24px;text-wrap:balance}.jb{font-size:20px;margin-top:8px}.fnt .ln{font-size:20px;line-height:1.6;margin-top:18px}` +
    `.mb{min-height:66px;border-radius:33px;font-weight:600;font-size:19px;letter-spacing:0;box-shadow:none}.mb.two{background:var(--sb);color:var(--ink)!important;box-shadow:none}.bs{gap:14px;margin-top:28px}` +
    `.ls1{margin-top:34px}.sl{position:relative;min-height:104px;margin-top:34px;padding:18px 28px 18px 26px;gap:20px;border-radius:52px 66px 50px 62px/56px 48px 60px 50px;background:var(--cd);font-size:21px;font-weight:500;letter-spacing:-.005em;line-height:1.35}.fnt .ls1 .sl:first-child{margin-top:0!important}.sl:nth-child(even){background:var(--sb);border-radius:64px 50px 60px 52px/50px 60px 48px 58px}.sl:not(:first-child)::before{content:"";position:absolute;left:10px;right:10px;top:-23px;height:12px;background:var(--rk);${mask(`${WAVE} 0 0/100% 100% no-repeat`)}}.fnt .li7{width:50px;height:50px;stroke-width:1.700}.sl small{font-size:17px;line-height:1.45}.sl .pr1{font-weight:500;font-size:18px}.sl .sxb{padding-left:70px;line-height:1.6}.sl:not(:has(.li7)){min-height:84px}` +
    `.fnt .ls1 .star.sl{background:var(--a)!important;color:var(--at)!important;box-shadow:none!important}.fnt .star.sl :is(small,.pr1){color:var(--at)!important}` +
    `.so>*{width:58px;height:58px;box-shadow:none;background:var(--cd);color:var(--ink)}.so>:nth-child(even){background:var(--sb)}.gal{gap:14px}.gal>*{border-radius:38px 46px 36px 44px/42px 36px 44px 38px}.fnt .xs>:is(h2,h3){font-weight:500;font-size:28px!important;letter-spacing:-.02em!important}.pj{border-radius:34px}` +
    `.hs7{margin:auto -24px 0;padding-top:44px;flex:none}.fnt .hi7{height:150px}@container(max-width:350px){.fnt .sl.sl>.pr1,.fnt .sl.sl>summary>.pr1{padding-left:70px}}`,
};

export const TRIO_CSS = Object.fromEntries(Object.entries(CSS).map(([id, css]) => [id, TOP + css])) as Record<
  TrioId,
  string
>;
