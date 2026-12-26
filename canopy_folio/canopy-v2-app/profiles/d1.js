/* Fifty profile designs. Each one has its own structure, type and motion.
   d(id, name, what moves, css, render). "@W" means a wide container. */
const D=[];
const d=(id,name,motion,css,html)=>D.push({id,name,motion,css:css.replace(/@W/g,"@container pf (min-width:820px)"),html});
const E=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const SRC=n=>(window.IMG&&window.IMG[n])||`./img/${n}.webp`;
const IM=(n,alt="",c="")=>`<img src="${SRC(n)}" alt="${E(alt)}"${c?` class="${c}"`:""}>`;
const F=(p,c)=>IM(p.face,p.n,c);
const G=(p,i,c)=>{const g=p.g[i%p.g.length];return IM(g[0],g[1],c)};
const OI=(o,c)=>IM(o.i,o.t,c);
const A=(ask,text,c="btn")=>`<button class="${c}" data-ask="${E(ask)}">${text}</button>`;
const CTA=(p,c="cta")=>A(p.c,E(p.c),c);
const O=(p,f)=>p.off.map(f).join("");
const V=i=>`style="--i:${i}"`;
const FX=(p,c="fx")=>`<dl class="${c}">${p.f.map(([k,v],i)=>`<div ${V(i)}><dt>${E(k)}</dt><dd>${E(v)}</dd></div>`).join("")}</dl>`;
const T=(i,t,on,c="")=>`<button class="${c}" data-t="${i}" aria-pressed="${!!on}">${t}</button>`;
const amt=o=>/\d/.test(o.p)&&o.p.includes("$")?+o.p.replace(/[^\d.]/g,""):0;
const first=p=>p.n.split(" ")[0];

d("two-tabs","Two Tabs","The tab slides across and the rows rise",`
.x-two-tabs{background:#f5f0e6;color:#231d14;font-family:Gelasio,serif;padding:44px 22px 90px;text-align:center;
& header{animation:up .7s both}& header img{width:104px;height:104px;border-radius:50%;margin:0 auto 16px}
& h1{font-size:clamp(34px,9cqi,60px);line-height:1.05;font-weight:500}& .ro{color:#5f5546;margin-top:6px}& .li{font-size:19px;max-width:32ch;margin:14px auto 26px}
& .seg{display:grid;grid-template-columns:1fr 1fr;position:relative;background:#e4dac6;border-radius:99px;padding:4px;max-width:340px;margin:0 auto 22px}
& .seg::before{content:"";position:absolute;inset:4px 50% 4px 4px;border-radius:99px;background:#1f4d3d;transition:transform .45s cubic-bezier(.3,1.4,.5,1)}
& .seg:has(button:last-child[aria-pressed=true])::before{transform:translateX(100%)}
& .seg button{position:relative;text-align:center;padding:11px;min-height:44px;transition:color .3s}& .seg button[aria-pressed=true]{color:#fff}
& .pane{max-width:620px;margin:auto}& .row{display:grid;grid-template-columns:1fr auto;gap:2px 14px;width:100%;text-align:left;background:#fffaf0;border-radius:22px;padding:17px 22px;margin-bottom:12px;animation:up .6s calc(var(--i)*90ms + .15s) both;transition:transform .2s}
& .row:hover{transform:scale(1.02)}& .row b{font-size:19px}& .row small{grid-column:1;color:#5f5546;font-size:15px}& .row i{font-style:normal;font-weight:600;color:#1f4d3d;grid-area:1/2/3/3;align-self:center}
& .fx div{padding:15px 0;border-bottom:1px solid #cfc2aa;text-align:left;display:flex;justify-content:space-between;gap:20px}& .fx dt{color:#5f5546}& .fx dd{text-align:right}
& .cta{background:#1f4d3d;color:#fff;border-radius:99px;padding:15px 30px;margin-top:18px}
@W{padding:0 max(56px,calc((100cqi - 1160px)/2));min-height:var(--vh);display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);grid-template-rows:1fr auto auto 1fr;gap:0 90px;text-align:left;& header{grid-row:2}& header img{width:190px;height:190px;margin:0 0 28px}& h1{font-size:clamp(56px,6.2cqi,88px);line-height:1}& .ro{font-size:18px;margin-top:14px}& .li{font-size:25px;line-height:1.35;margin:18px 0 0}& [data-tabs]{grid-column:2;grid-row:1/5;align-self:center;padding:40px 0}& .seg{margin:0 0 26px}& .pane{max-width:none;margin:0}& .row{padding:26px 30px;border-radius:26px;margin-bottom:14px}& .row b{font-size:25px}& .row small{font-size:17px}& .row i{font-size:22px}& .fx{font-size:19px}& .cta{grid-row:3;justify-self:start;margin-top:30px;font-size:19px;padding:18px 36px}}
}`,p=>`<header>${F(p)}<h1>${E(p.n)}</h1><p class="ro">${E(p.r)}, ${E(p.p)}</p><p class="li">${E(p.l)}</p></header>
<div data-tabs><div class="seg" role="group" aria-label="Show">${T(0,"Services",1)}${T(1,"About")}</div>
<div class="pane">${O(p,(o,i)=>`<button class="row" ${V(i)} data-ask="${E(o.t)}"><b>${E(o.t)}</b><small>${E(o.d)}</small><i>${E(o.p)}</i></button>`)}</div><div class="pane" hidden>${FX(p)}</div></div>${CTA(p)}`);

