/* The second level of the social links, and the at-a-glance overview. run.js opens and closes both. */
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
