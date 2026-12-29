/* Answers, headers, public files and limits: everything about talking to a browser. */
import { AsyncLocalStorage } from 'node:async_hooks';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import type { IncomingMessage as Req, OutgoingHttpHeaders as Heads, ServerResponse as Res } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { E } from '../src/page/index.ts';
import { CanopyQR } from '../src/qr.ts';
import { limiter } from './auth.ts';
import { HOME, LIM, LOCAL, base, env, root, secure } from './settings.ts';

export const lim = limiter();

/* companies that collect pages and pictures to teach AI. Assistants a person sends to one page are not in this list. */
export const LEARN =
  'GPTBot ClaudeBot anthropic-ai CCBot Bytespider meta-externalagent FacebookBot Amazonbot cohere-training-data-crawler Diffbot img2dataset ImagesiftBot omgili omgilibot Timpibot AI2Bot PanguBot DeepSeekBot Applebot-Extended Google-Extended'.split(
    ' ',
  );

const LEARN_R = new RegExp('(' + LEARN.join('|') + ')', 'i');

export const learns = (q: Req) => LEARN_R.test(q.headers['user-agent'] || '');

export const QUIET = { 'x-robots-tag': 'noai, noimageai', 'tdm-reservation': '1' };

export class No extends Error {
  code: number;
  /** Which field on the screen it is about. */
  more?: string;
  constructor(code: number, say: string, more?: string) {
    super(say);
    this.code = code;
    this.more = more;
  }
}

export const HEAD: Heads = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'x-frame-options': 'SAMEORIGIN',
  'cross-origin-resource-policy': 'same-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
  'content-security-policy':
    "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; media-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'",
  ...(secure
    ? { 'strict-transport-security': 'max-age=31536000', 'cross-origin-opener-policy': 'same-origin' }
    : {}),
};

/* the booking page alone may be shown inside other websites, when it is asked for that way */
export const FRAMED = {
  'x-frame-options': null,
  'cross-origin-resource-policy': 'cross-origin',
  'content-security-policy': String(HEAD['content-security-policy']).replace(
    "frame-ancestors 'self'",
    'frame-ancestors *',
  ),
};

/* somebody's own small demo: it runs inside a box of its own. It cannot reach the page around it, the visitor's Canopy, or any other website. */
export const BOXED = {
  'content-security-policy':
    "sandbox allow-scripts; default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; form-action 'none'; base-uri 'none'; frame-ancestors 'self'",
  'x-robots-tag': 'noindex, noai',
  'referrer-policy': 'no-referrer',
};

/* a page with a video or a place may show the players and the map we know, or a video file. Nothing loads before somebody taps it. */
export const FILM = {
  'content-security-policy':
    String(HEAD['content-security-policy']).replace("media-src 'self'", "media-src 'self' https:") +
    "; frame-src https://www.youtube-nocookie.com https://player.vimeo.com https://www.loom.com https://www.tiktok.com https://www.instagram.com https://open.spotify.com https://w.soundcloud.com https://www.google.com https://codepen.io https://www.figma.com https://sketchfab.com https://codesandbox.io https://observablehq.com 'self'",
};

export const TYPE = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.pdf': 'application/pdf',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.glb': 'model/gltf-binary',
};

const takes = (q: Req, z: string) => String(q.headers['accept-encoding'] || '').includes(z);

type Extra = Record<string, string | string[] | number | Buffer | null | undefined> & {
  /** The body already made smaller, when a file has it ready. */
  z?: Buffer | null;
  br?: Buffer | null;
};

export const send = (
  q: Req,
  r: Res,
  code: number,
  type: string,
  body: string | Uint8Array,
  h: Extra = {},
): void => {
  if (type === TYPE['.html'] && typeof body === 'string') {
    body = stamp(body);
  }
  let out: Uint8Array = typeof body === 'string' ? Buffer.from(body) : body;
  const { z, br, ...x } = h;
  let e = '';
  if (out.length > 1400 && /text|javascript|json|xml|svg/.test(type)) {
    if (br && takes(q, 'br')) {
      out = br;
      e = 'br';
    } else if (takes(q, 'gzip')) {
      out = z || zlib.gzipSync(out);
      e = 'gzip';
    }
  }
  const all = {
    ...HEAD,
    'content-type': type,
    'cache-control': 'no-cache',
    ...(e ? { 'content-encoding': e } : {}),
    vary: 'Accept-Encoding',
    'content-length': out.length,
    ...x,
  };
  /* null takes one of the usual headers away */
  r.writeHead(code, Object.fromEntries(Object.entries(all).filter((y) => y[1] != null)) as Heads);
  r.end(q.method === 'HEAD' ? undefined : out);
};

