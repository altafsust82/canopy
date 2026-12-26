/* Customising layer shared by every design.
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
