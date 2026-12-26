// Joins the V2 profile files into one script and one stylesheet. Run: node tools/build.mjs
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),P=f=>path.join(root,'profiles',f),R=f=>fs.readFileSync(P(f),'utf8');
const order=['people.js',...Array.from({length:24},(_,i)=>`d${i+1}.js`),'icons.js','links.js','social.js','fv.js','near.js','front.js','kit.js','run.js'];
const js=order.map(R).join('\n;');
fs.writeFileSync(path.join(root,'build/profiles.js'),`(()=>{${js}\n;window.CanopyProfiles={PEOPLE,D,FV,front,frontIn,frontOf,frontVars,linksOf,nearOf,fitNames,E,SOC,address,reachBy};dispatchEvent(new Event("canopy-ready"))})();`);
const css=R('base.css'),faces=css.match(/@font-face\{[^}]*\}/g);
fs.writeFileSync(path.join(root,'build/fonts.css'),faces.map(f=>f.replace(/url\(fonts\//g,'url(../profiles/fonts/').replace(/\}$/,';font-display:swap}')).join('\n'));
const body=css.replace(/@font-face\{[^}]*\}/g,'').replaceAll(':root',':host').replace(/(^|[},\s])(html|body)(?=[\s{,])/g,'$1:host');
const data=JSON.parse(fs.readFileSync(path.join(root,'data/jobs.json'),'utf8'));
/* eight services to choose from: the job's own three, then those in services.txt */
const more=new Map(fs.readFileSync(path.join(root,'data/services.txt'),'utf8').split(/\r?\n/).filter(l=>l&&l[0]!=='#').map(l=>[l.slice(0,l.indexOf(':')),l.slice(l.indexOf(':')+1).trim()]));
for(const j of data.jobs){const m=more.get(j.name)||'';j.offers=[...(m[0]==='='?[]:j.services.map(s=>s[0])),...m.replace(/^=/,'').split(';').map(s=>s.trim()).filter(Boolean)]}
fs.writeFileSync(path.join(root,'build/data.js'),`window.CANOPY=${JSON.stringify(data)};window.CANOPY_CSS=${JSON.stringify(body)};`);
console.log('designs file',(fs.statSync(path.join(root,'build/profiles.js')).size/1e6).toFixed(2)+' MB,',data.jobs.length,'jobs');