d("market-stall","Market Stall","The awning drops, then goods pop onto the counter",`
.x-market-stall{background:#fff4e6;color:#3a1a0c;font-family:Bricolage,sans-serif;padding-bottom:80px;
& .aw{height:92px;background:repeating-linear-gradient(90deg,#c8431c 0 39px,#fffaf3 39px 78px);clip-path:polygon(0 0,100% 0,100% 72%,97% 88%,94% 72%,91% 88%,88% 72%,85% 88%,82% 72%,79% 88%,76% 72%,73% 88%,70% 72%,67% 88%,64% 72%,61% 88%,58% 72%,55% 88%,52% 72%,49% 88%,46% 72%,43% 88%,40% 72%,37% 88%,34% 72%,31% 88%,28% 72%,25% 88%,22% 72%,19% 88%,16% 72%,13% 88%,10% 72%,7% 88%,4% 72%,0 88%);transform-origin:top;animation:unroll .8s cubic-bezier(.2,1.3,.4,1) both}
& header{display:grid;grid-template-columns:96px minmax(0,1fr);gap:18px;align-items:center;padding:8px 22px 20px;max-width:1080px;margin:auto}& header img{border-radius:20px;aspect-ratio:1}
& h1{font-size:clamp(30px,7cqi,56px);line-height:1;font-weight:800;letter-spacing:-.03em}& .ro{color:#8a3111;font-weight:600;margin-top:4px}& .li{grid-column:1/-1;font-size:19px;max-width:44ch}
& .st{display:grid;gap:18px;padding:0 22px;max-width:1080px;margin:auto}
& .it{background:#fff;border-radius:26px;padding:12px;box-shadow:0 10px 0 #ecd4b8;animation:pop .6s calc(var(--i)*130ms + .5s) both}
& .it img{height:170px;border-radius:16px}& .bd{display:grid;grid-template-columns:1fr auto;gap:2px 12px;padding:14px 8px 12px}& .bd h2{font-size:21px;line-height:1.15;font-weight:700}& .bd p{color:#71452e;font-size:15px}& .bd b{font-size:22px;grid-area:1/2/3/3}
& .it .btn{width:100%;text-align:center;background:#c23f19;color:#fff;border-radius:14px;padding:13px;font-weight:700}& .it .btn:active{transform:translateY(3px)}
& .fx{display:flex;flex-wrap:wrap;gap:10px 30px;padding:34px 22px 0;max-width:1080px;margin:auto;font-size:15px}& .fx dt{color:#8a3111;font-weight:600}
@W{& .st{grid-template-columns:repeat(3,1fr)}& .it img{height:230px}& .it{display:flex;flex-direction:column}& .bd{flex:1}& header{grid-template-columns:150px minmax(0,1fr);padding:24px 22px 34px}& .li{grid-column:2}& header img{grid-row:1/4}}
}`,p=>`<div class="aw" aria-hidden="true"></div><header>${F(p)}<div><h1>${E(p.n)}</h1><p class="ro">${E(p.r)}</p></div><p class="li">${E(p.l)}</p></header>
<div class="st">${O(p,(o,i)=>`<article class="it" ${V(i)}>${OI(o)}<div class="bd"><h2>${E(o.t)}</h2><p>${E(o.d)}</p><b>${E(o.p)}</b></div>${A(o.t,"Choose this")}</article>`)}</div>${FX(p)}`);

d("full-photo","Full Photo","The photograph drifts slowly behind the words",`
.x-full-photo{background:#0b0a09;color:#f7f2ea;font-family:Instrument,serif;
& .ph{position:relative;height:calc(var(--vh)*.86);overflow:hidden}& .ph img{animation:drift 22s ease-in-out infinite alternate}
& .ph::after{content:"";position:absolute;inset:35% 0 0;background:linear-gradient(transparent,#0b0a09)}
& .tx{position:relative;z-index:1;margin-top:-210px;padding:0 24px 34px;animation:up 1.1s .2s both}& h1{font-size:clamp(50px,15cqi,120px);line-height:.9;font-weight:400;letter-spacing:-.02em}& .ro{font:500 15px Inter;color:#e2c48b;margin-top:14px}& .li{font-size:23px;line-height:1.25;margin:12px 0 22px;max-width:26ch}
& .cta{background:#e2c48b;color:#191003;font:600 16px Inter;padding:16px 26px}
& .ol{padding:0 24px 80px}& .ol button{display:grid;grid-template-columns:1fr auto;width:100%;gap:2px 18px;padding:20px 0;border-top:1px solid #443b2f;transition:padding .35s}& .ol button:hover{padding-left:14px}& .ol b{font-size:27px;font-weight:400;line-height:1.1}& .ol i{font-style:normal;font-size:23px;color:#e2c48b;white-space:nowrap}& .ol small{font:14px Inter;color:#c1b6a6}
@W{display:grid;grid-template-columns:55% 45%;grid-template-rows:auto 1fr;& .ph{grid-row:1/3;height:var(--vh);position:sticky;top:0}& .ph::after{inset:0 0 0 60%;background:linear-gradient(90deg,transparent,#0b0a09)}& .tx{margin:calc(var(--vh)*.16) 0 0 -90px;padding-top:120px}& .ol{padding-left:30px}}
}`,p=>`<div class="ph">${F(p)}</div><div class="tx"><h1>${E(p.n)}</h1><p class="ro">${E(p.r)}, ${E(p.p)}</p><p class="li">${E(p.l)}</p>${CTA(p)}</div>
<div class="ol">${O(p,o=>`<button data-ask="${E(o.t)}"><b>${E(o.t)}</b><i>${E(o.p)}</i><small>${E(o.d)}</small></button>`)}</div>`);

d("bento","Bento Tiles","Tiles drop into the box one at a time",`
.x-bento{background:#efe3cb;color:#2a1e0c;font-family:Bricolage,sans-serif;padding:14px;
& .bx{display:grid;grid-template-columns:repeat(6,1fr);grid-auto-rows:88px;gap:10px;max-width:1240px;margin:auto}
& .bx>*{border-radius:22px;overflow:hidden;position:relative;animation:drop .65s calc(var(--i)*80ms) cubic-bezier(.2,1.2,.4,1) both}
& .a{grid-area:span 3/span 3}& .nm{grid-area:span 3/span 3;background:#7a3b0c;color:#fff1dc;padding:16px;display:flex;flex-direction:column;justify-content:space-between}& h1{font-size:clamp(27px,8cqi,54px);line-height:.95;font-weight:800;letter-spacing:-.04em}
& .li{grid-area:span 2/span 6;background:#fffaf0;padding:20px;font-size:21px;line-height:1.25;font-weight:600;display:flex;align-items:center}
& .o{grid-area:span 2/span 3;transition:transform .3s}& .o:hover{transform:rotate(-1.5deg) scale(1.02)}& .o.w{grid-area:span 3/span 6}& .o img{position:absolute;inset:0}& .o span{position:absolute;left:8px;right:8px;bottom:8px;background:#fffaf0;border-radius:15px;padding:9px 13px;display:block}& .o b{display:block;line-height:1.15}& .o small{font-size:14px;color:#6d3208;font-weight:700}
& .f{grid-area:span 1/span 3;background:#dbc79f;padding:13px 16px;font-size:14px;line-height:1.3}& .f dt{color:#604715}& .f dd{font-weight:700}
& .go{grid-area:span 1/span 3;background:#2a1e0c;color:#fff1dc;font-weight:700;text-align:center;padding:8px;font-size:17px}
@W{& .bx{grid-template-columns:repeat(12,1fr);grid-auto-rows:calc((var(--vh) - 100px)/7)}& .a{grid-area:1/1/5/5}& .nm{grid-area:1/5/4/9;padding:24px}& .li{grid-area:1/9/4/13;font-size:27px;padding:28px}& .o.w{grid-area:4/5/8/9}& .o{grid-area:4/9/7/13}& .o:nth-of-type(3n){grid-area:5/1/8/5}& .f{grid-area:7/9/8/11}& .go{grid-area:7/11/8/13}& .f.z{display:none}}
}`,p=>`<div class="bx"><div class="a" ${V(0)}>${F(p)}</div><div class="nm" ${V(1)}><h1>${E(p.n)}</h1><p>${E(p.r)}</p></div><p class="li" ${V(2)}>${E(p.l)}</p>
${O(p,(o,i)=>`<button class="o ${i==0?"w":""}" ${V(i+3)} data-ask="${E(o.t)}">${OI(o)}<span><b>${E(o.t)}</b><small>${E(o.p)}</small></span></button>`)}
<dl class="f" ${V(6)}><dt>${E(p.f[0][0])}</dt><dd>${E(p.f[0][1])}</dd></dl>${A(p.c,E(p.c),"go")}</div>`);

