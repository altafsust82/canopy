// Joins the V2 profile files into two scripts and one stylesheet: profiles.js (people, networks, addresses) is needed at once,
// designs.js (the older designs) only when somebody looks at one. Run: node tools/build.mjs
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),P=f=>path.join(root,'profiles',f),R=f=>fs.readFileSync(P(f),'utf8');
const order=[...Array.from({length:24},(_,i)=>`d${i+1}.js`),'icons.js','links.js','social.js','fv.js','near.js','front.js','kit.js','run.js'];
const kit=R('kit.js').split('\n'),at=s=>{const i=kit.findIndex(l=>l.startsWith(s));if(i<0)throw Error('kit.js has no '+s);return i},soc=R('icons.js').split('\n').find(l=>l.startsWith('const SOC='));
/* The older designs that are still offered. The other sources stay in profiles/, so any of them can come back by adding its name here.
   Ten that were drawn again are full styles in src/drawn/. PER: what a kind of work gets when its own designs are not on the list. */
const KEEP=['two-tabs','small-site','ledger-lines','painted-sign','cut-steel','pipe-run','panel-grid','block-bento','home-screen','pop-up-book','film-strip','terminal','black-varnish','veg-crate'];
const PER=[['cut-steel','pipe-run','panel-grid'],['veg-crate','painted-sign','small-site'],['painted-sign','small-site','block-bento'],['ledger-lines','small-site','home-screen'],['block-bento','film-strip','home-screen'],['pop-up-book','ledger-lines','small-site'],['two-tabs','ledger-lines','small-site'],['film-strip','block-bento','terminal'],['film-strip','block-bento','black-varnish'],['veg-crate','painted-sign','black-varnish'],['painted-sign','block-bento','veg-crate'],['pop-up-book','block-bento','film-strip'],['black-varnish','film-strip','block-bento']];
const parses=t=>{try{new Function(t);return true}catch{return false}},found=new Set();
/* takes out the designs that are not kept: each one is a single call that starts a line */
const only=s=>{const L=s.split('\n'),o=[];for(let i=0;i<L.length;i++){const m=L[i].match(/^(?:n\("[^"]*","[^"]*",|d\()"([a-z0-9-]+)",/);if(!m){o.push(L[i]);continue}let j=i;while(!parses(L.slice(i,j+1).join('\n')))if(++j>=L.length)throw Error('cannot read '+m[1]);if(KEEP.includes(m[1])){found.add(m[1]);o.push(...L.slice(i,j+1))}i=j}return o.join('\n')};
const core=[R('people.js'),soc,R('fv.js'),kit[at('const address=')],kit.slice(at('const MAIL='),at('const HOURS=')).join('\n')].join('\n;');
const js=order.map(f=>/^d\d+\.js$/.test(f)?only(R(f)):f==='icons.js'?R(f).replace(soc,'const SOC=CanopyProfiles.SOC;'):f==='fv.js'?'':R(f)).join('\n;');
fs.writeFileSync(path.join(root,'build/profiles.js'),`(()=>{${core}\n;window.CanopyProfiles={PEOPLE,FV:window.FV,SOC,address,reachBy};dispatchEvent(new Event("canopy-ready"))})();`);
const css=R('base.css'),faces=css.match(/@font-face\{[^}]*\}/g);
fs.writeFileSync(path.join(root,'build/fonts.css'),faces.map(f=>f.replace(/url\(fonts\//g,'url(../profiles/fonts/').replace(/\}$/,';font-display:swap}')).join('\n'));
const body=css.replace(/@font-face\{[^}]*\}/g,'').replaceAll(':root',':host').replace(/(^|[},\s])(html|body)(?=[\s{,])/g,'$1:host');
const data=JSON.parse(fs.readFileSync(path.join(root,'data/jobs.json'),'utf8'));
/* eight services to choose from: the job's own three, then those in services.txt */
const more=new Map(fs.readFileSync(path.join(root,'data/services.txt'),'utf8').split(/\r?\n/).filter(l=>l&&l[0]!=='#').map(l=>[l.slice(0,l.indexOf(':')),l.slice(l.indexOf(':')+1).trim()]));
for(const j of data.jobs){const m=more.get(j.name)||'';j.offers=[...(m[0]==='='?[]:j.services.map(s=>s[0])),...m.replace(/^=/,'').split(';').map(s=>s.trim()).filter(Boolean)]}
/* tint: the design whose colours suit this work, also when that design itself is not offered */
for(const j of data.jobs){j.tint=j.looks[0];j.looks=[...new Set([...j.looks.filter(l=>KEEP.includes(l)),...PER[j.group]])].slice(0,3)}
if(KEEP.some(k=>!found.has(k)))throw Error('missing '+KEEP.filter(k=>!found.has(k)));
fs.writeFileSync(path.join(root,'build/data.js'),`window.CANOPY=${JSON.stringify(data)};`);
fs.writeFileSync(path.join(root,'build/designs.js'),`(()=>{const PEOPLE=CanopyProfiles.PEOPLE;${js}\n;window.CANOPY_CSS=${JSON.stringify(body)};Object.assign(CanopyProfiles,{D,front,frontIn,frontOf,frontVars,linksOf,nearOf,fitNames,E});dispatchEvent(new Event("canopy-ready"))})();`);
console.log('designs file',(fs.statSync(path.join(root,'build/designs.js')).size/1e6).toFixed(2)+' MB,',data.jobs.length,'jobs,',found.size,'older designs');
