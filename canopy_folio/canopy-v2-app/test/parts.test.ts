import { readPrices } from '../src/lists.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { over, pinOk, videoOf } from '../src/rules.ts';

const PORT = 8442;
const at = `http://localhost:${PORT}`;
const PDF = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(900, 65)]);

test('only players we know, and safe video files, become a video', () => {
  assert.equal(
    videoOf('https://youtu.be/dQw4w9WgXcQ?t=3')?.src,
    'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
  );
  assert.equal(videoOf('youtube.com/shorts/dQw4w9WgXcQ')?.from, 'YouTube');
  assert.equal(videoOf('https://vimeo.com/123456789')?.from, 'Vimeo');
  assert.equal(videoOf('https://files.example/reel.mp4')?.from, 'files.example');
  for (const bad of [
    'javascript:alert(1)',
    'https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ',
    'http://a.example/x.mp4',
    'https://youtube.com/watch?v="><script>',
    '',
  ])
    assert.equal(videoOf(bad), null, bad);
});

test('a link stops after its last day', () => {
  assert.equal(over('2027-01-31', Date.parse('2027-01-31T20:00:00Z')), false);
  assert.equal(over('2027-01-31', Date.parse('2027-02-01T13:00:00Z')), true);
  assert.equal(over(''), false);
  assert.ok(pinOk('Lemon 42') && !pinOk('ab') && !pinOk('<b>x</b>'));
});