d("three-lines","Three Lines","Lines draw across and words slide out from under them",`
.x-three-lines{background:#fbeee4;color:#8c2f12;font-family:Playfair Display,serif;display:flex;flex-direction:column;min-height:var(--vh);padding:22px;
& header{display:flex;gap:14px;align-items:center;font:500 15px/1.35 Inter;color:#5b2817}& header img{width:54px;height:54px;border-radius:50%}& h1{font:700 17px Inter}
& .li{font-size:20px;color:#5b2817;margin:26px 0 auto;padding-bottom:26px;max-width:30ch}
& .m{display:block;width:100%;padding:18px 0 20px;position:relative;overflow:hidden}& .m::before{content:"";position:absolute;top:0;left:0;right:0;height:2px;background:currentColor;transform-origin:left;animation:line 1s calc(var(--i)*200ms) both}
& .m b{display:block;font-size:clamp(39px,11.5cqi,122px);line-height:1;font-weight:600;letter-spacing:-.03em;animation:rise 1s calc(var(--i)*200ms + .2s) cubic-bezier(.16,1,.3,1) both;transition:translate .5s cubic-bezier(.16,1,.3,1),font-style .2s}& .m:hover b{translate:22px 0}
& .m small{display:flex;justify-content:space-between;gap:16px;font:500 15px Inter;color:#5b2817;margin-top:9px}
& .fx{display:flex;flex-wrap:wrap;gap:6px 26px;font:14px Inter;color:#5b2817;border-top:2px solid #8c2f12;padding-top:14px}& .fx dt,& .fx dd{display:inline}& .fx dt::after{content:": "}& .fx dd{font-weight:600}
@W{padding:34px 48px}
}`,p=>`<header>${F(p)}<div><h1>${E(p.n)}</h1>${E(p.r)}, ${E(p.p)}</div></header><p class="li">${E(p.l)}</p><div>${O(p,(o,i)=>`<button class="m" ${V(i)} data-ask="${E(o.t)}"><b>${E(o.t)}</b><small><span>${E(o.d)}</span><span>${E(o.p)}</span></small></button>`)}</div>${FX(p)}`);

d("tear-tickets","Tear Tickets","Tickets swing in from both sides; the stub tears on hover",`
.x-tear-tickets{background:#3f5a3c;color:#2c2310;font-family:Bricolage,sans-serif;padding:26px 16px 80px;background-image:radial-gradient(#4b6947 1.5px,transparent 1.6px);background-size:16px 16px;
& header{color:#fdf6e4;display:grid;grid-template-columns:minmax(0,1fr) 104px;gap:18px;align-items:end;max-width:760px;margin:0 auto 26px}& header img{aspect-ratio:1;border:5px solid #fdf6e4;transform:rotate(4deg)}& h1{font-size:clamp(38px,11cqi,76px);line-height:.92;font-weight:800;letter-spacing:-.04em}& .ro{margin-top:8px}& .li{grid-column:1/-1;font-size:19px}
& .k{display:grid;grid-template-columns:104px 1fr 84px;width:100%;max-width:760px;margin:0 auto 16px;min-height:118px;background:#fdf6e4;-webkit-mask:radial-gradient(circle 9px at calc(100% - 84px) 0,#0000 98%,#000) 0 0/100% 51% no-repeat,radial-gradient(circle 9px at calc(100% - 84px) 100%,#0000 98%,#000) 0 100%/100% 51% no-repeat;animation:left .8s calc(var(--i)*140ms) cubic-bezier(.2,1.1,.4,1) both}& .k:nth-child(odd){animation-name:right}
& .k img{height:118px}& .k .bd{padding:14px;align-self:center}& .k b{font-size:19px;line-height:1.1;display:block}& .k small{font-size:14px;color:#665a3a;display:block;margin-top:4px}
& .k .stb{border-left:2px dashed #b09f72;display:grid;place-items:center;text-align:center;font-weight:800;font-size:17px;line-height:1.1;padding:6px;transition:transform .35s;transform-origin:0 100%;background:#f0d68a}& .k:hover .stb{transform:rotate(7deg) translateX(4px)}
& .cta{display:block;margin:26px auto 0;background:#f0d68a;padding:16px 28px;font-weight:800;font-size:18px}
& .fx{color:#fdf6e4;max-width:760px;margin:26px auto 0;font-size:15px}& .fx div{display:flex;gap:10px}& .fx dt{opacity:.85}
@W{& header{grid-template-columns:minmax(0,1fr) 170px}& .k{grid-template-columns:170px 1fr 130px;-webkit-mask-position:0 0,0 100%;--s:130px;-webkit-mask-image:radial-gradient(circle 11px at calc(100% - 130px) 0,#0000 98%,#000),radial-gradient(circle 11px at calc(100% - 130px) 100%,#0000 98%,#000)}& .k b{font-size:26px}& .k .stb{font-size:22px}}
}`,p=>`<header><div><h1>${E(p.n)}</h1><p class="ro">${E(p.r)}</p></div>${F(p)}<p class="li">${E(p.l)}</p></header><div>${O(p,(o,i)=>`<button class="k" ${V(i)} data-ask="${E(o.t)}">${OI(o)}<span class="bd"><b>${E(o.t)}</b><small>${E(o.d)}</small></span><span class="stb">${E(o.p)}</span></button>`)}</div>${CTA(p)}${FX(p)}`);

