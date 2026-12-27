// Passwords (scrypt), sign-in sessions and limits on repeated tries.
import crypto from 'node:crypto';import {promisify} from 'node:util';
/* three password checks at a time; the rest wait, and a flood is turned away */
let busy=0;const line=[],raw=promisify(crypto.scrypt);const scrypt=async(...a)=>{if(busy>=3){if(line.length>=60)throw Object.assign(Error('busy'),{busy:1});await new Promise(r=>line.push(r))}else busy++;try{return await raw(...a)}finally{const n=line.shift();n?n():busy--}};
const P={N:32768,r:8,p:1,maxmem:64*1024*1024};
export const sha=s=>crypto.createHash('sha256').update(s).digest('hex'),id=(n=16)=>crypto.randomBytes(n).toString('hex');
export const hash=async pw=>{const salt=crypto.randomBytes(16);return'scrypt1$'+salt.toString('base64')+'$'+(await scrypt(pw.normalize('NFKC'),salt,32,P)).toString('base64')};
const none=hash(id());
/* an unknown email takes as long as a wrong password, so neither can be told apart */
export const check=async(pw,saved)=>{const[,salt,key]=(saved||await none).split('$'),k=await scrypt(pw.normalize('NFKC'),Buffer.from(salt,'base64'),32,P);return crypto.timingSafeEqual(k,Buffer.from(key,'base64'))&&!!saved};
const WEAK=new Set('password password1 password123 12345678 123456789 1234567890 qwertyui qwerty123 qwertyuiop iloveyou 11111111 00000000 abc12345 abcd1234 letmein1 welcome1 sunshine princess football baseball superman trustno1 canopy123'.split(' '));
export const weak=(pw,email)=>typeof pw!=='string'||pw.length<8?'Use at least 8 characters.':pw.length>200?'Use at most 200 characters.':WEAK.has(pw.toLowerCase())||pw.toLowerCase()===email.toLowerCase()||new Set(pw).size<3?'That password is easy to guess. Try three random words.':'';
const DAYS=30;
export const sessions=(s,secure)=>{const name=secure?'__Host-canopy':'canopy',cookie=(v,age)=>`${name}=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${secure?'; Secure':''}`;
  const read=q=>(q.headers.cookie||'').split(/;\s*/).find(c=>c.startsWith(name+'='))?.slice(name.length+1)||'';
  return{start(user){const t=id(32);s.run('DELETE FROM sessions WHERE expires<?',Date.now());s.run('INSERT INTO sessions VALUES(?,?,?)',sha(t),user,Date.now()+DAYS*864e5);return cookie(t,DAYS*86400)},
    who(q){const t=read(q);return t?s.get('SELECT u.* FROM sessions s JOIN users u ON u.id=s.user WHERE s.hash=? AND s.expires>?',sha(t),Date.now()):undefined},
    count:user=>s.get('SELECT count(*) n FROM sessions WHERE user=? AND expires>?',user,Date.now()).n,others(q,user){s.run('DELETE FROM sessions WHERE user=? AND hash<>?',user,sha(read(q)))},
    end(q){const t=read(q);if(t)s.run('DELETE FROM sessions WHERE hash=?',sha(t));return cookie('',0)}}};
export const limiter=()=>{const m=new Map();setInterval(()=>{const t=Date.now();for(const[k,v]of m)if(v.end<t)m.delete(k)},6e4).unref();
  return{over(k,max,ms){const t=Date.now();let v=m.get(k);if(!v||v.end<t)m.set(k,v={n:0,end:t+ms});return++v.n>max},clear:k=>m.delete(k)}};
