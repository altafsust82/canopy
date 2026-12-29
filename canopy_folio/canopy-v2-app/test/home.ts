/* A Canopy of its own for a test: an empty folder, its own address, gone when the test ends. */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { after } from 'node:test';
import { fileURLToPath } from 'node:url';

export const start = async (more: Record<string, string> = {}) => {
  const port = await new Promise<number>((ok) => {
    const x = net.createServer().listen(0, 'localhost', () => {
      const p = (x.address() as net.AddressInfo).port;
      x.close(() => ok(p));
    });
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'canopy-test-'));
  const app = path.join(path.dirname(fileURLToPath(import.meta.url)), '../server/server.mjs');
  let out = '';
  const run = spawn(process.execPath, [app], {
    env: {
      ...process.env,
      PORT: String(port),
      CANOPY_DATA: dir,
      CANOPY_LIMIT: '1000',
      CANOPY_LINKCHECK: '0',
      ...more,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  for (const s of [run.stdout, run.stderr])
    s.on('data', (d) => {
      out += String(d);
      if (process.env.CANOPY_LOUD) process.stderr.write(String(d));
    });
  after(async () => {
    const gone = new Promise((r) => run.once('exit', r));
    run.kill();
    await gone;
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
  });
  const base = 'http://localhost:' + port;
  for (let i = 0; ; i++) {
    try {
      await fetch(base + '/robots.txt');
      break;
    } catch {
      if (i > 300 || run.exitCode !== null) throw Error('did not start: ' + out);
      await new Promise((r) => setTimeout(r, 100));
    }
  }
  /** One browser: keeps its own sign-in. */
  const browser = () => {
    let ck = '';
    return async (m: string, u: string, b?: unknown, h: Record<string, string> = {}) => {
      const r = await fetch(base + u, {
        method: m,
        redirect: 'manual',
        headers: {
          origin: base,
          ...(b && !(b instanceof Uint8Array) ? { 'content-type': 'application/json' } : {}),
          ...(ck ? { cookie: ck } : {}),
          ...h,
        },
        body:
          b instanceof Uint8Array
            ? new Blob([b as Uint8Array<ArrayBuffer>])
            : b
              ? JSON.stringify(b)
              : undefined,
      });
      const c = r.headers.getSetCookie();
      if (c.length) ck = c.map((x) => x.split(';')[0]).join('; ');
      const bytes = Buffer.from(await r.arrayBuffer());
      let o: any = bytes.toString();
      try {
        o = JSON.parse(o);
      } catch {}
      return { s: r.status, o, h: r.headers, bytes };
    };
  };
  return { base, browser, dir, log: () => out };
};
type Ask = ReturnType<Awaited<ReturnType<typeof start>>['browser']>;
/** Somebody with a page that is online. */
export const owner = async (ask: Ask, draft: object, handle: string) => {
  await ask('POST', '/api/signup', { email: handle + '@a.example', password: 'three random words' });
  let r = await ask('PUT', '/api/draft', { draft });
  if (r.s !== 200) throw Error('draft: ' + JSON.stringify(r.o));
  r = await ask('POST', '/api/publish', { rev: r.o.page.rev, handle });
  if (r.s !== 200) throw Error('publish: ' + JSON.stringify(r.o));
  return r.o;
};
