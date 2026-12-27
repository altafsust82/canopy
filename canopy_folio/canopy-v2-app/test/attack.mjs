// Attack run: throws wrong types, huge values and odd addresses at every address of the server for 40 seconds.
// It uses its own empty storage, never yours. Run: node canopy_folio/canopy-v2-app/test/attack.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
const port = process.argv[2] || '5790',
  app = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'),
  B = 'http://localhost:' + port,
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'canopy-attack-'));
const out = [];
const srv = spawn(process.execPath, [app + '/server/server.mjs'], {
  env: { ...process.env, PORT: port, CANOPY_DATA: dir, CANOPY_LIMIT: '100000', CANOPY_LINKCHECK: '0' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
for (const s of [srv.stdout, srv.stderr]) s.on('data', (d) => out.push(String(d)));
let dead = false;
srv.on('exit', () => (dead = true));
for (let i = 0; i < 300; i++) {
  try {
    await fetch(B + '/robots.txt');
    break;
  } catch {
    await new Promise((r) => setTimeout(r, 100));
  }
}
const end = Date.now() + 40000,
  H = { origin: B, 'content-type': 'application/json' };
let ck = '',
  n = 0,
  bad = [];
const rq = async (m, p, b, h = {}) => {
  n++;
  const r = await fetch(B + p, {
    method: m,
    redirect: 'manual',
    headers: { ...H, ...(ck ? { cookie: ck } : {}), ...h },
    body: ['GET', 'HEAD'].includes(m) ? undefined : typeof b === 'string' ? b : JSON.stringify(b),
  });
  const t = await r.text();
  if (r.status >= 500) bad.push([r.status, m, p, JSON.stringify(b)?.slice(0, 200)]);
  return {
    s: r.status,
    t,
    h: r.headers,
    j: (() => {
      try {
        return JSON.parse(t);
      } catch {}
    })(),
  };
};
let r = await rq('POST', '/api/signup', { email: 'a@a.example', password: 'three random words' });
ck = r.h.get('set-cookie').split(';')[0];
const src = fs.readFileSync(app + '/server/api.ts', 'utf8'),
  apis = [
    ...new Set([...src.matchAll(/'(GET|POST|PUT) (\/api\/[\w/]+)'/g)].map((m) => m[1] + ' ' + m[2])),
  ].filter(
    (x) => !/delete$|signout|password|signup|signin|import|prove/.test(x) || /messages\/delete/.test(x),
  );
const csrc = ['visitor', 'owner', 'crew', 'polls', 'gifts']
    .map((x) => fs.readFileSync(app + '/../canopy-calendar/src/' + x + '.ts', 'utf8'))
    .join(''),
  cals = [
    ...new Set([...csrc.matchAll(/'(GET|POST|PUT) ([a-z]+)'/g)].map((m) => m[1] + ' /api/cal/' + m[2])),
  ].filter((x) => !/link/.test(x));
const good = {
  job: 'Photographer',
  name: 'Fuzz One',
  town: 'Leeds',
  services: ['Weddings'],
  msg: true,
  list: true,
  links: { instagram: '@a' },
  look: 'photo',
  ai: true,
};
/* a file of its own, for the parts */
const lent = (
  await rq('POST', '/api/file', '%PDF-1.4\n' + 'a'.repeat(500), { 'content-type': 'application/pdf' })
).j.file;
await rq('PUT', '/api/draft', { draft: good });
r = await rq('GET', '/api/me');
let rev = r.j.page.rev;
r = await rq('POST', '/api/publish', { rev, handle: 'fuzzone' });
r = await rq('POST', '/api/cal/begin', { tz: 'Europe/London' });
await rq('PUT', '/api/cal/rules', { rules: { ...r.j.rules, on: true } });
const ct = (await rq('GET', '/api/cal/desk')).j.rules.types[0].id;
console.log(apis.length + cals.length, 'addresses under attack');
const V = [
  null,
  true,
  0,
  -1,
  1e308,
  -8.64e15,
  8.64e15,
  NaN,
  '',
  'constructor',
  '__proto__',
  'toString',
  "' OR 1=1--",
  '<img src=x onerror=1>',
  '\u0000\ud83d',
  'x'.repeat(5000),
  [],
  [[]],
  {},
  { a: 1 },
  ['free'],
  [null],
  { length: 5 },
  '2026-99-99',
  '../../etc/passwd',
  '%00',
  '%',
];
const F =
    'name draft rev force handle card to reply body site about id done on sum url file paste zip kind from label why note ai shy stat tool args days slug check type types start end at off day zone tz open hours mins token t act key note place addr title min max gap q page links pin later stage body drop email file'.split(
      ' ',
    ),
  R = (a) => a[(Math.random() * a.length) | 0];
const obj = () => {
  const o = {};
  for (const f of F) if (Math.random() < 0.45) o[f] = R(V);
  if (Math.random() < 0.5) o.name = 'fuzzone';
  if (Math.random() < 0.6) o.who = 'fuzzone';
  if (Math.random() < 0.5) o.type = ct;
  if (Math.random() < 0.5) {
    o.reply = 'a@b.example';
    o.name = 'V';
  }
  if (Math.random() < 0.5) o.start = R([1e15, 8.7e15, 9e15, -9e15, Date.now() + 864e5, 'x']);
  delete o.site;
  if (Math.random() < 0.4) o.to = 'fuzzone';
  if (Math.random() < 0.2) o.pin = 'LEMON42';
  if (Math.random() < 0.3) o.file = lent;
  if (Math.random() < 0.3) o.stage = R(['new', 'talk', 'quote', 'won', '']);
  if (Math.random() < 0.3)
    o.links = [R(V), 'http://127.0.0.1/', 'http://[::1]/', 'https://a.example/' + R(V)];
  return o;
};
/* the parts somebody can add, half right and half broken */
const part = () => {
  const line = () => {
    const x = R([
      { t: 'Cut', p: '£30', g: 'Cuts', d: 'One\nTwo', n: 'New', b: '1' },
      { u: 'https://youtu.be/dQw4w9WgXcQ', t: 'Watch' },
      { f: lent, t: 'Rates', b: R(['1', '']) },
      { t: 'Open day', at: R(['2099-01-01T10:00', '1999-01-01T10:00', '275760-09-13']), d: 'Now' },
      { t: 'Mia', d: 'Good', r: R([5, 99, -1, 'x']), s: 'Google' },
    ]);
    return Math.random() < 0.4 ? { ...x, [R(['t', 'd', 'u', 'f', 'at', 'r', 'p', 'g'])]: R(V) } : x;
  };
  return {
    k: R(['price', 'pack', 'ask', 'video', 'file', 'say', 'seen', 'count', 'place', R(V)]),
    lock: R([true, false, R(V)]),
    l: R([[line(), line()], [line()], R(V)]),
  };
};
const dr = () => {
  const d = { ...good, pin: R(['LEMON42', 'LEMON42', R(V)]), extra: [part(), part(), part()] };
  for (const k of 'job look about name town line hours work msg more star tone font stat ai shy mark marked markBy info story path badge shade round edge room photo services own links extra pin cc phone call wa email mail list'.split(
    ' ',
  ))
    if (Math.random() < 0.35)
      d[k] = R([
        ...V,
        [{ t: 'a', u: R(V) }],
        ['x'.repeat(39) + '😀', 'A'.repeat(39) + '😀b'],
        'n'.repeat(39) + '😀',
        { [R(['constructor', '__proto__', 'Weddings'])]: { d: R(V), p: R(V) } },
        [{ t: R(V), a: R(V), y: R(V), w: R(V) }],
      ]);
  return d;
};
let i = 0;
while (Date.now() < end && !dead) {
  i++;
  const jobs = [];
  for (let k = 0; k < 8; k++) {
    const [m, p] = R([...apis, ...cals]).split(' ');
    jobs.push(
      m === 'GET'
        ? rq(
            m,
            p +
              '?' +
              new URLSearchParams(
                Object.fromEntries(Object.entries(obj()).map(([a, b]) => [a, String(b).slice(0, 300)])),
              ),
          )
        : rq(m, p, Math.random() < 0.05 ? R(['{', '[]', 'null', '5', '"x"', '[[[[']) : obj()),
    );
  }
  jobs.push(
    rq('POST', '/fuzzone/mcp', {
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: {
        name: R([
          'get_tree_summary',
          'get_node_details',
          'get_available_slots',
          'draft_booking',
          'draft_message',
          R(V),
        ]),
        arguments: R([
          ...V,
          {
            id: R(V),
            start: R([...V, '-271821-04-20T00:00:00Z', '+275760-09-13T00:00:00Z']),
            visit: R(V),
            from: R(V),
            days: R(V),
            message: R(V),
          },
        ]),
      },
    }),
  );
  if (i % 3 === 0) {
    const a = await rq('PUT', '/api/draft', { draft: dr(), force: true });
    if (a.s === 200) {
      await rq('POST', '/api/publish', { rev: a.j.page.rev });
      for (const x of [
        '/fuzzone',
        '/fuzzone.json',
        '/fuzzone/llms.txt',
        '/fuzzone/book',
        '/api/export',
        '/api/numbers.csv',
      ])
        jobs.push(
          rq('GET', x).then((q) => {
            if (
              !/llms|json|csv/.test(x) &&
              /function Object|\[object Object\]|>undefined<|<img src=x/.test(q.t) &&
              x !== '/api/export'
            )
              bad.push([
                'ODD TEXT',
                x,
                q.t.match(/.{60}(function Object|\[object Object\]|>undefined<|<img src=x).{60}/s)?.[0],
              ]);
          }),
        );
    }
  }
  for (const x of [
    R([
      '/%',
      '/%ff',
      '/..%2f..%2fserver/server.mjs',
      '/server/server.mjs',
      '/storage/canopy.db',
      '/index.html%00',
      '//evil.example/x',
      '/build/../server/auth.ts',
      '/server/settings.ts',
      '/src/app/main.ts',
      '/package.json',
      '/p/' + '0'.repeat(32) + '.jpg',
      '/f/' + '0'.repeat(32) + '.pdf',
      '/f/../canopy.db',
      '/f/%2e%2e/canopy.db',
      lent,
      lent + '?until=9e99&key=' + encodeURIComponent(String(R(V)).toWellFormed()).slice(0, 200),
      '/.git/config',
      '/cal/web/../src/get.ts',
      '/cal/web/%2e%2e/src/get.ts',
      '/constructor',
      '/__proto__',
      '/fuzzone/book?type=' + encodeURIComponent(String(R(V)).toWellFormed()).slice(0, 900),
      '/directory?q=' + encodeURIComponent(String(R(V)).toWellFormed()).slice(0, 900) + '&page=' + R(V),
    ]),
  ])
    jobs.push(
      rq('GET', x).then((q) => {
        if (/server\/|storage|\.git|\/src\/|canopy\.db/.test(x) && q.s === 200) bad.push(['LEAK', x]);
      }),
    );
  await Promise.all(jobs.map((j) => j.catch((e) => bad.push(['NET', e.cause?.code || e.message]))));
}
const seen = new Map();
for (const b of bad) {
  const k = [b[0], b[1], b[2]?.split?.('?')[0]].join(' ');
  if (!seen.has(k)) seen.set(k, [0, b]);
  seen.get(k)[0]++;
}
console.log(n, 'requests', dead ? 'SERVER DIED' : 'alive', 'problems', bad.length);
for (const [k, [c, b]] of seen) console.log(c, k, b[3] || b[2] || '');
const errs = [
  ...new Set(
    out
      .join('')
      .split('\n')
      .filter((l) => /Error|^\s+at .*(server|calendar|render|agent)/.test(l)),
  ),
].slice(0, 30);
console.log(errs.join('\n').slice(0, 4000));
srv.on('exit', () => {
  fs.rmSync(dir, { recursive: true, force: true });
  process.exit(bad.length ? 1 : 0);
});
if (dead) process.exit(1);
srv.kill();