test('what is locked never leaves without the code', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'canopy-parts-'));
  const p = spawn(process.execPath, ['server/server.mjs'], {
    env: { ...process.env, PORT: String(PORT), CANOPY_DATA: dir, CANOPY_URL: '', CANOPY_PHONE: '' },
    stdio: 'ignore',
  });
  t.after(async () => {
    const gone = new Promise((ok) => p.once('exit', ok));
    p.kill();
    await gone;
    fs.rmSync(dir, { recursive: true, force: true });
  });
  for (let i = 0; i < 400; i++) {
    if (
      await fetch(at + '/api/me').then(
        (r) => r.ok,
        () => false,
      )
    )
      break;
    await new Promise((ok) => setTimeout(ok, 100));
  }
  let cookie = '';
  const ask = async (m: string, u: string, b?: object | Buffer, type = 'application/json', as = cookie) => {
    const r = await fetch(at + u, {
      method: m,
      headers: { origin: at, ...(b ? { 'content-type': type } : {}), ...(as ? { cookie: as } : {}) },
      body: b ? (Buffer.isBuffer(b) ? new Uint8Array(b) : JSON.stringify(b)) : undefined,
    });
    const c = r.headers.get('set-cookie');
    if (c && as === cookie && b && /sign/.test(u)) cookie = c.split(';')[0]!;
    const text = await r.text();
    let o: any = {};
    try {
      o = JSON.parse(text);
    } catch {}
    return { code: r.status, text, o, head: r.headers };
  };
  await ask('POST', '/api/signup', { email: 'parts@test.example', password: 'a quiet river 77' });
  assert.equal(
    (await ask('POST', '/api/file', Buffer.alloc(900, 66), 'application/pdf')).code,
    400,
    'not really a PDF',
  );
  const one = (await ask('POST', '/api/file', PDF, 'application/pdf')).o.file;
  const two = (await ask('POST', '/api/file', PDF, 'application/pdf')).o.file;
  assert.match(one, /^\/f\/[0-9a-f]{32}\.pdf$/);
  const draft = {
    job: 'Baker',
    look: 'photo',
    about: 'business',
    name: 'Oven Street',
    services: ['Bread'],
    links: {},
    pin: 'Lemon 42',
    more: [
      { t: 'Old sale', u: 'https://sale.example/', until: '2020-01-01' },
      { t: 'New sale', u: 'https://sale.example/new', until: '2099-01-01' },
    ],
    extra: [
      { k: 'price', lock: true, l: [{ t: 'SECRETCAKE', p: '£99' }] },
      { k: 'ask', l: [{ t: 'Do you deliver?', d: 'Yes, in <b>town</b>.' }, { t: 'Half' }] },
      {
        k: 'file',
        l: [
          { f: one, t: 'Menu' },
          { f: two, t: 'Rate card', b: '1' },
          { f: '/f/' + 'a'.repeat(32) + '.pdf', t: 'Not mine' },
        ],
      },
      { k: 'nonsense', l: [{ t: 'x' }] },
      { k: 'video', l: [{ u: 'https://youtu.be/dQw4w9WgXcQ', t: 'Reel' }, { u: 'https://evil.example/x' }] },
    ],
  };
  const put = await ask('PUT', '/api/draft', { draft });
  assert.equal(put.code, 200, put.text);
  const kept = put.o.page.draft.extra;
  assert.deepEqual(
    kept.map((b: any) => [b.k, b.l.length]),
    [
      ['price', 1],
      ['ask', 1],
      ['file', 2],
      ['video', 2],
    ],
  );
  const live = await ask('POST', '/api/publish', { rev: put.o.page.rev });
  assert.equal(live.code, 200, live.text);
  assert.equal(live.o.page.changed, false);
  const slug = live.o.page.slug;
  const rpc = (name: string, a = {}) =>
    ask(
      'POST',
      `/${slug}/mcp`,
      { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: a } },
      'application/json',
      '',
    );
  const out = [
    await ask('GET', '/' + slug, undefined, '', ''),
    await ask('GET', `/${slug}.json`, undefined, '', ''),
    await ask('GET', `/${slug}/llms.txt`, undefined, '', ''),
    await ask('GET', `/${slug}/canopy.json`, undefined, '', ''),
    await ask('GET', `/api/like?name=${slug}`, undefined, '', ''),
    await rpc('get_tree_summary'),
    await rpc('get_node_details', { id: 'prices' }),
    await rpc('get_node_details', { id: 'files' }),
  ];
  for (const r of out) {
    assert.ok(r.text.length > 40);
    assert.ok(!/SECRETCAKE|£99|Lemon/i.test(r.text), r.text.slice(0, 200));
    assert.ok(!r.text.includes('Old sale'), 'a link past its last day');
  }
  assert.ok(out[0]!.text.includes('New sale'), 'the link that is still open');
  assert.match(out[0]!.text, /(&lt;|&#60;)b(>|&gt;|&#62;)town/);
  assert.ok(!out[1]!.text.includes(two), 'the address of a file that asks for a name');
  assert.match(
    out[0]!.head.get('content-security-policy')!,
    /frame-src https:\/\/www\.youtube-nocookie\.com/,
  );
  assert.equal(out[6]!.o.result.structuredContent.error.code, 'no_such_part');
  assert.ok(out[6]!.o.result.structuredContent.error.allowed.includes('questions'));

  /* files */
  const bare = (u: string, h = {}) => fetch(at + u, { headers: h });
  const f1 = await bare(one, { range: 'bytes=0-4' });
  assert.equal(f1.status, 206);
  assert.equal(await f1.text(), '%PDF-');
  assert.equal(f1.headers.get('content-range'), `bytes 0-4/${PDF.length}`);
  assert.equal((await bare(two)).status, 404);
  assert.equal((await bare(two + '?k=zzzzzzzzz.abc')).status, 404);
  assert.equal(
    (await ask('POST', '/api/lend', { to: slug, file: two, name: 'Ann' }, undefined, '')).code,
    400,
  );
  const got = await ask(
    'POST',
    '/api/lend',
    { to: slug, file: two, name: 'Ann', reply: 'ann@test.example' },
    undefined,
    '',
  );
  assert.equal((await bare(got.o.file)).status, 200);
  assert.equal(
    (await bare(got.o.file.replace(two, one).replace(/.$/, '!'))).status,
    200,
    'an open file needs no key',
  );

  /* the code */
  assert.equal((await ask('POST', '/api/open', { name: slug, pin: 'wrong' }, undefined, '')).code, 401);
  const opened = await ask('POST', '/api/open', { name: slug, pin: 'lemon42' }, undefined, '');
  assert.ok(opened.o.parts.price.includes('SECRETCAKE'));
  let n = 0;
  for (let i = 0; i < 16; i++)
    n = (await ask('POST', '/api/open', { name: slug, pin: 'no' + i }, undefined, '')).code;
  assert.equal(n, 429, 'guessing stops');

  /* messages */
  const m = (await ask('GET', '/api/messages')).o.messages;
  assert.equal(m[0].about, 'Rate card');
  const soon = Date.now() + 864e5;
  const k = await ask('POST', '/api/messages/keep', {
    id: m[0].id,
    note: 'Nice\nperson',
    later: soon,
    stage: 'quote',
  });
  assert.deepEqual(k.o.now, { note: 'Nice\nperson', later: soon, stage: 'quote', done: 0 });
  assert.equal((await ask('POST', '/api/messages/keep', { id: 'x', note: 'a' })).code, 404);
  assert.equal((await ask('POST', '/api/ready', { name: 'Rates', body: 'From £20.' })).o.ready.length, 1);

  /* assistants, and numbers to download */
  const c = (await ask('GET', '/api/calls')).o.calls;
  assert.deepEqual([c.length, c[0].ok, c[1].ok, c[1].tool], [4, 1, 0, 'get_node_details']);
  assert.match((await ask('GET', '/api/numbers.csv')).text, /Came from,AI assistants,3/);
  assert.equal((await ask('GET', '/api/numbers.csv', undefined, '', '')).code, 401);

  /* without a code nothing locked can be published */
  const bad = await ask('PUT', '/api/draft', { draft: { ...draft, pin: '' }, force: true });
  assert.equal((await ask('POST', '/api/publish', { rev: bad.o.page.rev })).o.at, 'pin');
  /* a file nobody uses stays for an hour, then goes; the ones on the page stay */
  assert.equal((await bare(one)).status, 200);
});

test('a pasted price list becomes rows, with its groups and the words under a price', () => {
  assert.deepEqual(
    readPrices(
      'CUTS\nDry trim ..... £30\nCut and finish - 45\nWith a wash.\n\nCOLOUR:\nHalf head, 110\nFull colour from 90',
    ),
    [
      { t: 'Dry trim', p: '£30', g: 'Cuts' },
      { t: 'Cut and finish', p: '45', g: 'Cuts', d: 'With a wash.' },
      { t: 'Half head', p: '110', g: 'Colour' },
      { t: 'Full colour', p: 'from 90', g: 'Colour' },
    ],
  );
  assert.deepEqual(readPrices(''), []);
  assert.equal(readPrices(Array(300).fill('Tea 2').join('\n')).length, 40);
});
