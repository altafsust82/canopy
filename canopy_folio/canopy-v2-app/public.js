/* The little that a published page needs: tabs, "more", share, save contact, message and follow. */
(()=>{const $$=s=>[...document.querySelectorAll(s)],say=t=>{let e=document.getElementById("said");if(!e){e=document.createElement("div");e.id="said";e.setAttribute("role","status");document.body.append(e)}e.textContent=t;clearTimeout(say.t);say.t=setTimeout(()=>e.textContent="",2600)};
const pick=b=>{$$("[data-fn][role=tab]").forEach(t=>{const on=t===b;t.setAttribute("aria-selected",on);t.tabIndex=on?0:-1});$$("[data-fc]").forEach(c=>c.hidden=c.dataset.fc!==b.dataset.fn)};
document.addEventListener("click",async e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset;
  if(b.matches("[role=tab]"))pick(b);
  else if("fni"in d){const h=$$(".fn-i[hidden]");h.forEach(i=>i.hidden=false);b.remove();h[0]?.focus()}
  else if("fnm"in d){const x=b.previousElementSibling;x.hidden=false;b.remove();x.firstElementChild?.focus?.()}
  else if("share"in d){const url=location.href.split("#")[0];try{if(navigator.share)await navigator.share({title:d.who,url});else{await navigator.clipboard.writeText(url);say("Link copied")}}catch(x){if(x.name!=="AbortError")say("Copy the address from the top of your browser.")}}
  else if("vcf"in d){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([d.vcf],{type:"text/vcard"}));a.download=(document.querySelector("h1,.pubp h2")?.textContent.trim()||"contact").replace(/[\\/:*?"<>|]/g,"")+".vcf";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}});
document.addEventListener("keydown",e=>{if(!e.target.matches?.("[role=tab]")||!/^Arrow(Left|Right)$/.test(e.key))return;const t=$$("[data-fn][role=tab]"),n=t[(t.indexOf(e.target)+(e.key==="ArrowRight"?1:-1)+t.length)%t.length];pick(n);n.focus()});
const post=async(u,b)=>{let r,o={};try{r=await fetch(u,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(b)})}catch{throw Error("Canopy cannot be reached. Check your connection.")}try{o=await r.json()}catch{}if(!r.ok)throw Object.assign(Error(o.error||"Something went wrong. Try again."),{at:o.at,code:r.status});return o};
/* message: a small sheet over the page. The address #message opens it too. */
const box=document.getElementById("message");
if(box){const f=box.querySelector("form"),err=f.querySelector(".me"),btn=f.querySelector(".b");let about="",sent=false;
  const open=a=>{if(sent){location.hash="message";return location.reload()}about=a||"";const m=box.querySelector(".ma");m.hidden=!about;m.textContent=about?"About: "+about:"";if(!box.open)box.showModal();box.querySelector("h2").focus()};
  const shut=()=>{box.close();if(location.hash==="#message")history.replaceState(null,"",location.pathname)};
  document.addEventListener("click",e=>{const a=e.target.closest('a[href="#message"]');if(a){e.preventDefault();open(a.dataset.about)}else if(e.target===box||e.target.closest(".mx"))shut()});
  box.addEventListener("cancel",()=>{if(location.hash==="#message")history.replaceState(null,"",location.pathname)});
  f.addEventListener("submit",async e=>{e.preventDefault();if(btn.disabled)return;btn.disabled=true;err.textContent="";const v=k=>f.elements[k].value;
    try{await post("/api/message",{to:f.dataset.to,name:v("name"),reply:v("reply"),body:v("body"),site:v("site"),about});sent=true;const to=v("reply").trim(),n=box.querySelector("h2").textContent.replace(/^Message /,"");f.innerHTML='<h2 id="mh" tabindex="-1">Message sent</h2><p></p><button type="button" class="b mx">Done</button>';f.querySelector("p").textContent=n+" can reply to "+to+".";f.querySelector("h2").focus()}
    catch(x){err.textContent=x.message;f.elements[x.at]?.focus()}finally{btn.disabled=false}});
  f.addEventListener("input",()=>err.textContent="");if(location.hash==="#message")open()}
/* follow: only people with a Canopy account can, so others are taken to sign in first */
const fb=document.querySelector("[data-follow]");
if(fb){const name=fb.dataset.follow;let on=false,signed=false;const show=()=>{fb.textContent=on?"Following":"Follow";fb.setAttribute("aria-pressed",on)};fb.setAttribute("role","button");
  fetch("/api/visit?name="+name).then(r=>r.json()).then(o=>{signed=o.signed;on=o.following;if(o.mine){fb.removeAttribute("role");fb.textContent="Edit my page";fb.href="/?edit";fb.dataset.follow=""}else show()}).catch(()=>{});
  fb.addEventListener("click",async e=>{if(!fb.dataset.follow||!signed)return;e.preventDefault();try{const o=await post("/api/follow",{name,on:!on});on=o.following;show();const c=document.querySelector("[data-fans]");if(c)c.textContent=o.fans;say(on?"You follow @"+name:"You no longer follow @"+name)}catch(x){if(x.code===401)location.href=fb.href;else say(x.message)}});
  fb.addEventListener("keydown",e=>{if(e.key===" "){e.preventDefault();fb.click()}})}})();