d("split-court","Split Court","Two halves slam together; the side you touch grows",`
.x-split-court{background:#101010;color:#f4f63d;font-family:Anton,sans-serif;text-transform:uppercase;
& header{position:relative;padding:18px 18px 14px;display:grid;grid-template-columns:minmax(0,1fr) 92px;gap:12px;background:#f4f63d;color:#101010;align-items:end}& h1{font-size:clamp(50px,15.5cqi,170px);line-height:.92;font-weight:400}& header img{height:112px;filter:grayscale(1) contrast(1.25)}& .ro,& .li{font:600 15px/1.35 Inter;text-transform:none}& .li{grid-column:1/-1;font-size:18px}
& .ct{display:flex;height:calc(var(--vh)*.56);min-height:390px}& .hf{flex:1;position:relative;overflow:hidden;transition:flex .5s cubic-bezier(.16,1,.3,1);animation:left .6s cubic-bezier(.2,1,.2,1) both}& .hf:nth-child(2){animation-name:right;border-left:6px solid #101010}& .hf:hover,& .hf:focus-visible{flex:1.5}& .hf img{position:absolute;inset:0;filter:grayscale(1) contrast(1.2) brightness(.6)}
& .hf span{position:absolute;inset:auto 0 0;padding:16px;display:block}& .hf b{display:block;font-size:clamp(30px,8.5cqi,88px);line-height:1;font-weight:400}& .hf i{font-style:normal;display:inline-block;background:#f4f63d;color:#101010;padding:4px 10px;font-size:26px;margin-top:10px}& small{font:600 14px/1.35 Inter;text-transform:none;display:block;margin-top:8px;color:#fff}
& .lst{display:grid;grid-template-columns:1fr auto;width:100%;padding:20px 18px;background:#fff;color:#101010;font-size:30px;line-height:1}& .lst small{color:#333}
& .cta{width:100%;text-align:center;background:#f4f63d;color:#101010;font-size:34px;padding:20px;text-transform:uppercase}& .cta:hover{background:#fff}
@W{& header{grid-template-columns:minmax(0,1fr) 260px;padding:24px 36px}& header img{grid-row:1/3;grid-column:2;height:230px}& .li{grid-column:1}& .hf span{padding:32px}}
}`,p=>`<header><div><p class="ro">${E(p.r)}, ${E(p.p)}</p><h1>${E(p.n)}</h1></div>${F(p)}<p class="li">${E(p.l)}</p></header><div class="ct">${p.off.slice(0,2).map(o=>`<button class="hf" data-ask="${E(o.t)}">${OI(o)}<span><b>${E(o.t)}</b><i>${E(o.p)}</i><small>${E(o.d)}</small></span></button>`).join("")}</div>${p.off.slice(2).map(o=>`<button class="lst" data-ask="${E(o.t)}"><span>${E(o.t)}<small>${E(o.d)}</small></span><span>${E(o.p)}</span></button>`).join("")}${CTA(p)}`);

d("small-site","Small Site","Sections fade up as you scroll; a side index keeps place",`
.x-small-site{background:#f1f6f3;color:#17302a;font-family:Cormorant Garamond,serif;font-size:20px;
& .sd{padding:30px 26px 0}& h1{font-size:clamp(48px,13cqi,74px);line-height:.95;font-weight:500;letter-spacing:-.02em}& .ro{font:500 14px Inter;color:#45645b;margin:12px 0}& .li{font-size:25px;line-height:1.25;max-width:26ch}
& nav{display:flex;gap:18px;flex-wrap:wrap;margin:22px 0;font:500 15px Inter}& nav button{text-decoration:underline;text-underline-offset:5px;min-height:44px}
& section{padding:0 26px 46px}& section img{aspect-ratio:4/3;margin-bottom:16px;animation:media linear both;animation-timeline:view();animation-range:entry 0 entry 90%}& h2{font-size:38px;font-weight:500;line-height:1}& section p{margin:8px 0 14px;max-width:34ch}& section .pr{font:600 17px Inter}& .btn{font:600 15px Inter;border-bottom:2px solid #17705f;color:#0f5a4b;padding:10px 0}
& .me{display:grid;grid-template-columns:110px 1fr;gap:20px;align-items:center;border-top:1px solid #a9c4bb;padding-top:30px}& .me img{margin:0;aspect-ratio:3/4}& .fx{font:15px/1.5 Inter}& .fx dt{color:#45645b}& .fx div{margin-bottom:8px}
@W{display:grid;grid-template-columns:minmax(330px,34%) 1fr;& .sd{position:sticky;top:0;height:var(--vh);padding:56px 40px;display:flex;flex-direction:column}& nav{flex-direction:column;gap:2px;margin-top:auto}& section{padding:56px 56px 40px 0;max-width:780px}& h2{font-size:54px}}
}`,p=>`<div class="sd"><h1>${E(p.n)}</h1><p class="ro">${E(p.r)}, ${E(p.p)}</p><p class="li">${E(p.l)}</p><nav aria-label="On this page">${O(p,(o,i)=>`<button data-go="s${i}">${E(o.t)}</button>`)}<button data-go="s3">About</button></nav></div><div>${O(p,(o,i)=>`<section data-id="s${i}">${OI(o)}<h2>${E(o.t)}</h2><p>${E(o.d)}</p><p class="pr">${E(o.p)}</p>${A(o.t,"Ask about this")}</section>`)}<section class="me" data-id="s3">${F(p)}<div>${FX(p)}${CTA(p,"btn")}</div></section></div>`);

d("swipe-deck","Swipe Deck","Full cards snap sideways with story bars on top",`
.x-swipe-deck{background:#f6cdd3;color:#421822;font-family:Playfair Display,serif;height:var(--vh);display:flex;flex-direction:column;
& .bars{display:flex;gap:5px;padding:14px 16px 8px}& .bars i{flex:1;height:4px;border-radius:4px;background:#d99aa6}& .bars i.on{background:#8e2540}
& .sl{flex:1;display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;gap:14px;padding:6px 16px 10px}
& .cd{flex:0 0 100%;scroll-snap-align:center;border-radius:30px;overflow:hidden;background:#fff6f5;display:flex;flex-direction:column;animation:deal .8s calc(var(--i)*120ms) cubic-bezier(.2,1,.3,1) both}
& .cd>img{flex:1;min-height:0}& .cd>div{padding:20px 22px 22px}& h1,& h2{font-size:clamp(33px,9cqi,46px);line-height:1;font-weight:600;letter-spacing:-.02em}& p{font:16px/1.45 Inter;margin:8px 0 0}& .pr{font:600 23px Playfair Display;color:#8e2540}& .btn,& .cta{font:600 16px Inter;background:#8e2540;color:#fff;border-radius:99px;padding:14px 24px;margin-top:14px}
& .nv{display:flex;justify-content:space-between;padding:4px 20px 18px;font:600 16px Inter}& .nv button{min-height:44px;padding:0 6px}& .fx{font:15px Inter;padding:20px 22px}
@W{& .cd{flex-basis:400px;scroll-snap-align:start}& .bars{padding:20px 40px 8px}& .sl{padding:10px 40px 14px;gap:22px}& .nv{padding:4px 40px 24px;justify-content:flex-start;gap:30px}}
}`,p=>`<div class="bars" aria-hidden="true"><i class="on"></i><i></i><i></i><i></i></div><div class="sl" data-sl tabindex="0" role="region" aria-label="Cards, scroll sideways"><article class="cd" ${V(0)}>${F(p)}<div><h1>${E(p.n)}</h1><p>${E(p.r)}, ${E(p.p)}</p><p>${E(p.l)}</p>${CTA(p)}</div></article>${O(p,(o,i)=>`<article class="cd" ${V(i+1)}>${OI(o)}<div><h2>${E(o.t)}</h2><p>${E(o.d)}</p><p class="pr">${E(o.p)}</p>${A(o.t,"Choose")}</div></article>`)}</div><div class="nv"><button data-mv="-1">Back</button><button data-mv="1">Next card</button></div>`);