export const json = (q: Req, r: Res, code: number, o: unknown, h?: Heads) =>
  send(q, r, code, TYPE['.json'], JSON.stringify(o), { 'cache-control': 'no-store', ...h });

/** Text that many programs read again and again: whoever has it already gets a short "nothing new". */
export const fresh = (q: Req, r: Res, type: string, text: string, h: Heads = {}): void => {
  const etag = '"' + createHash('sha256').update(text).digest('base64url').slice(0, 22) + '"';
  const keep = { etag, 'cache-control': 'public, max-age=60', ...h };
  if (q.headers['if-none-match'] === etag) {
    r.writeHead(304, { ...HEAD, ...keep });
    r.end();
  } else {
    send(q, r, 200, type, text, keep);
  }
};

export const go = (r: Res, to: string, h: Heads = {}): void => {
  r.writeHead(303, { ...HEAD, location: to, 'cache-control': 'no-store', ...h });
  r.end();
};

/* files anyone may fetch. Nothing else in this folder is ever served. */
export const OPEN =
  /^\/(?:(?:index\.html|app\.css|public\.css|map\.css|paper\.css|icon\.svg)|build\/(?:app|public|data|profiles|cv|map|glb)\.js|build\/fonts\.css|fonts\/[\w-]+\.woff2|profiles\/(?:img|fonts)\/[\w-]+\.(?:webp|woff2))$/;

type Ready = { tag: string; b: Buffer; type: string; z: Buffer | null; br: Buffer | null };

const cache = new Map<string, Ready>();

/* each file keeps its smallest form ready. An address with ?v= names one exact version, so a browser may keep it for good. */
export const load = (p: string): Ready | null => {
  const had = cache.get(p);
  let st: fs.Stats;
  try {
    st = fs.statSync(path.join(root, p));
  } catch {
    return null;
  }
  const tag = st.size.toString(36) + '-' + Math.round(st.mtimeMs).toString(36);
  if (had?.tag === tag) {
    return had;
  }
  const b = fs.readFileSync(path.join(root, p));
  const type = TYPE[path.extname(p) as keyof typeof TYPE];
  const words = /text|javascript|svg/.test(type);
  const c: Ready = { tag, b, type, z: words ? zlib.gzipSync(b) : null, br: null };
  if (!p.includes('/img/')) {
    cache.set(p, c);
  }
  if (words) {
    zlib.brotliCompress(b, (e, x) => {
      if (!e) {
        c.br = x;
      }
    });
  }
  return c;
};

