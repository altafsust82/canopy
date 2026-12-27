// "Continue with Google" and other OpenID Connect providers: code flow with PKCE, state, nonce and a checked signature.
import crypto from 'node:crypto';
import { id } from './auth.ts';
type Env = Record<string, string | undefined>;
type Meta = { issuer: string; authorization_endpoint: string; token_endpoint: string; jwks_uri: string };
type Provider = { name: string; iss: string; cid: string; secret: string; meta?: Meta; metaEnd?: number };
type Claims = {
  iss: string;
  aud: string;
  exp: number;
  nonce: string;
  sub: string;
  email?: string;
  email_verified?: boolean;
  hd?: string;
};
const b64 = (b: Buffer) => Buffer.from(b).toString('base64url');
const KNOWN: Record<string, [name: string, address: string]> = {
  google: ['Google', 'https://accounts.google.com'],
  microsoft: ['Microsoft', 'https://login.microsoftonline.com/consumers/v2.0'],
};
const get = async (u: string, o: RequestInit = {}): Promise<any> => {
  const r = await fetch(u, { ...o, signal: AbortSignal.timeout(8000) });
  if (!r.ok) {
    throw Error('provider answered ' + r.status);
  }
  return r.json();
};
export const providers = (env: Env, base: string) => {
  const on: Record<string, Provider> = {};
  for (const [k, [name, iss]] of Object.entries(KNOWN)) {
    const K = k.toUpperCase();
    const cid = env[K + '_CLIENT_ID'];
    const secret = env[K + '_CLIENT_SECRET'];
    if (cid && secret) {
      on[k] = { name, iss: env[K + '_ISSUER'] || iss, cid, secret };
    }
  }
  const wait = new Map<string, { k: string; nonce: string; ver: string; user?: string; end: number }>();
  const back = (k: string) => `${base}/auth/${k}/callback`;
  const meta = async (p: Provider): Promise<Meta> => {
    if (!p.meta || p.metaEnd! < Date.now()) {
      p.meta = await get(p.iss + '/.well-known/openid-configuration');
      p.metaEnd = Date.now() + 36e5;
    }
    return p.meta!;
  };
  const claims = async (p: Provider, jwt: string, nonce: string): Promise<Claims> => {
    const [h, b, s] = jwt.split('.') as [string, string, string];
    const head = JSON.parse(Buffer.from(h, 'base64url').toString());
    const c: Claims = JSON.parse(Buffer.from(b, 'base64url').toString());
    const m = await meta(p);
    if (head.alg !== 'RS256') {
      throw Error('unexpected signature type');
    }
    const key = (await get(m.jwks_uri)).keys.find(
      (x: JsonWebKey & { kid?: string }) => x.kid === head.kid && x.kty === 'RSA',
    );
    if (
      !key ||
      !crypto.verify(
        'RSA-SHA256',
        Buffer.from(h + '.' + b),
        crypto.createPublicKey({ key, format: 'jwk' }),
        Buffer.from(s, 'base64url'),
      )
    ) {
      throw Error('bad signature');
    }
    const now = Date.now() / 1e3;
    if (
      c.iss !== m.issuer ||
      c.aud !== p.cid ||
      !(c.exp > now - 60) ||
      c.nonce !== nonce ||
      typeof c.sub !== 'string' ||
      !c.sub
    ) {
      throw Error('bad claims');
    }
    return c;
  };
  return {
    list: Object.entries(on).map(([k, p]) => ({ id: k, name: p.name })),
    has: (k: string) => Object.hasOwn(on, k),
    async begin(k: string, user?: string) {
      const p = on[k]!;
      const m = await meta(p);
      const t = Date.now();
      for (const [x, v] of wait) {
        if (v.end < t) {
          wait.delete(x);
        }
      }
      if (wait.size > 5000) {
        throw Error('too many sign-ins at once');
      }
      const state = id(24);
      const nonce = id();
      const ver = b64(crypto.randomBytes(32));
      wait.set(state, { k, nonce, ver, user, end: t + 6e5 });
      return {
        state,
        url:
          m.authorization_endpoint +
          '?' +
          new URLSearchParams({
            client_id: p.cid,
            redirect_uri: back(k),
            response_type: 'code',
            scope: 'openid email',
            state,
            nonce,
            code_challenge: b64(crypto.createHash('sha256').update(ver).digest()),
            code_challenge_method: 'S256',
            prompt: 'select_account',
          }),
      };
    },
    async finish(k: string, state: string, code: string) {
      const w = wait.get(state);
      wait.delete(state);
      if (!w || w.k !== k || w.end < Date.now()) {
        throw Error('this sign-in is too old');
      }
      const p = on[k]!;
      const m = await meta(p);
      const t = await get(m.token_endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          code,
          redirect_uri: back(k),
          client_id: p.cid,
          client_secret: p.secret,
          code_verifier: w.ver,
        }),
      });
      const c = await claims(p, t.id_token, w.nonce);
      return {
        sub: c.sub,
        email: c.email && c.email_verified !== false ? String(c.email).slice(0, 200) : '',
        /* a company account: Google itself says it runs this domain */
        firm:
          k === 'google' &&
          c.email_verified === true &&
          typeof c.hd === 'string' &&
          /^[a-z0-9.-]{3,100}$/i.test(c.hd) &&
          String(c.email)
            .toLowerCase()
            .endsWith('@' + c.hd.toLowerCase())
            ? c.hd.toLowerCase()
            : '',
        user: w.user,
      };
    },
  };
};