d("slide-rail","Slide Rail","Cards glide on a rail while the horizon moves slower",`
.x-slide-rail{background:#12332f;color:#eef8ee;font-family:Space Grotesk,sans-serif;padding-bottom:60px;
& .hz{height:calc(var(--vh)*.42);position:relative;overflow:hidden}& .hz img{height:115%;animation:pan 26s ease-in-out infinite alternate}& .hz::after{content:"";position:absolute;inset:auto -5% -1px;height:60px;background:#12332f;clip-path:polygon(0 60%,12% 30%,26% 55%,41% 12%,57% 48%,71% 20%,86% 52%,100% 25%,100% 100%,0 100%)}
& header{padding:6px 22px 20px;display:grid;grid-template-columns:minmax(0,1fr) 78px;gap:14px;align-items:start}& header img{aspect-ratio:1;border-radius:50%;border:3px solid #b7e08a}& h1{font-size:clamp(36px,10cqi,78px);line-height:.98;letter-spacing:-.05em}& .ro{color:#b7e08a;margin-top:6px}& .li{grid-column:1/-1;font-size:19px;max-width:40ch}
& .sl{display:flex;gap:14px;overflow-x:auto;scroll-snap-type:x mandatory;padding:4px 22px 18px;scroll-padding:22px;scrollbar-color:#b7e08a #1c4a44}
& .cd{flex:0 0 72%;scroll-snap-align:start;background:#eef8ee;color:#12332f;border-radius:6px 40px 6px 6px;overflow:hidden;animation:right .9s calc(var(--i)*150ms) cubic-bezier(.16,1,.3,1) both}& .cd img{height:150px}& .cd div{padding:15px 17px 18px}& .cd h2{font-size:21px;line-height:1.1}& .cd p{font-size:15px;margin:4px 0 12px}& .cd b{font-size:19px}& .btn{float:right;background:#1c5a50;color:#fff;border-radius:99px;padding:10px 18px;margin-top:-8px}
& .nv{display:flex;gap:10px;padding:0 22px 22px}& .nv button{border:1px solid #7fae9f;border-radius:99px;padding:11px 20px}& .cta{margin-left:auto;background:#b7e08a;color:#12332f;font-weight:700;border-color:#b7e08a!important}
& .fx{padding:0 22px;display:grid;gap:6px}& .fx div{display:flex;gap:12px}& .fx dt{color:#a7cfc2;min-width:120px}
@W{& header{grid-template-columns:minmax(0,1fr) 120px;padding:10px 60px 26px}& .li{grid-column:1}& .sl,& .nv,& .fx{padding-inline:60px}& .sl{scroll-padding:60px}& .cd{flex-basis:360px}& .cd img{height:230px}}
}`,p=>`<div class="hz">${G(p,0)}</div><header><div><h1>${E(p.n)}</h1><p class="ro">${E(p.r)}, ${E(p.p)}</p></div>${F(p)}<p class="li">${E(p.l)}</p></header><div class="sl" data-sl tabindex="0" role="region" aria-label="Offers, scroll sideways">${O(p,(o,i)=>`<article class="cd" ${V(i)}>${OI(o)}<div><h2>${E(o.t)}</h2><p>${E(o.d)}</p><b>${E(o.p)}</b>${A(o.t,"Choose")}</div></article>`)}</div><div class="nv"><button data-mv="-1">Back</button><button data-mv="1">Next</button>${CTA(p)}</div>${FX(p)}`);

d("garden-arch","Garden Arch","Arched pictures sway like stems on a winding path",`
.x-garden-arch{background:#f4eef7;color:#3b2547;font-family:Cormorant Garamond,serif;font-size:20px;padding:34px 22px 90px;
& header{text-align:center;margin-bottom:34px}& header img{width:190px;height:240px;border-radius:99px 99px 8px 8px;margin:0 auto 18px;animation:grow 1.1s both;transform-origin:bottom}& h1{font-size:clamp(46px,13cqi,92px);line-height:.92;font-weight:500}& .ro{color:#72518a}& .li{font-size:24px;line-height:1.25;max-width:26ch;margin:10px auto}
& .wy{position:relative;max-width:860px;margin:auto}& .wy::before{content:"";position:absolute;left:50%;top:0;bottom:0;border-left:3px dotted #a284b6;animation:line-y 1.6s both;transform-origin:top}
& .st{display:grid;grid-template-columns:1fr 1fr;gap:30px;align-items:center;margin-bottom:22px;position:relative}& .st .im{height:176px;border-radius:99px 99px 6px 6px;overflow:hidden;transform-origin:50% 100%;animation:sway 6s calc(var(--i)*-1.4s) ease-in-out infinite alternate}& .st:nth-child(even) .im{order:2}& .st:nth-child(even) .tx{text-align:right}
& h2{font-size:28px;line-height:1;font-weight:500}& .st p{font-size:18px;line-height:1.25;margin:6px 0}& .st b{font-size:23px;color:#6b3f8a}& .btn{display:block;text-decoration:underline;text-underline-offset:4px;padding:10px 0;font-size:20px}& .st:nth-child(even) .btn{margin-left:auto}
& .cta{display:block;margin:30px auto;border-radius:99px;background:#5b3575;color:#fff;padding:15px 30px;font-size:22px}& .fx{text-align:center}& .fx dt,& .fx dd{display:inline}& .fx dt::after{content:": "}& .fx dt{color:#72518a}
@W{& .st{gap:90px;margin-bottom:10px}& .st .im{height:330px}& h2{font-size:46px}& header img{width:250px;height:320px}}
}`,p=>`<header>${F(p)}<h1>${E(p.n)}</h1><p class="ro">${E(p.r)}, ${E(p.p)}</p><p class="li">${E(p.l)}</p></header><div class="wy">${O(p,(o,i)=>`<article class="st" ${V(i)}><div class="im">${OI(o)}</div><div class="tx"><h2>${E(o.t)}</h2><p>${E(o.d)}</p><b>${E(o.p)}</b>${A(o.t,"Order this")}</div></article>`)}</div>${CTA(p)}${FX(p)}`);