const stamp = (t: string) =>
  t.replace(
    /((?:src|href)=")(\/?)((?:build\/)?[\w-]+\.(?:js|css))"/g,
    (m, a: string, l: string, f: string) => {
      const c = OPEN.test('/' + f) && load('/' + f);
      return c ? `${a}${l}${f}?v=${c.tag}"` : m;
    },
  );

/* a picture has one address. A browser that can read the smaller format gets that one. */
export const asset = (q: Req, r: Res, p: string, v: string | null): boolean => {
  const pic = p.endsWith('.webp');
  const c = (pic && /image\/avif/.test(q.headers.accept || '') && load(p.slice(0, -4) + 'avif')) || load(p);
  if (!c) {
    return false;
  }
  const vary = pic ? { vary: 'Accept' } : {};
  const tag = `"${c.tag}"`;
  const keep =
    v === c.tag
      ? 'public, max-age=31536000, immutable'
      : /\.(webp|woff2)$/.test(p)
        ? 'public, max-age=2592000'
        : 'no-cache';
  if (q.headers['if-none-match'] === tag) {
    r.writeHead(304, { ...HEAD, ...vary, etag: tag, 'cache-control': keep });
    r.end();
  } else {
    send(q, r, 200, c.type, c.b, {
      ...vary,
      etag: tag,
      ...(c.z ? { z: c.z, br: c.br } : {}),
      'cache-control': keep,
    });
  }
  return true;
};

for (const f of [
  'app.css',
  'build/app.js',
  'public.css',
  'build/public.js',
  'build/data.js',
  'build/profiles.js',
  'build/fonts.css',
]) {
  load('/' + f);
}

/* limits count one home or phone as one visitor: an IPv6 line owns a whole block of addresses, so only its first half is used */
export const ip = (q: Req): string => {
  const a = (
    (env.CANOPY_PROXY === '1' &&
      String(q.headers['x-forwarded-for'] || '')
        .split(',')
        .pop()!
        .trim()) ||
    q.socket.remoteAddress ||
    ''
  ).replace(/^::ffff:(?=\d+\.)/, '');
  return a.includes(':') ? a.split('::')[0]!.split(':').slice(0, 4).join(':') + '::' : a;
};

export const slow = (k: string, n: number, min: number) => {
  if (lim.over(k, n * LIM, min * 6e4)) {
    throw new No(429, 'Too many tries. Wait a few minutes, then try again.');
  }
};

export const body = (q: Req, max: number): Promise<Buffer> =>
  new Promise((ok, no) => {
    const l: Buffer[] = [];
    let n = 0;
    q.on('data', (d: Buffer) => {
      n += d.length;
      if (n > max) {
        no(new No(413, 'That is too large to save.'));
        q.resume();
        l.length = 0;
      } else {
        l.push(d);
      }
    });
    q.on('end', () => ok(Buffer.concat(l)));
    q.on('error', no);
  });

/* the address this visitor used: links they see must work where they are. Only this computer's own network is accepted. */
export const here = new AsyncLocalStorage<string>();

export const at = () => here.getStore() || base;

export const seen = (q: Req) =>
  !env.CANOPY_URL && LOCAL.test(q.headers.host || '') ? 'http://' + q.headers.host : base;

export const ours = (h: string) =>
  LOCAL.test(h) || /^\[::1\](?::\d+)?$/.test(h) || h.toLowerCase() === HOME.host;

export const near = () =>
  Object.entries(os.networkInterfaces())
    .flatMap(([n, l]) =>
      l!
        .filter((x) => x.family === 'IPv4' && !x.internal && LOCAL.test(x.address))
        .map((x) => ({ n, ip: x.address })),
    )
    .sort((a, b) => +/wi-?fi|wlan|wireless/i.test(b.n) - +/wi-?fi|wlan|wireless/i.test(a.n));

export const code = (u: string) => {
  const M = CanopyQR(u)!;
  const n = M.length;
  let d = '';
  M.forEach((r, y) =>
    r.forEach((v, x) => {
      if (v) {
        d += `M${x + 4} ${y + 4}h1v1h-1z`;
      }
    }),
  );
  return `<svg viewBox="0 0 ${n + 8} ${n + 8}" width="260" height="260" role="img" aria-label="QR code for ${u}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n + 8}v${n + 8}H0z"/><path fill="#180b12" d="${d}"/></svg>`;
};

/* plain pages made here: the directory and "not found" */
export const plain = (q: Req, r: Res, code: number, title: string, inner: string, more = '') =>
  send(
    q,
    r,
    code,
    TYPE['.html'],
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${E(title)}</title>${code === 200 ? '' : '<meta name="robots" content="noindex">'}${more}<link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="stylesheet" href="/public.css"></head><body class="v-plain"><header><a href="/"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.500L8 12l6.500 6.500" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>Canopy</a></header><main>${inner}</main></body></html>`,
  );

export const lost = (q: Req, r: Res, code = 404) =>
  plain(
    q,
    r,
    code,
    'Page not found',
    '<h1>This page is not here</h1><p>The link may be wrong, or the owner took the page offline.</p><p><a class="b" href="/">Make your own page</a></p>',
  );
