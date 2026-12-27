// "Continue with Google" and other OpenID Connect providers: code flow with PKCE, state, nonce and a checked signature.
import crypto from 'node:crypto';import {id} from './auth.mjs';
const b64=b=>Buffer.from(b).toString('base64url'),KNOWN={google:['Google','https://accounts.google.com'],microsoft:['Microsoft','https://login.microsoftonline.com/consumers/v2.0']};
const get=async(u,o={})=>{const r=await fetch(u,{...o,signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error('provider answered '+r.status);return r.json()};
export const providers=(env,base)=>{const on={};
  for(const[k,[name,iss]]of Object.entries(KNOWN)){const K=k.toUpperCase(),cid=env[K+'_CLIENT_ID'],secret=env[K+'_CLIENT_SECRET'];if(cid&&secret)on[k]={name,iss:env[K+'_ISSUER']||iss,cid,secret}}
  const wait=new Map(),back=k=>`${base}/auth/${k}/callback`;
  const meta=async p=>{if(!p.meta||p.metaEnd<Date.now()){p.meta=await get(p.iss+'/.well-known/openid-configuration');p.metaEnd=Date.now()+36e5}return p.meta};
  const claims=async(p,jwt,nonce)=>{const[h,b,s]=jwt.split('.'),head=JSON.parse(Buffer.from(h,'base64url')),c=JSON.parse(Buffer.from(b,'base64url')),m=await meta(p);if(head.alg!=='RS256')throw Error('unexpected signature type');
    const key=(await get(m.jwks_uri)).keys.find(x=>x.kid===head.kid&&x.kty==='RSA');if(!key||!crypto.verify('RSA-SHA256',Buffer.from(h+'.'+b),crypto.createPublicKey({key,format:'jwk'}),Buffer.from(s,'base64url')))throw Error('bad signature');
    const now=Date.now()/1e3;if(c.iss!==m.issuer||c.aud!==p.cid||!(c.exp>now-60)||c.nonce!==nonce||typeof c.sub!=='string'||!c.sub)throw Error('bad claims');return c};
  return{list:Object.entries(on).map(([k,p])=>({id:k,name:p.name})),has:k=>Object.hasOwn(on,k),
    async begin(k,user){const p=on[k],m=await meta(p),t=Date.now();for(const[x,v]of wait)if(v.end<t)wait.delete(x);if(wait.size>5000)throw Error('too many sign-ins at once');
      const state=id(24),nonce=id(),ver=b64(crypto.randomBytes(32));wait.set(state,{k,nonce,ver,user,end:t+6e5});
      return{state,url:m.authorization_endpoint+'?'+new URLSearchParams({client_id:p.cid,redirect_uri:back(k),response_type:'code',scope:'openid email',state,nonce,code_challenge:b64(crypto.createHash('sha256').update(ver).digest()),code_challenge_method:'S256',prompt:'select_account'})}},
    async finish(k,state,code){const w=wait.get(state);wait.delete(state);if(!w||w.k!==k||w.end<Date.now())throw Error('this sign-in is too old');const p=on[k],m=await meta(p);
      const t=await get(m.token_endpoint,{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'authorization_code',code,redirect_uri:back(k),client_id:p.cid,client_secret:p.secret,code_verifier:w.ver})});
      const c=await claims(p,t.id_token,w.nonce);return{sub:c.sub,email:c.email&&c.email_verified!==false?String(c.email).slice(0,200):'',/* a company account: Google itself says it runs this domain */firm:k==='google'&&c.email_verified===true&&typeof c.hd==='string'&&/^[a-z0-9.-]{3,100}$/i.test(c.hd)&&String(c.email).toLowerCase().endsWith('@'+c.hd.toLowerCase())?c.hd.toLowerCase():'',user:w.user}}}};