d("night-banner","Night Banner","Fog crosses the banner and a lamp breathes",`
.x-night-banner{background:#07131c;color:#e9f6f9;font-family:Unbounded,sans-serif;font-size:14px;padding:16px 16px 70px;
& header{display:flex;gap:14px;align-items:center;margin-bottom:16px}& header img{width:56px;height:56px;border-radius:14px}& h1{font-size:19px;line-height:1.15;font-weight:600}& .ro{font:15px Inter;color:#a7c5cf}
& .bn{position:relative;display:block;width:100%;height:calc(var(--vh)*.52);min-height:350px;border-radius:26px;overflow:hidden}& .bn>img{position:absolute;inset:0;filter:brightness(.75)}
& .fg{position:absolute;inset:30% -60% 0;background:radial-gradient(closest-side,#cfeaf27a,transparent) 0 60%/50% 60% repeat-x;animation:fog 24s linear infinite}& .lm{position:absolute;right:18%;top:16%;width:90px;height:90px;border-radius:50%;background:radial-gradient(#ffdf8e,#ffb84255 35%,transparent 70%);animation:breathe 4s ease-in-out infinite}
& .bn span{position:absolute;inset:auto 0 0;padding:60px 20px 20px;background:linear-gradient(transparent,#04101a 65%)}& .bn b{display:block;font-size:clamp(27px,8.5cqi,76px);line-height:1.05;letter-spacing:-.03em}& .bn i{font-style:normal;display:inline-block;margin-top:12px;background:#ffc95c;color:#1b1200;border-radius:9px;padding:8px 14px;font-size:17px}& small{display:block;font:15px/1.4 Inter;margin-top:8px;color:#cfe3ea}
& .li{font:19px/1.4 Inter;margin:20px 4px;max-width:46ch}& .sm{display:grid;gap:10px}& .sm button{display:grid;grid-template-columns:62px 1fr auto;gap:14px;align-items:center;background:#10242f;border-radius:18px;padding:9px 16px 9px 9px;transition:background .3s;animation:up .7s calc(var(--i)*120ms + .3s) both}& .sm button:hover{background:#1b3a49}& .sm img{height:62px;border-radius:11px}& .sm small{margin-top:3px;font-size:14px}& .sm em{font-style:normal;color:#ffc95c}
& .cta{width:100%;text-align:center;margin-top:16px;border:2px solid #ffc95c;color:#ffc95c;border-radius:18px;padding:16px}
@W{padding:28px 48px;& .sm{grid-template-columns:1fr 1fr}& .bn span{padding:120px 36px 32px}& .cta{width:auto;padding-inline:34px}}
}`,p=>{const[o,...r]=p.off;return`<header>${F(p)}<div><h1>${E(p.n)}</h1><p class="ro">${E(p.r)}, ${E(p.p)}</p></div></header><button class="bn" data-ask="${E(o.t)}">${OI(o)}<div class="fg"></div><div class="lm"></div><span><b>${E(o.t)}</b><small>${E(o.d)}</small><i>${E(o.p)}</i></span></button><p class="li">${E(p.l)}</p><div class="sm">${r.map((o,i)=>`<button ${V(i)} data-ask="${E(o.t)}">${OI(o)}<span>${E(o.t)}<small>${E(o.d)}</small></span><em>${E(o.p)}</em></button>`).join("")}</div>${CTA(p)}`});

d("two-tiers","Two Doors","Two doors swing open to show what is inside",`
.x-two-tiers{background:#2b1b3d;color:#fff3e6;font-family:Bricolage,sans-serif;padding:26px 16px 70px;
& header{display:grid;grid-template-columns:86px minmax(0,1fr);gap:16px;align-items:center;max-width:980px;margin:0 auto 18px}& header img{aspect-ratio:1;border-radius:50% 50% 50% 8px}& h1{font-size:clamp(33px,9cqi,66px);line-height:.95;font-weight:800;letter-spacing:-.04em}& .ro{color:#ffb49a}& .li{grid-column:1/-1;font-size:19px}
& .du{display:grid;grid-template-columns:1fr 1fr;gap:12px;max-width:980px;margin:auto;perspective:900px}& .dr{position:relative;background:#fff3e6;color:#2b1b3d;border-radius:130px 130px 10px 10px;overflow:hidden;min-height:calc(var(--vh)*.52);display:flex;flex-direction:column}
& .dr img{height:46%;flex:0 0 200px}& .dr div{padding:14px;display:flex;flex-direction:column;flex:1;gap:5px}& h2{font-size:20px;line-height:1.05;font-weight:800}& .dr p{font-size:15px;line-height:1.35}& .dr b{font-size:21px;color:#a63514;margin-top:auto}& .btn{background:#2b1b3d;color:#fff3e6;text-align:center;border-radius:8px;padding:12px;font-weight:700}
& .dr::after{content:"";position:absolute;inset:0;background:#ff8c66;border-radius:inherit;transform-origin:left;--r:-105deg;animation:door 1.2s .25s cubic-bezier(.6,0,.2,1) both;pointer-events:none;box-shadow:inset -14px 0 0 -10px #8a3318}& .dr:nth-child(2)::after{transform-origin:right;background:#ffc36b;--r:105deg}
& .ot{display:grid;grid-template-columns:1fr auto;gap:0 16px;width:100%;max-width:980px;margin:14px auto;border:2px solid #7f6697;border-radius:12px;padding:16px 18px;transition:border-color .2s}& .ot:hover{border-color:#ffb49a}& .ot b{font-size:19px}& .ot small{font-size:15px;color:#dccbe8}& .ot i{font-style:normal;grid-area:1/2/3/3;align-self:center;font-weight:700;color:#ffc36b}
& .fx{max-width:980px;margin:22px auto 0;display:flex;flex-wrap:wrap;gap:10px 34px;font-size:15px}& .fx dt{color:#ffb49a}
@W{& .du{gap:26px}& .dr{border-radius:240px 240px 14px 14px}& .dr img{flex-basis:300px}& .dr div{padding:24px 30px 28px}& h2{font-size:34px}& .dr p{font-size:18px}& .dr b{font-size:30px}}
}`,p=>`<header>${F(p)}<div><h1>${E(p.n)}</h1><p class="ro">${E(p.r)}</p></div><p class="li">${E(p.l)}</p></header><div class="du">${p.off.slice(0,2).map(o=>`<article class="dr">${OI(o)}<div><h2>${E(o.t)}</h2><p>${E(o.d)}</p><b>${E(o.p)}</b>${A(o.t,"Choose")}</div></article>`).join("")}</div>${p.off.slice(2).map(o=>`<button class="ot" data-ask="${E(o.t)}"><b>${E(o.t)}</b><small>${E(o.d)}</small><i>${E(o.p)}</i></button>`).join("")}${FX(p)}`);

