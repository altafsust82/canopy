(()=>{const PEOPLE=CanopyProfiles.PEOPLE;/* Fifty profile designs. Each one has its own structure, type and motion.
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







d("small-site","Small Site","Sections fade up as you scroll; a side index keeps place",`
.x-small-site{background:#f1f6f3;color:#17302a;font-family:Cormorant Garamond,serif;font-size:20px;
& .sd{padding:30px 26px 0}& h1{font-size:clamp(48px,13cqi,74px);line-height:.95;font-weight:500;letter-spacing:-.02em}& .ro{font:500 14px Inter;color:#45645b;margin:12px 0}& .li{font-size:25px;line-height:1.25;max-width:26ch}
& nav{display:flex;gap:18px;flex-wrap:wrap;margin:22px 0;font:500 15px Inter}& nav button{text-decoration:underline;text-underline-offset:5px;min-height:44px}
& section{padding:0 26px 46px}& section img{aspect-ratio:4/3;margin-bottom:16px;animation:media linear both;animation-timeline:view();animation-range:entry 0 entry 90%}& h2{font-size:38px;font-weight:500;line-height:1}& section p{margin:8px 0 14px;max-width:34ch}& section .pr{font:600 17px Inter}& .btn{font:600 15px Inter;border-bottom:2px solid #17705f;color:#0f5a4b;padding:10px 0}
& .me{display:grid;grid-template-columns:110px 1fr;gap:20px;align-items:center;border-top:1px solid #a9c4bb;padding-top:30px}& .me img{margin:0;aspect-ratio:3/4}& .fx{font:15px/1.5 Inter}& .fx dt{color:#45645b}& .fx div{margin-bottom:8px}
@W{display:grid;grid-template-columns:minmax(330px,34%) 1fr;& .sd{position:sticky;top:0;height:var(--vh);padding:56px 40px;display:flex;flex-direction:column}& nav{flex-direction:column;gap:2px;margin-top:auto}& section{padding:56px 56px 40px 0;max-width:780px}& h2{font-size:54px}}
}`,p=>`<div class="sd"><h1>${E(p.n)}</h1><p class="ro">${E(p.r)}, ${E(p.p)}</p><p class="li">${E(p.l)}</p><nav aria-label="On this page">${O(p,(o,i)=>`<button data-go="s${i}">${E(o.t)}</button>`)}<button data-go="s3">About</button></nav></div><div>${O(p,(o,i)=>`<section data-id="s${i}">${OI(o)}<h2>${E(o.t)}</h2><p>${E(o.d)}</p><p class="pr">${E(o.p)}</p>${A(o.t,"Ask about this")}</section>`)}<section class="me" data-id="s3">${F(p)}<div>${FX(p)}${CTA(p,"btn")}</div></section></div>`);










;
















;















;/* Twenty more designs in seven sets (d4 and d5). n(set, who, ...) also names the sample person shown first. */
const n=(set,who,...a)=>{d(...a);Object.assign(D[D.length-1],{set,who})};
let uid=0;

/* ---------- Storybook ---------- */



/* ---------- Bento ---------- */


n("Bento","quorvane-type","block-bento","Block Bento","Circles, arches and quarter turns rotate into a toy-block grid",`
.x-block-bento{background:#f4ead7;color:#111;font-family:Unbounded,sans-serif;
& .gd{display:grid;grid-template-columns:repeat(2,1fr);max-width:1300px;margin:auto}& .gd>*{position:relative;aspect-ratio:1;overflow:hidden;min-width:0}& .sh::before{content:"";position:absolute;inset:0;background:var(--c);border-radius:var(--q);animation:k-spin 1.2s calc(var(--i)*90ms) cubic-bezier(.6,0,.2,1) both}
& .gd>.nm{grid-column:1/-1;aspect-ratio:auto;background:#1746d1;color:#fff;padding:26px 18px}& h1{font-size:clamp(34px,10.4cqi,104px);line-height:1;letter-spacing:-.06em}& .nm p{font:500 18px/1.4 Archivo;margin-top:12px;max-width:34ch}
& .of{background:var(--b);padding:15px;display:flex;flex-direction:column;justify-content:space-between;width:100%;transition:padding .3s}& .of:hover{padding:20px}& .of b{font-size:17px;line-height:1.15;letter-spacing:-.05em}& .of small{display:block;font:500 15px/1.25 Archivo;margin-bottom:6px}& .of i{font-style:normal;font-size:17px;line-height:1.15;letter-spacing:-.03em}
& .im img{border-radius:var(--q);animation:k-spin 1.2s calc(var(--i)*90ms) cubic-bezier(.6,0,.2,1) both}& .gd>.fx{grid-column:1/-1;aspect-ratio:auto;background:#111;color:#fff;padding:20px 18px;font:500 17px Archivo;display:grid;gap:9px}& .fx div{display:flex;justify-content:space-between;gap:16px}& .fx dd{color:#ffc71f;text-align:right}
& .gd>.cta{background:#c42411;color:#fff;text-align:center;font-size:19px;line-height:1.2;width:100%;padding:12px;grid-column:1/-1;aspect-ratio:auto;min-height:84px}
& .gd>.xt{display:none}
@W{& .gd>.xt{display:block}& .gd{grid-template-columns:repeat(4,1fr)}& .gd>.nm{grid-column:span 3;display:flex;flex-direction:column;justify-content:space-between;padding:34px}& .nm p{font-size:23px}& .of{padding:24px}& .of b{font-size:23px}& .of i{font-size:23px}& .of small{font-size:17px}& .gd>.fx{grid-column:span 2;align-content:center;font-size:19px;padding:28px}& .gd>.cta{grid-column:span 2;font-size:28px}}
}`,p=>{const b=["#ffc71f","#f2a7c3","#8fd3bb"],q=["50%","100% 0 0 0","50% 50% 0 0"];return`<div class="gd"><header class="nm"><h1>${E(p.n)}</h1><p>${E(p.r)}, ${E(p.p)}. ${E(p.l)}</p></header><div class="im" style="--i:1;--q:50%;background:#e8331c">${F(p)}</div>${O(p,(o,i)=>{const t=`<button class="of" style="--b:${b[i]}" data-ask="${E(o.t)}"><b>${E(o.t)}</b><span><small>${E(o.d)}</small><i>${E(o.p)}</i></span></button>`,m=`<div class="im" style="--i:${i+2};--q:${q[i]};background:${["#111","#1746d1","#e8331c"][i]}">${OI(o)}</div>`;return i%2?m+t:t+m})}<div class="sh" aria-hidden="true" style="--c:#1746d1;--q:0 100% 0 100%;--i:5;background:#ffc71f"></div><div class="sh xt" aria-hidden="true" style="--c:#c42411;--q:50% 50% 0 0;--i:6;background:#f2a7c3"></div>${FX(p)}${CTA(p)}</div>`});

/* ---------- OS ---------- */
const WIN=(id,title,body,i,open)=>`<section class="wi" data-w="${id}" ${V(i)} aria-label="${E(title)}"${open?"":" hidden"}><div class="tb" data-bar><span>${E(title)}</span><button data-shut aria-label="Close ${E(title)}">Close</button></div><div class="wb">${body}</div></section>`;
const OW=o=>`${OI(o)}<h2>${E(o.t)}</h2><p>${E(o.d)}</p><p class="pr">${E(o.p)}</p>${A(o.t,"Ask about this")}`;
const two=s=>{const w=s.split(" ");return E(/^(a|at|in|of|the|on|to|per|and|or)$/i.test(w[1])?w[0]:w.slice(0,2).join(" "))};



;/* ---------- Console ---------- */



/* ---------- Graffiti ---------- */



/* ---------- Artistic ---------- */



/* ---------- Book cover ---------- */


;/* Ten ultra modern designs. All of them take any number of services. */
/* Longest word in the name, so big titles can size themselves to fit it. */
const LW=p=>`style="--w:${Math.max(6,...p.n.split(/\s+/).map(w=>w.length))}"`;
const RW=(o,c="rw",i=0)=>`<button class="${c}" ${V(i)} data-ask="${E(o.t)}"><b>${E(o.t)}</b><i>${E(o.p)}</i><small>${E(o.d)}</small></button>`;
const RO=p=>`<p class="ro">${E(p.r)}, ${E(p.p)}</p>`;
/* turns the pressed tab into a number the layout can use */
const STEP=s=>Array.from({length:9},(_,i)=>`& ${s}:has([data-t="${i}"][aria-pressed=true]){--k:${i}}`).join("");











;/* Five 3D designs and five black ones. */





/* ---------- Black ---------- */





;/* Five New Year designs and five Christmas ones. */
const NY=(d=>d.getMonth()<2?d.getFullYear():d.getFullYear()+1)(new Date());
const BST=(c,n=18)=>`<svg viewBox="-100 -100 200 200" fill="none" stroke="${c}" stroke-width="2.6" stroke-linecap="round">${Array.from({length:n},(_,i)=>{const a=i*2*Math.PI/n,r=i%2?92:70,q=v=>`${(Math.cos(a)*v).toFixed(1)} ${(Math.sin(a)*v).toFixed(1)}`;return`<path d="M${q(r*.38)}L${q(r*.8)}"/><circle cx="${q(r).split(" ")[0]}" cy="${q(r).split(" ")[1]}" r="2.6" fill="${c}"/>`}).join("")}</svg>`;
/* Knitted cloth: each letter in a row is one V-shaped stitch in that colour. */
const KNIT=(rows,col)=>{const s=8,w=rows[0].length*s,h=rows.length*s;return`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${rows.map((r,y)=>[...r].map((c,x)=>{const X=x*s,Y=y*s;return`<path d="M${X+.2} ${Y-1}q3.6 1.6 3.6 9q-3.6-1.6-3.6-9zM${X+7.8} ${Y-1}q-3.6 1.6-3.6 9q3.6-1.6 3.6-9z" fill="${col[c]}"/>`}).join("")).join("")}</svg>`)}")`};






/* ---------- Christmas ---------- */



const KA=["wwwwwwwwwwwwwwww","wrwwwrwwwrwwwrww","rrrwrrrwrrrwrrrw","rrrrrrrrrrrrrrrr","rrrrrrrwrrrrrrrr","rrrwrrrwrrrwrrrr","rrrrwrrwrrwrrrrr","rrrrrwrwrwrrrrrr","rrwwwwwwwwwwwrrr","rrrrrwrwrwrrrrrr","rrrrwrrwrrwrrrrr","rrrwrrrwrrrwrrrr","rrrrrrrwrrrrrrrr","rrrrrrrrrrrrrrrr","rrrgrrrgrrrgrrrg","rggggrggggrggggr","gggggggggggggggg"],KB=["wwwww","wwwww"];


;/* Five Mother's Day designs. */


const ST=(c,x,y,s,i)=>`<g transform="translate(${x} ${y}) scale(${s})" stroke="${c}" style="--i:${i}">${[0,60,120,180,240,300].map(a=>`<path transform="rotate(${a})" d="M0-5C-9-14-7-27 0-31C7-27 9-14 0-5M0-9V-24"/>`).join("")}<circle r="4" stroke="#ffd35c"/></g>`;



;/* Four wedding invitations. The main button becomes an RSVP form for couples. */
const TWO=p=>E(p.n).replace(/ (&amp;|and) /," <i>&amp;</i> ");

const SPRIG=(n,c)=>Array.from({length:n},(_,i)=>{const t=i/(n-1),a=Math.PI*(1-t),x=200-0+176*Math.cos(a),y=205-176*Math.sin(a);return`<g style="--i:${i}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(-a*180/Math.PI+90+(i%2?38:-38)).toFixed(0)})"><path fill="${c[i%c.length]}" d="M0 0C-16-10-15-32 0-44C15-32 16-10 0 0"/></g>`}).join("");

const BULBS=(w,row,y,d,k)=>Array.from({length:k},(_,i)=>{const t=(i+.5)/k,x=t*w,yy=y+d*4*t*(1-t);return`<g style="--i:${i+row*3}"><circle cx="${x.toFixed(0)}" cy="${(yy+13).toFixed(0)}" r="20" fill="#ffd27a" opacity=".22"/><circle cx="${x.toFixed(0)}" cy="${(yy+13).toFixed(0)}" r="7" fill="#fff0c2"/></g>`}).join("");


;/* Six designs for people who perform. Each one has the playlist built in. */
const DISC=(c,im)=>`<div class="dk" aria-hidden="true"><i>${im||""}</i></div>`;


const FOOT=(x,y,r,i,l)=>`<g transform="translate(${x} ${y}) rotate(${r})"><g style="--i:${i}"><path d="M-9 14C-15-2-11-24 0-25C12-24 12-4 8 10C6 18-6 20-9 14M-7 30C-9 24 7 22 7 30C7 42-6 42-7 30"/><text y="-3" text-anchor="middle">${l}</text></g></g>`;




;/* Ten designs for shops, sitters, garages and other local services. */

const TOYS=[["#d63322","#fff"],["#ffc21a","#2b2350"],["#2a63d2","#fff"],["#178053","#fff"],["#ff8fb8","#2b2350"],["#8a45c9","#fff"]];

const PAW=`<path d="M0 3C8 3 12 11 10 16C7 21-7 21-10 16C-12 11-8 3 0 3M-13-1a4 6 0 1 0 .1 0M13-1a4 6 0 1 0 .1 0M-5-10a4 6 0 1 0 .1 0M5-10a4 6 0 1 0 .1 0"/>`;








;/* Visiting cards you can handle, and long pages that move as you read. Links first, no prices. */
const HI=(p,c="hi")=>`<h1 class="${c}" ${LW(p)}>${E(p.n)}</h1>`;
const RP=p=>`<p class="ro">${E(p.r)}<br>${E(p.p)}</p>`;

const CHIP=[["#f4efe4","#23302b"],["#c04a31","#ffffff"],["#f0b63c","#2a1f05"],["#1f6f63","#ffffff"],["#2b3f7e","#ffffff"],["#e9a9a0","#33120d"],["#7d2f4f","#ffffff"],["#b9cfa6","#17290f"],["#5b4a8a","#ffffff"],["#e27b2c","#2b1300"],["#8fc4d6","#0c2a35"]];





const HRS=["6:10 in the morning","9:00","Noon","3:30","6:45 in the evening","9:20 at night","Midnight","After midnight","Two in the morning","Before dawn"],DAYC=[["#f7c9a8","#3b1420"],["#cfe6ee","#12303f"],["#eef3e4","#1e3320"],["#f6dc9a","#3a2503"],["#e0703f","#1f0803"],["#2a2350","#ffffff"],["#10142e","#ffffff"],["#0b1026","#ffffff"],["#0b1026","#ffffff"],["#1a1c3d","#ffffff"]];





;/* Ten one-look profiles: a face, a name, one line and the links. Nothing for sale. */










;/* Trades, part one. Each worker has two designs built from the tools and materials of the job. Services are described, never priced. */
const PH=(p,c="")=>`<div class="ph ${c}">${F(p)}</div>`;
const HD=(p,c="")=>`<header class="hd ${c}">${HI(p)}<p class="ro">${E(p.r)}, ${E(p.p)}</p><p class="li">${E(p.l)}</p></header>`;
const LL=(p,c="")=>{const l=LK(p);return l.length?`<div class="ll ${c}">${l.map((o,i)=>LN(o,"","",V(i))).join("")}</div>`:""};
const KP=p=>`<div class="kp">${SV(p)}${SI(p)}</div>`;
/* one service as a button; pic puts its photo first */
const SB=(o,i,pic,c="")=>`<button class="s ${c}" ${V(i)} data-ask="${E(o.t)}">${pic?`<span class="im">${OI(o)}</span>`:""}<span class="tx"><b>${E(o.t)}</b><small>${E(o.d)}</small></span></button>`;
const SS=(p,pic,c="")=>`<div class="ss ${c}">${O(p,(o,i)=>SB(o,i,pic))}</div>`;






const DOV=(n,v)=>{const a=[v?"0 0":"0 0"],s=100/n;for(let i=0;i<n;i++){const q=[[i*s+s*.22,0],[i*s+s*.08,100],[i*s+s*.92,100],[i*s+s*.78,0]];q.forEach(([x,y])=>a.push(v?`${y}% ${x}%`:`${x}% ${y}%`))}a.push(v?"0 100%":"100% 0");return`clip-path:polygon(${a.join(",")})`};








n("Trades","tavish-arcwood","cut-steel","Cut Plate","A torch glow drifts behind letters cut clean through a steel plate",`
.x-cut-steel{background:#b9c0c4;color:#15191c;font-family:Oswald,sans-serif;padding:16px 12px 100px;
& .pt{position:relative;background:repeating-linear-gradient(92deg,#ffffff18 0 2px,transparent 2px 5px),linear-gradient(160deg,#d8dde0,#98a1a6);padding:38px 18px 26px;border-radius:5px;box-shadow:0 14px 24px #4e585e90,inset 0 0 0 2px #edf0f1;margin-bottom:16px}& .pt::before{content:"";position:absolute;inset:10px;background:radial-gradient(circle,#5a646a 0 5px,#e6eaec 5.5px 7px,transparent 7.5px) 0 0/16px 16px no-repeat,radial-gradient(circle,#5a646a 0 5px,#e6eaec 5.5px 7px,transparent 7.5px) 100% 0/16px 16px no-repeat,radial-gradient(circle,#5a646a 0 5px,#e6eaec 5.5px 7px,transparent 7.5px) 0 100%/16px 16px no-repeat,radial-gradient(circle,#5a646a 0 5px,#e6eaec 5.5px 7px,transparent 7.5px) 100% 100%/16px 16px no-repeat;pointer-events:none}
& h1{font:700 min(calc(146cqi/var(--w)),108px)/1 Oswald;text-transform:uppercase;letter-spacing:-.01em;color:#a32a06;background:radial-gradient(circle at 50%,#d1430c,#8e1d04 45%,#5a1004) 0 0/220% 220%;background-clip:text;-webkit-background-clip:text;-webkit-text-fill-color:transparent;animation:cs-glow 7s ease-in-out infinite alternate}& .ro{font-size:22px;margin-top:6px}& .li{font:600 19px/1.35 Archivo;margin-top:6px}
& .tr{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr);gap:12px}& .tr>.ph{height:260px;clip-path:polygon(12% 0,100% 0,100% 88%,88% 100%,0 100%,0 12%)}& .vb{display:grid;gap:12px}& .vb .im{clip-path:polygon(0 0,88% 0,100% 18%,100% 100%,12% 100%,0 82%)}
& .s{padding:14px 0 14px 54px;position:relative;border-top:2px solid #15191c}& .s::before{content:"";position:absolute;left:0;top:20px;width:38px;height:14px;border-radius:7px;background:#15191c;box-shadow:inset 0 3px 5px #000,0 1px 0 #fff}& .s:hover::before{background:#d1430c}& .s b{font-size:28px;font-weight:600;text-transform:uppercase}& .s small{font:500 17px/1.35 Archivo}
& .ll,& .kp{font-family:Archivo}& .lk{border-bottom:2px solid #15191c}& .kp{margin-top:16px}& .sv button{border-radius:0;clip-path:polygon(9px 0,100% 0,100% calc(100% - 9px),calc(100% - 9px) 100%,0 100%,0 9px);background:#15191c;color:#fff;box-shadow:none}
@W{padding:26px 26px 90px;display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:22px;align-content:center;& .pt{margin:0;padding:50px 46px}& .pt.nm{grid-column:1/-1}& h1{font-size:min(calc(160cqi/var(--w)),200px);line-height:.98}& .hd{display:grid;grid-template-columns:auto 1fr;gap:0 40px;align-items:baseline}& .hd h1{grid-column:1/-1}& .li{font-size:23px}& .tr{grid-row:3;align-self:stretch}& .tr>.ph{height:100%;min-height:340px}& .sv1{grid-row:2/4;grid-column:1}& .tr{grid-column:2;grid-row:2}& .ed{grid-column:2;grid-row:3}& .sv1 .ss{display:grid;height:100%;grid-auto-rows:1fr}& .s b{font-size:min(5.4cqi,68px)}& .s small{font-size:21px;margin-top:10px}& .s{padding-left:100px;display:grid;align-content:center}& .s::before{width:70px;height:24px;top:calc(50% - 12px)}}
}
@keyframes cs-glow{to{background-position:100% 100%}}
@media(prefers-reduced-motion:reduce){.x-cut-steel h1{animation:none!important}}`,p=>`<div class="pt nm">${HD(p)}</div><div class="tr" style="margin-bottom:16px">${PH(p)}<div class="vb"><span class="im">${G(p,0)}</span><span class="im">${G(p,2)}</span></div></div><div class="pt sv1">${SS(p)}</div><div class="pt ed">${LL(p)}${KP(p)}</div>`);







;/* Trades, part two. */










;/* Trades, part three. */










;/* Solo professionals, part one. */










;/* Solo professionals, part two. */










;/* Solo professionals, part three. */










;/* Solo professionals, part four. */










;/* Clubs: ten places, ten layouts. */










;/* Coffee shops: ten places, ten layouts. */










;/* Black and Pop: ten black pages, one bright colour each, with generated artwork (img/pop-*.webp) and a live particle layer drawn in run.js. */
const PZ=k=>`<div class="pz" aria-hidden="true"><canvas data-fx="${k}"></canvas></div>`;
const GX=k=>IM("pop-"+k,"","gx");










;/* Social links; the ones marked x stay hidden until someone adds them. Icon shapes: Simple Icons, CC0. */
const SOC=CanopyProfiles.SOC;
/* Contact and booking tools. Brand shapes: Simple Icons, CC0. The rest are drawn here. */
const TOOLS=[{"id":"cal","n":"Book online","h":"Your Canopy calendar name","s":"<rect x=\"3\" y=\"5\" width=\"18\" height=\"16\" rx=\"3\"/><path d=\"M3 10h18M8 2v5M16 2v5m-8 8.5 3 2.5 5-5\"/>","d":""},{"id":"rsvp","n":"RSVP","h":"Email address that gets the replies","s":"<path d=\"M3 9l9-6 9 6v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z\"/><path d=\"m3 10 9 6 9-6\"/>","d":""},{"id":"book","n":"Ask for a time","h":"Email address that gets the requests","s":"<rect x=\"3\" y=\"5\" width=\"18\" height=\"16\" rx=\"2\"/><path d=\"M3 10h18M8 2v5M16 2v5M8 14h2M14 14h2M8 17.5h2\"/>","d":""},{"id":"phone","n":"Call","h":"Phone number","s":"<path d=\"M5 3h4l2 5-2.6 1.8a13 13 0 0 0 5.8 5.8L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z\"/>","d":""},{"id":"sms","n":"Text","h":"Phone number","s":"<path d=\"M4 4h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H10l-5 4v-4H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM8 9h8M8 13h5\"/>","d":""},{"id":"email","n":"Email","h":"Email address","s":"<rect x=\"3\" y=\"5\" width=\"18\" height=\"14\" rx=\"2\"/><path d=\"m3.5 7 8.5 6 8.5-6\"/>","d":""},{"id":"gmail","n":"Gmail","h":"Email address","s":"","d":"M24 5.457v13.909c0 .904-.732 1.636-1.636 1.636h-3.819V11.73L12 16.64l-6.545-4.91v9.273H1.636A1.636 1.636 0 0 1 0 19.366V5.457c0-2.023 2.309-3.178 3.927-1.964L5.455 4.64 12 9.548l6.545-4.91 1.528-1.145C21.69 2.28 24 3.434 24 5.457z"},{"id":"zoom","n":"Zoom","h":"Meeting link or meeting number","s":"","d":"M5.033 14.649H.743a.74.74 0 0 1-.686-.458.74.74 0 0 1 .16-.808L3.19 10.41H1.06A1.06 1.06 0 0 1 0 9.35h3.957c.301 0 .57.18.686.458a.74.74 0 0 1-.161.808L1.51 13.59h2.464c.585 0 1.06.475 1.06 1.06zM24 11.338c0-1.14-.927-2.066-2.066-2.066-.61 0-1.158.265-1.537.686a2.061 2.061 0 0 0-1.536-.686c-1.14 0-2.066.926-2.066 2.066v3.311a1.06 1.06 0 0 0 1.06-1.06v-2.251a1.004 1.004 0 0 1 2.013 0v2.251c0 .586.474 1.06 1.06 1.06v-3.311a1.004 1.004 0 0 1 2.012 0v2.251c0 .586.475 1.06 1.06 1.06zM16.265 12a2.728 2.728 0 1 1-5.457 0 2.728 2.728 0 0 1 5.457 0zm-1.06 0a1.669 1.669 0 1 0-3.338 0 1.669 1.669 0 0 0 3.338 0zm-4.82 0a2.728 2.728 0 1 1-5.458 0 2.728 2.728 0 0 1 5.457 0zm-1.06 0a1.669 1.669 0 1 0-3.338 0 1.669 1.669 0 0 0 3.338 0z"},{"id":"teams","n":"Teams","h":"Teams meeting link","s":"<rect x=\"2.5\" y=\"6\" width=\"13\" height=\"12\" rx=\"2\"/><path d=\"m15.5 11 6-3.5v9l-6-3.5\"/>","d":""},{"id":"meet","n":"Google Meet","h":"Meet link or code","s":"","d":"M5.53 2.13 0 7.75h5.53zm.398 0v5.62h7.608v3.65l5.47-4.45c-.014-1.22.031-2.25-.025-3.46-.148-1.09-1.287-1.47-2.236-1.36zM23.1 4.32c-.802.295-1.358.995-2.047 1.49-2.506 2.05-4.982 4.12-7.468 6.19 3.025 2.59 6.04 5.18 9.065 7.76 1.218.671 1.428-.814 1.328-1.64v-13a.828.828 0 0 0-.877-.825zM.038 8.15v7.7h5.53v-7.7zm13.577 8.1H6.008v5.62c3.864-.006 7.737.011 11.58-.009 1.02-.07 1.618-1.12 1.468-2.07v-2.51l-5.47-4.68v3.65zm-13.577 0c.02 1.44-.041 2.88.033 4.31.162.948 1.158 1.43 2.047 1.31h3.464v-5.62z"},{"id":"calendly","n":"Calendly","h":"Username or link","s":"","d":"M19.655 14.262c.281 0 .557.023.828.064 0 .005-.005.01-.005.014-.105.267-.234.534-.381.786l-1.219 2.106c-1.112 1.936-3.177 3.127-5.411 3.127h-2.432c-2.23 0-4.294-1.191-5.412-3.127l-1.218-2.106a6.251 6.251 0 0 1 0-6.252l1.218-2.106C6.736 4.832 8.8 3.641 11.035 3.641h2.432c2.23 0 4.294 1.191 5.411 3.127l1.219 2.106c.147.252.271.519.381.786 0 .004.005.009.005.014-.267.041-.543.064-.828.064-1.816 0-2.501-.607-3.291-1.306-.764-.676-1.711-1.517-3.44-1.517h-1.029c-1.251 0-2.387.455-3.2 1.278-.796.805-1.233 1.904-1.233 3.099v1.411c0 1.196.437 2.295 1.233 3.099.813.823 1.949 1.278 3.2 1.278h1.034c1.729 0 2.676-.841 3.439-1.517.791-.703 1.471-1.306 3.287-1.301Zm.005-3.237c.399 0 .794-.036 1.179-.11-.002-.004-.002-.01-.002-.014-.073-.414-.193-.823-.349-1.218.731-.12 1.407-.396 1.986-.819 0-.004-.005-.013-.005-.018-.331-1.085-.832-2.101-1.489-3.03-.649-.915-1.435-1.719-2.331-2.395-1.867-1.398-4.088-2.138-6.428-2.138-1.448 0-2.855.28-4.175.841-1.273.543-2.423 1.315-3.407 2.299S2.878 6.552 2.341 7.83c-.557 1.324-.842 2.726-.842 4.175 0 1.448.281 2.855.842 4.174.542 1.274 1.314 2.423 2.298 3.407s2.129 1.761 3.407 2.299c1.324.556 2.727.841 4.175.841 2.34 0 4.561-.74 6.428-2.137a10.815 10.815 0 0 0 2.331-2.396c.652-.929 1.158-1.949 1.489-3.03 0-.004.005-.014.005-.018-.579-.423-1.255-.699-1.986-.819.161-.395.276-.804.349-1.218.005-.009.005-.014.005-.023.869.166 1.692.506 2.404 1.035.685.505.552 1.075.446 1.416C22.184 20.437 17.619 24 12.221 24c-6.625 0-12-5.375-12-12s5.37-12 12-12c5.398 0 9.963 3.563 11.471 8.464.106.341.239.915-.446 1.421-.717.529-1.535.873-2.404 1.034.128.716.128 1.45 0 2.166-.387-.074-.782-.11-1.182-.11-4.184 0-3.968 2.823-6.736 2.823h-1.029c-1.899 0-3.15-1.357-3.15-3.095v-1.411c0-1.738 1.251-3.094 3.15-3.094h1.034c2.768 0 2.552 2.823 6.731 2.827Z"},{"id":"gcal","n":"Google Calendar","h":"Appointment page link","s":"","d":"M18.316 5.684H24v12.632h-5.684V5.684zM5.684 24h12.632v-5.684H5.684V24zM18.316 5.684V0H1.895A1.894 1.894 0 0 0 0 1.895v16.421h5.684V5.684h12.632zm-7.207 6.25v-.065c.272-.144.5-.349.687-.617s.279-.595.279-.982c0-.379-.099-.72-.3-1.025a2.05 2.05 0 0 0-.832-.714 2.703 2.703 0 0 0-1.197-.257c-.6 0-1.094.156-1.481.467-.386.311-.65.671-.793 1.078l1.085.452c.086-.249.224-.461.413-.633.189-.172.445-.257.767-.257.33 0 .602.088.816.264a.86.86 0 0 1 .322.703c0 .33-.12.589-.36.778-.24.19-.535.284-.886.284h-.567v1.085h.633c.407 0 .748.109 1.02.327.272.218.407.499.407.843 0 .336-.129.614-.387.832s-.565.327-.924.327c-.351 0-.651-.103-.897-.311-.248-.208-.422-.502-.521-.881l-1.096.452c.178.616.505 1.082.977 1.401.472.319.984.478 1.538.477a2.84 2.84 0 0 0 1.293-.291c.382-.193.684-.458.902-.794.218-.336.327-.72.327-1.149 0-.429-.115-.797-.344-1.105a2.067 2.067 0 0 0-.881-.689zm2.093-1.931l.602.913L15 10.045v5.744h1.187V8.446h-.827l-2.158 1.557zM22.105 0h-3.289v5.184H24V1.895A1.894 1.894 0 0 0 22.105 0zm-3.289 23.5l4.684-4.684h-4.684V23.5zM0 22.105C0 23.152.848 24 1.895 24h3.289v-5.184H0v3.289z"},{"id":"maps","n":"Directions","h":"Address or place","s":"<path d=\"M12 21.5s7-6.6 7-12a7 7 0 0 0-14 0c0 5.400 7 12 7 12z\"/><circle cx=\"12\" cy=\"9.500\" r=\"2.500\"/>","d":""},{"id":"web","n":"Website","h":"Web address","s":"<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M3 12h18M12 3c5 5.500 5 12.500 0 18M12 3c-5 5.500-5 12.500 0 18\"/>","d":""},{"id":"pay","n":"Pay","h":"Payment page link","s":"<rect x=\"2.500\" y=\"5\" width=\"19\" height=\"14\" rx=\"2\"/><path d=\"M2.500 10h19M6 15h4\"/>","d":""},{"id":"own","n":"My link","h":"Any web address","s":"<path d=\"M10 14a4.500 4.500 0 0 0 6.500.300l3-3a4.500 4.500 0 0 0-6.400-6.400l-1.500 1.500M14 10a4.500 4.500 0 0 0-6.500-.300l-3 3a4.500 4.500 0 0 0 6.400 6.400l1.500-1.500\"/>","d":""}];

;/* Outside links, saved contacts, sharing and QR codes for the designs that are about finding someone, not buying. */
/* Sample links. The .example ending is reserved for samples, so none of these can be a real site. */
const OUT={
"hodan-farrowick":[["Can they raise my rent?","Guide"],["Lease dates worth knowing","Notes"],["Know your rights night","Event"],["Reading a lease, line by line","Video"]],
"teresa-monivane":[["A whole day in 60 photos","Pictures"],["How to plan the light","Guide"],["Dates still open","Calendar"],["Slow film, one wedding","Video"]],
"wei-zhanbrook":[["Homes I am showing","Pictures"],["Open house Sunday","Event"],["Street by street guide","Map"],["First home, explained","Video"]],
"rima-khourwell":[["What is baking this week","Report"],["Feed your starter","Guide"],["Cardamom bun recipe","Recipe"],["Folding dough","Video"]],
"marcus-dalequist":[["Five footwork drills","Video"],["Practice times","Calendar"],["Free court map","Map"],["Warm-up playlist","Playlist"]],
"paolo-reyvane":[["Faces this month","Pictures"],["Ten-minute evening look","Video"],["What is in my kit","List"],["Skin first, then colour","Guide"]],
"linh-tranvelle":[["What is in season","Report"],["Keep cut flowers alive","Guide"],["Tables I dressed","Pictures"],["Saturday market stall","Map"]],
"arash-tehralune":[["Play the Fogbound demo","Game"],["Lantern Isle trailer","Video"],["Design notebook","Journal"],["Players' group","Group"]],
"kenji-moritane":[["Next kiln opening","Event"],["Bowls from this firing","Pictures"],["Centring clay","Video"],["Glaze notes","Notes"]],
"hana-seovale":[["Healed work","Pictures"],["Aftercare, day by day","Guide"],["Flash sheet","List"],["Drawing a peony","Video"]],
"colin-hartmere":[["Ten-minute morning flow","Video"],["Class times","Calendar"],["Quiet room playlist","Playlist"],["Mats, compared","Guide"]],
"harjit-sandhollow":[["No heat? Check these three","Guide"],["Heat pump, one year on","Report"],["Changing a filter","Video"],["Rebates, explained","Article"]],
"pavlo-hrytsovale":[["Student recital","Event"],["Five-minute scales","Video"],["Pieces for beginners","Playlist"],["Practice sheet","Download"]],
"quorvane-type":[["Try our typefaces","Tool"],["Posters, 2026","Pictures"],["How a letter is drawn","Video"],["Studio notes","Journal"]],
"lina-haddamoor":[["Ten pots, ten lessons","Video"],["Shelf of finished work","Pictures"],["Clay for beginners","Guide"],["Studio letter","Letter"]],
"maison-ovrelle":[["Boxes we made","Pictures"],["Choosing a paper","Guide"],["On press, one morning","Video"],["Sample pack","Download"]],
"fogfallow-pictures":[["Buildings in fog","Pictures"],["Print room","Shop"],["One valley, four seasons","Video"],["Notes from the field","Journal"]],
"sora-lindquarry":[["Chair number nine","Pictures"],["In the workshop","Video"],["Current exhibition","Event"],["Care for oak","Guide"]],
"beamwickle-houses":[["Houses you can visit","Map"],["Raising a frame","Video"],["Built work","Pictures"],["Timber, explained","Article"]],
"maya-vancewell":[["New short film","Video"],["Before and after colour","Pictures"],["Grading notes","Guide"],["Reel","Video"]],
"brinetable-studio":[["This week's table","Pictures"],["Lighting one plate","Video"],["Props we lend","List"],["Studio diary","Journal"]],
"atelier-ocrelune":[["Rooms, finished","Pictures"],["Lime paint, explained","Guide"],["A house in Marseille","Video"],["Makers we love","List"]],
"naledi-dubemoor":[["Problem of the week","Puzzle"],["Fractions in five minutes","Video"],["Practice sheets","Download"],["Exam dates","Calendar"]],
"vikram-raovale":[["Which permit do I need?","Guide"],["Papers to gather","Download"],["Processing times","Report"],["Questions night","Event"]],
"maeve-gallowren":[["First steps, on one page","Guide"],["Talking to children","Article"],["Papers to bring","Download"],["How mediation works","Video"]],
"kofi-badumere":[["Twenty-minute workout","Video"],["Saturday park session","Event"],["Training playlist","Playlist"],["Weekly plan","Download"]],
"salma-idrisvale":[["Curls this week","Pictures"],["Wash day, step by step","Video"],["Products I use","List"],["Sleep without frizz","Guide"]],
"dre-campwillow":[["Braids, up close","Pictures"],["Before you come in","Guide"],["One head, six hours","Video"],["Colour diary","Journal"]],
"softquillow-weddings":[["One day, 40 photos","Pictures"],["Planning the light","Guide"],["Dates still open","Calendar"],["A wedding in three minutes","Video"]],
"joanne-pickarrow":[["Is my panel full?","Guide"],["Panels, before and after","Pictures"],["Resetting a breaker","Video"],["Streets I cover","Map"]],
"ilse-brandthollow":[["Books I translated","List"],["Words with no English","Journal"],["Reading, two languages","Audio"],["Certificates, explained","Guide"]],
"amara-theo":[["How to get there","Map"],["Where to stay","Guide"],["Song requests","Playlist"],["Our photos","Pictures"]],
"priya-julien":[["How to get there","Map"],["What to wear","Guide"],["Songs for the mehndi","Playlist"],["Our photos","Pictures"]],
"dj-ovelo":[["Latest mix","Audio"],["Where I play next","Calendar"],["Last Friday, filmed","Video"],["Request a song","Form"]],
"imani-vellacourt":[["New solo","Video"],["Class times","Calendar"],["On stage","Pictures"],["Rehearsal music","Playlist"]],
"the-tin-orchards":[["New song","Audio"],["Next shows","Calendar"],["Live in the orchard","Video"],["Words and chords","Download"]],
"osric-fenwillow":[["A story in ten minutes","Audio"],["Next fireside","Event"],["Tales by place","Map"],["Tell your own","Guide"]],
"blistered-moon":[["What is on tonight","List"],["Dough at home","Recipe"],["Inside the oven","Video"],["Find the shop","Map"]],
"tamsin-applegrove":[["Rainy day games","List"],["Evenings I have free","Calendar"],["Bedtime songs","Playlist"],["What to tell a sitter","Guide"]],
"beno-tanglewick":[["Today's pack","Pictures"],["Best off-leash parks","Map"],["Loose lead walking","Video"],["Before your trip","Guide"]],
"spindlewrench":[["What that noise means","Audio"],["Tire swap dates","Calendar"],["Check your oil","Video"],["Repair or replace?","Guide"]],
"idris-combewell":[["Cuts this week","Pictures"],["Fade, start to finish","Video"],["Look after a beard","Guide"],["Shop playlist","Playlist"]],
"lemon-latch":[["Stains, sorted","Guide"],["One kitchen, one hour","Video"],["What we use","List"],["Moving out check list","Download"]],
"mugwrennet":[["Today's bake","Report"],["Wall of cups","Pictures"],["Morning playlist","Playlist"],["Find the corner","Map"]],
"cinderwagon":[["Where we park today","Map"],["Salsa at home","Recipe"],["On the grill","Video"],["This week's stops","Calendar"]],
"boxwren":[["Packing a kitchen","Video"],["Two-week check list","Download"],["Boxes to give away","List"],["Parking permits","Guide"]],
"professor-wobblecombe":[["A trick to try","Video"],["Next show","Event"],["Faces in the crowd","Pictures"],["Card trick, explained","Guide"]],
"velvet-static":[["Last Saturday, recorded","Audio"],["Who is playing","Calendar"],["Room and lights","Pictures"],["House rules","Guide"]],
"blue-lantern-jazz":[["This month's players","Calendar"],["A night in the room","Video"],["Records we play","Playlist"],["Table map","Map"]],
"third-rail-comedy":[["Best heckle this month","Clip"],["Who is on","Calendar"],["How to try five minutes","Guide"],["Sit here, not there","Map"]],
"harbour-eight-rowing":[["Water today","Report"],["Boathouse camera","Video"],["Stroke, slowed down","Guide"],["Regatta days","Calendar"]],
"rook-and-kettle":[["Puzzle of the week","Puzzle"],["Games from last week","Notes"],["Openings for beginners","Guide"],["Club ladder","Table"]],
"dirt-spoke-cycling":[["Sunday's route","Map"],["Ride photos","Pictures"],["Fix a flat in four minutes","Video"],["Cake rota","Notes"]],
"midnight-milers":[["Tonight's loop","Map"],["Songs at our pace","Playlist"],["What to wear at night","Guide"],["Crew photos","Pictures"]],
"page-and-pour":[["What we are reading","List"],["Notes in the margins","Journal"],["Vote on the next one","Poll"],["Lending shelf","Map"]],
"clay-court-social":[["Courts free now","Report"],["Fix your toss","Video"],["Ladder this week","Table"],["Summer dinner","Event"]],
"second-saturday-supper":[["Last month's menu","Recipe"],["Table photos","Pictures"],["Next dates","Calendar"],["The bread recipe","Recipe"]],
"crooked-spoon-coffee":[["What is in the oven","Report"],["Wall of regulars","Pictures"],["Our bean list","Guide"],["How to find us","Map"]],
"slow-pour-lab":[["Brew timer","Tool"],["Water, explained","Article"],["Pour with us","Video"],["This week's farm","Notes"]],
"night-owl-espresso":[["Seats free now","Report"],["Work playlist","Playlist"],["Neon wall","Pictures"],["Who is up late","Journal"]],
"marigold-chai-house":[["Chai at home","Recipe"],["The long pour","Video"],["Spice wall","Pictures"],["Sunday songs","Playlist"]],
"tide-table-cafe":[["Tide times today","Report"],["Window camera","Video"],["Oat cake recipe","Recipe"],["Boats we know","Pictures"]],
"paper-crane-kissaten":[["Records this week","Playlist"],["Fold a crane","Guide"],["Cups and who made them","Pictures"],["Quiet hours","Calendar"]],
"green-tile-coffee":[["Tarts out of the oven","Report"],["Tile by tile","Pictures"],["Bar manners","Guide"],["Football on the radio","Audio"]],
"fern-and-filter":[["Plant clinic Saturday","Event"],["Keep a fern alive","Guide"],["Cuttings to swap","List"],["In the leaves","Pictures"]],
"rolling-bean-cart":[["Where we are now","Map"],["The cart, built","Video"],["Book us for a morning","Form"],["Our corners","Pictures"]],
"pixel-perk-arcade":[["High scores","Table"],["Cabinet of the month","Pictures"],["Beat level nine","Guide"],["Tournament night","Event"]],
"jorin-pellwater":[["Where is your shut-off valve?","Guide"],["Bathrooms I plumbed","Pictures"],["Frozen pipe, what to do","Video"],["Streets I cover","Map"]],
"sunniva-ridgeholt":[["Roof photos, before and after","Pictures"],["How old is my roof?","Guide"],["A day on the ridge","Video"],["Spring check list","Download"]],
"emeka-joistwell":[["Stairs, start to finish","Video"],["Wood I like","Guide"],["Finished work","Pictures"],["My Saturday workshop","Event"]],
"liora-brushfield":[["Colours of the month","Pictures"],["How to test a sample","Guide"],["Cutting in without tape","Video"],["Paint for small rooms","Article"]],
"bartek-mortarley":[["Reading old brick","Article"],["Walls I built","Pictures"],["Mixing lime mortar","Video"],["Brickyard I buy from","Friend"]],
"rosalva-tesserine":[["Pattern book","Pictures"],["Which grout colour?","Guide"],["Cutting a curve","Video"],["Tile fair in spring","Event"]],
"tavish-arcwood":[["Sparks, slowed down","Video"],["Gates I made","Pictures"],["Drawing sheet to fill in","Download"],["Open shop night","Event"]],
"maribel-fernhollow":[["Garden diary","Journal"],["Shade plants that work","Guide"],["Paths, step by step","Video"],["Plant swap Sunday","Event"]],
"dovid-latchmere":[["Which lock is on your door?","Guide"],["Old locks I love","Pictures"],["How a pin lock works","Video"],["Where I cover","Map"]],
"coraline-smoothwick":[["Ceiling roses","Pictures"],["Fix a hairline crack","Guide"],["One wall in one take","Video"],["Notes on lime","Article"]],
"anders-plankhurst":[["Oak, ash or maple?","Guide"],["Floors underfoot","Pictures"],["Sanding without swirls","Video"],["Care sheet","Download"]],
"yasmina-clearpane":[["Leaded glass, close up","Pictures"],["Is my seal gone?","Guide"],["Cutting glass","Video"],["Studio visits","Event"]],
"torben-highbough":[["Trees I look after","Pictures"],["Is my tree sick?","Guide"],["Up the big oak","Video"],["City tree rules","Article"]],
"perpetua-coilworth":[["What that noise means","Audio"],["Fix it or replace it?","Guide"],["Inside a washer","Video"],["Repair evening","Event"]],
"ivo-slabrook":[["Pour day","Video"],["Finishes, side by side","Pictures"],["Cracks, explained","Article"],["Sample blocks","Download"]],
"edwina-flueford":[["Inside a flue","Video"],["What to burn","Guide"],["Chimneys of Port Hope","Pictures"],["First fire check list","Download"]],
"matteo-squeegrove":[["One wipe, no streaks","Video"],["Views from work","Pictures"],["Mix your own cleaner","Guide"],["My round this week","Map"]],
"clementine-tuftwell":[["Chairs saved","Pictures"],["How much fabric?","Guide"],["Buttoning a back","Video"],["Remnant sale","Event"]],
"rajan-sunderleaf":[["Live output, my own roof","Report"],["Will my roof work?","Guide"],["Install in one day","Video"],["Rebates, explained","Article"]],
"philippa-letterby":[["Letters this month","Pictures"],["The stroke order of S","Video"],["Brush care","Guide"],["Lettering evening","Event"]],
"noor-kneadwell":[["Stretch for sore necks","Video"],["What to expect","Guide"],["Room sounds","Audio"],["Finding the door","Map"]],
"fabrizio-greenspoon":[["One pan, five dinners","Recipe"],["Label reading","Guide"],["Kitchen questions","Audio"],["Shopping list","Download"]],
"ottilie-calmbrook":[["What a first session is like","Article"],["Three-minute pause","Audio"],["Books I lend out","Notes"],["Getting here","Map"]],
"marisol-lullwren":[["Birth plan page","Download"],["What to pack","Guide"],["Slow breathing","Audio"],["Tea for new parents","Event"]],
"percival-sealworth":[["What to bring","Guide"],["Letter templates","Download"],["Stamps I collect","Pictures"],["Office map","Map"]],
"xiomara-tallyfen":[["Receipts, sorted","Video"],["Month-end list","Download"],["Spreadsheet I use","Guide"],["Questions people ask","Notes"]],
"graeme-hearthlow":[["Homes I like this week","Pictures"],["Streets, honestly rated","Map"],["Viewing check list","Download"],["Coffee and questions","Event"]],
"solveig-everstead":[["Plan on one page","Download"],["The boring portfolio","Article"],["Talk on early saving","Video"],["Reading for families","Notes"]],
"ikenna-vowelle":[["Warm up your voice","Audio"],["Helping a friend who stammers","Guide"],["Talk on slow speech","Video"],["Practice cards","Download"]],
"hyun-woo-flexmere":[["Five daily moves","Video"],["Sore back, first day","Guide"],["Saturday run group","Event"],["Progress sheet","Download"]],
"delphine-inkstead":[["Before and after","Pictures"],["Words to delete","Guide"],["Answering the gap question","Video"],["Blank template","Download"]],
"casimir-loopwright":[["Things I shipped","Pictures"],["Notes on small sites","Journal"],["Open code","Download"],["Office hours","Event"]],
"beatrix-quillmoor":[["Words I cut","Notes"],["Name that shop","Article"],["One page a week","Letter"],["Talk: say it plainly","Video"]],
"zuberi-gatherstone":[["Tables I set","Pictures"],["Guest list sheet","Download"],["The day, hour by hour","Guide"],["Venue walk","Event"]],
"anoushka-phrasewell":[["Phrase of the day","Audio"],["French in ten minutes","Video"],["Café list for practice","Map"],["Verb sheet","Download"]],
"kiri-lacquerfield":[["This week's nails","Pictures"],["Make it last","Guide"],["Painting a tiny peony","Video"],["Studio playlist","Audio"]],
"leopold-seamwright":[["On the cutting table","Pictures"],["How a jacket should fit","Guide"],["Setting a sleeve","Video"],["Cloth I love","Notes"]],
"wilhelmina-beamsworth":[["What a report looks like","Download"],["Ten things I find","Article"],["Crawl space tour","Video"],["Questions for viewings","Guide"]],
"teodoro-lanewise":[["Parallel parking, slowly","Video"],["Road signs quiz","Guide"],["Practice routes","Map"],["Test day check list","Download"]],
"seraphine-boothmere":[["Demo reel","Audio"],["Inside the booth","Video"],["Voices I do","Notes"],["Script to try","Download"]],
"odile-gagnemire":[["Rooms I have finished","Pictures"],["Colour diary","Journal"],["Radio talk on small flats","Audio"],["Paint maker I trust","Shop"],["Saturday studio visits","Event"]],
"tomas-ekholmire":[["Workshop pictures","Pictures"],["How to oil a table","Guide"],["Film: one chair, one day","Video"],["The sawmill I buy from","Friend"]],
"ngozi-ezewind":[["Sketchbook","Pictures"],["New picture book","Book"],["Drawing club","Group"],["Interview in a small magazine","Article"]],
"farida-rahmivelle":[["Built work","Pictures"],["Lecture on shade","Video"],["Laneway house drawings","Download"],["Open house weekend","Event"],["Essay: a window seat","Article"]],
"mei-ling-chovane":[["Tax dates in one page","Guide"],["Shoebox to spreadsheet","Video"],["Free clinic, Thursdays","Event"],["Office map","Map"]],
"dawn-kestrelbay":[["Sunrise from the dock","Pictures"],["Packing list","Guide"],["Lake conditions today","Report"],["Portage maps","Map"],["Campfire stories","Audio"]],
"camila-reyemar":[["Ten things I wear","Pictures"],["Mending guide","Guide"],["Closet talk","Audio"],["The clothing swap","Event"],["Monthly letter","Letter"]],
"adaeze-obiwren":[["Balcony this week","Pictures"],["What to plant now","Guide"],["Seed library","Group"],["Two-minute pruning","Video"],["Garden letter","Letter"],["Allotment map","Map"]],
"hana-satovelle":[["Latest contact sheet","Pictures"],["Short film: Hem","Video"],["Cameras I carry","Notes"],["Group show","Event"],["Printed book","Book"]],
"meera-nairwood":[["Talk: say less","Video"],["Slides and notes","Download"],["Podcast visit","Audio"],["Where I speak next","Event"],["Reading list","Notes"]],
"jalen-reedmarrow":[["New song","Audio"],["Live at the hall","Video"],["Next shows","Event"],["Lyrics","Notes"],["Band pictures","Pictures"]],
"mika-ohmeadow":[["Newest video","Video"],["Behind the cut","Journal"],["My camera bag","Notes"],["Editing club","Group"]],
"rafael-limbrook":[["Late mix","Audio"],["Records I made","Audio"],["Studio pictures","Pictures"],["Drum lesson","Video"],["Night radio","Event"]],
"ines-duartelle":[["Sunday stew","Recipe"],["Market list","Notes"],["Bread, step by step","Video"],["Long table dinner","Event"],["Letters from Lisbon","Letter"]],
"marit-quillhaven":[["The new novel","Book"],["First chapter","Download"],["Reading dates","Event"],["On writing slowly","Article"],["Book club notes","Notes"]],
"nadia-parkmere":[["Faces, 2026","Pictures"],["How a sitting works","Guide"],["Gallery show","Event"],["One light, one chair","Video"],["Studio map","Map"]],
"abena-oselmoor":[["Monday question","Letter"],["Talk on leaving well","Video"],["Walking group","Event"],["Worksheet","Download"]],
"kai-takamere":[["Kyoto in rain","Video"],["Night train north","Video"],["Travel journal","Journal"],["Maps I draw","Map"],["Sound library","Audio"],["Contact sheets","Pictures"]],
"zayvion-brookharrow":[["Build log","Journal"],["Sound test","Audio"],["Desk tour","Video"],["Parts guide","Guide"],["Layout files","Download"],["Meet-up","Event"]],
"rowan-pikemallow":[["Fix a flat","Video"],["Group ride Sunday","Event"],["Quiet routes","Map"],["Repair night","Event"],["Bikes I built","Pictures"]]};
const slug=s=>s.normalize("NFD").replace(/[^\w]+/g,"").toLowerCase().slice(0,18);
const outOf=(p,mine={})=>mine.out||(OUT[p.base||p.id]||[["My website","Website"],["Recent work","Pictures"],["Monthly letter","Letter"],["Places I like","Map"]]).map(([t,k])=>({t,k,u:""}));
/* every link a design may show: outside links first, then the social accounts */
const linksOf=(p,mine={})=>{const l=mine.links||{},on=SOC.filter(s=>!hid(s,l)).map(s=>({t:s.n,d:s,go:((l[s.id]||{}).v||"").trim()?"":HOME(s),u:address(s,l[s.id]&&l[s.id].v)})),set=on.filter(s=>s.u);
  return{links:outOf(p,mine).filter(o=>(o.t||"").trim()||(o.u||"").trim()).map(o=>{const u=reachBy("web",o.u);let h="";if(u)h=new URL(u).hostname.replace(/^www\./,"");return{t:(o.t||"").trim()||h||"My link",k:(o.k||"").trim(),u,go:mine.out?"":"https://example.com/",h:h||slug(p.n)+".example"}}),all:set.length?set:on,soc:set.length?set.slice(0,8):on.slice(0,5),reach:Object.fromEntries(["phone","email"].map(k=>[k,reachBy(k,((mine.tools||{})[k]||{}).on?mine.tools[k].v:"").replace(/^\w+:/,"")]))}};
const LK=p=>p.links||linksOf(p).links;
const AR='<svg class="ar" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8.5 7H17v8.5"/></svg>';
const HO=h=>E(h).replace(/\./g,"<wbr>.");
const LN=(l,c,inner,st="")=>{inner=inner||`<b>${E(l.t)}</b><small>${HO(l.h)}</small>${AR}`;return l.u||l.go?`<a class="lk ${c}" ${st} href="${E(l.u||l.go)}" target="_blank" rel="noopener noreferrer">${inner}</a>`:`<button class="lk ${c}" ${st} data-so="${E(l.t)}">${inner}</button>`};
const SI=(p,c="")=>{const s=p.soc||linksOf(p).soc;return s.length?`<div class="ic ${c}" role="group" aria-label="Social accounts">${s.map(l=>l.u||l.go?`<a href="${E(l.u||l.go)}" target="_blank" rel="noopener noreferrer" aria-label="${l.t}">${icon(l.d)}</a>`:`<button data-so="${l.t}" aria-label="${l.t}">${icon(l.d)}</button>`).join("")}</div>`:""};
/* a contact card any phone can save */
const vcard=(p,short)=>{const e=s=>String(s).replace(/([\\;,])/g,"\\$1").replace(/\n/g,"\\n"),w=p.n.trim().split(/\s+/),r=p.reach||{},z=w.length>1?w.pop():"";
  return["BEGIN:VCARD","VERSION:3.0",`N:${e(z)};${e(w.join(" "))};;;`,`FN:${e(p.n)}`,`TITLE:${e(p.r)}`,...(short?[]:[`ADR;TYPE=WORK:;;;${e(p.p)};;;`]),...(r.phone?[`TEL:${r.phone}`]:[]),...(r.email?[`EMAIL:${r.email}`]:[]),...LK(p).filter(l=>l.u&&(!short||l.u.length<90)).slice(0,short?1:10).map(l=>`URL:${l.u}`),"END:VCARD"].join("\r\n")};
/* QR code, byte mode, low error correction, sizes 1 to 20 */
const QR=(()=>{const EC=[7,10,15,20,26,18,20,24,30,18,20,24,26,30,22,24,28,30,28,28],BL=[1,1,1,1,1,2,2,2,2,4,4,4,4,4,6,6,6,6,7,8];
  const X=[],L=[];for(let i=0,x=1;i<255;i++){X[i]=x;L[x]=i;x<<=1;if(x&256)x^=285}const mul=(a,b)=>a&&b?X[(L[a]+L[b])%255]:0;
  const raw=v=>{let r=(16*v+128)*v+64;if(v>1){const a=Math.floor(v/7)+2;r-=(25*a-10)*a-55;if(v>6)r-=36}return r>>3};
  return t=>{const by=[...new TextEncoder().encode(t)];let v=1;for(;v<=20;v++){if(raw(v)-EC[v-1]*BL[v-1]>=by.length+(v<10?2:3))break}if(v>20)return null;
    const cap=raw(v)-EC[v-1]*BL[v-1],bits=[],put=(x,n)=>{for(let i=n-1;i>=0;i--)bits.push(x>>i&1)};put(4,4);put(by.length,v<10?8:16);by.forEach(b=>put(b,8));put(0,Math.min(4,cap*8-bits.length));while(bits.length%8)bits.push(0);
    const da=[];for(let i=0;i<bits.length;i+=8)da.push(parseInt(bits.slice(i,i+8).join(""),2));for(let k=236;da.length<cap;k^=253)da.push(k);
    const ec=EC[v-1],nb=BL[v-1],tot=raw(v),sh=nb-tot%nb,len=Math.floor(tot/nb),gen=(()=>{let g=[1];for(let i=0;i<ec;i++){const q=Array(g.length+1).fill(0);g.forEach((c,j)=>{q[j]^=c;q[j+1]^=mul(c,X[i])});g=q}return g.slice(1)})(),bk=[];
    for(let i=0,k=0;i<nb;i++){const n=len-ec+(i<sh?0:1),dt=da.slice(k,k+n);k+=n;const r=Array(ec).fill(0);dt.forEach(b=>{const f=b^r.shift();r.push(0);gen.forEach((c,j)=>r[j]^=mul(c,f))});bk.push([dt,r])}
    const out=[];for(let i=0;i<=len-ec;i++)bk.forEach(b=>i<b[0].length&&out.push(b[0][i]));for(let i=0;i<ec;i++)bk.forEach(b=>out.push(b[1][i]));
    const n=v*4+17,M=Array.from({length:n},()=>Array(n).fill(0)),R=Array.from({length:n},()=>Array(n).fill(false)),set=(x,y,d)=>{M[y][x]=d?1:0;R[y][x]=true};
    for(let i=0;i<n;i++){set(6,i,i%2===0);set(i,6,i%2===0)}
    for(const[cx,cy]of[[3,3],[n-4,3],[3,n-4]])for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const x=cx+dx,y=cy+dy,m=Math.max(Math.abs(dx),Math.abs(dy));if(x>=0&&y>=0&&x<n&&y<n)set(x,y,m!==2&&m!==4)}
    if(v>1){const na=Math.floor(v/7)+2,st=Math.ceil((v*4+4)/(na*2-2))*2,ps=[6];for(let q=n-7;ps.length<na;q-=st)ps.splice(1,0,q);ps.forEach((a,i)=>ps.forEach((b,j)=>{if(i===0&&j===0||i===0&&j===na-1||i===na-1&&j===0)return;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(a+dx,b+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1)}))}
    const fmt=m=>{const d=1<<3|m;let r=d;for(let i=0;i<10;i++)r=r<<1^(r>>9)*1335;const b=(d<<10|r)^21522,g=i=>b>>i&1;for(let i=0;i<=5;i++)set(8,i,g(i));set(8,7,g(6));set(8,8,g(7));set(7,8,g(8));for(let i=9;i<15;i++)set(14-i,8,g(i));for(let i=0;i<8;i++)set(n-1-i,8,g(i));for(let i=8;i<15;i++)set(8,n-15+i,g(i));set(8,n-8,1)};fmt(0);
    if(v>6){let r=v;for(let i=0;i<12;i++)r=r<<1^(r>>11)*7973;const b=v<<12|r;for(let i=0;i<18;i++){const a=n-11+i%3,c=Math.floor(i/3);set(a,c,b>>i&1);set(c,a,b>>i&1)}}
    let i=0;for(let r=n-1;r>0;r-=2){if(r===6)r=5;for(let q=0;q<n;q++)for(let j=0;j<2;j++){const x=r-j,y=(r+1&2)===0?n-1-q:q;if(!R[y][x]&&i<out.length*8){M[y][x]=out[i>>3]>>7-(i&7)&1;i++}}}
    const MK=[(x,y)=>(x+y)%2,(x,y)=>y%2,x=>x%3,(x,y)=>(x+y)%3,(x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2,(x,y)=>x*y%2+x*y%3,(x,y)=>(x*y%2+x*y%3)%2,(x,y)=>((x+y)%2+x*y%3)%2],flip=m=>{for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(!R[y][x]&&MK[m](x,y)===0)M[y][x]^=1};
    const cost=()=>{let s=0,dk=0;const run=l=>{let k=1;for(let i=1;i<=n;i++){if(i<n&&l[i]===l[i-1])k++;else{if(k>4)s+=k-2;k=1}}const q=l.join("");for(const z of["10111010000","00001011101"])for(let a=q.indexOf(z);a>=0;a=q.indexOf(z,a+1))s+=40};for(let y=0;y<n;y++){run(M[y]);run(M.map(r=>r[y]))}for(let y=0;y<n;y++)for(let x=0;x<n;x++){dk+=M[y][x];if(x&&y&&M[y][x]===M[y-1][x]&&M[y][x]===M[y][x-1]&&M[y][x]===M[y-1][x-1])s+=3}return s+Math.floor(Math.abs(dk*20-n*n*10)/(n*n))*10};
    let best=0,bs=1e9;for(let m=0;m<8;m++){flip(m);fmt(m);const s=cost();if(s<bs){bs=s;best=m}flip(m)}flip(best);fmt(best);return M}})();
const QS=(p,c="qr")=>{const M=QR(vcard(p,1));if(!M)return"";const n=M.length;let d="";M.forEach((r,y)=>r.forEach((q,x)=>{if(q)d+=`M${x+4} ${y+4}h1v1h-1z`}));return`<svg class="${c}" viewBox="0 0 ${n+8} ${n+8}" role="img" aria-label="QR code that saves ${E(p.n)} as a contact" shape-rendering="crispEdges"><path fill="white" d="M0 0h${n+8}v${n+8}H0z"/><path fill="black" d="${d}"/></svg>`};
/* Save contact, Share, QR code and a hello. No prices, no checkout. */
const SHR=p=>[`${p.n}, ${p.r}, ${p.p}`,...LK(p).filter(l=>l.u).map(l=>`${l.t}: ${l.u}`)].join("\n");
const SV=(p,c="")=>`<div class="sv ${c}" role="group" aria-label="Keep in touch"><button data-vcf="${E(vcard(p))}" data-fn="${E(slug(p.n)||"contact")}">Save contact</button><button data-share="${E(SHR(p))}" data-who="${E(p.n)}">Share</button><button data-qr="${E(p.n)}">QR code</button><template>${QS(p)}</template><button data-ask="Say hello">Say hello</button><span role="status"></span></div>`;

;/* The second level of the social links, and the at-a-glance overview. run.js opens and closes both. */
const HOME=s=>{try{return s.u?new URL(s.u.replace("{}","www")).origin+"/":""}catch{return""}};
/* six ways the three links can be laid out */
const TRIOS=[["petals","Petals"],["cards","Cards"],["list","List"],["snaps","Snaps"],["film","Film strip"],["lead","One big"]];
const trioOf=(m,x)=>m.trio||TRIOS[Math.floor(Math.max(0,D.findIndex(d=>d.id===String(x&&x.id).replace(/-mine$/,"")))/4)%6][0];
const NOPOST=/^(Chat|Support)$/,canPost=s=>!NOPOST.test(s.g);
/* a YouTube address already names its own picture */
const tube=u=>{const m=/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([\w-]{11})/.exec(u||"");return m?`https://i.ytimg.com/vi/${m[1]}/mqdefault.jpg`:""};
/* up to three links for one platform: the person's own, or samples until they add an address */
const postsOf=(s,p,mine={})=>{
  if(!canPost(s))return[];const l=(mine.links||{})[s.id]||{},pics=[...new Set([...p.g.map(g=>g[0]),p.face])],n=SOC.indexOf(s);
  const own=(l.posts||[]).map((q,i)=>({t:(q.t||"").trim(),u:reachBy("web",q.u),i:q.i||pics[(n+i)%pics.length],y:q.i?"":tube(q.u)})).filter(q=>q.u).map(q=>({...q,t:q.t||new URL(q.u).hostname.replace(/^www\./,"")}));
  if(own.length)return own.slice(0,3);if((l.v||"").trim())return[];
  const like={Video:/Video|Clip/,Music:/Audio|Playlist/,Pictures:/Pictures/,Writing:/Article|Journal|Letter|Notes/,Work:/Guide|Download|Notes|Report/}[s.id==="tiktok"?"Video":s.id==="instagram"?"Pictures":s.g]||/Event|Calendar|Group|Guide/;
  const said=outOf(p,mine).filter(o=>o.t&&like.test(o.k||"")).map(o=>o.t),out=[],g=p.g.map((q,i,a)=>a[(i+n)%a.length]);
  for(const t of said.slice(0,1))out.push({t,i:p.face});
  for(const[i,t]of g)if(out.length<3&&!out.some(q=>q.t===t))out.push({t,i});
  return out.map(q=>({...q,u:HOME(s)}))};
const BACK='<svg class="ln" viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 5-7 7 7 7"/></svg>';
const trio=(s,p,mine,style)=>{const q=postsOf(s,p,mine);if(!q.length)return"";
  const v=((mine.links||{})[s.id]||{}).v,all=address(s,v)||(!(v||"").trim()?HOME(s):""),play=s.g==="Video"||s.id==="tiktok";
  return`<section class="l2" data-l2="${s.id}" role="group" aria-label="${s.n}" hidden><header><button data-bk2 aria-label="Back to all links">${BACK}</button><b>${icon(s)}${s.n}</b>${all?`<a href="${E(all)}" target="_blank" rel="noopener noreferrer">See all${AR}</a>`:"<i></i>"}</header><div class="l2s n${q.length}">${q.map((o,i)=>`<${o.u?`a href="${E(o.u)}" target="_blank" rel="noopener noreferrer"`:`button data-so="${E(o.t)}"`} style="--i:${i}"><i class="th${play?" pl":""}" data-src="${E(o.i)}"${o.y?` data-yt="${E(o.y)}"`:""}></i><span>${E(o.t)}</span></${o.u?"a":"button"}>`).join("")}</div></section>`};
/* The overview: who, where, what, a few links and accounts, all on one screen. Every link opens a new tab. */
const VIEWS=[["card","Card"],["half","Half photo"],["rows","Rows"],["tiles","Tiles"]];
const viewOf=(m,x)=>m.view||VIEWS[Math.max(0,D.findIndex(d=>d.id===String(x&&x.id).replace(/-mine$/,"")))%4][0];
const CARD='<svg class="ln" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="9" cy="10.4" r="2"/><path d="M6 16c.6-2 5.4-2 6 0M15 9.5h2.6M15 13h2.6"/></svg>';
const overview=(p,mine,x)=>{const l=p.links||linksOf(p,mine).links,facts=p.f.filter(f=>f[1]&&f[1].length<34&&f[1]!==p.p).slice(0,2),li=l.slice(0,4);
  return`<div class="ovw"${mine.first?" data-first":""}><button class="ovb" data-ov aria-label="At a glance" title="At a glance">${CARD}</button><button class="ovs" data-share="${E(SHR(p))}" data-who="${E(p.n)}" aria-label="Share this profile"><svg class="ln" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M7.8 8 12 3.8 16.2 8M6 11.5H5v8.5h14v-8.5h-1"/></svg><b>Share</b></button><span class="ovt" role="status"></span><section class="ovp o-${viewOf(mine,x)}" role="dialog" aria-label="${E(p.n)} at a glance" hidden><div class="ovc"><button class="ovx" data-ovx aria-label="Close the overview">${CROSS}</button><i class="o-ph" data-src="${E(p.face)}"></i><div class="o-id"><h2>${E(p.n)}</h2><p>${E(p.r)}, ${E(p.p)}</p><p class="o-li">${E(p.l)}</p></div>${SI(p)}${li.length?`<div class="o-lk">${li.map(o=>LN(o,"",`<b>${E(o.t)}</b>${AR}`)).join("")}</div>`:""}${facts.length?`<dl>${facts.map(f=>`<div><dt>${E(f[0])}</dt><dd>${E(f[1])}</dd></div>`).join("")}</dl>`:""}<div class="o-ac"><button data-vcf="${E(vcard(p))}" data-fn="${E(slug(p.n)||"contact")}">Save contact</button><button class="o-sh" data-share="${E(SHR(p))}" data-who="${E(p.n)}" aria-label="Share this profile">${SHI}</button><button data-ovx>Full profile</button><span role="status"></span></div></div></section></div>`};
/* The footer: icons with names. Each one filters the profile down to one kind of link; nothing here is a post. */
const FI={home:'<path d="M4 11.2 12 4.5l8 6.7M6 9.8V19.5h4.4v-5.2h3.2v5.2H18V9.8"/>',social:'<circle cx="6.4" cy="12" r="2.6"/><circle cx="17" cy="6.2" r="2.6"/><circle cx="17" cy="17.8" r="2.6"/><path d="m8.7 10.8 6-3.3M8.7 13.2l6 3.3"/>',services:'<rect x="3.8" y="8" width="16.4" height="11.2" rx="2.2"/><path d="M8.8 8V6.4c0-1 .7-1.7 1.7-1.7h3c1 0 1.7.7 1.7 1.7V8M3.8 12.6h16.4M12 11.4v2.6"/>',links:'<path d="M10 14.2a4 4 0 0 0 5.7 0l3.1-3.1a4 4 0 0 0-5.7-5.7l-1.2 1.2M14 9.8a4 4 0 0 0-5.7 0l-3.1 3.1a4 4 0 0 0 5.7 5.7l1.2-1.2"/>'};
const FS=k=>`<svg class="ln" viewBox="0 0 24 24" aria-hidden="true">${FI[k]}</svg>`;
const SHI='<svg class="ln" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M7.8 8 12 3.8 16.2 8M6 11.5H5v8.5h14v-8.5h-1"/></svg>';
const footer=(mine,p,on)=>{const l=mine.links||{},out=(u,c,t)=>`<a class="${c}" href="${E(u)}" target="_blank" rel="noopener noreferrer">${t}</a>`;
  const soc=on.map(s=>{const v=((l[s.id]||{}).v||"").trim(),u=address(s,v)||(v?"":HOME(s)),t=`${icon(s)}<b>${s.n}</b>`;return u?out(u,"f-so",t+AR):`<button class="f-so" data-so="${E(s.n)}">${t}</button>`});
  const srv=(p.off||[]).map(o=>{const u=reachBy("web",o.u),t=`<b>${E(o.t)}</b><i>${E(o.p||"")}</i>`;return u?out(u,"f-ro",t+AR):`<button class="f-ro" data-ask="${E(o.t)}">${t}${AR}</button>`});
  const extra=on.flatMap(s=>((l[s.id]||{}).posts||[]).map(q=>({t:(q.t||"").trim(),u:reachBy("web",q.u),s:s.n})).filter(q=>q.u)).map(q=>out(q.u,"f-ro",`<b>${E(q.t||q.s)}</b><i>${E(q.s)}</i>${AR}`));
  const lk=LK(p).map(o=>LN(o,"f-ro",`<b>${E(o.t)}</b><i>${E(o.k&&o.k!==o.t?o.k:"")}</i>${AR}`)).concat(extra);
  const T=[["social","Social",soc],["services",p.rsvp?"Details":"Services",srv],["links","Links",lk]].filter(t=>t[2].length),tab=([k,n])=>`<button class="f-tb" data-ft="${k}" aria-expanded="false">${FS(k)}<span>${n}</span></button>`;
  const glance=`<button class="f-tb f-mk" data-ft="all" aria-haspopup="dialog"><i>${NODES}</i><span>Overview</span></button>`,items=[`<button class="f-tb" data-ft="home" aria-current="true">${FS("home")}<span>Home</span></button>`,...T.map(tab)];items.splice(Math.ceil(items.length/2),0,glance);
  return`<div class="sofl fl-bb">${T.map(([k,n,h])=>`<section class="f-sh f-${k}" data-fs="${k}" role="group" aria-label="${n}" hidden><header><h2 tabindex="-1">${n}</h2><button data-share="${E(SHR(p))}" data-who="${E(p.n)}">${SHI}Share</button><button data-fz aria-label="Close">${CROSS}</button></header><div>${h.join("")}</div><span role="status"></span></section>`).join("")}<nav class="f-br" aria-label="Profile">${items.join("")}</nav></div>`};

;
;/* What sits at the main button, and which picture of the work leads. Samples only.
   NP: the service whose price is shown. NT: a next free day or opening line where no prices are listed. */
const NP={"ines-duartelle":2,"camila-reyemar":2,"kai-takamere":2,"adaeze-obiwren":2,"zayvion-brookharrow":2,"lina-haddamoor":2,"tomas-ekholmire":2,"mika-ohmeadow":2,"maya-vancewell":2,"rowan-pikemallow":2,"hodan-farrowick":0,"abena-oselmoor":0,"teresa-monivane":1,"jalen-reedmarrow":0,"wei-zhanbrook":1,"rima-khourwell":0,"marcus-dalequist":0,"odile-gagnemire":2,"paolo-reyvane":0,"dawn-kestrelbay":2,"linh-tranvelle":2,"arash-tehralune":1,"ngozi-ezewind":0,"kenji-moritane":2,"rafael-limbrook":1,"meera-nairwood":2,"hana-seovale":1,"colin-hartmere":0,"harjit-sandhollow":1,"pavlo-hrytsovale":0,"ilse-brandthollow":1,"cinderwagon":2,"blistered-moon":2,"mugwrennet":2,"boxwren":0,"imani-vellacourt":0,"the-tin-orchards":1,"osric-fenwillow":2,"marit-quillhaven":0,"idris-combewell":1,"spindlewrench":2,"lemon-latch":0,"beno-tanglewick":0,"tamsin-applegrove":1,"dj-ovelo":2,"professor-wobblecombe":0,"mei-ling-chovane":2,"naledi-dubemoor":2,"salma-idrisvale":2,"dre-campwillow":2,"kofi-badumere":0,"joanne-pickarrow":2,"nadia-parkmere":2,"fogfallow-pictures":1,"atelier-ocrelune":0,"beamwickle-houses":0};
const NT={"jorin-pellwater":"Next free: Thursday","sunniva-ridgeholt":"Next roof check: Friday","emeka-joistwell":"Next free: Tuesday","liora-brushfield":"Next free: Monday","bartek-mortarley":"Next free: Wednesday","rosalva-tesserine":"Next free: Friday","tavish-arcwood":"Next truck day: Tuesday","maribel-fernhollow":"Next free: Saturday","dovid-latchmere":"Open until midnight","coraline-smoothwick":"Next free: Monday","anders-plankhurst":"Measuring: Thursday","yasmina-clearpane":"Measuring: Tuesday","torben-highbough":"Next free: Wednesday","perpetua-coilworth":"Next free: Tomorrow","ivo-slabrook":"Next site visit: Friday","edwina-flueford":"Next free: Monday","matteo-squeegrove":"Next free: Wednesday","clementine-tuftwell":"Next pick-up: Thursday","rajan-sunderleaf":"Next roof check: Tuesday","philippa-letterby":"Next free: Monday","noor-kneadwell":"Next free: Thursday","fabrizio-greenspoon":"First visit: Tuesday","ottilie-calmbrook":"First session: Monday","marisol-lullwren":"Next free: Wednesday","percival-sealworth":"Walk-ins before eleven","xiomara-tallyfen":"Next free: Tuesday","graeme-hearthlow":"Next viewings: Saturday","solveig-everstead":"Next free: Thursday","ikenna-vowelle":"First visit: Friday","hyun-woo-flexmere":"First visit: Wednesday","delphine-inkstead":"Ready in four days","casimir-loopwright":"Next free: Monday","beatrix-quillmoor":"Next free: Tuesday","zuberi-gatherstone":"Next free: Thursday","anoushka-phrasewell":"First lesson: Monday","kiri-lacquerfield":"Next free: Friday","leopold-seamwright":"Next fitting: Wednesday","wilhelmina-beamsworth":"Next free: Thursday","teodoro-lanewise":"First drive: Saturday","seraphine-boothmere":"Ready the next day","velvet-static":"Next night: Friday","blue-lantern-jazz":"Next show: Monday jam","third-rail-comedy":"Next show: Tuesday","harbour-eight-rowing":"Next open row: Sunday","rook-and-kettle":"Next night: Thursday","dirt-spoke-cycling":"Next ride: Sunday","midnight-milers":"Free, tonight at 9","page-and-pour":"Next meeting: Thursday","clay-court-social":"Doubles: Saturday","second-saturday-supper":"Next: second Saturday","crooked-spoon-coffee":"Open daily, seven to four","slow-pour-lab":"Next tasting: Saturday","night-owl-espresso":"Open tonight until two","marigold-chai-house":"Chai is on now","tide-table-cafe":"Chowder at noon today","paper-crane-kissaten":"Next free: Thursday","green-tile-coffee":"Tarts from seven","fern-and-filter":"Next plant hour: Sunday","rolling-bean-cart":"Trinity Bellwoods today","pixel-perk-arcade":"Next contest: Friday","vikram-raovale":"Next free: 8 January","maeve-gallowren":"Next free: 13 January","farida-rahmivelle":"Next free: 20 January","quorvane-type":"Next start: 8 February","maison-ovrelle":"Next start: 12 April","sora-lindquarry":"Next start: 22 January","amara-theo":"Reply by May 1","priya-julien":"Reply by June 30"};
const NW={"hodan-farrowick":1,"jalen-reedmarrow":2,"teresa-monivane":2,"meera-nairwood":1,"colin-hartmere":1,"kenji-moritane":1,"pavlo-hrytsovale":2,"ngozi-ezewind":1,"quorvane-type":1,"camila-reyemar":3,"nadia-parkmere":2,"hana-satovelle":1,"sora-lindquarry":3,"brinetable-studio":1,"mei-ling-chovane":2,"vikram-raovale":2,"kofi-badumere":2,"salma-idrisvale":1,"softquillow-weddings":2,"joanne-pickarrow":1,"amara-theo":1,"dj-ovelo":1,"osric-fenwillow":2,"marit-quillhaven":1,"tamsin-applegrove":2,"idris-combewell":2,"mugwrennet":1,"cinderwagon":2,"boxwren":1,"professor-wobblecombe":2,"jorin-pellwater":1,"sunniva-ridgeholt":1,"emeka-joistwell":1,"liora-brushfield":1,"bartek-mortarley":1,"rosalva-tesserine":1,"maribel-fernhollow":1,"dovid-latchmere":1,"anders-plankhurst":1,"torben-highbough":2,"perpetua-coilworth":1,"edwina-flueford":2,"matteo-squeegrove":1,"rajan-sunderleaf":2,"noor-kneadwell":2,"ottilie-calmbrook":2,"percival-sealworth":1,"xiomara-tallyfen":1,"graeme-hearthlow":1,"solveig-everstead":1,"ikenna-vowelle":1,"anoushka-phrasewell":2,"leopold-seamwright":1,"wilhelmina-beamsworth":2,"third-rail-comedy":1,"harbour-eight-rowing":1,"midnight-milers":2,"page-and-pour":1,"crooked-spoon-coffee":2,"slow-pour-lab":1,"green-tile-coffee":2};
const NBASE=p=>String(p.base||p.id).replace(/^(my|at)-.*$/,"");
const priceOf=v=>{const m=String(v||"").match(/\$\s?([\d,]+(?:\.\d+)?)/);return m?+m[1].replace(/,/g,""):/\bfree\b/i.test(v)?0:null};
const priceSay=o=>{const v=String(o.p).trim();return/^\$/.test(v)?"From "+v:/^free$/i.test(v)&&o.t?o.t+": free":v};
/* The line at the button. The owner's own words win, then the prices they typed. An invented price or day never shows on a profile someone has made theirs. */
const nearOf=(p,m={},sample)=>{const f=m.front||{},me=m.me||{};if((f.hide||{}).near)return"";if((f.near||"").trim())return f.near.trim();
  const low=()=>{const l=p.off.map(o=>[priceOf(o.p),o]).filter(q=>q[0]!==null).sort((a,b)=>a[0]-b[0]);const paid=l.filter(q=>q[0]>0);const q=paid[0]||l[0];return q?priceSay(q[1]):""};
  if(me.off)return low();if(!sample&&(p.base||(me.n||"").trim()))return"";const id=NBASE(p),o=p.off[NP[id]];if(NP[id]!==undefined)return o&&o.p?priceSay(o):low();
  return NT[id]||low()};
/* Designs with a tall opening: 1 trims the picture, 2 sets it beside the links or in the header, 3 does both. */
const NL={"till-receipt":1,"split-court":2,"garden-arch":1,"two-tiers":1,"photo-grid":2,"open-envelope":1,"terminal":1,"quiet-room":1,"pop-up-book":1,"grey-desktop":1,"field-recorder":1,"one-spotlight":1,"resolution-list":1,"open-manuscript":2,"garage-bay":2,"one-day":2,"tin-lids":1,"room-sample":1,"soot-brush":1,"tower-floors":2,"swatch-book":1,"slow-wave":1,"abacus":2,"street-of-doors":2,"run-sheet":2,"house-section":2,"script-cue":1,"long-table":2,"acid-splash":2,"market-stall":3,"bento":1,"tear-tickets":1,"the-letter":1,"case-folders":1,"trading-card":1,"home-screen":2,"bookshelf":2,"lunch-box":2,"block-bento":2,"hanging-mobile":2,"foil-hardback":2,"hard-slant":1,"film-strip":2,"breakfast-tray":2,"wax-seal":1,"one-thread":2,"key-pad":1,"brick-wall":2,"tile-flip":1,"washing-drum":2,"painted-sign":1,"dinner-plate":1,"ledger-lines":1,"moving-spine":1,"typewriter":1,"seating-chart":2,"road-ahead":2,"coffee-trike":2,"mint-drift":1};

;/* The first screen: who it is, social icons, then Links, Services and About on tabs. The design itself follows.
   Owners can rearrange or switch it off. FV holds each design's own colours and type (built by the test script). */
const FV=window.FV||{};
/* designs whose own opening is short enough to keep above the icons */
const FIN=new Map(Object.entries(window.FIN||{}));
const FHEAD=[["side","Side photo"],["band","Wide photo"],["mid","Centred"],["split","Half photo"],["block","Colour block"]],FLINK=[["fill","Filled"],["rule","Lines"],["tile","Tiles"],["thumb","Pictures"]];
const FTAB=[["links","Links"],["services","Services"],["about","About"]];
const frontIx=x=>Math.max(0,D.findIndex(d=>d.id===String(x&&x.id).replace(/-mine$/,"")));
const frontOf=(m,x)=>{const i=frontIx(x),f=(m&&m.front)||{},nl=NL[D[i].id]||0,isOwn=FIN.has(D[i].id),ord=(f.order||[]).filter(k=>FTAB.some(t=>t[0]===k));
  return{at:f.at||"",nl,head:f.head||(isOwn?"own":nl>1?"split":FHEAD[(i*2+Math.floor(i/5))%5][0]),link:f.link||(isOwn&&nl>1?"fill":"")||FLINK[(i+Math.floor(i/4))%4][0],tab:["line","pill","seg"][(i+Math.floor(i/3))%3],ico:["ring","solid","soft"][(i*2+Math.floor(i/9))%3],near:["in","row"][(i+Math.floor(i/6))%2],pic:Number.isInteger(f.pic)?f.pic:null,cut:["round","arch","soft","leaf","tilt"][(i*3+Math.floor(i/7))%5],
    order:[...ord,...FTAB.map(t=>t[0]).filter(k=>!ord.includes(k))],hide:f.hide||{}}};
const MOREI='<svg class="ln" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',SAVEI='<svg class="ln" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="8.5" r="3.6"/><path d="M3.6 19.5c.6-3.600 3-5.400 6.400-5.400 1.700 0 3.100.4 4.200 1.200M18.500 14v7M15 17.500h7"/></svg>';
/* said: text the design already shows above, so nothing is repeated */
const front=(p,mine,x,said=null,smp=0)=>{const o=frontOf(mine,x);if(o.at==="off")return"";
  const own=said!==null,show=k=>!o.hide[k],soc=show("icons")?linksOf(p,mine).all:[],six=soc.length>7?6:7,ev=!!p.rsvp;
  const all=p.g.filter(g=>g[0]),w0=o.pic!==null&&all[o.pic]?o.pic:(NW[NBASE(p)]||0)%(all.length||1),work=show("pic")&&all.length&&!(own&&said.includes("\u0001"))?all.map((_,i)=>all[(w0+i)%all.length]):[],cap=work.length&&o.link!=="tile"?3:4;
  const pics=p.g.map(g=>g[0]),links=LK(p),ln=(l,i)=>LN(l,"fn-a",`${o.link==="thumb"&&pics.length?`<img src="${SRC(pics[i%pics.length])}" alt="">`:""}<b>${E(l.t)}</b>${l.k&&l.k!==l.t?`<i>${E(l.k)}</i>`:""}${AR}`);
  const srv=q=>{const u=reachBy("web",q.u),t=`<b>${E(q.t)}</b><i>${E(q.p||"")}</i>`;return u?`<a class="fn-a" href="${E(u)}" target="_blank" rel="noopener noreferrer">${t}${AR}</a>`:`<button class="fn-a" data-ask="${E(q.t)}">${t}${AR}</button>`};
  const fold=(l,f)=>{const n=l.length===cap+1&&(cap<4||o.link!=="tile")?l.length:cap;return l.slice(0,n).map(f).join("")+(l.length>n?`<div class="fn-x" hidden>${l.slice(n).map((q,i)=>f(q,i+n)).join("")}</div><button class="fn-m" data-fnm aria-expanded="false">${l.length-n} more</button>`:"")};
  const kind=(mine.front||{}).kind||{},facts=p.f.filter(f=>f[1]);
  const body={links:links.length?(own&&o.nl>1&&o.link!=="tile"&&links.length>2&&work.length?`<img class="fn-bs" style="grid-row:span ${links.length>4?3:links.length}" src="${SRC(work[0][0])}" alt="${E(work[0][1]||"")}">`:"")+fold(links,ln):"",services:p.off.length?fold(p.off,srv):"",about:(own?`<p>${E(p.l)}</p>`:"")+(kind.q?`<blockquote><p>${E(kind.q)}</p>${kind.by?`<footer>${E(kind.by)}</footer>`:""}</blockquote>`:"")+`<dl>${facts.map(f=>`<div><dt>${E(f[0])}</dt><dd>${E(f[1])}</dd></div>`).join("")}</dl>`};
  const tabs=o.order.filter(k=>show(k)&&body[k]),nm=k=>k==="services"&&ev?"Details":FTAB.find(t=>t[0]===k)[1];
  const icons=soc.map((l,i)=>`<${l.u||l.go?`a href="${E(l.u||l.go)}" target="_blank" rel="noopener noreferrer"`:`button data-so="${E(l.t)}"`} class="fn-i" aria-label="${E(l.t)}"${i>=six?" hidden":""}>${icon(l.d)}</${l.u||l.go?"a":"button"}>`).join("");
  const hd=own?"own":p.face?o.head==="own"?"side":o.head:"type",wim=(g,c="")=>`<img src="${SRC(g[0])}" alt="${E(g[1]||"")}"${c}>`,trio=hd==="side"||hd==="own",beside=own&&o.nl>1&&o.link!=="tile"&&links.length>2&&show("links"),wk=beside?"":work.length?`<div class="fn-wk${trio&&work.length>2?" fn-w3":""}">${(trio?work.slice(0,3):work.slice(0,1)).map(g=>wim(g)).join("")}</div>`:"",near=show("near")?nearOf(p,mine,smp):"";
  const id=own?(said.includes(p.r)?"":`<p class="fn-r">${E(p.r)}, ${E(p.p)}</p>`)+wk:`<header class="fn-id">${p.face?`<i class="fn-ph"><img src="${SRC(p.face)}" alt=""></i>`:""}<div><h2 class="fn-n">${E(p.n)}</h2><p class="fn-r">${E(p.r)}, ${E(p.p)}</p></div><p class="fn-l">${E(p.l)}</p>${trio?"":wk}</header>`+(trio?wk:"");
  return`<section class="fnt h-${hd}${o.nl&&o.nl!==2?" is-snug":""}${work.length?" has-wk":""} n-${o.near} k-${o.link} t-${o.tab} i-${o.ico} c-${o.cut}"${own&&FIN.get(D[frontIx(x)].id)?` style="--xp:${FIN.get(D[frontIx(x)].id)}px"`:""} aria-label="${E(p.n)}, start here"><div class="fn-w">${id}${icons?`<div class="fn-s" role="group" aria-label="Social accounts">${icons}${soc.length>six?`<button class="fn-i fn-p" data-fni aria-expanded="false" aria-label="Show ${soc.length-six} more accounts">+${soc.length-six}</button>`:""}</div>`:""}${tabs.length?`<div class="fn-b">${tabs.length>1?`<div class="fn-t" role="tablist" aria-label="What to see">${tabs.map((k,i)=>`<button role="tab" data-fn="${k}" aria-selected="${!i}" tabindex="${i?-1:0}">${nm(k)}</button>`).join("")}</div>`:""}${tabs.map((k,i)=>`<div class="fn-c fn-${k}" role="tabpanel" aria-label="${nm(k)}" data-fc="${k}"${i?" hidden":""}>${body[k]}</div>`).join("")}</div>`:""}${show("button")||show("save")?`<div class="fn-go">${show("button")?A(p.c,`<b>${E(p.c)}</b><i class="fn-nr"${near?"":" hidden"}>${E(near)}</i>`,"fn-cta"):""}${show("save")?`<button data-vcf="${E(vcard(p))}" data-fn="${E(slug(p.n)||"contact")}" class="fn-q" aria-label="Save contact" title="Save contact">${SAVEI}</button><button class="fn-q" data-share="${E(SHR(p))}" data-who="${E(p.n)}" aria-label="Share this profile" title="Share">${SHI}</button>`:""}<span role="status"></span></div>`:""}</div></section>`};
/* puts the first screen with a design: inside it after a short opening, otherwise ahead of it */
const frontIn=(html,p,mine,x,smp=0)=>{const o=frontOf(mine,x);if(o.at||o.head!=="own")return null;const t=document.createElement("template");t.innerHTML=html;const h=t.content.querySelector("h1");if(!h)return null;let e=h;while(e.parentNode!==t.content)e=e.parentNode;
  let said="";for(let q=e;q;q=q.previousElementSibling)said=q.textContent+" "+said+([...q.querySelectorAll("img")].some(m=>p.g.some(g=>g[0]&&g[0]!==p.face&&m.getAttribute("src")===SRC(g[0])))?"\u0001":"");
  /* one main button per screen: the design's own copy of it steps aside for the one with the price or day */
  if(p.c)for(let q=e;q;q=q.previousElementSibling)q.querySelectorAll("a,button").forEach(b=>{if(b.textContent.trim()===String(p.c).trim())b.remove()});
  const f=document.createElement("template");f.innerHTML=front(p,mine,x,said,smp);e.after(f.content);return t.innerHTML};
const frontVars=x=>{const v=FV[D[frontIx(x)].id];return v?["bg0","ln","pn","ac","at","rd","fb","fh","fw","fs","ft"].map((k,i)=>`--${k}:${v[i]}`).join(";").replace(/"/g,"'"):""};

;/* Customising layer shared by every design.
   kit()   colour maths, also copied into downloaded profiles
   skin()  returns a restyled copy of a design (theme, background, fonts, photos)
   shell() wraps a design with its social links
   dress() runs on the page: buttons, glass, and keeps text readable. Also copied into downloads. */
function kit(){
  const cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),lin=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4},gam=v=>255*(v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055);
  const rgb=h=>{h=h.slice(1);if(h.length<5)h=[...h].map(c=>c+c).join("");return[0,2,4].map(i=>parseInt(h.substr(i,2),16))};
  const hex=c=>"#"+c.map(v=>Math.round(cl(v,0,255)).toString(16).padStart(2,"0")).join("");
  const lum=c=>.2126*lin(c[0])+.7152*lin(c[1])+.0722*lin(c[2]);
  const con=(a,b)=>{a=lum(a);b=lum(b);return(Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const lch=c=>{const[r,g,b]=c.map(lin),l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b),A=1.9779984951*l-2.428592205*m+.4505937099*s,B=.0259040371*l+.7827717662*m-.808675766*s;return[.2104542553*l+.793617785*m-.0040720468*s,Math.hypot(A,B),(Math.atan2(B,A)*180/Math.PI+360)%360]};
  const raw=(L,C,H)=>{const a=C*Math.cos(H*Math.PI/180),b=C*Math.sin(H*Math.PI/180),l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.291485548*b)**3;return[4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s]};
  const out=(L,C,H)=>{let k=raw(L,C,H);for(let i=0;i<14&&k.some(v=>v<-.0005||v>1.0005);i++){C*=.86;k=raw(L,i>12?0:C,H)}return k.map(v=>gam(cl(v)))};
  /* same measured brightness, new hue: contrast ratios survive a theme change */
  const at=(Y,C,H)=>{let a=0,b=1,c;for(let i=0;i<17;i++){const m=(a+b)/2;c=out(m,C,H);lum(c)<Y?a=m:b=m}return c};
  /* nudge a colour until it reads on every background given */
  const read=(c,bgs,need)=>{const low=k=>Math.min(...bgs.map(b=>con(k,b)));if(low(c)>=need)return c;const w=[255,255,255],k=[12,12,12],t=low(w)>low(k)?w:k;for(let i=1;i<=10;i++){const m=mix(c,t,i/10);if(low(m)>=need)return m}return t};
  return{cl,rgb,hex,lum,con,mix,lch,at,read}
}
const K=kit();
const THEMES=[["Original"],["Forest",[150,90,45],1],["Ocean",[238,190,75],1],["Berry",[2,330,60],1.05],["Sunset",[42,18,85],1.15],["Citrus",[112,65,150],1.15],["Clay",[48,85,155],.7],["Lilac",[308,350,95],.9],["Mint",[172,215,60],.95],["Ink",[250,250,250],0]];
const SOLIDS=["#ffffff","#f6efdf","#f7d9d3","#cfe6d8","#cfe2f3","#ffd84d","#ff7a59","#1f4d3d","#16305c","#4a1838","#111111"];
const GRADS=[["Dawn","#ffe3cf","#f7b7b2"],["Lake","#d8f0f2","#9ccbe0"],["Moss","#e6efc9","#a9cc9b"],["Sand","#fbf1dc","#e8c999"],["Blossom","#fde6ef","#e9b8d6"],["Ember","#7a1f12","#2a0a12"],["Harbour","#123a5a","#061522"],["Pine","#1c4a38","#07170f"]];
const PATS=["Dots","Grid","Stripes","Checks","Waves","Speckle"];
/* heading and text faces, with average letter widths so a swap keeps each layout's fit */
const WID={Gelasio:53,Inter:48,Bricolage:46,Instrument:36,Archivo:48,JetBrains:59,Anton:42,Bangers:39,Caveat:36,"Cormorant Garamond":42,Nunito:49,Oswald:43,"Pixelify Sans":52,"Playfair Display":48,"Space Grotesk":50,Unbounded:66,"Sedgwick Ave Display":43,"Rubik Wet Paint":55,"Permanent Marker":53,"IM Fell English":44,"Abril Fatface":49,VT323:39,"Press Start 2P":98};
const HEADS=["Playfair Display","Cormorant Garamond","Abril Fatface","Archivo","Bricolage","Space Grotesk","Unbounded","Anton","Oswald","Nunito","Caveat","Permanent Marker","Pixelify Sans"],TEXTS=["Inter","Archivo","Bricolage","Nunito","Space Grotesk","Gelasio","JetBrains"];
const SHOW=new Set(["Anton","Bangers","Unbounded","Abril Fatface","Sedgwick Ave Display","Rubik Wet Paint","Permanent Marker","Press Start 2P","Pixelify Sans","Playfair Display"]);
const rootBg=x=>(x.css.match(/background(?:-color)?:(#[0-9a-f]{3,8})/i)||[,"#ffffff"])[1];
const baseHue=x=>{if(x._h!=null)return x._h;const n=new Array(24).fill(0);for(const m of x.css.match(/#[0-9a-f]{3,6}\b/gi)||[]){const[,C,H]=K.lch(K.rgb(m));if(C>.035)n[Math.floor(H/15)]+=C}const r=K.lch(K.rgb(rootBg(x)));return x._h=r[1]>.035?r[2]:n.indexOf(Math.max(...n))*15+7};
const recolour=(x,o)=>{
  const t=o.own?(()=>{const[,C,H]=K.lch(K.rgb(o.own));return["",[H,(H+45)%360,(H+180)%360],K.cl(C/.13,0,1.4)]})():THEMES[o.theme||0],memo={},h0=baseHue(x);
  if(!t[1]&&!o.flip)return h=>h;
  return h=>memo[h]||(memo[h]=(()=>{const c=K.rgb(h),al=h.length===9?h.slice(7):h.length===5?h[4]+h[4]:"";let[,C,H]=K.lch(c),Y=K.lum(c);if(o.flip)Y=K.cl(.0525/(Y+.05)-.05);
    if(t[1]){if(C<.035){if(t[2])Y=K.cl(Y,.009,.93);C=t[2]?(Y<.05?.045:.035)*Math.min(1.1,t[2]):0;H=t[1][0]}else{let d=(H-h0+540)%360-180;H=t[1][Math.abs(d)<48?0:d>0?1:2]+K.cl(d%48,-14,14)*(t[2]?1:0);C=t[2]?Math.max(.05,C*t[2]):0}}
    return K.hex(K.at(Y,C,H))+al})())};
const PATTERN=(i,c)=>{const l=K.lum(K.rgb(c))>.3,m=K.hex(K.mix(K.rgb(c),l?[0,0,0]:[255,255,255],.11)),u=s=>`url("data:image/svg+xml,${encodeURIComponent(s)}")`;
  return[`radial-gradient(${m} 3px,transparent 3.6px) 0 0/22px 22px,${c}`,`linear-gradient(${m} 1.5px,transparent 1.5px) 0 0/32px 32px,linear-gradient(90deg,${m} 1.5px,transparent 1.5px) 0 0/32px 32px,${c}`,`repeating-linear-gradient(120deg,${m} 0 14px,transparent 14px 40px),${c}`,`conic-gradient(${m} 25%,transparent 0 50%,${m} 0 75%,transparent 0) 0 0/64px 64px,${c}`,`${u(`<svg xmlns='http://www.w3.org/2000/svg' width='80' height='32'><path d='M0 16q20-18 40 0t40 0' fill='none' stroke='${m}' stroke-width='5'/></svg>`)} 0 0/80px 32px,${c}`,`${u(`<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120'><g fill='${m}'>${Array.from({length:26},(_,k)=>`<circle cx='${k*47%120}' cy='${k*k*13%120}' r='${1.4+k%3}'/>`).join("")}</g></svg>`)} 0 0/120px 120px,${c}`][i]};
/* what sits behind the design: css, one stand-in colour, and every colour text must read on */
const backdrop=(x,o,col)=>{
  const b=o.bg,c0=col(rootBg(x).slice(0,7));
  if(!b){if(!o.glass)return null;const l=K.lum(K.rgb(c0))>.3,[L,C,H]=K.lch(K.rgb(c0)),Y=K.lum(K.rgb(c0)),a=K.hex(K.at(l?Y*.62:Y+.05,Math.max(C,.09),H+38)),z=K.hex(K.at(l?Y*.72:Y+.03,Math.max(C,.09),H-46));return{css:`radial-gradient(60% 46% at 12% 14%,${a},transparent) fixed,radial-gradient(70% 60% at 92% 78%,${z},transparent) fixed,${c0}`,c:c0,on:[c0,a,z]}}
  if(b.k==="solid")return{css:b.v,c:b.v,on:[b.v]};
  if(b.k==="grad"){const[,p,q]=GRADS[b.v];return{css:`linear-gradient(165deg,${p},${q}) fixed,${q}`,c:K.hex(K.mix(K.rgb(p),K.rgb(q),.5)),on:[p,q]}}
  if(b.k==="pat"){const l=K.lum(K.rgb(c0))>.3;return{css:PATTERN(b.v,c0),c:c0,on:[c0,K.hex(K.mix(K.rgb(c0),l?[0,0,0]:[255,255,255],.11))]}}
  const v=[1,.74,.5][b.see||0]*.86,k=K.rgb(c0),h2=Math.round(v*255).toString(16).padStart(2,"0");
  return{css:`linear-gradient(${c0+h2},${c0+h2}) fixed,url("${SRC(b.v)}") center/cover fixed,${c0}`,c:c0,on:[K.hex(K.mix([255,255,255],k,v)),K.hex(K.mix([0,0,0],k,v))]}};
const lift={"split-court":"& .hf b,& .hf small{color:#fff}"}; /* words that sit straight on a photo keep a light colour when light and dark swap */
const reach={"quiet-room":"& .br{opacity:.28;animation:none}","split-court":"& header{background:none!important}","white-room":"& .sl{background:none!important}","block-bento":"& .im,& .sh{background:none!important}","glass-desktop":"& .wp{display:none}","paper-cuts":"& .a,& .ft{background:none!important}","big-screen":"& .pane>img{display:none}& .pane::before{background:none!important}"}; /* per design: parts that must clear so a new background can be seen. Filled in below. */
/* designs drawn for a set number of services; any further ones go in a plain list under the design */
const CAP={"stretch-row":6,"case-folders":3,"pin-board":3,"once-upon":3,"painted-train":3,"the-letter":3,"paperback-row":3,"pop-up-book":3,"paste-up":3,"bookshelf":4,"bedtime-quilt":3,"block-bento":3,"spray-wall":3,"split-court":3,"two-tiers":3,"grey-desktop":3,"paper-cuts":3,"hanging-mobile":3,"bento":3,"clock-dial":3,"one-bit-desk":6,"flash-cards":8};
/* a person's own words, services, prices and photos in place of the sample ones */
const own=(p,mine={})=>{const m=mine.me;if(!m)return p;const t=(v,d)=>(v||"").trim()||d,q={...p,...Object.fromEntries(["n","r","p","l","c"].map(k=>[k,t(m[k],p[k])]))};
  q.f=p.f.map(([k,v],i)=>[k,t((m.f||{})[i],k==="Based in"?q.p:v)]);
  if(m.audio)q.audio=m.audio.map(a=>({...a,t:t(a.t,"Untitled")}));
  if(m.off){q.off=m.off.map(o=>({...o,t:t(o.t,"New service"),p:t(o.p,p.kind?"":"Ask"),d:t(o.d,"Ask me about this one."),i:o.i||p.off[0].i}));q.g=q.off.map(o=>[o.i,o.t]);while(q.g.length<3)q.g.push(p.g[q.g.length%p.g.length])}
  return q};
function skin(p,x,o,mine={}){
  p=own(p,mine);
  const ph=mine.ph||{};
  if(Object.keys(ph).length)p=JSON.parse(JSON.stringify(p).replace(/"([\w-]+)"/g,(m,n)=>ph[n]?`"${ph[n]}"`:m));
  o=o||{};const col=recolour(x,o),bd=backdrop(x,o,col),b0=rootBg(x).toLowerCase(),id=x.id+"-mine";
  const some=o.theme||o.own||o.flip||bd||o.head||o.text;
  p={...p,...linksOf(p,mine)};
  if(!some)return{p,x,o,bd:null};
  const paint=(s,css)=>s.replace(css?/#[0-9a-f]{3,8}\b/gi:/(style|fill|stroke|data-ink|stop-color)="[^"]*"/gi,(m,...r)=>{
    if(!css)return m.replace(/#[0-9a-f]{3,8}\b/gi,h=>col(h));
    const i=r[0],a=Math.max(s.lastIndexOf(";",i),s.lastIndexOf("{",i),s.lastIndexOf("}",i))+1,dec=s.slice(a,i);
    if(o.flip&&/^\s*(box-shadow|filter)/.test(dec))return m;
    if(bd&&(K.lum(K.rgb(bd.c))>.25)===(K.lum(K.rgb(col(b0.slice(0,7))))>.25)&&dec.includes("gradient(")&&m.slice(0,b0.length).toLowerCase()===b0&&m.length>=b0.length)return bd.c+m.slice(b0.length);
    return col(m)});
  let css=paint(x.css,1),faces="";
  if(o.head||o.text){
    const fams=Object.keys(WID).filter(n=>new RegExp(`font[^;}]*\\b${n}\\b`).test(css)),fam=d=>fams.find(n=>d&&d.includes(n)),root=fam((css.match(/font(?:-family)?:[^;}]*/)||[])[0])||"Inter",h1=fam((css.match(/\bh1[^{}]*\{[^}]*?(font(?:-family)?:[^;}]*)/)||[])[1])||root;
    const all=(window.BASE_CSS||"").match(/@font-face\{[^}]+\}/g)||[],mk=(to,from,head)=>{const n=`${head?"H":"T"} ${to} ${from}`.replace(/ /g,"-");if(!faces.includes(`"${n}"`)){const r=K.cl(WID[from]/WID[to],head?.62:.97,head?1.3:1.1);faces+=all.filter(f=>f.match(/font-family:"?([^;"]+)/)[1]===to).map(f=>f.replace(/font-family:"?[^;"]+"?/,`font-family:"${n}"`).replace(/\}$/,`;size-adjust:${Math.round(r*100)}%}`)).join("")}return`"${n}"`};
    for(const n of fams){const hd=(n===h1&&h1!==root)||(n!==root&&SHOW.has(n)),to=hd?o.head:o.text;if(!to)continue;const q=mk(to,n,hd);css=css.replace(/font(?:-family)?:[^;}]*/g,d=>d.replace(new RegExp(`"${n}"|\\b${n}\\b(?!-)`),q))}
    if(o.head&&h1===root)css+=`\n.x-${x.id}{& :is(h1,h2,h3){font-family:${mk(o.head,root,1)}}}`}
  if(o.flip&&lift[x.id])css+=`\n.x-${x.id}{${lift[x.id]}}`;
  css=css.split(`.x-${x.id}{`).join(`.x-${id}{`);
  if(bd)css+=`\n.pf .x-${id}{background:none!important;${o.bg&&reach[x.id]||""}}`;
  return{p,x:{...x,id,css,faces,html:q=>paint(x.html(q))},o,bd}}
const icon=s=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${s.d}"/></svg>`;
const address=(s,v)=>{v=(v||"").trim();if(!v)return"";if(s.id==="mastodon"&&/^@?[\w.]+@[\w-]+(\.[\w-]+)+$/.test(v)){const[u,h]=v.replace(/^@/,"").split("@");return`https://${h}/@${u}`}if(/^https?:\/\//i.test(v)){try{return new URL(v).href}catch{return""}}if(/^[\w-]+(\.[\w-]+)+\//.test(v))return"https://"+v;if(s.id==="whatsapp"){v=v.replace(/\D/g,"");return v?s.u+v:""}v=v.replace(/^[@$]/,"");if(!s.u||!/^[\w.\-]+$/.test(v))return"";return s.u.includes("{}")?/^[a-z0-9-]+$/i.test(v)?s.u.replace("{}",v.toLowerCase()):"":s.u+v};
const hid=(s,l={})=>(l[s.id]||{}).off??!!s.x,placeOf=(m={})=>m.place||(m.top?"top":"bb");
/* the Canopy tree rings open the social links */
const NODES='<svg class="ln mk" viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="11.5" stroke-width="2"/><circle cx="12" cy="13.5" r="7" stroke-width="1.6"/><circle cx="11.5" cy="14" r="2.6" stroke-width="1.6"/></svg>',CROSS='<svg class="ln no" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';
/* Four ways the links open from the logo. Each design has its own until someone picks another.
   Every link gets an angle and distance (flower) or an x and y offset from the logo (the rest). */
const BLOOMS=[["flower","Flower"],["dome","Canopy"],["branch","Branches"],["tray","Tray"]];
const bloomOf=(m,x)=>m.bloom||BLOOMS[Math.max(0,D.findIndex(d=>d.id===String(x&&x.id).replace(/-mine$/,"")))%4][0];
const petals=(b,kind,dir)=>{const n=b.length,tag=(h,s)=>h.replace(' class="so-i"',` class="so-i" style="${s}"`);
  if(kind==="flower"){const two=n>10,r1=two?80:Math.max(68,Math.ceil(27/Math.sin(Math.PI/Math.max(n,3)))),R=two?Math.max(140,Math.ceil(27/Math.sin(Math.PI/Math.max(n-8,3)))):r1;return{R,html:b.map((h,i)=>{const out=two&&i>7,c=two?(out?n-8:8):n,k=out?i-8:i,a=(k+(out?.5:0))*360/c;return tag(h,`--a:${a.toFixed(1)}deg;--r:${out?R:r1}px;--i:${k*18+(out?70:0)}ms`)}).join("")}}
  const at=[];let H=0,W=0;
  if(kind==="dome"){let r=86,i=0;while(i<n){const lim=Math.min(Math.PI/2,Math.asin(Math.min(1,160/r))),fit=Math.floor(2*lim*r/57)+1,c=Math.min(fit,n-i),t=c===1?0:Math.min(2*lim,(c-1)*Math.max(58/r,2*lim/(fit-1)));for(let k=0;k<c;k++){const a=c===1?0:-t/2+t*k/(c-1);at.push([r*Math.sin(a),r*Math.cos(a)])}i+=c;r+=60}}
  else if(kind==="branch"){const four=n>12,c=four?4:2;for(let i=0;i<n;i++){const row=Math.floor(i/c),k=i%c,s=k%2?1:-1,far=k>1;at.push([s*(far?96:37),72+row*56+(far?20:s>0?12:0)])}H=at.reduce((m,q)=>Math.max(m,q[1]),0)}
  else{const c=n>15?6:Math.min(5,n);for(let i=0;i<n;i++){const row=Math.floor(i/c),m=Math.min(c,n-row*c);at.push([(i%c-(m-1)/2)*57,82+row*58])}H=Math.ceil(n/c)*58+14;W=c*57+16}
  return{R:-4,H,W,html:b.map((h,i)=>tag(h,`--x:${at[i][0].toFixed(1)}px;--y:${(at[i][1]*dir).toFixed(1)}px;--i:${i*16}ms`)).join("")}};
const social=(mine={},x,p)=>{const l=mine.links||{},at=placeOf(mine),on=SOC.filter(s=>!hid(s,l));if(at==="bb"&&p)return footer(mine,p,on);if(!on.length)return"";
  const list=on.map(s=>{const u=address(s,l[s.id]&&l[s.id].v),t=icon(s)+`<span>${s.n}</span>`,n=p?postsOf(s,p,mine).length:0;if(n)return`<button class="so-i" data-pf="${s.id}" aria-expanded="false" aria-label="${s.n}, ${n} link${n>1?"s":""}">${t}</button>`;const go=u||((l[s.id]||{}).v||"").trim()?"":HOME(s);return u||go?`<a class="so-i" href="${E(u||go)}" target="_blank" rel="noopener noreferrer" aria-label="${s.n}">${t}</a>`:`<button class="so-i" data-so="${s.n}" aria-label="${s.n}">${t}</button>`});
  const kd=trioOf(mine,x),two=p?on.map(s=>trio(s,p,mine,kd)).join(""):"";
  if(at==="left"||at==="right")return`<div class="sofl fl-${at} tr-${kd}"><button class="flhd" data-fl aria-expanded="false" aria-label="Social links"><i>${NODES}${CROSS}</i></button><nav class="flpn${mine.names?" nm":""}" aria-label="Social links">${list.join("")}</nav>${two}</div>`;
  if(at==="bt"||at==="bb"){const kind=bloomOf(mine,x),f=petals(list,kind,at==="bb"?-1:1);return`<div class="sofl fl-${at} bl-${kind} tr-${kd}" style="--c1:${x?tones(x)[1]:"#7ee8ff"};--R:${f.R}px;--H:${f.H||0}px;--W:${f.W||0}px"><nav class="flbl" aria-label="Social links"><button class="flhb" data-fl aria-expanded="false" aria-label="Social links"><i class="orb"></i>${NODES}${CROSS}<i class="rip"></i><i class="rip"></i></button>${f.html}</nav>${two}</div>`}
  return`<nav class="si${mine.names?" nm":""}" aria-label="Social links">${list.join("")}</nav>`+(two?`\u0001<div class="sofl fl-row tr-${kd}">${two}</div>`:"")};
/* turns what was typed for a tool into a working address, or "" when it does not fit */
const MAIL=/^[^\s@<>"?&]+@[^\s@<>"?&]+\.[^\s@<>"?&]+$/;
const reachBy=(id,v)=>{v=(v||"").trim();if(!v)return"";
  const web=hosts=>{try{const u=new URL(/^https?:\/\//i.test(v)?v:"https://"+v);return/^https?:$/.test(u.protocol)&&/\.\w/.test(u.hostname)&&(!hosts||hosts.some(h=>u.hostname===h||u.hostname.endsWith("."+h)))?u.href:""}catch{return""}},num=v.replace(/[^\d+]/g,"");
  switch(id){
    case"phone":case"sms":return/^[\d\s()+.\-]+$/.test(v)&&/^\+?\d{7,15}$/.test(num)?(id==="phone"?"tel:":"sms:")+num:"";
    case"email":return MAIL.test(v)?"mailto:"+v:"";
    case"cal":return/^[a-z0-9][a-z0-9-]{2,39}$/i.test(v)&&window.CLOUD_ON?"#/book/"+v.toLowerCase():"";
    case"book":case"rsvp":return MAIL.test(v)?v:"";
    case"gmail":return MAIL.test(v)?"https://mail.google.com/mail/?view=cm&fs=1&to="+encodeURIComponent(v):"";
    case"zoom":return/^[\d\s-]+$/.test(v)?(/^\d{9,11}$/.test(num)?"https://zoom.us/j/"+num:""):web(["zoom.us","zoom.com"]);
    case"teams":return web(["teams.microsoft.com","teams.live.com","teams.cloud.microsoft"]);
    case"meet":return/^[a-z]{3}-[a-z]{4}-[a-z]{3}$/i.test(v)?"https://meet.google.com/"+v.toLowerCase():web(["meet.google.com"]);
    case"calendly":return/^[\w-]+$/.test(v)?"https://calendly.com/"+v:web(["calendly.com"]);
    case"gcal":return web(["calendar.google.com","calendar.app.google"]);
    case"maps":return/^https?:/i.test(v)?web():"https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(v);
    default:return web()}};
const HOURS={days:[1,2,3,4,5],from:9,to:17,len:30};
const toolIcon=t=>t.d?icon(t):`<svg class="ln" viewBox="0 0 24 24" aria-hidden="true">${t.s}</svg>`;
const toolsOn=(mine={})=>TOOLS.filter(t=>mine.tools&&mine.tools[t.id]&&mine.tools[t.id].on);
const tools=(mine={},p,rv)=>{const on=toolsOn(mine).filter(t=>t.id!=="rsvp"||!p.rsvp);if(!on.length)return"";
  return`<div class="tbar" role="group" aria-label="Get in touch">${on.map(t=>{const q=mine.tools[t.id],n=E((q.n||"").trim()||t.n),u=reachBy(t.id,q.v),b=toolIcon(t)+`<span>${n}</span>`;
    if(t.id==="rsvp")return`<button class="tl-i" data-rsvp="${rv}">${b}</button>`;
    if(t.id==="book")return`<button class="tl-i" data-book="${E(JSON.stringify({...HOURS,...q.h,to_:u,who:p.n}))}">${b}</button>`;
    return u?`<a class="tl-i" href="${E(u)}"${/^http/.test(u)?' target="_blank" rel="noopener noreferrer"':""}>${b}</a>`:`<button class="tl-i" data-so="${n}">${b}</button>`}).join("")}</div>`};
/* fog takes its colour from the page: pale mist on dark pages, a cooler shade on light ones */
const fogOf=(o,c)=>{if(!o.fog)return null;const[,C,H]=K.lch(K.rgb(c)),Y=K.lum(K.rgb(c)),l=Y>.3,a=o.fog>1?.8:.5,f=o.fogc?K.rgb(o.fogc):K.at(l?Y*.5:Math.min(.42,Y+.26),Math.max(C*.7,.025),C<.02?235:H);return{f,a,css:K.hex(f)+Math.round(a*255).toString(16).padStart(2,"0")}};
/* playlist: one player, any number of tracks. run.js plays them. */
const playlist=p=>p.audio&&p.audio.length?`<section class="cp" data-pl aria-label="Playlist"><div class="cp-h"><button class="cp-b" data-pb aria-label="Play"></button><div class="cp-n"><b data-pn aria-live="polite">${E(p.audio[0].t)}</b><span><input type="range" min="0" max="1000" value="0" data-ps aria-label="Position in the track"><time data-pt>0:00</time></span></div><button class="cp-b cp-x" data-px aria-label="Next track"></button></div><ol>${p.audio.map((a,i)=>`<li><button data-tr="${E(a.k)}" data-nm="${E(a.t)}" aria-pressed="${!i}"><i aria-hidden="true">${i+1}</i><b>${E(a.t)}</b><small>${E(a.d||"")}</small></button></li>`).join("")}</ol></section>`:"";
/* a wedding or event reply. Without event details the design keeps its ordinary main button. */
const RS=(p,c="cta")=>CTA(p,c);
/* full page markup for one profile; opts travels with downloads */
function shell(p,x,o,mine={}){
  const k=skin(p,x,o,mine);const all=k.p.off,extra=all.slice(CAP[k.x.id.replace(/-mine$/,"")]||99);const ext=mine.out&&!/\bLK\(/.test((D.find(d=>d.id===k.x.id.replace(/-mine$/,""))||x).html)?k.p.links.filter(l=>l.u):[];const em=((mine.tools||{}).email||{}),to=em.on&&reachBy("email",em.v);k.p={...k.p,off:all.slice(0,all.length-extra.length)};const deck=all.map(q=>({...q,u:reachBy("web",q.u),to}));const more=(extra.length?`<section class="so mr" aria-label="More services">${extra.map(o=>`<button data-ask="${E(o.t)}"><b>${E(o.t)}</b><i>${E(o.p)}</i><small>${E(o.d)}</small></button>`).join("")}</section>`:"")+(ext.length?`<section class="so mr" aria-label="My links">${ext.map(l=>LN(l,"")).join("")}</section>`:"");const rt=(mine.tools||{}).rsvp||{},rv=k.p.rsvp||rt.on?E(JSON.stringify({who:k.p.n,by:k.p.rsvp?(k.p.f.find(f=>f[0]==="Reply by")||[])[1]||"":"",ev:k.p.rsvp?all.map(o=>[o.t,o.p]):[],to_:reachBy("rsvp",rt.v)||(to||"").replace("mailto:","")})):"";const q=k.o,at=placeOf(mine),n0s=social(mine,k.x,{...k.p,off:all}).split("\u0001"),n0=n0s[0],pop=n0s[1]||"",ovw=overview(k.p,mine,k.x),end=`<div class="so gp eg"></div>`,fl=/^(left|right|bt|bb)$/.test(at)?n0:"",n=fl?"":n0,t=tools(mine,k.p,rv),nav=n||t?`<div class="so">${t}${n}</div>`:"",gap=fl&&at[0]==="b"?`<div class="so gp"></div>`:"",base=k.bd?k.bd.c:(rootBg(k.x)||"#ffffff").slice(0,7),g=fogOf(q,base),raw=k.x.html(k.p),inner=k.p.rsvp?raw.split(`data-ask="${E(k.p.c)}"`).join(`data-ask="${E(k.p.c)}" data-rsvp="${rv}"`):raw,pl=raw.includes("data-pl")||!playlist(k.p)?"":`<section class="so mr">${playlist(k.p)}</section>`,fr=frontOf(mine,k.x),fp={...k.p,off:all,links:LK(k.p)},within=frontIn(inner,fp,mine,k.x),fnh=within?"":front(fp,mine,k.x),body=`<div class="x x-${k.x.id}">${within||inner}${g?`<div class="cfog" aria-hidden="true" style="--fog:${g.css}"></div>`:""}</div>`;
  const wrap=d=>!fnh?d:fr.at==="after"?`<div class="fd">${d}</div>${fnh}`:`<div class="fw">${fnh}<div class="fd">${d}</div></div>`,core=wrap(body+pl+more);
  const tall=(n?mine.names?132:84:0)+(t?Math.ceil(toolsOn(mine).length/6)*56+(n?14:28):0);
  return{...k,deck,html:at==="top"?nav+core+end+pop+ovw:at==="bb"?core+nav+fl+ovw:fl+gap+core+nav+end+pop+ovw,style:(k.bd?`background:${k.bd.css};`:"")+`--so:${tall+(at==="bt"?184:92)}px;--si:${tall}px`,opts:{fix:!!(q.theme||q.own||q.flip||g),on:k.bd?k.bd.on:null,look:q.look||"",shape:q.shape||"",glass:q.glass||0,size:q.size||1,head:q.hsize||1,shadow:q.shadow||"",round:q.round||"",photo:q.photo||"",motion:q.motion||"",fog:g?[g.f,Math.min(.92,g.a*1.15),q.fog]:null}}}
function dress(root,o){
  const x=root.querySelector(".x"),navs=[...root.querySelectorAll(".so")],fl=root.querySelector(".sofl"),K=kit();if(!x)return;let kept=[];
  const set=(e,k,v,p="important")=>{kept.push([e,k,e.style.getPropertyValue(k),e.style.getPropertyPriority(k)]);e.style.setProperty(k,v,p)};
  const P=s=>{const m=(s.match(/[\d.]+/g)||[0,0,0,0]).map(Number);return/^color\(/.test(s)?[m[0]*255,m[1]*255,m[2]*255,m[3]??1]:[m[0],m[1],m[2],m[3]??1]};
  /* colours really behind an element, or null when a picture is behind it */
  const mist=l=>o.fog?l.flatMap(c=>[c,K.mix(c,o.fog[0],o.fog[1])]):l;
  const under=(e,self)=>{const st=[],over=()=>st.length?st.reduceRight((a,l)=>a.flatMap(z=>l.map(c=>K.mix(z,c,c[3]))).slice(0,24),base):base;let base=null;
    for(let q=self?e:e.parentElement;q;q=q.parentElement){
      if(q===root){if(!o.on)return null;base=mist(o.on.map(K.rgb));return over()}
      const s=getComputedStyle(q),b=P(s.backgroundColor),im=s.backgroundImage;
      if(im!=="none"&&!(q===x||navs.includes(q))){if(im.includes("url("))return null;st.push((im.match(/(?:rgba?|color)\([^)]+\)/g)||[]).map(P))}
      if(b[3]>.97){base=[b.slice(0,3)];if(q===x)base=mist(base);return over()}if(b[3]>0)st.push([b])}
    return null};
  const inside=(e,q,w)=>{const r=e.getBoundingClientRect(),h=q.getBoundingClientRect(),m=w.transform==="none"?{m41:0,m42:0}:new DOMMatrix(w.transform),l=h.left+parseFloat(w.left)+m.m41,t=h.top+parseFloat(w.top)+m.m42,X=r.left+r.width/2,Y=r.top+r.height/2;return X>l&&X<l+parseFloat(w.width)&&Y>t&&Y<t+parseFloat(w.height)};
  /* side pane and flower: solid colours from the page, so they read over anything they pass */
  const tone=xs=>{const v=P(xs.backgroundColor),c=o.on?K.rgb(o.on[0]):v[3]>.5?v.slice(0,3):[255,255,255],ink=K.read(P(xs.color).slice(0,3),[c],7),b=[...x.querySelectorAll(x.querySelector("[data-fx]")?".sv button":".sv button,.btn,.cta,button")].find(e=>!e.closest(".fnt")&&P(getComputedStyle(e).backgroundColor)[3]>.9),q=b&&getComputedStyle(b),a=q&&K.con(P(q.backgroundColor).slice(0,3),c)>1.6?P(q.backgroundColor).slice(0,3):ink,r=q?parseFloat(q.borderTopLeftRadius)||0:12,h=x.querySelector("h1"),hs=h&&getComputedStyle(h),H=K.hex,pn=K.con(ink,K.mix(c,ink,.08))>4.6?K.mix(c,ink,.08):K.mix(c,K.con(ink,[255,255,255])>K.con(ink,[0,0,0])?[255,255,255]:[0,0,0],.14);
    for(const[k,w]of Object.entries({"--bg0":H(c),"--ln":H(ink),"--pn":H(pn),"--ac":H(a),"--at":H(K.read(K.con(a,[255,255,255])>K.con(a,[12,12,12])?[255,255,255]:[12,12,12],[a],4.5)),"--rd":(r<3?0:r<14?9:18)+"px","--fb":xs.fontFamily,"--fh":hs?hs.fontFamily:xs.fontFamily,"--fw":hs?hs.fontWeight:700,"--fs":hs?hs.fontStretch:"100%","--ft":hs?hs.textTransform:"none"}))set(root,k,String(w),"");if(o.shape)set(root,"--rd",{square:"0px",round:"12px",pill:"26px"}[o.shape],"");set(root,"--fz",String(o.size||1),"");set(root,"--fhz",String(o.head||1),"")};
  const floats=xs=>{const v=P(xs.backgroundColor),c=o.on?K.rgb(o.on[0]):v[3]>.5?v.slice(0,3):[255,255,255],ink=K.read(P(xs.color).slice(0,3),[c],7),q=o.look||(o.glass?"glass":""),l=K.lum(c)>.3,soft=K.mix(c,ink,.13),H=K.hex,side=/left|right/.test(fl.className);
    const sh={none:"none",hard:`4px 4px 0 ${H(K.mix(c,ink,.5))}`,deep:"0 12px 28px #0009",glow:`0 0 22px 2px ${H(K.mix(ink,[120,160,255],.6))}`}[o.shadow]||"0 5px 16px #0000004d";
    const skin={line:[H(c),ink,`inset 0 0 0 2px ${H(ink)}`],soft:[H(soft),K.read(ink,[soft],4.5),sh],lift:[H(ink),c,`0 5px 0 ${H(K.mix(ink,K.lum(ink)<.03?[255,255,255]:[0,0,0],.42))}`],glass:[`rgba(${c.map(Math.round)},.8)`,ink,`inset 0 0 0 1px ${l?"#fff":"#ffffff66"},${sh==="none"?"0 0 0 #0000":sh}`]}[q]||[H(ink),c,sh],put=(e,[b,k,s])=>{set(e,"background",b);set(e,"color",H(k));set(e,"box-shadow",s);if(q==="glass")set(e,"backdrop-filter","blur(14px) saturate(1.4)")};
    if(fl.matches(".fl-bb"))return;set(fl,"font-family",xs.fontFamily);const rad={square:"0",round:"14px",pill:"99px"}[o.shape];
    if(side){const pn=fl.querySelector(".flpn"),b=q==="glass"?skin:[H(c),ink,`inset 0 0 0 1px ${H(K.mix(c,ink,.3))},${sh==="none"?"0 0 0 #0000":sh}`];put(pn,b);put(fl.querySelector(".flhd i"),skin);if(q&&q!=="glass")fl.querySelectorAll(".so-i").forEach(e=>put(e,skin));if(rad)fl.querySelectorAll(".so-i").forEach(e=>set(e,"border-radius",rad));
      /* open from the start only where nothing on the page sits under it */
      if(!fl.dataset.open){const w=pn.classList.contains("nm")?196:58,R=root.getBoundingClientRect(),right=fl.classList.contains("fl-right"),free=x.clientWidth>=820&&![...x.querySelectorAll("*")].some(e=>{if(!(e.tagName==="BUTTON"||[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())))return;const r=e.getBoundingClientRect();return r.width&&(right?r.right>R.right-w-8:r.left<R.left+w+8)});fl.classList.toggle("on",free);fl.querySelector(".flhd").setAttribute("aria-expanded",free)}}
    else fl.querySelectorAll(q?".flhb,.so-i":".so-i").forEach(e=>{put(e,skin);if(rad)set(e,"border-radius",e.matches(".flhb")?rad:rad==="99px"?"50%":rad)})};
  const go=()=>{
    const off=document.createElement("style");off.textContent=".pf,.pf *,.pf *::before,.pf *::after{transition:none!important"+(root._d?"":";animation:none!important")+"}";root.append(off);
    kept.reverse().forEach(([e,k,v,p])=>v?e.style.setProperty(k,v,p):e.style.removeProperty(k));kept=[];
    const xs=getComputedStyle(x),pics=[...x.querySelectorAll("img,svg image,canvas")].map(i=>{const r=i.getBoundingClientRect(),h=i.parentElement,c=/hidden|clip/.test(getComputedStyle(h).overflowX)?h.getBoundingClientRect():r;return[i,{left:Math.max(r.left,c.left),right:Math.min(r.right,c.right),top:Math.max(r.top,c.top),bottom:Math.min(r.bottom,c.bottom),width:r.width}]}).filter(r=>r[1].width);
    const onPic=(e,box=x)=>{const r=e.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;return pics.some(([i,q])=>box.contains(i)&&cx>q.left&&cx<q.right&&cy>q.top&&cy<q.bottom)};
    navs.forEach(nav=>{if(!o.on){let c=P(xs.backgroundColor);set(nav,"background-color",`rgb(${c.slice(0,3)})`);if(xs.backgroundSize!=="auto"&&xs.backgroundImage!=="none"){set(nav,"background-image",xs.backgroundImage);set(nav,"background-size",xs.backgroundSize);set(nav,"background-position",xs.backgroundPosition)}}set(nav,"color",xs.color);set(nav,"font-family",xs.fontFamily)});tone(xs);if(fl)floats(xs)
    const bt=[...x.querySelectorAll("button[data-ask]")].filter(b=>!b.children.length&&!b.closest(".fnt")),so=navs.flatMap(n=>[...n.querySelectorAll(".so-i,.tl-i")]);
    if(o.look||o.shape)[...bt,...so].forEach(b=>{
      const s=getComputedStyle(b),own=P(s.backgroundColor),ink=P(s.color).slice(0,3),pic=onPic(b),be=under(b)||(pic?[[25,25,25]]:[[255,255,255]]),bgs=pic&&!under(b)?[[25,25,25]]:be,f=own[3]>.5?own.slice(0,3):ink,tall=b.getBoundingClientRect().height>100;
      if(o.shape)set(b,"border-radius",{square:"0",round:tall?"18px":"12px",pill:tall?"40px":"99px"}[o.shape]);
      if(!o.look)return;set(b,"border","0");set(b,"text-decoration","none");if(!b.classList.contains("so-i")){set(b,"padding-inline",`max(18px, ${s.paddingLeft})`)}
      const paint=(bg,c,sh="none")=>{set(b,"background",bg);set(b,"color",K.hex(c));set(b,"box-shadow",sh)};
      const on=c=>K.read(K.con(c,[255,255,255])>K.con(c,[12,12,12])?[255,255,255]:[12,12,12],[c],4.5);
      if(o.look==="fill")paint(K.hex(f),on(f));
      if(o.look==="line"){const c=K.read(f,bgs,4.5);paint(pic?"#191919b8":"transparent",pic?[255,255,255]:c,`inset 0 0 0 2px ${pic?"#fff":K.hex(c)}`)}
      if(o.look==="soft"){const m=K.mix(bgs[0],f,.2);paint(K.hex(m),K.read(f,[m],4.5))}
      if(o.look==="lift")paint(K.hex(f),on(f),`0 5px 0 ${K.hex(K.mix(f,K.lum(f)<.03?[255,255,255]:[0,0,0],.42))}`);
      if(o.look==="glass"){const l=K.lum(bgs[0])>.3,v=l?[255,255,255]:[20,20,20],w=bgs.map(g=>K.mix(g,v,.42));paint(`rgba(${v},.42)`,K.read(l?[12,12,12]:[255,255,255],w,4.5),`inset 0 0 0 1px ${l?"#fff":"#ffffff66"},0 6px 18px #0003`);set(b,"backdrop-filter","blur(12px) saturate(1.5)")}});
    if(o.glass){const a0=o.glass>1?.42:.66,A=x.clientWidth*Math.min(x.clientHeight,1200),three=e=>{for(let q=e;q!==x;q=q.parentElement)if(getComputedStyle(q).transformStyle==="preserve-3d")return 1};
      [...x.querySelectorAll("*")].forEach(e=>{if(bt.includes(e)||e.closest("svg,.fnt")||!(e instanceof HTMLElement)||e.tagName==="CANVAS")return;const s=getComputedStyle(e),b=P(s.backgroundColor);if(b[3]<.7)return;const r=e.getBoundingClientRect(),a=pics.some(([i,q])=>!e.contains(i)&&q.left<r.right-4&&q.right>r.left+4&&q.top<r.bottom-4&&q.bottom>r.top+4)?.84:a0;if(r.width&&(r.width*r.height<Math.min(7000,A*.02)||r.width<70))return;if(three(e)){set(e,"background-color",`rgba(${b.slice(0,3)},${Math.max(a,.8)})`);return}
        set(e,"background-color",`rgba(${b.slice(0,3)},${a})`);if(!getComputedStyle(e).position.includes("sticky"))set(e,"backdrop-filter","blur(16px) saturate(1.5)");if(s.boxShadow==="none"&&s.clipPath==="none")set(e,"box-shadow","inset 0 0 0 1px #ffffff59")});
      if(!o.look)so.forEach(b=>{const l=K.lum(o.on?K.rgb(o.on[0]):P(xs.backgroundColor))>.3;set(b,"background",l?"#ffffff8c":"#ffffff24");set(b,"box-shadow","inset 0 0 0 1px #ffffff66");if(!o.shape)set(b,"border-radius","14px")})}
    /* type size: measured first, then set, and put back wherever the larger words would not fit */
    if(o.size!==1||o.head!==1){
      const T=[...x.querySelectorAll("*")].filter(e=>!e.closest("svg,.fnt,[aria-hidden=true]")&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())).map(e=>{const z=parseFloat(getComputedStyle(e).fontSize);return{e,z,h:z>=28||/^H[1-3]$/.test(e.tagName)}});
      const B=[...new Set(T.flatMap(({e})=>{const a=[];for(let q=e;q!==x;q=q.parentElement){const s=getComputedStyle(q);if(/hidden|clip/.test(s.overflowY+s.overflowX)||q===e||s.position==="absolute"||/^(BUTTON|H1)$/.test(q.tagName))a.push(q)}return a}))].map(q=>[q,q.scrollWidth-q.clientWidth,q.scrollHeight-q.clientHeight]);
      const R=x.getBoundingClientRect(),out=e=>{const r=e.getBoundingClientRect();return Math.max(0,r.right-R.right,R.left-r.left)},O=T.map(t=>out(t.e)),was=new Map;
      const put=(t,k)=>{const n=Math.max(Math.min(14,t.z),t.z*k);was.set(t.e,k);t.e.style.setProperty("font-size",n+"px","important")};
      T.forEach(t=>{kept.push([t.e,"font-size",t.e.style.getPropertyValue("font-size"),""]);put(t,t.h?o.head:o.size)});
      for(let i=0;i<4;i++){const bad=new Set(B.filter(([q,w,h])=>getComputedStyle(q).display!=="inline"&&(q.scrollWidth-q.clientWidth>Math.max(w,0)+2||q.scrollHeight-q.clientHeight>Math.max(h,0)+3)).map(b=>b[0]));let n=0;T.forEach((t,j)=>{const k=was.get(t.e);if(k<=1)return;let hit=out(t.e)>O[j]+2;for(let q=t.e;!hit&&q!==x;q=q.parentElement)hit=bad.has(q);if(hit){put(t,i>1?1:1+(k-1)/2);n++}});if(!n)break}}
    /* shadow, corners and photo finish */
    const shape=[...x.querySelectorAll("*")].filter(e=>e instanceof HTMLElement&&!e.closest(".cfog,.fnt")&&!bt.includes(e)&&e.tagName!=="CANVAS").map(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return{e,s,r,pic:e.tagName==="IMG",area:r.width*r.height}}).filter(q=>q.r.width>56&&q.r.height>44&&(q.pic||P(q.s.backgroundColor)[3]>.25));
    const wide=x.clientWidth*.97,round=q=>/%/.test(q.s.borderRadius)||parseFloat(q.s.borderTopLeftRadius)>=Math.min(q.r.width,q.r.height)*.45;
    if(o.round)shape.forEach(q=>{if(q.r.width>=wide||round(q)||q.s.clipPath!=="none")return;const v={square:"0px",soft:"12px",round:"26px"}[o.round];set(q.e,"border-radius",v);const h=q.e.parentElement;if(q.pic&&h!==x&&/hidden|clip/.test(getComputedStyle(h).overflowX)&&Math.abs(h.clientWidth-q.r.width)<4)set(h,"border-radius",v)});
    if(o.shadow){const l=o.on?K.lum(K.rgb(o.on[0]))>.12:K.lum(P(xs.backgroundColor))>.12,c=l?"0,0,0":"0,0,0",v={none:"none",soft:`0 10px 28px rgba(${c},${l?.18:.5})`,deep:`0 24px 54px rgba(${c},${l?.38:.8}),0 4px 10px rgba(${c},${l?.2:.5})`,hard:`7px 7px 0 ${K.hex(P(xs.color).slice(0,3))}`,glow:`0 0 34px 3px ${K.hex(K.mix(P(xs.color).slice(0,3),l?[90,130,255]:[190,220,255],.6))}99`}[o.shadow];
      let n=0;if(o.shadow==="none")x.querySelectorAll("*").forEach(e=>{if(e instanceof HTMLElement&&getComputedStyle(e).boxShadow!=="none")set(e,"box-shadow","none")});
      else{shape.forEach(q=>{if(q.r.width>=wide)return;const h=q.e.parentElement,full=q.pic&&h!==x&&/hidden|clip/.test(getComputedStyle(h).overflowX)&&h.clientWidth-q.r.width<4,e=full?h:q.e;if(q.pic&&!full&&q.s.position==="absolute")return;set(e,"box-shadow",v);n++});
        bt.forEach(b=>{if(P(getComputedStyle(b).backgroundColor)[3]>.5&&o.look!=="lift")set(b,"box-shadow",v)});
        if(!o.look)so.forEach(b=>{if(b.classList.contains("tl-i"))set(b,"box-shadow",`inset 0 0 0 1.5px currentColor,${v}`)});
        x.querySelectorAll("h1").forEach(h=>{if(n<2&&getComputedStyle(h).textShadow==="none")set(h,"text-shadow",{soft:"0 6px 18px #0005",deep:"0 12px 26px #0009",hard:"4px 4px 0 #0004",glow:"0 0 24px currentColor"}[o.shadow])})}}
    if(o.photo||o.fog){const f=[{bw:"grayscale(1)",warm:"sepia(.38) saturate(1.25)",cool:"saturate(.85) hue-rotate(-12deg) brightness(1.03)",fade:"contrast(.78) saturate(.7) brightness(1.08)",vivid:"saturate(1.55) contrast(1.08)"}[o.photo]||"",o.fog?`contrast(${o.fog[2]>1?.76:.88}) saturate(${o.fog[2]>1?.66:.82})`:""].join(" ").trim();x.querySelectorAll("img,svg image").forEach(i=>{const was=getComputedStyle(i).filter;set(i,"filter",o.photo||was==="none"?f:was+" "+f)})}
    /* readable text check */
    if(o.on||o.glass||o.look||o.fix)root.querySelectorAll("*").forEach(e=>{
      if(e.closest("[data-ink],svg,.sofl,.ovw,.fnt")||![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))return;
      const s=getComputedStyle(e),c=P(s.color);if(c[3]<.5)return;
      if(/px 0px(,|$)/.test(s.textShadow)||parseFloat(s.webkitTextStrokeWidth)>0)return;const g=under(e,true);if(!g)return;if(x.contains(e)&&P(s.backgroundColor)[3]<.3){let q=e;for(;q!==x;q=q.parentElement)if(P(getComputedStyle(q).backgroundColor)[3]>.3)break;if(onPic(e,q))return}
      const z=parseFloat(s.fontSize),need=z>=24||z>=18.7&&s.fontWeight>=700?3.05:4.55,k=c.slice(0,3),pill=[e,e.parentElement].flatMap(q=>["::before","::after"].map(w=>[getComputedStyle(q,w),q])).some(([w,q])=>inside(e,q,w)&&w.content!=="none"&&w.position==="absolute"&&P(w.backgroundColor)[3]>.5&&K.con(k,P(w.backgroundColor))>=need);if(!pill&&Math.min(...g.map(b=>K.con(k,b)))<need){const n=K.read(k,g,need*1.9),w=c=>Math.min(...g.map(b=>K.con(c,b)));if(w(n)>w(k)+.4)set(e,"color",K.hex(n))}});
    so.forEach(b=>{const g=under(b,true);if(g)set(b,"color",K.hex(K.read(P(getComputedStyle(b).color).slice(0,3),g,4.5)))});
    root.offsetWidth;off.remove();
    if(o.motion)root.getAnimations({subtree:true}).forEach(a=>{const i=a.effect.getComputedTiming().iterations===Infinity;if(o.motion==="slow")a.playbackRate=.5;else i?a.pause():a.finish()})};
  go();root._go=go;
  if(!root._d){root._d=1;let a,b;root.addEventListener("click",e=>{if(e.target.closest(".sofl,.ovw"))return;clearTimeout(a);clearTimeout(b);a=setTimeout(()=>root._go(),480);b=setTimeout(()=>root._go(),2300)});let w=0;new ResizeObserver(e=>{const n=Math.round(e[0].contentRect.width);if(w&&n!==w)root._go();w=n}).observe(root)}
}

;/* Makes one rendered profile interactive. Also copied as-is into downloaded profiles. */
/* a long name shrinks until its longest word fits, whatever someone types */
const fitNames=root=>{const x=root.querySelector(".x"),num=v=>parseFloat(v)||0;if(x)root.querySelectorAll("h1,.fn-n").forEach(h=>{h.style.zoom="";const a=h.closest("[aria-hidden=true]");if(a&&a!==root&&root.contains(a)||h.clientWidth<20)return;let room=h.clientWidth;for(let e=h.parentElement;e;e=e.parentElement){const c=getComputedStyle(e);if(e.clientWidth>120)room=Math.min(room,e.clientWidth-num(c.paddingLeft)-num(c.paddingRight));if(e===x)break}for(const k of["overflow-wrap","word-break"])h.style.setProperty(k,"normal","important");const need=h.scrollWidth,hs=getComputedStyle(h),rr=h.getBoundingClientRect().width/(h.offsetWidth||1)||1;let word=0;const tw=document.createTreeWalker(h,4);for(let n;n=tw.nextNode();)for(const m of n.data.matchAll(/[^\s-]+/g)){const r=document.createRange();r.setStart(n,m.index);r.setEnd(n,m.index+m[0].length);word=Math.max(word,r.getBoundingClientRect().width/rr)}h.style.overflowWrap=h.style.wordBreak="";const inr=Math.min(room,h.clientWidth-num(hs.paddingLeft)-num(hs.paddingRight));if(need>room*1.03)h.style.zoom=Math.max(.3,room/(need+4)).toFixed(3);else if(word>inr+1&&inr>40&&!h.querySelector("[style*='--i']"))h.style.zoom=Math.max(.3,(inr-2)/(word+4)).toFixed(3);if(h.matches(".fn-n"))for(let z=+h.style.zoom||1,n=0;n<14&&z>.4&&h.getBoundingClientRect().height>parseFloat(getComputedStyle(h).lineHeight)*2.3*(h.currentCSSZoom?1:z);n++)h.style.zoom=(z*=.93).toFixed(3)})};
function wire(root,offers){
  const $=(s,r=root)=>r.querySelector(s),$$=(s,r=root)=>[...r.querySelectorAll(s)];
  const calm=matchMedia("(prefers-reduced-motion:reduce)").matches;
  const fitName=()=>{if(root.isConnected)fitNames(root);else{removeEventListener("resize",fitName);document.fonts.removeEventListener("loadingdone",fitName)}};
  requestAnimationFrame(fitName);document.fonts.ready.then(fitName);document.fonts.addEventListener("loadingdone",fitName);addEventListener("resize",fitName);
  let wide=0;new ResizeObserver((e,o)=>{if(!root.isConnected)return wide&&o.disconnect();const w=root.clientWidth;if(w!==wide){wide=w;fitName()}}).observe(root);
  let day="",timer=0,front=10,ink=$("[data-ink][aria-pressed=true]")?.dataset.ink||"#ff3d8b",hold=null;
  const step=(w,n)=>{const t=$$("[data-t]",w).filter((b,i,a)=>a.findIndex(x=>x.dataset.t===b.dataset.t)===i).sort((a,b)=>a.dataset.t-b.dataset.t),i=t.findIndex(b=>b.getAttribute("aria-pressed")==="true"),b=t[(i+n+t.length)%t.length];b.click();const r=b.parentElement;if(r.scrollWidth>r.clientWidth)r.scrollTo({left:b.offsetLeft-20,behavior:calm?"auto":"smooth"})};
  const esc=s=>{const e=document.createElement("i");e.textContent=s;return e.innerHTML};
  const ask=(name,so)=>{
    const o=offers.find(o=>o.t===name),mail=offers[0]&&offers[0].to?`${offers[0].to}?subject=${encodeURIComponent(name).replace(/'/g,"%27")}`:"",dl=document.createElement("dialog");dl.className="askd";
    dl.setAttribute("aria-label",name);
    dl.innerHTML=`<div><h2>${esc(name)}</h2>${o?`<p>${esc(o.d)}</p>${o.p?`${o.p?`<p><b>${esc(o.p)}</b></p>`:""}`:""}`:""}${day?`<p>Day asked for: ${esc(day)}</p>`:""}${o&&o.u?`<menu><a class="y" href="${esc(o.u).replace(/"/g,"&quot;")}" target="_blank" rel="noopener noreferrer">Continue</a><button data-ok>Close</button></menu>`:!so&&mail?`<label>Your message<textarea></textarea></label><menu><a class="y" data-mail href="${mail}">Write the email</a><button data-ok>Close</button></menu>`:so?`<p>This is a sample link. It has no address yet.</p><menu><button class="y" data-ok>Close</button></menu>`:`<label>Your message<textarea></textarea></label><p>This is a sample page. Nothing is sent.</p><menu><button class="y" data-ok>Done</button><button data-ok>Close</button></menu>`}</div>`;
    dl.addEventListener("click",e=>{if(e.target===dl||e.target.closest("[data-ok]"))dl.close()});
    dl.addEventListener("input",e=>{const a=dl.querySelector("[data-mail]");if(a)a.href=mail+"&body="+encodeURIComponent((day?`Day: ${day}\n\n`:"")+e.target.value)});
    dl.addEventListener("close",()=>dl.remove());
    document.body.append(dl);dl.showModal();
  };
  /* reservation calendar: visitor picks a day and time, then sends the request by email */
  const book=h=>{const dl=document.createElement("dialog"),now=new Date(),lab=(d,o)=>d.toLocaleDateString("en-CA",o),clock=m=>new Date(2020,0,1,0,m).toLocaleTimeString("en-CA",{hour:"numeric",minute:"2-digit"});let mon=new Date(now.getFullYear(),now.getMonth(),1),pick=null,at=null,name="",note="";
    dl.className="askd";dl.setAttribute("aria-label","Book a time");
    const free=d=>{const a=[];for(let m=h.from*60;m+h.len<=h.to*60;m+=h.len)if(new Date(d.getFullYear(),d.getMonth(),d.getDate(),0,m)>now)a.push(m);return a};
    const send=()=>{const when=`${lab(pick,{weekday:"long",month:"long",day:"numeric",year:"numeric"})}, ${clock(at)} to ${clock(at+h.len)}`;return`mailto:${h.to_}?subject=${encodeURIComponent("Booking request: "+when)}&body=${encodeURIComponent(`Hello ${h.who},\n\nI would like to book ${when}.\n\n${note?note+"\n\n":""}${name}`)}`};
    const draw=key=>{const y=mon.getFullYear(),m=mon.getMonth(),n=new Date(y,m+1,0).getDate(),lead=mon.getDay(),first=mon<=now;
      dl.innerHTML=`<div class="bk"><h2>Book a time with ${esc(h.who)}</h2><div class="mo"><button data-k="-1" aria-label="Previous month"${first?" disabled":""}>Back</button><b aria-live="polite">${lab(mon,{month:"long",year:"numeric"})}</b><button data-k="1" aria-label="Next month">Next</button></div>
      <div class="wk">${["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(d=>`<i>${d}</i>`).join("")}${"<span></span>".repeat(lead)}${Array.from({length:n},(_,i)=>{const d=new Date(y,m,i+1),ok=h.days.includes(d.getDay())&&free(d).length;return`<button data-k="d${i+1}" ${ok?"":"disabled"} aria-label="${lab(d,{weekday:"long",month:"long",day:"numeric"})}" aria-pressed="${!!pick&&+pick===+d}">${i+1}</button>`}).join("")}</div>
      ${pick?`<p><b>${lab(pick,{weekday:"long",month:"long",day:"numeric"})}</b>, ${h.len} minutes, ${esc(h.who)}'s local time</p><div class="tm">${free(pick).map(t=>`<button data-k="t${t}" aria-pressed="${t===at}">${clock(t)}</button>`).join("")}</div>`:"<p>Choose a day to see the times.</p>"}
      ${at!=null?`<label>Your name<input data-n value="${esc(name).replace(/"/g,"&quot;")}" autocomplete="name"></label><label>Note, if you like<input data-o value="${esc(note).replace(/"/g,"&quot;")}"></label><p>${h.to_?"This opens an email with your request. The time is booked once you get a reply.":"This is a sample calendar. No email address has been added, so nothing is sent."}</p>`:""}
      <menu>${at!=null&&h.to_?`<a data-send href="${esc(send()).replace(/"/g,"&quot;")}">Write the email</a>`:""}<button data-ok>Close</button></menu></div>`;
      if(key)dl.querySelector(`[data-k="${key}"]`)?.focus({preventScroll:true})};
    dl.addEventListener("input",e=>{if("n"in e.target.dataset)name=e.target.value;else note=e.target.value;const a=dl.querySelector("[data-send]");if(a)a.href=send()});
    dl.addEventListener("click",e=>{if(e.target===dl||e.target.closest("[data-ok]"))return dl.close();const k=e.target.closest("[data-k]")?.dataset.k;if(!k)return;if(k[0]==="d"){pick=new Date(mon.getFullYear(),mon.getMonth(),+k.slice(1));at=null}else if(k[0]==="t")at=+k.slice(1);else{mon=new Date(mon.getFullYear(),mon.getMonth()+ +k,1);pick=at=null}draw(k)});
    dl.addEventListener("close",()=>dl.remove());draw();document.body.append(dl);dl.showModal()};
  /* RSVP: a reply form that opens as an email to the hosts */
  const rsvp=h=>{const dl=document.createElement("dialog"),q=s=>dl.querySelector(s);dl.className="askd";dl.setAttribute("aria-label","RSVP");
    dl.innerHTML=`<div class="bk rs"><h2>RSVP to ${esc(h.who)}</h2>${h.by?`<p>Please reply by ${esc(h.by)}.</p>`:""}<label>Your name<input data-v="n" autocomplete="name"></label><div class="yn" role="group" aria-label="Will you be there?"><button data-go="1" aria-pressed="true">Yes, I will be there</button><button data-go="0" aria-pressed="false">Sorry, I can't</button></div><div data-yes><label>How many of you, counting yourself<input data-v="c" type="number" inputmode="numeric" min="1" max="12" value="1"></label>${h.ev.length?`<fieldset><legend>Coming to</legend>${h.ev.map(([t,p])=>`<label class="ck"><input type="checkbox" data-ev="${esc(t).replace(/"/g,"&quot;")}" checked><span>${esc(t)}, ${esc(p)}</span></label>`).join("")}</fieldset>`:""}<label>Food needs or allergies<input data-v="f"></label></div><label>Message<input data-v="m"></label><p role="status">${h.to_?"This opens an email with your reply. Press send there to finish.":"This is a sample invitation. No email address has been added, so nothing is sent."}</p><menu>${h.to_?`<a data-send href="#">Write the email</a>`:""}<button data-ok>Close</button></menu></div>`;
    let yes=true;const v=k=>q(`[data-v=${k}]`).value.trim(),set=()=>{const a=q("[data-send]");if(!a)return;const ev=[...dl.querySelectorAll("[data-ev]:checked")].map(e=>e.dataset.ev),n=v("n"),l=[`Name: ${n}`,yes?"Reply: Yes, I will be there":"Reply: Sorry, I can't make it"];if(yes){l.push(`Guests: ${Math.min(12,Math.max(1,parseInt(v("c"))||1))}`);if(h.ev.length)l.push(`Coming to: ${ev.join(", ")||"not sure yet"}`);if(v("f"))l.push(`Food needs: ${v("f")}`)}if(v("m"))l.push("",v("m"));a.href=`mailto:${h.to_}?subject=${encodeURIComponent(`RSVP from ${n||"a guest"}: ${yes?"yes":"no"}`)}&body=${encodeURIComponent(l.join("\n"))}`};
    dl.addEventListener("input",set);dl.addEventListener("click",e=>{if(e.target===dl||e.target.closest("[data-ok]"))return dl.close();const g=e.target.closest("[data-go]");if(g){yes=g.dataset.go==="1";dl.querySelectorAll("[data-go]").forEach(b=>b.setAttribute("aria-pressed",b===g));q("[data-yes]").hidden=!yes;set()}else if(e.target.closest("[data-send]")&&!v("n")){e.preventDefault();q("[role=status]").textContent="Add your name first, so they know who is replying.";q("[data-v=n]").focus()}});
    dl.addEventListener("close",()=>dl.remove());set();document.body.append(dl);dl.showModal()};
  /* playlist */
  const pl=$("[data-pl]");if(pl){const au=new Audio,T=$$("[data-tr]",pl),bar=$("[data-ps]",pl),tm=$("[data-pt]",pl),pb=$("[data-pb]",pl),mm=s=>isFinite(s)?`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,"0")}`:"0:00";let cur=0,ready=false,drag=false;au.preload="none";
    const face=()=>{const on=!au.paused&&!au.ended;pl.classList.toggle("on",on);root.querySelector(".x").classList.toggle("playing",on);pb.setAttribute("aria-label",on?"Pause":"Play")};
    const load=i=>{cur=(i+T.length)%T.length;const k=T[cur].dataset.tr;T.forEach((b,j)=>b.setAttribute("aria-pressed",j===cur));$("[data-pn]",pl).textContent=T[cur].dataset.nm;au.src=(window.IMG&&window.IMG[k])||`./audio/${k}.mp3`;ready=true;bar.value=0;tm.textContent="0:00"};
    const play=()=>{if(!ready)load(cur);au.play().catch(e=>{if(e.name!=="AbortError"&&root.isConnected)tm.textContent="Can't play"})};
    pl.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;if("pb"in b.dataset)au.paused?play():au.pause();else if("px"in b.dataset){load(cur+1);play()}else if("tr"in b.dataset){const i=T.indexOf(b);if(i===cur&&ready)au.paused?play():au.pause();else{load(i);play()}}});
    bar.addEventListener("input",()=>{drag=true;if(au.duration)tm.textContent=mm(bar.value/1000*au.duration)});bar.addEventListener("change",()=>{if(au.duration)au.currentTime=bar.value/1000*au.duration;drag=false});
    ["play","pause","ended"].forEach(t=>au.addEventListener(t,face));au.addEventListener("ended",()=>{if(cur<T.length-1){load(cur+1);play()}else{load(0);face()}});
    au.addEventListener("timeupdate",()=>{if(!root.isConnected){au.pause();return}if(!drag&&au.duration){bar.value=au.currentTime/au.duration*1000;tm.textContent=mm(au.currentTime)}});pl._au=au;
    new MutationObserver((_,o)=>{if(!root.isConnected){au.pause();au.removeAttribute("src");o.disconnect()}}).observe(document.body,{childList:true,subtree:true})}
  const show=(src,alt)=>{const st=$("[data-stage]");if(!st)return;const im=$("img",st),c=$("p",st);im.src=src;im.alt=alt;if(c)c.textContent=alt;if(!calm)im.animate([{opacity:.2,transform:"scale(1.06)"},{opacity:1,transform:"none"}],{duration:420,easing:"ease-out"})};
  const seg=i=>{const s=$$("[data-seg]");i=(i+s.length)%s.length;s.forEach((b,k)=>b.classList.toggle("on",k<=i));root.dataset.at=i;const im=$("img",s[i]);show((window.IMG&&window.IMG[s[i].dataset.src])||s[i].dataset.url||`./img/${s[i].dataset.src}.webp`,s[i].dataset.cap)};
  const slides=()=>{const sl=$("[data-sl]");return sl?[sl,[...sl.children]]:[null,[]]};
  const at=()=>{const[sl,k]=slides();if(!sl)return 0;const m=sl.scrollLeft+sl.clientWidth/2;let b=0;k.forEach((c,i)=>{if(Math.abs(c.offsetLeft+c.offsetWidth/2-m)<Math.abs(k[b].offsetLeft+k[b].offsetWidth/2-m))b=i});if(sl.scrollLeft<4)b=0;if(sl.scrollLeft+sl.clientWidth>sl.scrollWidth-4)b=k.length-1;return b};
  /* social pane and flower */
  const fl=$(".sofl"),hd=fl&&$("[data-fl]",fl),pics=e=>$$("[data-src]",e).forEach(i=>{if(i.firstChild)return;const m=new Image,n=i.dataset.src,own=(window.IMG&&window.IMG[n])||`./img/${n}.webp`;m.alt="";m.onerror=()=>{if(m.src!==own&&i.dataset.yt){m.onerror=null;m.src=own}};m.src=i.dataset.yt||own;i.append(m)});
  let from=null;
  const shut2=()=>{fl.classList.remove("two");$$(".l2",fl).forEach(s=>s.hidden=true);$$("[data-pf]").forEach(b=>b.setAttribute("aria-expanded",false))};
  const swing=on=>{shut2();fl.classList.toggle("on",on);fl.dataset.open=on?1:0;if(hd)hd.setAttribute("aria-expanded",on)};
  const two=b=>{const s=$(`[data-l2="${b.dataset.pf}"]`,fl),was=!s.hidden;shut2();if(was)return;from=b;b.setAttribute("aria-expanded",true);pics(s);s.hidden=false;fl.classList.add("two");fl.dataset.open=1;if(!/fl-(left|right)/.test(fl.className))fl.classList.remove("on");$("[data-bk2]",s).focus({preventScroll:true})};
  const ft=fl&&$(".f-br",fl);
  /* footer: one filter open at a time; Home closes it and returns to the top */
  if(ft){const all=$$("[data-ft]",ft),sheet=k=>{const was=fl.dataset.open==="1";$$("[data-fs]",fl).forEach(s=>s.hidden=s.dataset.fs!==k);all.forEach(b=>{const on=b.dataset.ft===(k||"home");if("expanded"in b.dataset||b.hasAttribute("aria-expanded"))b.setAttribute("aria-expanded",on);on?b.setAttribute("aria-current","true"):b.removeAttribute("aria-current")});fl.classList.toggle("on",!!k);fl.classList.toggle("was",was&&!!k);fl.dataset.open=k?1:0;if(k)$(`[data-fs="${k}"] h2`,fl).focus({preventScroll:true})},
      now=()=>$("[aria-current]",ft),calm=matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth";
    const top=()=>{let q=root;while(q&&!(q.scrollHeight>q.clientHeight+4&&/auto|scroll/.test(getComputedStyle(q).overflowY)))q=q.parentElement;(q||window).scrollTo({top:0,behavior:calm})};
    root.addEventListener("click",e=>{const t=e.target,b=t.closest("[data-ft]");if(b){const k=b.dataset.ft;if(k==="home"){sheet("");top()}else if(k==="all"){sheet("");root._glance(true)}else sheet(b.hasAttribute("aria-current")?"":k)}else if(t.closest("[data-fz]")){const c=now();sheet("");c.focus({preventScroll:true})}else if(fl.dataset.open==="1"&&(t===fl||!t.closest(".sofl")))sheet("")});
    root.addEventListener("keydown",e=>{if(e.key==="Escape"&&fl.dataset.open==="1"){const c=now();sheet("");c.focus({preventScroll:true})}})}
  else if(fl){const back=()=>{const b=from;hd?swing(true):swing(false);hd&&hd.focus({preventScroll:true});b&&setTimeout(()=>b.focus({preventScroll:true}),60)};
    root.addEventListener("click",e=>{const t=e.target,b=t.closest("[data-pf]");if(b)two(b);else if(t.closest("[data-bk2]"))back();else if(t.closest("[data-fl]"))swing(!fl.matches(".on,.two"));else if((t===fl||!t.closest(".sofl"))&&fl.dataset.open==="1")swing(false)});
    root.addEventListener("keydown",e=>{if(e.key!=="Escape")return;if(fl.classList.contains("two"))back();else if(fl.classList.contains("on")&&hd){swing(false);hd.focus()}})}
  /* first screen: tabs, more accounts, more rows */
  const fnt=$(".fnt");if(fnt){const T=$$("[role=tab]",fnt),pick=b=>{T.forEach(t=>{const on=t===b;t.setAttribute("aria-selected",on);t.tabIndex=on?0:-1});$$("[data-fc]",fnt).forEach(c=>c.hidden=c.dataset.fc!==b.dataset.fn)};
    fnt.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;if(b.matches("[role=tab]"))pick(b);else if("fni"in b.dataset){const h=$$(".fn-i[hidden]",fnt);h.forEach(i=>i.hidden=false);b.remove();h[0]&&h[0].focus({preventScroll:true})}else if("fnm"in b.dataset){const x=b.previousElementSibling;x.hidden=false;b.remove();x.firstElementChild.focus({preventScroll:true})}});
    fnt.addEventListener("keydown",e=>{const i=T.indexOf(e.target);if(i<0)return;const j={ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:T.length-1}[e.key];if(j===undefined)return;e.preventDefault();const b=T[(j+T.length)%T.length];pick(b);b.focus()})}
  /* overview: covers the page until it is closed */
  const ow=$(".ovw"),op=ow&&$(".ovp",ow);
  if(ow){const x0=()=>[...root.children].filter(e=>e!==ow),glance=on=>{op.hidden=!on;ow.classList.toggle("on",on);x0().forEach(e=>e.inert=on);if(on){pics(op);const h=$("h2",op);h.style.fontSize="";const c=getComputedStyle(h),w=h.clientWidth-parseFloat(c.paddingLeft)-parseFloat(c.paddingRight)+1,q=document.createRange();q.selectNodeContents(h);for(let f=parseFloat(c.fontSize);f>17&&q.getBoundingClientRect().width>w;)h.style.fontSize=--f+"px"};(on?$("[data-ovx]",ow):$("[data-ft=all]")||$("[data-ov]",ow)).focus({preventScroll:true})};
    ow.addEventListener("click",e=>{if(e.target.closest("[data-ov]"))glance(true);else if(e.target.closest("[data-ovx]"))glance(false)});
    ow.addEventListener("keydown",e=>{if(e.key==="Escape"&&!op.hidden)glance(false)});if("first"in ow.dataset&&!root.closest("[data-quiet]"))glance(true);root._glance=glance}
  /* a stage remembers which part is showing; parts that are away cannot be reached by keyboard */
  const sync=w=>{const v=w.dataset.vs;w.style.setProperty("--c",v);$$("[data-vw]",w).forEach(b=>b.setAttribute("aria-pressed",b.dataset.vw===v));$$("[data-only]",w).forEach(e=>e.inert=!e.dataset.only.split(" ").includes(v));const r=$("[data-rg=i]",w);if(r&&r.value!==v){r.value=v}if(r){const o=$(`[data-only="${v}"]`,w);r.setAttribute("aria-valuetext",o&&o.dataset.nm||v)}};
  const slide=r=>{const w=r.closest("[data-vs]");if(r.dataset.rg==="i"){w.dataset.vs=r.value;sync(w)}else{w.style.setProperty("--o",r.value/100);$$("[data-late]",w).forEach(e=>e.inert=r.value<35)}};
  $$("[data-vs]").forEach(sync);$$("[data-rg=o]").forEach(slide);$$("[data-ex][aria-expanded=false]").forEach(b=>$("#"+CSS.escape(b.getAttribute("aria-controls"))).inert=true);
  root.addEventListener("input",e=>{if(e.target.dataset.rg)slide(e.target)});
  const say=(b,t)=>{const s=b.parentElement.querySelector("[role=status]")||b.closest(".f-sh")?.querySelector("[role=status]");if(s){s.textContent=t;clearTimeout(s._t);s._t=setTimeout(()=>s.textContent="",6000)}};
  const keepIt=b=>{const u=URL.createObjectURL(new Blob([b.dataset.vcf],{type:"text/vcard;charset=utf-8"})),a=document.createElement("a");a.href=u;a.download=b.dataset.fn+".vcf";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);say(b,"Contact file downloaded. Open it to add this person.")};
  const pass=async b=>{const o={title:b.dataset.who,text:b.dataset.share};let top=false;try{top=window.top===window&&/^https?:$/.test(location.protocol)}catch{}if(top)o.url=location.href;
    if(navigator.share){try{await navigator.share(o);return}catch(e){if(e.name==="AbortError")return}}
    const t=o.text+(o.url?"\n"+o.url:"");let ok=false;try{await navigator.clipboard.writeText(t);ok=true}catch{const f=document.createElement("textarea");f.value=t;f.style.cssText="position:fixed;opacity:0";document.body.append(f);f.select();try{ok=document.execCommand("copy")}catch{}f.remove();b.focus({preventScroll:true})}say(b,ok?"Details copied. Paste them into a message.":"Sharing is blocked here. Use the QR code instead.")};
  const code=b=>{const dl=document.createElement("dialog");dl.className="askd";dl.setAttribute("aria-label","QR code");const s=b.parentElement.querySelector("template");dl.innerHTML=`<div><h2>${esc(b.dataset.qr)}</h2>${s.innerHTML?`<div class="qrb">${s.innerHTML}</div><p>Point a phone camera here to save this contact. It works with no signal.</p>`:"<p>There are too many details to fit in a code. Use Save contact instead.</p>"}<menu><button class="y" data-ok>Close</button></menu></div>`;dl.addEventListener("click",e=>{if(e.target===dl||e.target.closest("[data-ok]"))dl.close()});dl.addEventListener("close",()=>dl.remove());document.body.append(dl);dl.showModal()};
  /* magnets: drag a note by its magnet */
  let mg=null;root.addEventListener("pointerdown",e=>{const m=e.target.closest("[data-mg]");if(!m)return;const w=m.parentElement;mg={w,x:e.clientX-(+w.dataset.x||0),y:e.clientY-(+w.dataset.y||0)};w.style.zIndex=++front;m.setPointerCapture(e.pointerId);e.preventDefault()});
  $$("[data-lamp]").forEach(w=>{if(w.tagName!=="BUTTON"&&!calm)w.addEventListener("pointermove",e=>{const b=w.getBoundingClientRect();w.style.setProperty("--mx",((e.clientX-b.left)/b.width*100).toFixed(1)+"%");w.style.setProperty("--my",((e.clientY-b.top)/b.height*100).toFixed(1)+"%")})});
  root.addEventListener("pointermove",e=>{if(!mg)return;const w=mg.w,b=w.parentElement.getBoundingClientRect(),z=root.getBoundingClientRect().width/(root.offsetWidth||1)||1;let x=e.clientX-mg.x,y=e.clientY-mg.y;const l=w.offsetLeft,t=w.offsetTop;x=Math.max(-l,Math.min(b.width/z-l-w.offsetWidth,x));y=Math.max(-t,Math.min(b.height/z-t-w.offsetHeight,y));w.dataset.x=x;w.dataset.y=y;w.style.translate=`${x}px ${y}px`});
  ["pointerup","pointercancel"].forEach(t=>root.addEventListener(t,()=>mg=null));
  const ck=$("[data-clock]");if(ck){const tick=()=>{const n=new Date();ck.textContent=n.toLocaleTimeString("en-CA",{hour:"numeric",minute:"2-digit",hour12:false});const q=$("[data-date]");if(q)q.textContent=n.toLocaleDateString("en-CA",{weekday:"long",month:"long",day:"numeric"})};tick();const iv=setInterval(()=>root.isConnected?tick():clearInterval(iv),5000)}
  root.addEventListener("click",e=>{
    const b=e.target.closest("button");if(b&&b.dataset.so)return ask(b.dataset.so,1);if(b&&b.dataset.rsvp)return rsvp(JSON.parse(b.dataset.rsvp));if(b&&b.closest("[data-pl]"))return;if(b&&b.dataset.book)return book(JSON.parse(b.dataset.book));if(!b||!root.contains(b)||"fl"in b.dataset)return;const D=b.dataset;
    if("ask" in D)ask(D.ask);
    else if("vcf" in D)keepIt(b);else if("share" in D)pass(b);else if("qr" in D)code(b);
    else if("vw" in D){const w=b.closest("[data-vs]");w.dataset.vs=w.dataset.vs===D.vw&&"bk" in D?D.bk:D.vw;sync(w)}
    else if("nx" in D){const w=b.closest("[data-vs]"),k=+w.dataset.n;w.dataset.vs=(+w.dataset.vs+ +D.nx+k)%k;sync(w)}
    else if("ex" in D){const on=b.getAttribute("aria-expanded")!=="true";b.setAttribute("aria-expanded",on);$("#"+CSS.escape(b.getAttribute("aria-controls"))).inert=!on}
    else if("t" in D){const w=b.closest("[data-tabs]");$$("[data-t]",w).forEach(x=>x.setAttribute("aria-pressed",x.dataset.t===D.t));$$(".pane",w).forEach((x,i)=>x.hidden=i!=D.t)}
    else if("pick" in D){b.setAttribute("aria-pressed",b.getAttribute("aria-pressed")!=="true");const a=$$("[data-pick]"),on=a.filter(x=>x.getAttribute("aria-pressed")==="true"),sum=on.reduce((s,x)=>s+ +x.dataset.pick,0),from=on.some(x=>/From/.test(x.textContent));root.style.setProperty("--fill",.12+.88*on.length/a.length);const t=$("[data-tot]");if(t)t.textContent=on.length?`${on.length} chosen, ${from?"from ":""}$${sum.toLocaleString("en-CA")}`:"Tap what you want to add it."}
    else if("mv" in D){const[sl,k]=slides(),i=Math.max(0,Math.min(k.length-1,at()+ +D.mv));sl.scrollTo({left:k[i].offsetLeft+k[i].offsetWidth/2-sl.clientWidth/2,behavior:calm?"auto":"smooth"})}
    else if("go" in D)$(`[data-id="${D.go}"]`)?.scrollIntoView({behavior:calm?"auto":"smooth",block:"start"});
    else if("swap" in D){const im=$("img",b);$$("[data-swap]").forEach(x=>x.setAttribute("aria-pressed",x===b));show(im.src,im.alt);const r=$("[data-stage]").getBoundingClientRect();if(r.top<0||r.top>innerHeight-140)$("[data-stage]").scrollIntoView({behavior:calm?"auto":"smooth",block:"center"})}
    else if("flip" in D)$(".cd",b.closest("[data-flipbox]")).classList.toggle("fl");
    else if("seg" in D)seg(+D.seg);
    else if("play" in D){const on=b.getAttribute("aria-pressed")!=="true";b.setAttribute("aria-pressed",on);b.setAttribute("aria-label",on?"Pause the slideshow":"Play the slideshow");clearInterval(timer);if(on)timer=setInterval(()=>root.isConnected?seg(+(root.dataset.at||0)+1):clearInterval(timer),1900)}
    else if("pad" in D)step(b.closest("[data-tabs]"),+D.pad);
    else if("act" in D)$(".pane:not([hidden]) [data-ask]",b.closest("[data-tabs]"))?.click();
    else if("lamp" in D){const on=b.getAttribute("aria-pressed")!=="true";b.setAttribute("aria-pressed",on);b.textContent=on?"Pull for night":"Pull for day";b.closest(".x").classList.toggle("day",on)}
    else if("peel" in D)b.setAttribute("aria-pressed",b.parentElement.classList.toggle("pl"));
    else if("grow" in D){const g=b.closest("[data-grid]"),ks=[...g.children],was=ks.map(k=>k.getBoundingClientRect()),me=b.parentElement,on=!me.classList.contains("op");$$(".op",g).forEach(k=>{k.classList.remove("op");$("[data-grow]",k).setAttribute("aria-expanded",false)});if(on)me.classList.add("op");b.setAttribute("aria-expanded",on);if(!calm)ks.forEach((k,i)=>{k.getAnimations().forEach(a=>a.cancel());k.style.animation="none";const r=k.getBoundingClientRect(),w=was[i];if(r.left!==w.left||r.top!==w.top||r.width!==w.width||r.height!==w.height)k.animate([{transformOrigin:"0 0",transform:`translate(${w.left-r.left}px,${w.top-r.top}px) scale(${w.width/r.width},${w.height/r.height})`},{transformOrigin:"0 0",transform:"none"}],{duration:480,easing:"cubic-bezier(.2,1,.3,1)"})})}
    else if("win" in D){const w=$(`[data-w="${D.win}"]`);w.hidden=false;w.style.zIndex=++front}
    else if("shut" in D)b.closest("[data-w]").hidden=true;
    else if("ink" in D){$$("[data-ink]").forEach(x=>x.setAttribute("aria-pressed",x===b));ink=D.ink}
    else if("wipe" in D){const c=$("[data-spray]");c.getContext("2d").clearRect(0,0,c.width,c.height)}
    else if("day" in D){$$("[data-day]").forEach(x=>x.setAttribute("aria-pressed",x===b));day=D.day;$("[data-dayout]").textContent=`${day} is circled. Choose a service to ask about it.`}
  });
  root.addEventListener("keydown",e=>{const w=e.target.closest("[data-keys]"),n={ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1}[e.key];if(w&&n){e.preventDefault();step(w,n)}});
  /* windows: tap to bring forward, drag by the title bar */
  root.addEventListener("pointerdown",e=>{const w=e.target.closest("[data-w]");if(!w)return;w.style.zIndex=++front;if(!e.target.closest("[data-bar]")||e.target.closest("button"))return;const p=w.offsetParent.getBoundingClientRect(),r=w.getBoundingClientRect();hold={w,p,x:e.clientX-r.left,y:e.clientY-r.top};e.target.setPointerCapture(e.pointerId)});
  root.addEventListener("pointermove",e=>{if(!hold)return;const{w,p,x,y}=hold;Object.assign(w.style,{right:"auto",bottom:"auto",width:w.offsetWidth+"px",left:Math.max(80-w.offsetWidth,Math.min(p.width-80,e.clientX-p.left-x))+"px",top:Math.max(0,Math.min(p.height-110,e.clientY-p.top-y))+"px"})});
  ["pointerup","pointercancel"].forEach(t=>root.addEventListener(t,()=>hold=null));
  const wall=$("[data-spray]");if(wall){const c=wall.getContext("2d");let on=false;const size=()=>{wall.width=wall.clientWidth;wall.height=wall.clientHeight};size();new ResizeObserver(()=>{if(wall.width!==wall.clientWidth)size()}).observe(wall);
    const puff=e=>{const r=wall.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;c.fillStyle=ink;for(let i=0;i<70;i++){const a=Math.random()*6.283,d=Math.random()**.7*26;c.globalAlpha=.25+Math.random()*.55;c.fillRect(x+Math.cos(a)*d,y+Math.sin(a)*d,2.4,2.4)}c.globalAlpha=.3;c.beginPath();c.arc(x,y,13,0,7);c.fill();if(Math.random()<.04){c.globalAlpha=.85;c.fillRect(x,y,4,30+Math.random()*70)}c.globalAlpha=1};
    wall.addEventListener("pointerdown",e=>{on=true;wall.setPointerCapture(e.pointerId);puff(e)});wall.addEventListener("pointermove",e=>on&&(e.getCoalescedEvents?.()||[e]).forEach(puff));["pointerup","pointercancel"].forEach(t=>wall.addEventListener(t,()=>on=false))}
  root.addEventListener("submit",e=>{e.preventDefault();const f=e.target;f.innerHTML="<p role=\"status\">Thank you. This is a sample page, so nothing was sent.</p>"});
  /* countdown to the next first of January */
  const cd=$("[data-count]");if(cd){const tick=()=>{const n=new Date(),t=Math.max(0,Math.floor((new Date(n.getFullYear()+1,0,1)-n)/1000));[["d",Math.floor(t/86400)],["h",Math.floor(t/3600)%24],["m",Math.floor(t/60)%60],["s",t%60]].forEach(([k,v])=>{const e=$(`[data-u="${k}"]`,cd),q=String(v).padStart(2,"0");if(e.textContent!==q){e.textContent=q;if(!calm)e.animate([{transform:"rotateX(80deg)"},{transform:"none"}],{duration:320,easing:"ease-out"})}})};tick();const iv=setInterval(()=>root.isConnected?tick():clearInterval(iv),1000)}
  /* particle layer: one canvas behind the page, one behaviour per artwork */
  const fc=$("[data-fx]");if(fc){const c=fc.getContext("2d"),k=fc.dataset.fx,R=Math.random,S=(a,b)=>a+R()*(b-a),col=getComputedStyle(fc).color;let W=0,H=0,q=[],bolts=[],last=0,due=900,mx=-9e3,my=-9e3;
    const seed=(o,any)=>{const a=S(0,6.283);o.a=S(.35,1);o.t=S(0,99);o.r=S(.7,2.2);o.life=0;
      if(k==="powder"){const d=any?S(20,Math.max(W,H)*.7):S(20,90),v=S(.15,.7);Object.assign(o,{x:W*.5+Math.cos(a)*d,y:H*.35+Math.sin(a)*d,vx:Math.cos(a)*v,vy:Math.sin(a)*v})}
      else if(k==="splash")Object.assign(o,{x:any?S(0,W):W*S(.3,.7),y:any?S(0,H):H*.35,vx:S(-2.4,2.4),vy:S(-5,-1),r:S(1.6,6),n:0});
      else if(k==="volt")Object.assign(o,{x:S(0,W),y:S(0,H),vx:S(-.5,.5),vy:S(-.5,.5),r:S(3,9)});
      else if(k==="ember")Object.assign(o,{x:S(0,W),y:any?S(0,H):H+8,vx:S(-.25,.25),vy:S(-1.7,-.4)});
      else if(k==="vortex")Object.assign(o,{an:a,d:S(.12,1)**.7,vx:0,vy:0});
      else if(k==="mesh")Object.assign(o,{x:S(0,W),y:S(0,H),vx:S(-.3,.3),vy:S(-.3,.3),r:S(1.2,2.4)});
      else if(k==="silk")Object.assign(o,{x:any?S(0,W):-10,y:S(0,H),h:[],vx:0,vy:0});
      else if(k==="jelly")Object.assign(o,{x:S(0,W),y:any?S(0,H):H+14,vx:0,vy:S(-.8,-.2),r:R()<.3?S(4,10):S(.8,2)});
      else if(k==="bloom")Object.assign(o,{x:S(0,W),y:any?S(0,H):-20,vx:S(-.2,.3),vy:S(.3,1),r:S(4,12),an:a,va:S(-.02,.02)});return o};
    const fill=()=>{const n=Math.min(k==="mesh"?64:k==="silk"?46:k==="bloom"?34:k==="splash"?46:k==="vortex"?260:150,Math.round(W*H/(k==="vortex"?1500:k==="mesh"||k==="silk"?6500:k==="bloom"||k==="splash"?9500:2600)));q=Array.from({length:n},()=>seed({},1))};
    const dot=(x,y,r)=>{c.beginPath();c.arc(x,y,r,0,6.283);c.fill()};
    const frame=(dt,ts)=>{const s=dt/16.7;c.clearRect(0,0,W,H);c.fillStyle=c.strokeStyle=col;c.lineCap="round";
      if(k==="dots"){const g=22;for(let y=g/2,j=0;y<H+g;y+=g,j++)for(let x=(j%2)*g/2;x<W+g;x+=g){const d=Math.hypot(x-mx,y-my),w=Math.sin(x*.012+ts*.0009)+Math.sin(y*.015-ts*.0011+x*.004),r=Math.max(0,w-.35)*3.1*Math.min(1,d/130);if(r>.3){c.globalAlpha=.4;dot(x,y,r)}}}
      if(k==="mesh"){c.lineWidth=1;q.forEach((o,i)=>{for(let j=i+1;j<q.length;j++){const d=Math.hypot(o.x-q[j].x,o.y-q[j].y);if(d<105){c.globalAlpha=(1-d/105)*.42;c.beginPath();c.moveTo(o.x,o.y);c.lineTo(q[j].x,q[j].y);c.stroke()}}const d=Math.hypot(o.x-mx,o.y-my);if(d<170){c.globalAlpha=(1-d/170)*.9;c.beginPath();c.moveTo(o.x,o.y);c.lineTo(mx,my);c.stroke()}})}
      for(let i=q.length-1;i>=0;i--){const o=q[i];o.t+=.03*s;if(o.pop){o.life+=dt;if(o.life>1300){q.splice(i,1);continue}o.vx*=.965;o.vy=o.vy*.965+(k==="splash"||k==="bloom"?.09:k==="ember"||k==="jelly"?-.05:0)*s;o.x+=o.vx*s;o.y+=o.vy*s;c.globalAlpha=(1-o.life/1300)*.95;if(k==="bloom"){c.beginPath();c.ellipse(o.x,o.y,o.r*2,o.r,o.t*2,0,6.283);c.fill()}else dot(o.x,o.y,o.r);continue}
        if(k==="powder"){o.x+=o.vx*s;o.y+=o.vy*s;c.globalAlpha=o.a*.7;dot(o.x,o.y,o.r*.8);if(o.x<-9||o.x>W+9||o.y<-9||o.y>H+9)seed(o)}
        else if(k==="splash"){o.vy+=.11*s;o.x+=o.vx*s;o.y+=o.vy*s;if(o.y>H-o.r){o.y=H-o.r;o.vy*=-.55;o.vx*=.8;o.n++}c.globalAlpha=.85;c.beginPath();c.ellipse(o.x,o.y,o.r,o.r*Math.min(1.7,1+Math.abs(o.vy)*.06),0,0,6.283);c.fill();if(o.n>6||o.x<-20||o.x>W+20)seed(o)}
        else if(k==="volt"){o.x+=o.vx*s;o.y+=o.vy*s;c.globalAlpha=(.5+.5*Math.sin(o.t*5))*o.a*.8;c.lineWidth=1.2;c.beginPath();c.moveTo(o.x-o.r,o.y);c.lineTo(o.x-o.r*.2,o.y-o.r*.45);c.lineTo(o.x+o.r*.1,o.y+o.r*.4);c.lineTo(o.x+o.r,o.y-o.r*.1);c.stroke();if(R()<.004*s)seed(o,1)}
        else if(k==="ember"){o.x+=(o.vx+Math.sin(o.t*1.7)*.35)*s;o.y+=o.vy*s;c.globalAlpha=Math.max(.08,Math.min(1,o.y/H+.25)*o.a*(.7+.3*Math.sin(o.t*9)));dot(o.x,o.y,o.r);if(o.y<-8)seed(o)}
        else if(k==="vortex"){o.an+=.0032/(o.d+.16)*s;const M=Math.max(W*.62,H*.42)*o.d,x=Math.cos(o.an)*M,y=Math.sin(o.an)*M*.5;c.globalAlpha=o.a*.8;dot(W*.5+x*.88+y*.5,H*.46-x*.47+y*.88,o.r*.7)}
        else if(k==="mesh"){o.x+=o.vx*s;o.y+=o.vy*s;if(o.x<0||o.x>W)o.vx*=-1;if(o.y<0||o.y>H)o.vy*=-1;c.globalAlpha=.9;dot(o.x,o.y,o.r)}
        else if(k==="silk"){const g=Math.sin(o.y*.006+ts*.00016)*1.1+Math.cos(o.x*.005-ts*.00012)*.9;o.x+=(Math.cos(g)+.25)*1.1*s;o.y+=Math.sin(g)*1.1*s;o.h.push(o.x,o.y);if(o.h.length>110)o.h.splice(0,o.h.length-110);c.lineWidth=o.r*.7;c.globalAlpha=o.a*.5;c.beginPath();c.moveTo(o.h[0],o.h[1]);for(let j=2;j<o.h.length;j+=2)c.lineTo(o.h[j],o.h[j+1]);c.stroke();if(o.x>W+60||o.y<-60||o.y>H+60)seed(o)}
        else if(k==="jelly"){o.x+=Math.sin(o.t)*.4*s;o.y+=o.vy*s;c.globalAlpha=o.a*.7;if(o.r>3){c.lineWidth=1.3;c.beginPath();c.arc(o.x,o.y,o.r,0,6.283);c.stroke();c.beginPath();c.arc(o.x,o.y,o.r*.6,3.5,4.6);c.stroke()}else dot(o.x,o.y,o.r);if(o.y<-14)seed(o)}
        else if(k==="bloom"){o.x+=(o.vx+Math.sin(o.t)*.5)*s;o.y+=o.vy*s;o.an+=o.va*s;const f=Math.abs(Math.cos(o.t*.8))*.7+.25;c.save();c.translate(o.x,o.y);c.rotate(o.an);c.beginPath();c.moveTo(-o.r*1.6,0);c.quadraticCurveTo(0,-o.r*1.5*f,o.r*1.6,0);c.quadraticCurveTo(0,o.r*1.5*f,-o.r*1.6,0);c.globalAlpha=.24;c.fill();c.globalAlpha=.8;c.lineWidth=1;c.stroke();c.restore();if(o.y>H+24)seed(o)}}
      if(k==="volt"){due-=dt;if(due<0){due=S(1400,3200);let x=S(W*.2,W),y=0;const b=[x,y];while(y<H*.75){x+=S(-34,24);y+=S(14,40);b.push(x,y)}bolts.push({b,l:0})}bolts=bolts.filter(o=>(o.l+=dt)<420);bolts.forEach(o=>{c.globalAlpha=(1-o.l/420)*.8;c.lineWidth=1.6;c.beginPath();c.moveTo(o.b[0],o.b[1]);for(let j=2;j<o.b.length;j+=2)c.lineTo(o.b[j],o.b[j+1]);c.stroke()})}
      c.globalAlpha=1};
    const still=()=>{for(let i=0;i<70;i++)frame(16.7,i*16.7)};
    const size=()=>{const w=fc.clientWidth,h=fc.clientHeight;if(!w||!h||w===W&&Math.abs(h-H)<2)return;W=w;H=h;const z=Math.min(devicePixelRatio||1,1.6);fc.width=W*z;fc.height=H*z;c.setTransform(z,0,0,z,0,0);fill();if(k==="silk")for(let i=0;i<50;i++)frame(16.7,i*16.7);if(calm)still()};
    size();const ro=new ResizeObserver(()=>fc.isConnected?size():ro.disconnect());ro.observe(fc);
    const at2=e=>{const r=fc.getBoundingClientRect(),z=r.width/W||1;mx=(e.clientX-r.left)/z;my=(e.clientY-r.top)/z};
    if(!calm){root.addEventListener("pointermove",at2,{passive:true});root.addEventListener("pointerleave",()=>mx=my=-9e3);
      root.addEventListener("pointerdown",e=>{if(!fc.isConnected)return;at2(e);if(k==="dots"||q.length>340)return;for(let i=0;i<34;i++){const a=S(0,6.283),v=S(1,7);q.push({x:mx,y:my,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:S(1,k==="splash"||k==="bloom"?5:2.6),t:0,life:0,pop:1})}});
      const loop=ts=>{if(!fc.isConnected)return;const dt=Math.min(50,ts-(last||ts-16));last=ts;if(W)frame(dt,ts);requestAnimationFrame(loop)};requestAnimationFrame(loop)}}
  const[sl]=slides();if(sl)sl.addEventListener("scroll",()=>{const i=at();$$(".bars i").forEach((b,k)=>b.classList.toggle("on",k<=i))},{passive:true});
}

;window.CANOPY_CSS="\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n/*END-FONTS*/\n.pf{container:pf/inline-size;position:relative;--pg:100svh;--dk:0px}.pf:has(>.fl-bb){--dk:72px}\n.x{--vh:calc(var(--pg) - var(--dk));position:relative;min-height:var(--vh);overflow:clip;isolation:isolate}\n:where(.x),:where(.x) :where(*),:where(.x) :where(*)::before,:where(.x) :where(*)::after{box-sizing:border-box}\n:where(.x){display:flow-root;font-size:17px;line-height:1.45;-webkit-font-smoothing:antialiased}\n:where(.x) :where(h1,h2,h3,p,dl,dd,dt,ul,ol,figure){margin:0;padding:0}\n:where(.x) :where(h1,h2,h3){font-size:inherit;font-weight:inherit}\n:where(.x) :where(img){display:block;width:100%;height:100%;object-fit:cover}\n:where(.x) :where(button){appearance:none;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer;padding:0;min-height:44px;letter-spacing:inherit}\n.so{position:relative;z-index:1;padding:16px 12px 20px;font-size:16px}\n.si{display:grid;grid-template-columns:repeat(5,minmax(48px,68px));justify-content:center;gap:4px}\n.so-i,.tl-i{appearance:none;border:0;background:none;color:inherit;font:600 16px/1.2 inherit;font-family:inherit;font-weight:600;font-size:16px;display:flex;align-items:center;justify-content:center;gap:10px;min-height:48px;border-radius:8px;cursor:pointer;text-decoration:none;padding:0;transition:translate .2s,opacity .2s}.so-i:hover,.tl-i:hover{translate:0 -3px;opacity:.8}.so-i:focus-visible,.tl-i:focus-visible{outline:3px solid currentColor;outline-offset:2px}\n.so svg{width:25px;height:25px;fill:currentColor;flex:none}.so svg.ln{fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}.si span{display:none}.si.nm{grid-template-columns:repeat(2,minmax(0,190px))}.si.nm .so-i{justify-content:flex-start;padding:0 14px}.si.nm span{display:inline}\n.tbar{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;max-width:900px;margin:0 auto 12px}.tl-i{padding:0 18px;box-shadow:inset 0 0 0 1.5px currentColor}.tl-i svg{width:22px;height:22px}\n.so.gp{height:92px;min-height:92px;padding:0;box-sizing:border-box}.so.gp~.so.gp{display:none}\n.sofl{position:sticky;height:0;z-index:60;font-size:16px}.fl-left,.fl-right{top:50%}.fl-bt{top:0}.fl-bb{bottom:0}.sofl svg{width:23px;height:23px;fill:currentColor;flex:none}.sofl svg.ln{fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.sofl .no,.sofl.on .mk,.sofl.two .mk{display:none}.sofl:is(.on,.two) .no{display:block}\n.flhd,.flhb{appearance:none;border:0;padding:0;cursor:pointer;background:none;color:inherit}.sofl :focus-visible{outline:3px solid currentColor;outline-offset:2px}\n.flhd{position:absolute;top:-32px;width:44px;height:64px;transition:transform .35s cubic-bezier(.2,.9,.3,1)}.flhd i{position:absolute;top:4px;bottom:4px;width:30px;display:grid;place-items:center}.flhd svg{width:19px;height:19px}.fl-right .flhd{right:0}.fl-left .flhd{left:0}.fl-right .flhd i{right:0;border-radius:12px 0 0 12px}.fl-left .flhd i{left:0;border-radius:0 12px 12px 0}\n.flpn{--w:54px;position:absolute;top:0;translate:0 -50%;width:var(--w);max-height:calc(var(--pg) - 40px);overflow-y:auto;scrollbar-width:none;box-sizing:border-box;padding:5px;visibility:hidden;opacity:0;transition:transform .35s cubic-bezier(.2,.9,.3,1),opacity .2s,visibility 0s .35s}.flpn.nm{--w:190px}.fl-right .flpn{right:0;border-radius:16px 0 0 16px;clip-path:inset(-40px 0 -40px -40px);transform:translateX(24px)}.fl-left .flpn{left:0;border-radius:0 16px 16px 0;clip-path:inset(-40px -40px -40px 0);transform:translateX(-24px)}\n.sofl.on .flpn{visibility:visible;opacity:1;transform:none;transition-delay:0s}.fl-right.on .flhd{transform:translateX(calc(var(--e,54px)*-1))}.fl-left.on .flhd{transform:translateX(var(--e,54px))}.sofl:has(.flpn.nm){--e:190px}.flpn .so-i{width:44px;min-height:44px}.flpn span{display:none}.flpn.nm .so-i{width:100%;justify-content:flex-start;padding:0 12px}.flpn.nm span{display:inline}.fl-left .flpn .so-i:hover,.fl-right .flpn .so-i:hover{translate:0}\n.flbl{position:absolute;left:50%;width:60px;height:60px;margin-left:-30px;transition:transform .42s cubic-bezier(.3,1.2,.4,1)}.fl-bt .flbl{top:16px}.fl-bb .flbl{bottom:16px}.fl-bt.on .flbl{transform:translateY(calc(var(--R) + 4px))}.fl-bb.on .flbl{transform:translateY(calc(var(--R)*-1 - 4px))}\n.flhb{position:relative;z-index:2;width:60px;height:60px;border-radius:50%;display:grid;place-items:center;transition:rotate .42s}.sofl.on .flhb{rotate:90deg}\n.flbl .so-i{position:absolute;left:4px;top:4px;width:52px;height:52px;min-height:0;border-radius:50% 50% 50% 10%;visibility:hidden;opacity:0;transform:rotate(calc(var(--a) - 150deg)) translateY(0) rotate(-45deg) scale(.2);transition:transform .4s cubic-bezier(.25,1.35,.45,1) var(--i),opacity .2s var(--i),visibility 0s .5s}.sofl.on .flbl .so-i{visibility:visible;opacity:1;transform:rotate(var(--a)) translateY(calc(var(--r)*-1)) rotate(-45deg);transition-delay:var(--i),var(--i),0s}.flbl .so-i svg{rotate:calc(45deg - var(--a))}.flbl span{display:none}.flbl .so-i:hover,.flbl .so-i:focus-visible{translate:0;opacity:1;scale:1.12}\n.sofl svg.mk{width:27px;height:27px;stroke-width:1.6}.flhb svg.mk{width:38px;height:38px}\n.bl-flower .flhb,.bl-dome .flhb,.bl-branch .flhb,.bl-tray .flhb{width:72px;height:72px;margin:-6px;color:#f2ffd9;isolation:isolate}\n.flhb::before,.flhb::after{content:\"\";position:absolute;inset:0;border-radius:50%;z-index:-2;background:conic-gradient(#c6f06b,var(--c1),#7ee8ff,#fff3b0,var(--c1),#8dffc4,#c6f06b);animation:cn-turn 9s linear infinite}.flhb::after{z-index:-3;inset:-9px;filter:blur(13px);opacity:.75;animation:cn-turn 14s linear infinite reverse,cn-breath 4.5s ease-in-out infinite}\n.orb{position:absolute;inset:3px;border-radius:50%;z-index:-1;overflow:hidden;background:radial-gradient(circle at 50% 118%,#c6f06bb3,transparent 46%),radial-gradient(circle at 50% 45%,#1c6a48,#083222 58%,#03150e);box-shadow:inset 0 0 0 1px #ffffff40,inset 0 -7px 14px #9dffb859,inset 0 9px 14px #ffffff26}.orb::before{content:\"\";position:absolute;left:15%;right:22%;top:5%;height:34%;border-radius:50%;background:linear-gradient(#ffffffb8,#ffffff05);rotate:-14deg}.orb::after{content:\"\";position:absolute;inset:-60%;background:linear-gradient(115deg,transparent 45%,#ffffff8c 50%,transparent 55%);animation:cn-glint 6s ease-in-out infinite}\n.flhb svg.mk{filter:drop-shadow(0 0 5px #c6f06b)}.flhb svg.mk circle{transform-origin:50% 50%;stroke-dasharray:4 1.2;transform-box:fill-box;stroke-linecap:butt}.flhb svg.mk circle:nth-child(1){stroke-dasharray:60 5 4 3.3;animation:cn-turn 16s linear infinite}.flhb svg.mk circle:nth-child(2){stroke-dasharray:36 3 2 3;animation:cn-turn 11s linear infinite reverse}.flhb svg.mk circle:nth-child(3){stroke-dasharray:none;animation:cn-core 3s ease-in-out infinite}\n.rip{position:absolute;inset:0;border-radius:50%;border:2px solid var(--c1);opacity:0;pointer-events:none}.sofl.on .rip{animation:cn-rip 1s cubic-bezier(.1,.6,.3,1) both}.sofl.on .rip+.rip{animation-delay:.16s;border-color:#c6f06b}.flhb:hover{scale:1.08}.flhb:active{scale:.93}.flhb{transition:rotate .42s,scale .25s cubic-bezier(.3,1.8,.5,1)}.sofl.on .flhb svg.no{width:30px;height:30px}\n@keyframes cn-turn{to{transform:rotate(360deg)}}@keyframes cn-breath{50%{opacity:.4}}@keyframes cn-glint{0%,55%{translate:-60% 0}90%,to{translate:60% 0}}@keyframes cn-core{50%{transform:scale(1.35)}}@keyframes cn-rip{from{opacity:.9;transform:none}to{opacity:0;transform:scale(3.4)}}\n@media(prefers-reduced-motion:reduce){.flhb::before,.flhb::after,.orb::after,.flhb svg circle,.rip{animation:none!important}}\n.bl-dome .so-i,.bl-branch .so-i,.bl-tray .so-i{border-radius:50%;transform:translate(0,0) scale(.2)}.bl-tray .so-i{border-radius:14px}.sofl.on:is(.bl-dome,.bl-branch,.bl-tray) .so-i{transform:translate(var(--x),var(--y))}.bl-dome .so-i svg,.bl-branch .so-i svg,.bl-tray .so-i svg{rotate:none}\n.bl-branch .so-i:nth-of-type(odd){border-radius:50% 50% 50% 8%}.bl-branch .so-i:nth-of-type(even){border-radius:50% 50% 8% 50%}.bl-branch .flbl::before,.bl-tray .flbl::before{content:\"\";position:absolute;z-index:-1;left:50%;transform-origin:50% 0;transition:transform .4s cubic-bezier(.2,.9,.3,1);pointer-events:none}.fl-bb .flbl::before{transform-origin:50% 100%}.bl-branch .flbl::before{width:5px;margin-left:-2.5px;border-radius:3px;height:calc(var(--H) + 20px);background:var(--ln);transform:scaleY(0)}.sofl.on.bl-branch .flbl::before{transform:none}.fl-bb.bl-branch .flbl::before{bottom:30px}.fl-bt.bl-branch .flbl::before{top:30px}\n.bl-tray .flbl::before{width:var(--W);height:var(--H);margin-left:calc(var(--W)/-2);border-radius:24px;background:var(--pn);box-shadow:0 12px 34px #0006,inset 0 0 0 1.5px var(--ln);transform:scale(.15);opacity:0}.sofl.on.bl-tray .flbl::before{transform:none;opacity:1}.fl-bb.bl-tray .flbl::before{bottom:75px}.fl-bt.bl-tray .flbl::before{top:75px}\n.cp[data-pl]{--g:currentColor;width:100%}.cp-h{display:flex;align-items:center;gap:14px}.cp .cp-b{appearance:none;flex:none;width:58px;height:58px;min-height:58px;border:2px solid;border-radius:50%;background:none;color:inherit;position:relative;cursor:pointer;padding:0;display:block}.cp .cp-x{width:46px;height:46px;min-height:46px;border-color:transparent}.cp-b::before{content:\"\";position:absolute;inset:32%;left:36%;background:currentColor;clip-path:polygon(0 0,100% 50%,0 100%)}.on .cp-b:not(.cp-x)::before{left:32%;clip-path:polygon(0 0,34% 0,34% 100%,66% 100%,66% 0,100% 0,100% 100%,66% 100%,66% 0,34% 0,34% 100%,0 100%)}.cp-x::before{clip-path:polygon(0 0,70% 45%,70% 0,100% 0,100% 100%,70% 100%,70% 55%,0 100%)}.cp-n{flex:1;min-width:0}.cp-n b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;line-height:1.15;font-size:20px}.cp-n>span{display:flex;gap:10px;align-items:center;font-size:15px}.cp input{flex:1;min-width:0;height:28px;margin:0;accent-color:currentColor;background:none}.cp ol{list-style:none;margin:12px 0 0;padding:0}.cp li{border-top:1px solid}.cp li button,.so.mr .cp li button{appearance:none;border:0;background:none;color:inherit;font:inherit;cursor:pointer;display:grid;grid-template-columns:26px 1fr auto;gap:0 8px;align-items:center;width:100%;min-height:50px;padding:8px 4px;text-align:left}.cp li b,.cp li i,.cp li small{font-size:17px;font-style:normal;grid-column:auto;font-weight:500}.cp li small{font-size:15px}.cp li [aria-pressed=true] b{font-weight:800;text-decoration:underline;text-underline-offset:4px}.so.mr .cp-b{display:block;border:2px solid;padding:0}.so.mr .cp-x{border-color:transparent}\n.askd:has(.rs){max-height:calc(100dvh - 24px);overflow:auto}.rs .yn{display:grid;grid-template-columns:1fr 1fr;gap:8px}.askd .rs .yn button{padding:8px;line-height:1.2}.rs [data-yes]{display:grid;gap:10px}.rs [data-yes][hidden]{display:none}.rs fieldset{border:1px solid #777;border-radius:6px;padding:4px 12px;margin:0}.rs legend{font-weight:600;padding:0 4px}.rs .ck{display:flex;align-items:center;gap:10px;min-height:44px}.rs .ck input{width:22px;height:22px;margin:0;flex:none;accent-color:#141414}\n@media(prefers-reduced-motion:reduce){.bl-branch .flbl::before,.bl-tray .flbl::before{transition:none!important}.flhd,.flpn,.flbl,.flhb,.flbl .so-i{transition:none!important}}\n.so.mr{display:grid;gap:0;justify-content:center;grid-template-columns:minmax(0,760px);padding:26px 22px;min-height:0;font-size:18px;line-height:1.35}.so.mr button{appearance:none;border:0;border-top:1px solid;background:none;color:inherit;font:inherit;text-align:left;display:grid;grid-template-columns:1fr auto;gap:3px 16px;padding:15px 0;cursor:pointer}.so.mr b{font-weight:600}.so.mr i{font-style:normal}.so.mr small{grid-column:1/-1;font-size:16px}.so.mr button:hover{opacity:.75}\n.cfog{position:absolute;inset:0;z-index:-1;overflow:hidden;pointer-events:none}.cfog::before,.cfog::after{content:\"\";position:absolute;inset:0 -60%;background:radial-gradient(38% 30% at 22% 24%,var(--fog),transparent),radial-gradient(44% 26% at 70% 52%,var(--fog),transparent),radial-gradient(50% 34% at 40% 88%,var(--fog),transparent);background-size:100% 760px;animation:fogdrift 46s ease-in-out infinite alternate}.cfog::after{background-position:0 330px;animation-duration:71s;animation-direction:alternate-reverse}\n@keyframes fogdrift{from{transform:translateX(-22%)}to{transform:translateX(22%)}}\n:where(.x a.lk,.x .ic a){color:inherit;text-decoration:none}:where(.x .lk){min-height:48px;cursor:pointer}:where(.x .ar){flex:none}\n:where(.x .ic){display:flex;flex-wrap:wrap;gap:4px}:where(.x .ic a,.x .ic button){display:grid;place-items:center;width:46px;height:46px;border-radius:50%}:where(.x .ic svg){width:23px;height:23px;fill:currentColor}\n:where(.x .sv){display:flex;flex-wrap:wrap;gap:8px}:where(.x .sv button){min-height:48px;padding:0 18px;font-weight:700;font-size:16px;box-shadow:inset 0 0 0 1.5px currentColor}:where(.x .sv [role=status]){flex:1 0 100%;font-size:15px}:where(.x .sv [role=status]:empty){display:none}\n.so.mr a{display:grid;color:inherit;text-decoration:none;border-top:1px solid;padding:14px 0}.so.mr .lk{grid-template-columns:1fr auto}.so.mr .lk small{grid-row:2}.askd .qrb{background:#fff;padding:6px;margin:12px 0}.askd .qrb svg{display:block;width:100%;max-width:300px;margin:auto}\n@container pf (min-width:820px){.so{min-height:var(--si);display:flex;flex-direction:column;justify-content:center;padding:0 20px}.si{grid-template-columns:repeat(10,58px)}.si.nm{grid-template-columns:repeat(5,minmax(0,190px))}.x:has(+.so),.so+.x{--vh:calc(var(--pg) - var(--so))}}\n@media(prefers-reduced-motion:reduce){.cfog::before,.cfog::after{animation:none}}\n:where(.x) :where([hidden]){display:none!important}\n.x :focus-visible{outline:3px solid currentColor;outline-offset:3px}\n@keyframes up{from{opacity:0;transform:translateY(26px)}}\n@keyframes unroll{from{transform:scaleY(0)}}\n@keyframes pop{from{opacity:0;transform:scale(.6)}70%{transform:scale(1.05)}}\n@keyframes spring{from{opacity:0;transform:scale(.3)}65%{transform:scale(1.1)}}\n@keyframes drift{to{transform:scale(1.14) translate(-2%,2%)}}\n@keyframes drop{from{opacity:0;transform:translateY(-70px)}}\n@keyframes line{from{transform:scaleX(0)}}\n@keyframes line-y{from{clip-path:inset(0 0 100% 0)}}\n@keyframes rise{from{transform:translateY(108%)}}\n@keyframes left{from{opacity:0;transform:translateX(-60px)}}\n@keyframes right{from{opacity:0;transform:translateX(60px)}}\n@keyframes media{from{transform:scale(1.18)}}\n@keyframes deal{from{opacity:0;transform:translateY(60px) rotate(-7deg)}}\n@keyframes pan{to{transform:translateY(-12%)}}\n@keyframes panx{from{transform:none}to{transform:translateX(calc(-100% + 100cqw))}}\n@keyframes grow{from{opacity:0;transform:scale(.7)}}\n@keyframes grow-y{from{transform:scaleY(.08)}}\n@keyframes sway{from{transform:rotate(-1.6deg)}to{transform:rotate(1.6deg)}}\n@keyframes swing{0%,100%{transform:rotate(-3.5deg)}50%{transform:rotate(3.5deg)}}\n@keyframes fog{to{background-position-x:200%}}\n@keyframes breathe{50%{opacity:.55}}\n@keyframes breath{0%,100%{transform:scale(.72)}45%,55%{transform:none}}\n@keyframes door{from{transform:rotateY(0)}to{transform:rotateY(var(--r))}}\n@keyframes wave{to{background-position-x:24px}}\n@keyframes bob{50%{transform:translateY(-9px)}}\n@keyframes tick{to{transform:translateX(-50%)}}\n@keyframes reel{to{transform:translateX(-50%)}}\n@keyframes stamp{from{opacity:0;transform:scale(1.5)}}\n@keyframes unfold{from{transform:perspective(900px) rotateX(-88deg);opacity:0}}\n@keyframes write{to{clip-path:inset(0 -10% 0 0)}}\n@keyframes flap{from{transform:rotateX(-90deg);opacity:0}}\n@keyframes flap-down{from{transform:perspective(1400px) rotateX(-80deg);opacity:0}}\n@keyframes zoomout{from{transform:scale(1.2)}}\n@keyframes spin-in{from{transform:rotate(-200deg) scale(.1);opacity:0}}\n@keyframes fall{to{transform:translateY(calc(var(--vh) + 40px)) rotate(420deg)}}\n@keyframes wob{25%{transform:rotate(-5deg) scale(1.05)}60%{transform:rotate(4deg)}}\n@keyframes lift{from{transform:translateY(90px);opacity:0}}\n@keyframes turn{to{transform:rotate(360deg)}}\n@keyframes scale-in{from{opacity:0;transform:scale(.5)}}\n@keyframes cur-l{from{transform:none}to{transform:translateX(-90%)}}\n@keyframes cur-r{from{transform:none}to{transform:translateX(90%)}}\n@keyframes slide-out{from{transform:translateY(46%)}}\n@keyframes flap-open{from{transform:none}to{transform:scaleY(0)}}\n@keyframes msg{from{opacity:0;transform:scale(.7) translateY(14px)}}\n@keyframes pin{from{opacity:0;transform:translateY(-80px) scale(1.15)}}\n@keyframes open{to{width:1.55em}}\n@keyframes light{from{opacity:0}}\n@keyframes punch{from{opacity:0;transform:scale(1.25)}}\n@keyframes type{to{width:26ch}}\n@keyframes appear{from{opacity:0}}\n@keyframes blink{50%{opacity:0}}\n@keyframes tilt{from{transform:rotateY(-13deg) rotateX(3deg)}to{transform:rotateY(13deg) rotateX(-3deg)}}\n@keyframes foil{from{transform:translateX(-45%)}60%,to{transform:translateX(45%)}}\n@keyframes dash{to{stroke-dashoffset:0}}\n@keyframes slide-disc{from{transform:none}to{transform:translateX(52%)}}\n@keyframes cloud{from{transform:translateX(-120px)}to{transform:translateX(calc(100cqw + 60px))}}\n@keyframes hop{50%{transform:translateY(-10px)}}\n@keyframes reveal{from{clip-path:inset(0 100% 0 0)}}\n@keyframes print{from{transform:translateY(-100%)}}\n@keyframes lights{0%,30%,45%{filter:brightness(.3)}38%{filter:brightness(.9)}}\n@keyframes pole{to{background-position-y:-102px}}\n@keyframes shine{0%,40%{transform:translateX(0)}80%,to{transform:translateX(150%)}}\n@keyframes gate-l{from{transform:none}to{transform:rotateY(-125deg)}}\n@keyframes gate-r{from{transform:none}to{transform:rotateY(125deg)}}\n@keyframes train-y{0%,8%{top:0}30%,38%{top:30%}60%,68%{top:58%}92%,to{top:calc(100% - 60px)}}\n@keyframes train-x{0%,8%{left:0}30%,38%{left:25%}60%,68%{left:50%}92%,to{left:calc(100% - 90px)}}\n@keyframes book{from{transform:translateY(100%)}}\n@keyframes open-book{from{opacity:0;transform:perspective(1200px) rotateX(-50deg)}}\n@keyframes k-turn{from{transform:rotateY(-88deg);opacity:.3}}\n@keyframes k-rise{from{transform:rotateX(-92deg)}}\n@keyframes k-moon{from{transform:translateY(180px);opacity:0}}\n@keyframes k-lid{to{transform:translateX(108%) rotate(4deg)}}\n@keyframes k-spin{from{transform:rotate(-180deg)}}\n@keyframes k-zoom{from{transform:scale(.25);opacity:.4}}\n@keyframes k-pan{from{transform:scale(1.14)}}\n@keyframes k-crt{0%{transform:scaleY(.01);filter:brightness(6)}55%{transform:none;filter:brightness(2)}}\n@keyframes k-spray{from{clip-path:inset(-20% 110% -20% -10%)}to{clip-path:inset(-20% -10% -20% -10%)}}\n@keyframes k-train{from{transform:translateX(1400px)}}\n@keyframes k-leaf{from{transform:translateY(-240px) rotate(-90deg);opacity:0}}\n@keyframes k-foil{to{background-position:100% 0}}\n@keyframes k-book{from{transform:translateY(80px) rotateY(-70deg);opacity:0}}\n.askd{border:0;padding:0;width:min(420px,calc(100vw - 32px));border-radius:10px;background:#fff;color:#141414;font:17px/1.45 system-ui,sans-serif;box-shadow:0 24px 70px #0007}\n.askd::backdrop{background:#0009}.askd>div{padding:22px}.askd h2{font-size:24px;line-height:1.15;margin:0 0 6px;font-weight:700}.askd p{margin:0 0 10px}.askd textarea{width:100%;box-sizing:border-box;min-height:92px;font:inherit;padding:10px;border:1px solid #777;border-radius:6px;margin:4px 0 12px}.askd menu{display:flex;gap:10px;padding:0;margin:0}.askd button{font:600 17px system-ui,sans-serif;min-height:48px;padding:0 20px;border-radius:6px;border:1px solid #141414;background:#fff;color:#141414;cursor:pointer}.askd button.y{background:#141414;color:#fff}\n@media (prefers-reduced-motion:reduce){.x,.x *,.x *::before,.x *::after{animation-duration:.01ms!important;animation-delay:0s!important;animation-iteration-count:1!important;transition-duration:.01ms!important}}\n\n.askd .bk{display:grid;gap:10px}.askd .bk p{margin:0}.askd .bk .mo{display:flex;align-items:center;justify-content:space-between}.askd .bk .mo button{padding:0 14px}.askd .bk .wk{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;text-align:center}.askd .bk .wk i{font-style:normal;font-size:14px;font-weight:600}.askd .bk .wk button{padding:0;min-height:44px;border-color:transparent;background:#eef0ec}.askd .bk .wk button:disabled{background:none;color:#696969;cursor:default;font-weight:400}.askd .bk [aria-pressed=true]{background:#141414!important;color:#fff!important}.askd .bk .tm{display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:6px;max-height:170px;overflow-y:auto}.askd .bk .tm button{padding:0;min-height:44px;font-size:16px}.askd .bk input{display:block;width:100%;box-sizing:border-box;height:46px;font:inherit;border:1px solid #777;border-radius:6px;padding:0 10px;margin-top:3px}.askd menu a{display:inline-flex;align-items:center;min-height:48px;padding:0 20px;border-radius:6px;background:#141414;color:#fff;font-weight:600;text-decoration:none}\n\n@keyframes z-snow{from{transform:translate(0,-40px)}to{transform:translate(var(--dx,20px),var(--h,900px))}}\n@keyframes z-wipe{from{clip-path:inset(0 0 0 100%)}}\n@keyframes z-iris{from{clip-path:circle(6% at 50% 50%)}to{clip-path:circle(75% at 50% 50%)}}\n@keyframes z-blob{0%,100%{border-radius:58% 42% 38% 62%/48% 60% 40% 52%}33%{border-radius:38% 62% 60% 40%/62% 40% 60% 38%}66%{border-radius:64% 36% 46% 54%/38% 54% 46% 62%}}\n@keyframes z-burst{0%{transform:scale(.05);opacity:0}12%{opacity:1}70%{opacity:1}100%{transform:scale(1);opacity:0}}\n@keyframes z-iso{from{opacity:0;translate:0 0 160px}}\n@keyframes z-beam{from{transform:rotate(-9deg)}to{transform:rotate(9deg)}}\n@keyframes z-road{to{background-position:0 120px}}\n@keyframes z-gloss{from{background-position:120% 0}to{background-position:-60% 0}}\n@keyframes z-stem{from{transform:scaleY(0)}}\n@keyframes z-stack{from{transform:translateY(120px) scale(.94)}}\n@keyframes z-fall{from{opacity:0;transform:translateY(-120px) rotate(-14deg)}}\n@keyframes z-steam{0%{opacity:0;transform:translateY(8px)}40%{opacity:.8}to{opacity:0;transform:translateY(-34px) translateX(6px)}}\n@keyframes z-twinkle{50%{opacity:.25;transform:scale(.6)}}\n@keyframes z-lv{from{transform:scaleY(.12)}}\n@keyframes z-lane{to{background-position:0 0,0 120px}}\n@keyframes z-corona{50%{box-shadow:0 0 0 2px #fff,0 0 34px 10px #dcecff,0 0 120px 40px #7fb3ffb3,0 0 260px 100px #2d5fae80}}\n@keyframes z-pan{to{background-position:100% 50%}}\n@keyframes z-open{from{transform:rotateY(0)}}\n@keyframes z-stitch{from{opacity:0;stroke-dashoffset:40}}\n@keyframes z-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}\n@keyframes z-pulse{50%{transform:scale(1.14)}}\n@keyframes z-write{from{clip-path:inset(0 100% 0 0)}}\n@keyframes w-lid{from{transform:rotateX(180deg)}}\n@keyframes w-letter{from{transform:translateY(78%)}}\n@keyframes w-mark{from{background-size:0 62%}}\n@keyframes s-out{from{translate:0 0}}\n@keyframes s-meter{to{transform:scaleY(1)}}\n@keyframes s-step{0%{opacity:0;transform:scale(1.7)}7%,86%{opacity:1;transform:none}100%{opacity:0}}\n@keyframes s-reg{from{transform:translate(14px,-10px)}}\n@keyframes s-flame{from{transform:scale(1.04,.9) skewX(-3deg)}to{transform:scale(.95,1.1) skewX(4deg)}}\n@keyframes s-spark{from{opacity:1;transform:none}to{opacity:0;transform:translate(var(--x),-300px)}}\n@keyframes p-lid{from{transform:rotateX(-100deg)}}\n@keyframes s-paw{0%{opacity:0;transform:scale(1.5)}8%,80%{opacity:1;transform:none}100%{opacity:0}}\n@keyframes g-door{to{transform:translateY(-94%)}}\n@keyframes b-pole{to{background-position-y:-96.17px}}\n@keyframes f-wipe{to{clip-path:inset(0 0 0 100%)}}\n@keyframes f-sq{to{left:calc(100% - 12px)}}\n@keyframes c-pour{from{clip-path:circle(0)}to{clip-path:circle(72%)}}\n@keyframes t-in{from{transform:translateX(120%)}}\n@keyframes t-roll{from{transform:rotate(900deg)}}\n@keyframes m-cl{to{transform:scaleX(.09)}}\n@keyframes m-card{from{transform:translateY(220px) scale(.7)}}\n\n:where(.x .ll){display:grid}:where(.x .ll .lk){display:grid;grid-template-columns:minmax(0,1fr) auto;gap:1px 12px;align-items:center;width:100%;min-height:56px;padding:9px 0;text-align:left;text-decoration:none;color:inherit}:where(.x .ll .lk b){line-height:1.2}:where(.x .ll .lk small){font-size:15px;overflow-wrap:anywhere}:where(.x .ll .lk .ar){grid-row:1/3;grid-column:2}:where(.x .s){width:100%;display:block}:where(.x .s b){display:block;line-height:1.15}:where(.x .s small){display:block;font-size:16px;line-height:1.35;margin-top:4px}:where(.x .ph,.x .im){overflow:hidden}:where(.x .kp .ic){margin-top:8px}\n\n/* level two of the social links: three small pictures with short names */\n.sofl button,.sofl a,.ovw button,.ovw a{-webkit-tap-highlight-color:transparent}\n.l2{position:absolute;left:50%;z-index:3;width:min(340px,calc(100cqi - 24px));box-sizing:border-box;translate:-50% 0;padding:8px 12px 14px;background:var(--bg0);color:var(--ln);border-radius:calc(var(--rd) + 6px);box-shadow:0 14px 36px #0007,inset 0 0 0 1.5px color-mix(in srgb,var(--ln) 34%,transparent);transform-origin:50% 100%;animation:cn-two .42s cubic-bezier(.2,1.2,.4,1)}.l2[hidden]{display:none}\n.fl-bb .l2{bottom:clamp(8px,calc(var(--pg) - 280px),106px)}.fl-bt .l2{top:106px;transform-origin:50% 0}.fl-row{bottom:0}.fl-row .l2{bottom:18px}.fl-left .l2,.fl-right .l2{left:auto;right:66px;top:0;translate:0 -50%;width:min(320px,calc(100cqi - 82px));transform-origin:100% 50%}.fl-left .l2{right:auto;left:66px;transform-origin:0 50%}.fl-left:has(.nm) .l2{left:8px}.fl-right:has(.nm) .l2{right:8px}@container pf (min-width:820px){.fl-left:has(.nm) .l2{left:202px}.fl-right:has(.nm) .l2{right:202px}}\n.l2 header{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:4px;align-items:center;min-height:46px}.l2 header b{display:flex;align-items:center;gap:8px;font-size:17px;font-weight:700}.l2 header svg{width:20px;height:20px}.l2 :is(button,a){appearance:none;border:0;background:none;color:inherit;font:inherit;text-decoration:none;cursor:pointer;padding:0}.l2 header button{width:44px;height:44px;margin-left:-8px;display:grid;place-items:center}.l2 header a{display:flex;align-items:center;gap:3px;min-height:44px;font-size:15px;font-weight:600}.l2 .ar,.ovp .ar{fill:none!important;width:18px!important;height:18px!important}\n.l2s>*{animation:cn-pop .45s calc(var(--i)*70ms + .08s) cubic-bezier(.25,1.3,.45,1) both;transition:translate .25s}.l2s>:hover{translate:0 -4px}.l2s span{font-size:15px;line-height:1.2;font-weight:600;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere;text-align:center}:where(.l2) .th{display:block;position:relative;overflow:hidden;background:var(--pn);border-radius:var(--rd);aspect-ratio:1}:where(.l2) .th img{width:100%;height:100%;object-fit:cover;display:block}:where(.l2) .th.pl::after{content:\"\";position:absolute;left:50%;top:50%;width:26px;height:26px;margin:-13px;border-radius:50%;background:linear-gradient(#fff,#fff) no-repeat,#101010d0;background-size:0 0;box-shadow:0 0 0 1.5px #fff}:where(.l2) .th.pl::before{content:\"\";position:absolute;z-index:1;left:50%;top:50%;margin:-5px -3px;border:solid transparent;border-width:5px 0 5px 9px;border-left-color:#fff}\n.l2s{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.l2s.n1{grid-template-columns:minmax(0,150px);justify-content:center}.l2s.n2{grid-template-columns:repeat(2,minmax(0,120px));justify-content:center}.l2s>*{display:grid;gap:7px;align-content:start}\n.tr-petals .l2{border-radius:170px 170px calc(var(--rd) + 14px) calc(var(--rd) + 14px)/104px 104px calc(var(--rd) + 14px) calc(var(--rd) + 14px);padding:6px 8px 14px}.tr-petals .l2 header{width:max-content;max-width:100%;margin:0 auto 4px;padding:0 14px;border-radius:99px;gap:8px}.tr-petals .l2s>*{justify-items:center;margin-top:26px}.tr-petals .l2s.n3>:nth-child(2){margin-top:0}.tr-petals .th{width:88px;border-radius:50% 50% 50% 14%;rotate:-45deg;box-shadow:0 0 0 4px var(--ac),0 8px 20px #0007}.tr-petals .l2s>:nth-child(1) .th{rotate:-75deg}.tr-petals .l2s>:nth-child(3) .th{rotate:-15deg}.tr-petals .th img{rotate:45deg;scale:1.42}.tr-petals .l2s>:nth-child(1) img{rotate:75deg}.tr-petals .l2s>:nth-child(3) img{rotate:15deg}.tr-petals .th.pl::before{rotate:45deg}.tr-petals .l2s>:nth-child(1) .pl::before{rotate:75deg}.tr-petals .l2s>:nth-child(3) .pl::before{rotate:15deg}.tr-petals .l2s span{padding:3px 2px 0}\n.tr-list .l2s,.tr-lead .l2s{gap:2px}.tr-list .l2s{grid-template-columns:1fr}.tr-list .l2s>*{grid-template-columns:62px minmax(0,1fr);align-items:center;gap:12px;padding:6px 0;border-top:1px solid color-mix(in srgb,var(--ln) 26%,transparent)}.tr-list .l2s span{text-align:left;font-size:17px}.tr-list .l2s>:hover{translate:4px 0}.tr-list .th{aspect-ratio:4/3}\n.tr-snaps .l2s{gap:4px;padding:8px 2px 2px}.tr-snaps .l2s>*{background:#fff;color:#161616;padding:6px 6px 10px;border-radius:3px;box-shadow:0 5px 14px #0005;rotate:calc((var(--i) - 1)*5deg);margin-top:calc(var(--i)*3px)}.tr-snaps .l2s>:nth-child(2){margin-top:0;z-index:1}.tr-snaps .l2s>:hover{rotate:0deg;z-index:2}.tr-snaps .th{border-radius:1px}\n.tr-film .l2{padding-bottom:0;overflow:hidden}.tr-film .l2s{margin:0 -12px;gap:5px;padding:22px 8px;background:radial-gradient(circle,var(--bg0) 0 4px,transparent 4.6px) 0 2px/18px 18px repeat-x,radial-gradient(circle,var(--bg0) 0 4px,transparent 4.6px) 0 calc(100% - 2px)/18px 18px repeat-x,var(--ln);color:var(--bg0)}.tr-film .th{border-radius:2px;aspect-ratio:1}\n.tr-lead .l2s{grid-template-columns:1.25fr 1fr;gap:8px 12px}.tr-lead .l2s.n1{grid-template-columns:1fr}.tr-lead .l2s.n3>:first-child{grid-row:1/3}.tr-lead .l2s.n3>:nth-child(n+2) .th{aspect-ratio:2.2/1}.tr-lead .l2s span{text-align:left}.tr-lead .l2s>:first-child span{font-size:17px}.tr-lead .l2s.n3>:nth-child(n+2){gap:4px}.tr-lead .l2s>*{align-content:start}\n@keyframes cn-two{from{opacity:0;transform:translateY(26px) scale(.55)}}@keyframes cn-pop{from{opacity:0;transform:translateY(34px) scale(.3)}}\n/* overview */\n.so.gp~.so.gp.eg{display:block}\n.ovw{position:sticky;bottom:0;height:0;z-index:62;font-family:var(--fb);color:var(--ln)}.ovb{appearance:none;border:0;cursor:pointer;position:absolute;bottom:22px;right:14px;width:48px;height:48px;border-radius:50%;display:grid;place-items:center;background:var(--bg0);color:var(--ln);box-shadow:0 5px 16px #0005,inset 0 0 0 1.5px color-mix(in srgb,var(--ln) 45%,transparent);transition:opacity .2s,scale .25s}.ovb:hover{scale:1.08}.sofl:is(.on,.two)+.ovw .ovb,.ovw.on .ovb{opacity:0;visibility:hidden}.ovw svg.ln{width:25px;height:25px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}.ovw :focus-visible{outline:3px solid currentColor;outline-offset:2px}\n.ovp{position:absolute;left:0;right:0;bottom:0;height:var(--pg);overflow-y:auto;background:var(--bg0);animation:cn-ov .5s cubic-bezier(.2,.9,.3,1)}.ovp[hidden]{display:none}@keyframes cn-ov{from{clip-path:circle(0 at 60% 94%)}to{clip-path:circle(150% at 60% 94%)}}\n.ovc{position:relative;min-height:100%;box-sizing:border-box;max-width:520px;margin:auto;padding:22px 20px;display:grid;gap:14px;align-content:center;grid-template-columns:minmax(0,1fr)}.ovc>*{animation:cn-rise .5s .12s cubic-bezier(.2,.9,.3,1) backwards}@keyframes cn-rise{from{opacity:0;transform:translateY(18px)}}\n.ovp :is(button,a){appearance:none;border:0;background:none;color:inherit;font:inherit;text-decoration:none;cursor:pointer}.ovp .ar{flex:none}.ovp h2{min-width:0;margin:0;font-family:var(--fh);font-weight:var(--fw);font-stretch:var(--fs);text-transform:var(--ft);font-size:min(38px,calc(100cqi/9));line-height:1.02;letter-spacing:-.035em}.ovp p{margin:7px 0 0;font-size:16px;line-height:1.3;font-weight:600}.ovp .o-li{font-size:18px;font-weight:400}.ovp dl{margin:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 18px}.ovp dt{font-size:14px}.ovp dd{margin:1px 0 0;font-size:16px;font-weight:700;line-height:1.25}\n.ovp .ovx{position:absolute;z-index:3;right:14px;top:14px;width:46px;height:46px;border-radius:50%;display:grid;place-items:center;background:var(--bg0);box-shadow:inset 0 0 0 1.5px var(--ln);padding:0}.ovp .ovx svg{width:20px;height:20px}\n.o-ph{display:block;overflow:hidden;background:var(--pn)}.o-ph img{width:100%;height:100%;object-fit:cover;object-position:50% 28%;display:block}\n.o-lk{display:grid;gap:8px}.ovp .o-lk .lk{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:47px;padding:0 15px;background:var(--pn);border-radius:var(--rd);text-align:left;box-sizing:border-box;width:100%;transition:background .2s,color .2s}.ovp .o-lk .lk:hover{background:var(--ac);color:var(--at)}.ovp .o-lk b{font-size:17px;font-weight:650;line-height:1.2}\n.ovp .ic{display:flex;flex-wrap:wrap;gap:6px}.ovp .ic>*{display:grid;place-items:center;width:46px;height:46px;border-radius:50%;padding:0;box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--ln) 40%,transparent);transition:background .2s,color .2s}.ovp .ic>:hover{background:var(--ac);color:var(--at)}.ovp .ic svg{width:21px;height:21px;fill:currentColor}\n.o-ac{display:grid;grid-template-columns:1fr 1fr;gap:8px}.ovp .o-ac button{min-height:52px;font-size:17px;font-weight:700;border-radius:var(--rd);box-shadow:inset 0 0 0 2px var(--ln);padding:0 8px}.ovp .o-ac button:first-child{background:var(--ac);color:var(--at);box-shadow:none}.o-ac span{grid-column:1/-1;font-size:15px}.o-ac span:empty{display:none}\n.o-card .ovc{text-align:center;justify-items:center}.o-card .ovc>*{width:100%}.o-card .o-ph{width:132px;height:132px;border-radius:calc(var(--rd)*3.6);box-shadow:0 0 0 5px var(--bg0),0 0 0 8px var(--ac)}.o-card .ovx{width:46px}.o-card .ic{justify-content:center}\n.o-half .ovc{padding-top:0;align-content:start}.o-half .o-ph{height:calc(var(--pg)*.24);margin:0 -20px;border-radius:0 0 calc(var(--rd)*1.8) calc(var(--rd)*1.8)}\n.o-rows .ovc{gap:14px}.o-rows .o-ph{position:absolute;left:20px;top:26px;width:92px;height:108px;border-radius:var(--rd)}.o-rows .o-id{padding:4px 0 0 108px;min-height:112px}.o-rows .o-id::before{content:\"\";float:left;height:112px;width:0}.ovp.o-rows .o-li{clear:both;margin:0 0 0 -108px;padding-top:6px;font-size:19px}.o-rows .o-id p:nth-child(2){padding-right:0}.o-rows h2{padding-right:46px;font-size:min(31px,calc(100cqi/12))}.o-rows .o-lk{gap:0}.ovp.o-rows .lk{background:none;border-radius:0;border-top:1.5px solid var(--ln);padding:0 4px;min-height:54px}.o-rows .ovc{align-content:start;padding-top:26px}\n.o-tiles .ovc{align-content:start;padding-top:20px;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.o-tiles .ovc>:not(.o-ph,.ovx){grid-column:1/-1}.o-tiles .o-ph{border-radius:var(--rd);height:100%;min-height:150px}.o-tiles .o-id{display:contents}.o-tiles h2{background:var(--ac);color:var(--at);border-radius:var(--rd);padding:16px 14px;display:grid;align-content:end;font-size:min(30px,calc(100cqi/13));min-height:166px;box-sizing:border-box;grid-area:1/2}.o-tiles .o-id p{grid-column:1/-1;margin-top:3px}.o-tiles .o-lk{grid-template-columns:1fr 1fr}.ovp.o-tiles .lk{min-height:82px;align-items:end;padding:12px}.ovp.o-tiles .ovx{right:28px;top:30px;background:none;color:var(--at);box-shadow:inset 0 0 0 1.5px var(--at)}.o-tiles dl{background:var(--pn);border-radius:var(--rd);padding:12px 14px}\n@container pf (min-width:820px){.ovc{max-width:560px;gap:10px;padding-block:14px}.ovp .o-lk .lk{min-height:44px}.ovp.o-tiles .o-lk .lk{min-height:66px}.ovp .o-ac button{min-height:48px}.ovb{right:26px;width:auto;height:50px;padding:0 20px 0 14px;border-radius:99px;grid-auto-flow:column;gap:9px;align-items:center;font:700 16px/1 var(--fb)}.ovb::after{content:\"At a glance\"}.o-half .ovc{max-width:none;padding:40px 6cqi 40px calc(44cqi + 5cqi);align-content:center}.o-half .o-ph{position:absolute;left:0;top:0;bottom:0;width:44cqi;height:auto;margin:0;border-radius:0}.ovp h2{font-size:46px}.o-tiles h2{font-size:38px;min-height:170px}.o-tiles .ovc{padding-top:24px}.ovp.o-tiles .ovx{top:36px}.o-rows h2{font-size:38px}.o-card .o-ph{width:128px;height:128px}.o-rows .ovc{align-content:center;padding-top:20px}.o-rows .o-ph{position:static;grid-area:1/1}.o-rows .o-id{grid-area:1/1}}\n@media(prefers-reduced-motion:reduce){.l2,.l2s>*,.ovp,.ovc>*{animation:none!important}}\n\n.cp input{height:44px}\n/* the footer: its own strip under the design, in the design's colours */\n.ovs,.ovt{display:none}.sofl.fl-bb+.ovw>.ovb{display:none}\n.sofl.fl-bb{height:var(--dk);color:var(--ln);font-family:var(--fb)}\n.sofl.fl-bb::before{content:\"\";position:absolute;left:0;right:0;bottom:0;height:var(--pg);background:#06100bb8;opacity:0;visibility:hidden;transition:opacity .28s,visibility .28s}.sofl.fl-bb.on::before{opacity:1;visibility:visible}\n:where(.sofl.fl-bb) :is(button,a){appearance:none;border:0;margin:0;background:none;color:inherit;font:inherit;letter-spacing:0;text-transform:none;text-decoration:none;cursor:pointer;-webkit-tap-highlight-color:transparent}\n.f-br{position:absolute;inset:0;box-sizing:border-box;display:flex;justify-content:center;background:var(--bg0);border-top:1px solid color-mix(in srgb,var(--ln) 18%,transparent);padding:0 4px}\n.sofl .f-tb{position:relative;flex:1 1 0;min-width:0;max-width:120px;padding:9px 0 8px;display:grid;justify-items:center;align-content:space-between;font:600 14px/1.1 Inter,system-ui,sans-serif;white-space:nowrap}.f-tb>*{opacity:.78;transition:opacity .2s}.sofl .f-tb svg.ln{width:26px;height:26px;stroke-width:1.8}.f-tb:is(:hover,[aria-current])>*{opacity:1}\n.f-tb::before{content:\"\";position:absolute;top:-1px;left:50%;width:36px;height:3px;margin-left:-18px;border-radius:0 0 3px 3px;background:var(--ln);transform:scaleX(0);transition:transform .25s cubic-bezier(.2,.9,.3,1)}.f-tb[aria-current]::before{transform:none}.f-tb[aria-current] span{font-weight:750}\n.f-mk>*{opacity:1}.f-mk i{width:34px;height:34px;margin:-4px 0;border-radius:50%;display:grid;place-items:center;background:#12382a;color:#c6f06b}.sofl .f-mk svg.ln.mk{display:block;width:25px;height:25px}\n.f-sh{position:absolute;left:50%;bottom:var(--dk);translate:-50% 0;width:100%;max-width:640px;max-height:calc(var(--pg) - var(--dk) - 48px);box-sizing:border-box;overflow-y:auto;overscroll-behavior:contain;padding:8px 20px 20px;background:var(--bg0);border-radius:20px 20px 0 0;animation:f-up .32s cubic-bezier(.2,.9,.3,1)}.f-sh[hidden]{display:none}.was .f-sh{animation:none}@keyframes f-up{from{transform:translateY(40px);opacity:0}}\n.f-sh header{position:sticky;top:-8px;z-index:1;display:flex;align-items:center;gap:4px;min-height:56px;margin:0 -8px 4px 0;background:var(--bg0)}.f-sh h2{flex:1;margin:0;outline:0;font:var(--fw) 25px/1.1 var(--fh);font-stretch:var(--fs);text-transform:var(--ft);letter-spacing:-.02em}.sofl .f-sh header button{min-width:44px;height:44px;padding:0 10px;display:flex;align-items:center;justify-content:center;gap:7px;font-size:15px;font-weight:600;border-radius:99px}.sofl .f-sh header .no{display:block;width:22px;height:22px}.sofl .f-sh header svg{width:21px;height:21px}\n.sofl.fl-bb .ar{fill:none;width:18px;height:18px;opacity:.65}\n.sofl .f-ro{width:100%;box-sizing:border-box;min-height:56px;padding:8px 2px;display:grid;grid-template-columns:minmax(0,1fr) auto 18px;align-items:center;gap:12px;text-align:left;font-size:17px;border-top:1px solid color-mix(in srgb,var(--ln) 18%,transparent)}.f-ro b{font-weight:600;line-height:1.25;overflow-wrap:anywhere}.f-ro i{font-style:normal;font-size:15px;text-align:right}\n.f-social>div{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.sofl .f-so{width:100%;box-sizing:border-box;min-height:54px;padding:0 12px;display:flex;align-items:center;gap:10px;text-align:left;font-size:15px;background:var(--pn);border-radius:var(--rd)}.f-so b{flex:1;min-width:0;font-weight:600;line-height:1.15;overflow-wrap:break-word}.sofl .f-so .ar{display:none}\n.sofl :is(.f-ro,.f-so,.f-sh header button){transition:background .18s}.sofl :is(.f-so,.f-sh header button):hover{background:color-mix(in srgb,var(--ln) 16%,var(--bg0))}.sofl .f-ro:hover b{text-decoration:underline;text-underline-offset:4px}.f-sh [role=status]:not(:empty){display:block;padding-top:12px;font-size:15px}\n.sofl .f-tb:focus-visible{outline-offset:-4px;border-radius:10px}\n.ovp .o-ac{grid-template-columns:minmax(0,1fr) 52px minmax(0,1fr)}.ovp .o-ac button.o-sh{display:grid;place-items:center;padding:0;background:none;color:inherit;box-shadow:inset 0 0 0 2px var(--ln)}\n@container pf (min-width:820px){.f-br{gap:6px}.sofl .f-tb{flex:0 1 auto;max-width:none;padding:0 20px;display:flex;align-items:center;gap:9px;font-size:16px}.f-mk i{margin:0}.f-sh{border-radius:20px 20px 0 0;padding:12px 26px 26px}.f-social>div{grid-template-columns:repeat(3,minmax(0,1fr))}}\n@media(prefers-reduced-motion:reduce){.sofl.fl-bb::before,.f-tb::before{transition:none}.f-sh{animation:none}}\n/* the first screen */\n.fw{display:block}.fd{position:relative}\n.fnt{position:relative;z-index:1;isolation:isolate;box-sizing:border-box;background:var(--bg0);color:var(--ln);font:400 calc(16px*var(--fz,1))/1.35 var(--fb);letter-spacing:0;text-transform:none;text-align:left;text-shadow:none;--hair:color-mix(in srgb,var(--ln) 22%,transparent)}\n.x>.fnt{grid-column:1/-1;flex:0 0 auto;align-self:stretch}.pf .x>.fnt{margin-inline:calc(-1*var(--xp,0px));width:calc(100% + 2*var(--xp,0px))}\n.pf .fnt :is(div,p,h2,b,i,span,dl,dt,dd,header,footer,blockquote,button,a,img){box-sizing:border-box;margin:0;padding:0;border:0;background:none;color:inherit;font:inherit;letter-spacing:0;text-transform:none;text-align:inherit;text-decoration:none;text-shadow:none;box-shadow:none;transform:none;border-radius:0;max-width:none;float:none;width:auto;min-width:0;min-height:0;animation:none;opacity:1}\n.pf .fnt :is(button,a){appearance:none;cursor:pointer;position:relative;-webkit-tap-highlight-color:transparent;transition:background .18s,color .18s,translate .18s}.pf .fnt [hidden]{display:none!important}.pf .fnt :focus-visible{outline:3px solid var(--ln);outline-offset:2px}\n.pf .fnt svg{width:21px;height:21px;fill:currentColor;flex:none;display:block}.pf .fnt :is(svg.ln,svg.ar){fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}.pf .fnt svg.ar{width:18px;height:18px;opacity:.7}\n.pf .fnt .fn-w{display:grid;gap:12px;padding:18px 20px 18px;max-width:560px;margin:0 auto;grid-template-columns:minmax(0,1fr)}\n/* who */\n.pf .fnt .fn-id{display:grid;grid-template-columns:auto minmax(0,1fr);gap:12px 16px;align-items:center}.pf .fnt .fn-n{font:var(--fw) calc(31px*var(--fhz,1))/1.04 var(--fh);font-stretch:var(--fs);text-transform:var(--ft);letter-spacing:-.02em;overflow-wrap:break-word;text-wrap:balance}.pf .fnt .fn-r{font-size:1em;font-weight:600;line-height:1.3;margin-top:5px}.pf .fnt .fn-l{grid-column:1/-1;font-size:1.0625em;line-height:1.35;text-wrap:pretty}\n.pf .fnt .fn-ph{display:block;overflow:hidden;width:96px;height:96px;background:var(--pn)}.pf .fnt .fn-ph img{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 25%}\n.pf .fnt.c-round .fn-ph{border-radius:50%}.pf .fnt.c-arch .fn-ph{border-radius:99px 99px var(--rd) var(--rd)}.pf .fnt.c-soft .fn-ph{border-radius:calc(var(--rd) + 6px)}.pf .fnt.c-leaf .fn-ph{border-radius:50% 0}.pf .fnt.c-tilt .fn-ph{border-radius:var(--rd);rotate:-4deg}\n.pf .fnt.h-mid .fn-id{grid-template-columns:minmax(0,1fr);justify-items:center;text-align:center;gap:10px}.pf .fnt.h-mid .fn-ph{width:104px;height:104px;box-shadow:0 0 0 4px var(--bg0),0 0 0 6px var(--ac)}.pf .fnt.h-mid .fn-s{justify-content:center}\n.pf .fnt.h-band .fn-w{padding-top:0}.pf .fnt.h-band .fn-id{grid-template-columns:minmax(0,1fr);gap:8px}.pf .fnt.h-band .fn-ph{width:auto;height:124px;margin:0 -20px 4px;border-radius:0 0 calc(var(--rd)*1.5) calc(var(--rd)*1.5);rotate:none}.pf .fnt.h-band .fn-ph img{object-position:50% 30%}\n.pf .fnt.h-split .fn-w{padding-top:0}.pf .fnt.h-split .fn-id{grid-template-columns:minmax(0,1fr) 42%;gap:12px 14px;align-items:end}.pf .fnt.h-split .fn-ph{grid-area:1/2;width:auto;height:186px;margin-right:-20px;border-radius:0 0 0 calc(var(--rd)*2 + 4px);rotate:none}.pf .fnt.h-split .fn-id>div{grid-area:1/1;padding:18px 0 4px}\n.pf .fnt.h-block .fn-w{padding-top:0}.pf .fnt.h-block .fn-id{background:var(--ac);color:var(--at);margin:0 -20px;padding:18px 20px}.pf .fnt.h-block .fn-ph{width:88px;height:88px}\n.pf .fnt.h-type .fn-id{grid-template-columns:minmax(0,1fr);gap:8px}.pf .fnt.h-type .fn-n{font-size:calc(44px*var(--fhz,1))}\n.pf .fnt.h-own .fn-w{padding-top:14px}.pf .fnt.h-own .fn-r{margin:0}\n/* a picture of the work leads, the portrait signs it */\n.pf .fnt .fn-wk{display:block;overflow:hidden;background:var(--pn)}.pf .fnt .fn-wk img{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 50%}\n.pf .fnt .fn-w3{display:grid;grid-template-columns:1.7fr 1fr 1fr;gap:6px;background:none}.pf .fnt .fn-w3 img{min-width:0;height:92px;border-radius:calc(var(--rd)*.6)}.pf .fnt.k-thumb .fn-w3,.pf .fnt.k-tile .fn-w3{grid-template-columns:1fr 1fr 1fr}.pf .fnt .fn-wk:not(.fn-w3){height:92px;border-radius:var(--rd)}\n.pf .fnt.has-wk.h-side .fn-ph{width:72px;height:72px}\n.pf .fnt.has-wk.h-band .fn-id{grid-template-columns:auto minmax(0,1fr);gap:0 14px;align-items:end}.pf .fnt.has-wk.h-band .fn-wk{grid-area:1/1/2/-1;height:150px;margin:0 -20px;border-radius:0 0 calc(var(--rd)*1.5) calc(var(--rd)*1.5)}.pf .fnt.has-wk.h-band .fn-ph{grid-area:2/1;width:84px;height:84px;margin:-30px 0 0;border-radius:calc(var(--rd) + 4px);box-shadow:0 0 0 4px var(--bg0);position:relative}.pf .fnt.has-wk.h-band .fn-id>div:not(.fn-wk){grid-area:2/2;padding-top:10px;align-self:start}.pf .fnt.has-wk.h-band .fn-l{margin-top:8px}\n.pf .fnt.has-wk.h-mid .fn-w{padding-top:0}.pf .fnt.has-wk.h-mid .fn-id{gap:6px}.pf .fnt.has-wk.h-mid .fn-wk{grid-row:1;justify-self:stretch;height:132px;margin:0 -20px;border-radius:0 0 50% 50%/0 0 26px 26px}.pf .fnt.has-wk.h-mid .fn-ph{grid-row:2;width:84px;height:84px;margin-top:-54px;position:relative}\n.pf .fnt.has-wk.h-split .fn-id>.fn-wk{padding:0;grid-area:1/2;height:186px;margin-right:-20px;border-radius:0 0 0 calc(var(--rd)*2 + 4px)}.pf .fnt.has-wk.h-split .fn-id{grid-template-columns:minmax(0,1fr) 46%;align-items:start}.pf .fnt.has-wk.h-split .fn-ph{grid-area:1/1;width:60px;height:60px;margin:16px 0 0;border-radius:50%}.pf .fnt.has-wk.h-split .fn-id>div:not(.fn-wk){padding:86px 0 0}.pf .fnt.has-wk.h-split .fn-n{font-size:calc(27px*var(--fhz,1))}\n.pf .fnt.has-wk.h-block .fn-id{padding-bottom:0}.pf .fnt.has-wk.h-block .fn-ph{width:68px;height:68px}.pf .fnt.has-wk.h-block .fn-wk{grid-column:1/-1;height:112px;margin:2px -20px 0;border-radius:0}\n.pf .fnt.h-type .fn-wk{grid-row:1;height:150px;margin:-18px -20px 6px;border-radius:0}\n.pf .fnt.is-snug .fn-w3 img,.pf .fnt.is-snug .fn-wk:not(.fn-w3){height:66px}.pf .fnt.is-snug.has-wk.h-band .fn-wk{height:118px}.pf .fnt.is-snug.has-wk.h-mid .fn-wk{height:104px}.pf .fnt.is-snug.has-wk.h-block .fn-wk{height:84px}.pf .fnt.is-snug.has-wk.h-split .fn-id>.fn-wk{height:164px}.pf .fnt.is-snug .fn-w{gap:9px}\n.pf .fnt .fn-links:has(>.fn-bs){grid-template-columns:104px minmax(0,1fr);column-gap:10px}.pf .fnt .fn-bs{display:block;width:104px;height:100%;min-height:0;grid-column:1;grid-row-start:1;object-fit:cover;border-radius:var(--rd);contain:size}.pf .fnt .fn-links:has(>.fn-bs)>.fn-a{grid-column:2;grid-template-columns:minmax(0,1fr) 18px}.pf .fnt .fn-links:has(>.fn-bs)>.fn-a :is(i,img){display:none}\n/* social icons */\n.pf .fnt .fn-s{display:flex;flex-wrap:wrap;gap:6px}.pf .fnt .fn-i{width:44px;height:44px;display:grid;place-items:center;border-radius:50%;font-weight:700;font-size:15px}\n.pf .fnt.i-ring .fn-i{box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--ln) 45%,transparent)}.pf .fnt.i-solid .fn-i{background:var(--ln);color:var(--bg0);border-radius:calc(var(--rd) + 2px)}.pf .fnt.i-soft .fn-i{background:var(--pn);border-radius:calc(var(--rd) + 4px)}.pf .fnt .fn-i:hover{background:var(--ac);color:var(--at);translate:0 -2px}\n/* tabs */\n.pf .fnt .fn-b{display:grid;gap:10px;grid-template-columns:minmax(0,1fr)}.pf .fnt .fn-t{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr)}.pf .fnt .fn-t button{min-height:46px;text-align:center;font-weight:600;font-size:1.0625em}\n.pf .fnt.t-line .fn-t{box-shadow:inset 0 -1px var(--hair)}.pf .fnt.t-line .fn-t [aria-selected=true]{box-shadow:inset 0 -3px var(--ln);font-weight:750}\n.pf .fnt.t-pill .fn-t{gap:6px}.pf .fnt.t-pill .fn-t button{border-radius:99px;box-shadow:inset 0 0 0 1.5px var(--hair)}.pf .fnt.t-pill .fn-t [aria-selected=true]{background:var(--ln);color:var(--bg0);box-shadow:none}\n.pf .fnt.t-seg .fn-t{background:var(--pn);border-radius:calc(var(--rd) + 3px);padding:4px}.pf .fnt.t-seg .fn-t button{border-radius:var(--rd);min-height:44px}.pf .fnt.t-seg .fn-t [aria-selected=true]{background:var(--ln);color:var(--bg0)}\n/* rows */\n.pf .fnt .fn-c{display:grid;gap:8px;align-content:start;min-height:0;grid-template-columns:minmax(0,1fr)}.pf .fnt .fn-x{display:grid;gap:inherit;grid-template-columns:inherit;grid-column:1/-1}\n.pf .fnt .fn-a{display:grid;grid-template-columns:minmax(0,1fr) auto 18px;align-items:center;gap:10px;min-height:51px;padding:6px 14px;width:100%;background:var(--pn);border-radius:var(--rd)}.pf .fnt .fn-a b{font-weight:650;font-size:1.0625em;line-height:1.2;overflow-wrap:anywhere}.pf .fnt .fn-a i{font-size:15px;text-align:right}.pf .fnt .fn-a:hover{background:var(--ac);color:var(--at)}\n.pf .fnt .fn-links>.fn-a:first-child{box-shadow:inset 0 0 0 2px var(--ln)}\n.pf .fnt.k-rule .fn-c{gap:0}.pf .fnt.k-rule .fn-a{background:none;border-radius:0;padding:6px 2px;min-height:56px;box-shadow:inset 0 -1px var(--hair)}.pf .fnt.k-rule .fn-links>.fn-a:first-child{box-shadow:inset 0 -2px var(--ln)}.pf .fnt.k-rule .fn-links>.fn-a:first-child b{font-size:1.2em}.pf .fnt.k-rule .fn-a:hover{background:var(--pn);color:var(--ln)}\n.pf .fnt.k-tile .fn-links{grid-template-columns:repeat(2,minmax(0,1fr))}.pf .fnt.k-tile .fn-links .fn-a{min-height:88px;grid-template-columns:minmax(0,1fr) 18px;align-content:space-between;padding:10px 12px}.pf .fnt.k-tile .fn-links b{grid-column:1/-1;grid-row:1}.pf .fnt.k-tile .fn-links i{text-align:left;grid-row:2}\n.pf .fnt.k-thumb .fn-links .fn-a{grid-template-columns:44px minmax(0,1fr) auto 18px;min-height:50px;padding:5px 14px 5px 5px}.pf .fnt.k-thumb .fn-a img{display:block;width:44px;height:40px;object-fit:cover;border-radius:max(0px,calc(var(--rd) - 4px))}\n.pf .fnt .fn-m{min-height:44px;margin:-4px 0 -8px;text-align:center;font-weight:600;grid-column:1/-1;text-decoration:underline;text-underline-offset:4px}\n.pf .fnt .fn-about{gap:12px}.pf .fnt dl{display:grid;gap:0}.pf .fnt dl>div{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,3fr);gap:12px;padding:10px 0;box-shadow:inset 0 -1px var(--hair)}.pf .fnt dt{font-size:15px}.pf .fnt dd{font-weight:650;line-height:1.3;overflow-wrap:anywhere}.pf .fnt blockquote{background:var(--pn);border-radius:var(--rd);padding:14px}.pf .fnt blockquote p{font-size:1.0625em}.pf .fnt blockquote footer{font-size:15px;font-weight:600;margin-top:6px}\n/* the next step */\n.pf .fnt .fn-go{display:flex;flex-wrap:wrap;gap:6px}.pf .fnt .fn-cta{flex:1 1 180px;min-height:52px;padding:6px 14px;text-align:center;font-weight:700;font-size:1.0625em;line-height:1.15;background:var(--ac);color:var(--at);border-radius:var(--rd)}.pf .fnt .fn-cta b{display:block;font-weight:inherit}.pf .fnt .fn-cta .fn-nr{display:block;font-size:15px;font-weight:550;line-height:1.2;margin-top:2px}.pf .fnt.n-row .fn-cta:has(.fn-nr:not([hidden])){display:grid;align-content:stretch;padding:0;overflow:hidden;background:none;box-shadow:inset 0 0 0 2px var(--ac)}.pf .fnt.n-row .fn-nr:not([hidden]){order:-1;margin:0;padding:5px 10px 4px;color:var(--ln)}.pf .fnt.n-row .fn-cta:has(.fn-nr:not([hidden])) b{background:var(--ac);color:var(--at);padding:7px 10px 9px;display:grid;align-items:center}.pf .fnt .fn-cta:hover{translate:0 -2px}.pf .fnt .fn-q{width:48px;height:auto;min-height:52px;display:grid;place-items:center;border-radius:var(--rd);box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--ln) 45%,transparent)}.pf .fnt .fn-q:hover{background:var(--pn)}.pf .fnt .fn-go span{flex-basis:100%;font-size:15px}.pf .fnt .fn-go span:empty{display:none}\n.fnt .fn-c:not([hidden])>*{animation:cn-tab .28s backwards}@keyframes cn-tab{from{opacity:0;translate:0 8px}}\n/* on a computer the first screen stays beside the design */\n@container pf (min-width:820px){.fw{display:grid;grid-template-columns:390px minmax(0,1fr);align-items:start}.fd{container:pf/inline-size;min-width:0}.fw>.fnt{position:sticky;top:0;height:calc(var(--pg) - var(--dk));overflow-y:auto;scrollbar-width:thin;box-shadow:1px 0 var(--hair);z-index:3}.fw.aft>.fnt{grid-column:2}.fw>.fnt .fn-w{min-height:100%;align-content:start}\n.pf .x>.fnt .fn-w{max-width:1080px;grid-template-columns:minmax(0,352px) minmax(0,1fr);gap:14px 36px;padding:22px 32px 26px}.pf .x>.fnt .fn-b{grid-column:2;grid-row:1/9}.pf .x>.fnt .fn-c{min-height:150px}.pf .x>.fnt:not(.k-tile) .fn-links{grid-template-columns:repeat(2,minmax(0,1fr))}.pf .x>.fnt .fn-go{align-self:start}}\n@media(prefers-reduced-motion:reduce){.fnt .fn-c>*{animation:none!important}.pf .fnt :is(button,a){transition:none}}\n\n/* soft placeholder while pictures load; even line breaks; level figures */\n.pf .fnt .fn-w3 img,.pf .fnt .fn-a>img,.pf .fnt .fn-bs{background:var(--pn)}\n.pf .fnt .fn-l,.pf .fnt .fn-r,.pf .fnt .fn-n{text-wrap:balance}\n.pf .fnt{font-variant-numeric:lining-nums}\n.pf .fnt .fn-b,.pf .fnt .fn-c{align-content:start}\n@container pf (min-width:820px){.pf .x>.fnt .fn-links:has(>.fn-bs){grid-template-columns:200px minmax(0,1fr)}.pf .x>.fnt .fn-links>.fn-bs{width:200px}}\n/* narrow phones: icons on one row, shorter pictures, tighter rows, so the button stays in view */\n@container pf (max-width:379px){.pf .fnt .fn-s{gap:6px 2px}.pf .fnt .fn-w{gap:9px}.pf .fnt .fn-w3 img{height:66px}.pf .fnt.is-snug .fn-w3 img{height:56px}.pf .fnt .fn-a{min-height:46px;padding-block:4px}.pf .fnt.k-rule .fn-a{min-height:48px;padding-block:3px}.pf .fnt.k-tile .fn-links .fn-a{min-height:76px;padding-block:8px}.pf .fnt .fn-c{gap:6px}\n.pf .fnt.has-wk.h-band .fn-wk,.pf .fnt.has-wk.h-mid .fn-wk{height:104px}.pf .fnt.has-wk.h-block .fn-wk{height:84px}.pf .fnt.has-wk.h-split .fn-id>.fn-wk{height:156px}}\n@container pf (min-width:820px){.pf .x>.fnt.k-rule .fn-links{column-gap:32px}}\n";Object.assign(CanopyProfiles,{D,front,frontIn,frontOf,frontVars,linksOf,nearOf,fitNames,E});dispatchEvent(new Event("canopy-ready"))})();