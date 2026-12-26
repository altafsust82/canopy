/* What a page may show. The app and the server both use this file, so the preview and the published page always agree. */
globalThis.CanopyRules=(()=>{
  const CC={US:1,CA:1,GB:44,IE:353,AU:61,NZ:64,IN:91,PK:92,BD:880,LK:94,AE:971,SA:966,QA:974,KW:965,EG:20,MA:212,NG:234,GH:233,KE:254,ZA:27,DE:49,AT:43,CH:41,FR:33,BE:32,NL:31,ES:34,PT:351,IT:39,GR:30,PL:48,CZ:420,RO:40,SE:46,NO:47,DK:45,FI:358,TR:90,IL:972,BR:55,MX:52,AR:54,CO:57,CL:56,PE:51,JP:81,KR:82,CN:86,HK:852,SG:65,MY:60,ID:62,PH:63,TH:66,VN:84};
  const full=s=>{const v=(s.phone||"").trim(),d=v.replace(/\D/g,"");if(!d)return"";return v.startsWith("+")?"+"+d:v.startsWith("00")?"+"+d.slice(2):"+"+CC[s.cc]+(s.cc==="IT"?d:CC[s.cc]===1?d.replace(/^1(?=\d{10}$)/,""):d.replace(/^0+/,""))};
  const phoneOk=s=>{const d=full(s).replace(/\D/g,"");return d.length>=(d[0]==="1"?11:/^(44|61)/.test(d)?11:/^9[12]/.test(d)?12:9)&&d.length<=(d[0]==="1"?11:15)};
  const mailOk=v=>/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/.test(v||"");
  const shown=s=>{const ok=phoneOk(s);return{links:{...s.links,...(ok&&s.wa?{whatsapp:full(s)}:{})},call:!!(ok&&s.call),wa:!!(ok&&s.wa),facts:[...(ok&&s.call?[["Phone",full(s)]]:[]),...(s.mail&&mailOk(s.email)?[["Email",s.email]]:[]),...((s.hours||"").trim()?[["Hours",s.hours.trim()]]:[])],line:(s.line||"").trim(),work:(s.work||[]).filter(Boolean),msg:s.msg!==false}};
  return{CC,full,phoneOk,mailOk,shown}})();