d("fill-the-cup","Fill the Cup","Add something and the cup fills up",`
.x-fill-the-cup{background:#dfeaf2;color:#0f2c42;font-family:Nunito,sans-serif;padding:26px 20px 70px;text-align:center;
& .cup{position:relative;width:210px;height:178px;margin:0 auto 18px}& .cup::before{content:"";position:absolute;right:-42px;top:34px;width:56px;height:76px;border:14px solid #fff;border-radius:0 40px 40px 0}& .bw{position:absolute;inset:0;background:#fff;border-radius:14px 14px 96px 96px;overflow:hidden}& .bw::after{content:"";position:absolute;inset:10px;border-radius:8px 8px 86px 86px;background:#c5d8e5}
& .lq{position:absolute;z-index:1;left:10px;right:10px;bottom:10px;top:10px;border-radius:8px 8px 86px 86px;overflow:hidden}& .lq i{position:absolute;inset:0;background:#b4551f;transform:translateY(calc(100% - var(--fill,.12)*86%));transition:transform 1s cubic-bezier(.3,1.3,.5,1)}& .lq i::before{content:"";position:absolute;left:-10%;width:220%;height:16px;top:-9px;background:radial-gradient(circle at 12px 16px,#b4551f 11px,transparent 12px) 0 0/24px 16px;animation:wave 3s linear infinite}
& .cup img{position:absolute;z-index:2;width:84px;height:84px;border-radius:50%;left:50%;top:40px;margin-left:-42px;border:4px solid #fff;animation:bob 5s ease-in-out infinite}
& h1{font-size:clamp(34px,9cqi,64px);line-height:1;font-weight:700;letter-spacing:-.03em}& .ro{color:#35617f;font-weight:700}& .li{font-size:19px;max-width:32ch;margin:10px auto 18px}
& .ls{max-width:620px;margin:auto;display:grid;gap:10px}& .pk{display:grid;grid-template-columns:64px 1fr auto 34px;gap:14px;align-items:center;background:#fff;border-radius:20px;padding:10px 14px 10px 10px;border:3px solid #fff;transition:border-color .2s}& .pk img{height:64px;border-radius:12px}& .pk b{font-size:18px;line-height:1.15;display:block}& .pk small{font-size:14px;color:#456479;line-height:1.3;display:block}& .pk em{font-style:normal;font-weight:700}& .pk u{width:34px;height:34px;border-radius:50%;background:#dfeaf2;position:relative;text-decoration:none}& .pk u::before,& .pk u::after{content:"";position:absolute;inset:16px 10px;background:#0f2c42;transition:transform .3s}& .pk u::after{transform:rotate(90deg)}& .pk[aria-pressed=true]{border-color:#b4551f}& .pk[aria-pressed=true] u::after{transform:rotate(0)}
& .tot{font-size:19px;margin:18px 0 12px}& .cta{background:#0f2c42;color:#fff;border-radius:99px;font-weight:700;padding:15px 30px}
@W{display:grid;grid-template-columns:1fr 1fr;align-items:center;padding:60px;gap:0 40px;& .cup{scale:1.5;margin:80px auto 90px}}
}`,p=>`<div><div class="cup"><div class="bw"></div><div class="lq"><i></i></div>${F(p)}</div><h1>${E(p.n)}</h1><p class="ro">${E(p.r)}, ${E(p.p)}</p><p class="li">${E(p.l)}</p></div><div><div class="ls">${O(p,o=>`<button class="pk" data-pick="${amt(o)}" aria-pressed="false">${OI(o)}<span><b>${E(o.t)}</b><small>${E(o.d)}</small></span><em>${E(o.p)}</em><u></u></button>`)}</div><p class="tot" data-tot aria-live="polite">Tap what you want to add it.</p>${CTA(p)}</div>`);

d("zine-shop","Zine Shop","A ticker runs and every button presses flat",`
.x-zine-shop{background:#ff90c2;color:#000;font-family:Archivo,sans-serif;font-stretch:115%;padding-bottom:70px;
& .tk{background:#000;color:#fff;overflow:hidden;white-space:nowrap;font-weight:700;padding:9px 0}& .tk span{display:inline-block;animation:tick 22s linear infinite}
& header{margin:18px;background:#fff;border:3px solid #000;box-shadow:7px 7px 0 #000;display:grid;grid-template-columns:104px minmax(0,1fr)}& header img{border-right:3px solid #000;min-height:128px}& header div{padding:14px}& h1{font-size:clamp(29px,8cqi,66px);line-height:.92;font-weight:900;letter-spacing:-.04em}& .ro{font-weight:600;font-size:15px;margin-top:8px}& .li{grid-column:1/-1;border-top:3px solid #000;padding:12px 14px;font-weight:500;font-size:18px;background:#fff06b}
& .gr{display:grid;grid-template-columns:1fr 1fr;gap:16px;padding:6px 18px}& .it{background:#fff;border:3px solid #000;box-shadow:6px 6px 0 #000;display:flex;flex-direction:column;transition:transform .15s,box-shadow .15s;animation:stamp .4s calc(var(--i)*140ms) both}& .it:first-child{grid-column:1/-1}& .it:active,& .it:hover{transform:translate(6px,6px);box-shadow:0 0 0 #000}& .it img{height:130px;border-bottom:3px solid #000}& .it:first-child img{height:190px}& .it b{font-size:20px;line-height:1.05;padding:11px 12px 0;font-weight:800}& .it small{font-size:14px;padding:4px 12px 12px}& .it i{font-style:normal;font-weight:800;background:#23c17c;border-top:3px solid #000;padding:9px 12px;margin-top:auto}
& .cta{margin:22px 18px;background:#000;color:#fff;font-weight:800;padding:17px 26px;font-size:19px}& .fx{padding:0 18px;font-size:15px}& .fx div{border-top:3px solid #000;padding:9px 0;display:flex;justify-content:space-between;gap:20px}& .fx dd{font-weight:700;text-align:right}
@W{& header{margin:34px 48px;grid-template-columns:240px minmax(0,1fr)}& header img{grid-row:1/3}& header div{padding:24px}& .li{grid-column:2;font-size:22px;padding:18px 24px}& .gr{grid-template-columns:2fr 1fr 1fr;padding:6px 48px;gap:26px}& .it:first-child{grid-column:auto}& .it img,& .it:first-child img{height:290px}& .cta{margin:34px 48px}& .fx{padding:0 48px}}
}`,p=>`<div class="tk" aria-hidden="true"><span>${(p.off.map(o=>E(o.t)+" "+E(o.p)).join(" / ")+" / ").repeat(6)}</span></div><header>${F(p)}<div><h1>${E(p.n)}</h1><p class="ro">${E(p.r)}, ${E(p.p)}</p></div><p class="li">${E(p.l)}</p></header><div class="gr">${O(p,(o,i)=>`<button class="it" ${V(i)} data-ask="${E(o.t)}">${OI(o)}<b>${E(o.t)}</b><small>${E(o.d)}</small><i>${E(o.p)}</i></button>`)}</div>${CTA(p)}${FX(p)}`);

