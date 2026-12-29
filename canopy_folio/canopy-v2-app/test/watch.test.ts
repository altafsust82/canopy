/* The watch on standards and importers, with a small website of its own in place of the real ones. */
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

test('says what is new once, and when an importer finds much less', async (t) => {
  let posts = ['v1'];
  let links = 6;
  let up = true;
  const web = http.createServer((q, r) => {
    if (!up) return void r.writeHead(500).end();
    if (q.url!.endsWith('feed.atom')) {
      r.writeHead(200, { 'content-type': 'application/atom+xml' });
      return void r.end(
        `<feed xmlns="http://www.w3.org/2005/Atom">${posts.map((p, i) => `<entry><title>${p}</title><link href="https://x.example/${p}"/><updated>2026-0${i + 1}-02T00:00:00Z</updated></entry>`).join('')}</feed>`,
      );
    }
    r.writeHead(200, { 'content-type': 'text/html' });
    r.end(
      `<html><head><title>Ana Moor</title></head><body><h1>Ana Moor</h1>${Array.from({ length: links }, (_, i) => `<a href="https://shop${i}.example/a">Shop number ${i}</a>`).join('')}</body></html>`,
    );
  });
  await new Promise<void>((ok) => web.listen(0, '127.0.0.1', ok));
  const at = '127.0.0.1:' + (web.address() as AddressInfo).port;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'canopy-watch-'));
  t.after(() => {
    web.close();
    fs.rmSync(dir, { recursive: true, force: true });
  });
  const list = path.join(dir, 'list.txt');
  fs.writeFileSync(
    list,
    `# mine\nfeed|A standard|http://${at}/x.example/feed.atom|server/agent.ts\npage|Some links|http://${at}/x.example/ana|server/import.ts\n`,
  );
  const tool = path.join(path.dirname(fileURLToPath(import.meta.url)), '../tools/watch.mjs');
  const run = (...a: string[]) =>
    new Promise<{ code: number; out: string }>((ok) =>
      execFile(
        process.execPath,
        [tool, ...a],
        {
          env: {
            ...process.env,
            CANOPY_DATA: dir,
            CANOPY_WATCH: list,
            CANOPY_IMPORT_TEST: at,
            CANOPY_URL: '',
          },
        },
        (e, out, err) => ok({ code: e ? Number(e.code) : 0, out: out + err }),
      ),
    );
  let r = await run();
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /A standard: first look, newest: v1/);
  assert.match(r.out, /Some links: still works, 7 links/);
  posts = ['v1', 'v2'];
  r = await run('look');
  assert.equal(r.code, 1);
  assert.match(r.out, /A standard: 1 new\. Look at server\/agent\.ts/);
  assert.match(r.out, /2026-02-02 {2}v2/);
  assert.match((await run()).out, /1 new/, 'only looking remembers nothing');
  assert.match((await run()).out, /A standard: nothing new/);
  links = 1;
  r = await run();
  assert.equal(r.code, 1);
  assert.match(r.out, /now 2 links, before 7/);
  assert.match((await run()).out, /now 2 links, before 7/, 'says it until it works again');
  up = false;
  r = await run();
  assert.equal(r.code, 1);
  assert.match(r.out, /A standard: could not be read/);
  up = true;
  links = 6;
  assert.equal((await run()).code, 0);
});