d("the-letter","The Letter","The page unfolds and the signature writes itself",`
.x-the-letter{background:#2d4256;color:#1c2731;font-family:Gelasio,serif;padding:20px 14px 60px;
& .pp{background:#fffdf5;max-width:680px;margin:auto;padding:34px 26px;transform-origin:top;animation:unfold 1.1s cubic-bezier(.3,1,.3,1) both;box-shadow:0 20px 50px #101c2788;background-image:linear-gradient(#0000 33.1%,#d9d3bf55 33.2%,#0000 33.6%,#0000 66.1%,#d9d3bf55 66.2%,#0000 66.6%)}
& .hd{display:flex;justify-content:space-between;gap:16px;font-size:15px;line-height:1.45}& .hd img{width:92px;height:112px;outline:6px solid #fff;box-shadow:0 3px 9px #0004;transform:rotate(3deg)}
& .lt{font-size:20px;line-height:1.55;margin-top:26px}& .lt p{margin-bottom:16px}& .lt p:nth-child(2)::first-letter{font-size:64px;float:left;line-height:.8;padding:7px 9px 0 0;color:#a3321f}
& .lt button{font-weight:700;text-decoration:underline;text-decoration-color:#a3321f;text-decoration-thickness:2px;text-underline-offset:4px;display:inline}& .lt button:hover{background:#fbe6a5}
& h1{font:600 clamp(46px,13cqi,72px)/1 Caveat;color:#23418c;clip-path:inset(0 100% 0 0);animation:write 1.8s .9s ease-in-out both;padding:4px 0}& .ro{font-size:16px;color:#4b5760}& .cta{margin-top:22px;background:#a3321f;color:#fff;padding:14px 24px;font-size:17px}& .ps{margin-top:24px;border-top:1px solid #c9c1a8;padding-top:14px;font-size:16px;color:#4b5760}
@W{padding:50px;& .pp{padding:64px 72px}}
}`,p=>`<div class="pp"><div class="hd"><p>${E(p.p)}<br>${E(p.f[1][0])}: ${E(p.f[1][1])}</p>${F(p)}</div><div class="lt"><p>Hello,</p><p>${E(p.l)}</p>${O(p,(o,i)=>`<p>${["Most people start with","There is also","And if you need it, there is"][i]} <button data-ask="${E(o.t)}">${E(o.t)}.</button> ${E(o.d)} <b>${E(o.p)}</b>.</p>`)}<p>Write back when it suits you.</p></div><h1>${E(p.n)}</h1><p class="ro">${E(p.r)}</p>${CTA(p)}<p class="ps">P.S. ${E(p.f[2][0])}: ${E(p.f[2][1])}</p></div>`);

d("departures","Departures Board","Letters flip over like a station board",`
.x-departures{background:#17181a;color:#ffd74a;font-family:JetBrains,monospace;padding:20px 14px 70px;
& header{display:grid;grid-template-columns:74px minmax(0,1fr);gap:14px;align-items:center;color:#fff;margin:0 auto 18px;max-width:1080px}& header img{aspect-ratio:1;filter:grayscale(1)}& h1{font-size:clamp(25px,6.6cqi,52px);line-height:1.05;letter-spacing:-.05em}& .ro{color:#c0c3c8;font-size:15px}
& .bd{max-width:1080px;margin:auto;background:#08090a;border:8px solid #33363b;border-radius:8px;padding:8px}& .hd{display:flex;justify-content:space-between;color:#c0c3c8;font-size:14px;padding:6px 8px}
& .rw{display:block;width:100%;padding:12px 8px;border-top:1px solid #33363b;transition:background .2s}& .rw:hover{background:#1b1d20}& .fl{display:flex;flex-wrap:wrap;gap:2px;perspective:300px}& .fl i{font-style:normal;display:inline-block;width:1.22em;height:1.6em;line-height:1.6em;text-align:center;background:linear-gradient(#26292d 49%,#000 49% 51%,#1d2023 51%);border-radius:2px;font-size:clamp(14px,3.6cqi,25px);text-transform:uppercase;animation:flap .5s calc(var(--n)*32ms + var(--i)*260ms) both}& .wd{display:flex;gap:2px;margin-right:.5em}
& .rw .sb{display:flex;justify-content:space-between;gap:14px;font-size:14px;line-height:1.4;color:#dfe1e5;margin-top:8px}& .rw .sb b{color:#7be38f;white-space:nowrap}
& .li{max-width:1080px;margin:20px auto;color:#fff;font-size:17px;line-height:1.5}& .fx{max-width:1080px;margin:auto;font-size:14px}& .fx div{display:flex;gap:16px;padding:7px 0;border-top:1px dashed #494d54}& .fx dt{min-width:130px;color:#c0c3c8}& .cta{display:block;max-width:1080px;margin:22px auto 0;width:100%;text-align:center;background:#ffd74a;color:#17181a;padding:17px;font-weight:700}
@W{padding:40px}
}`,p=>`<header>${F(p)}<div><h1>${E(p.n)}</h1><p class="ro">${E(p.r)}</p></div></header><div class="bd"><div class="hd"><span>${E(p.p)}</span><span>${E(p.f[1][0])}: ${E(p.f[1][1])}</span></div>${O(p,(o,i)=>{let n=0;return`<button class="rw" ${V(i)} data-ask="${E(o.t)}" aria-label="${E(o.t)}, ${E(o.p)}"><span class="fl" aria-hidden="true">${o.t.split(" ").map(w=>`<span class="wd">${[...w].map(c=>`<i style="--n:${n++}">${E(c)}</i>`).join("")}</span>`).join("")}</span><span class="sb"><span>${E(o.d)}</span><b>${E(o.p)}</b></span></button>`})}</div><p class="li">${E(p.l)}</p>${FX(p)}${CTA(p)}`);
