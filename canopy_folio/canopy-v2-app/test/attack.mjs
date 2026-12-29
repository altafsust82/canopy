// Attack run: throws wrong types, huge values and odd addresses at every address of the server for 40 seconds.
// It uses its own empty storage, never yours. Run: node canopy_folio/canopy-v2-app/test/attack.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import http from 'node:http';
const port = process.argv[2] || '5790',
  app = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'),
  B = 'http://localhost:' + port,
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'canopy-attack-'));
const out = [];
/* plays GitHub, ORCID and other websites, and answers with nonsense in the right shape */
const odd = () => {
  const V = [
    null,
    5,
    '',
    'x'.repeat(3000),
    [],
    {},
    [null],
    { value: 9 },
    { value: '2020' },
    { value: '<img src=x onerror=1>' },
  ];
  const v = () => V[(Math.random() * V.length) | 0];
  const o = (...k) => Object.fromEntries(k.map((x) => [x, Math.random() < 0.6 ? v() : { value: 'A' }]));
  const stay = () => ({
    summaries: [
      { s: { ...o('role-title', 'department-name', 'start-date', 'end-date'), organization: v() } },
      v(),
    ],
  });
  return JSON.stringify(
    Math.random() < 0.15
      ? v()
      : {
          login: 'ada',
          name: v(),
          bio: v(),
          location: v(),
          blog: v(),
          avatar_url: v(),
          twitter_username: v(),
          type: v(),
          person: {
            name: Math.random() < 0.5 ? v() : o('given-names', 'family-name', 'credit-name'),
            biography: { content: v() },
            'researcher-urls': { 'researcher-url': [{ 'url-name': v(), url: v() }, v()] },
          },
          'activities-summary': {
            employments: Math.random() < 0.3 ? v() : { 'affiliation-group': [stay(), v()] },
            educations: { 'affiliation-group': v() },
            distinctions: { 'affiliation-group': [stay()] },
            fundings: { group: [{ 'funding-summary': [{ title: v(), 'start-date': v() }, v()] }, v()] },
            works: {
              group: [
                {
                  'work-summary': [
                    {
                      title: { title: v() },
                      'publication-date': o('year', 'month', 'day'),
                      'external-ids': v(),
                      url: v(),
                    },
                  ],
                },
                {
                  'work-summary': [
                    {
                      title: { title: { value: 'T' } },
                      'publication-date': o('year'),
                      'external-ids': {
                        'external-id': [{ 'external-id-type': 'doi', 'external-id-value': v() }, v()],
                      },
                    },
                  ],
                },
                v(),
              ],
            },
          },
        },
  );
};
const other = http.createServer((q, r) => {
  if (/github\.com\/[^/]+$/.test(q.url) && !q.url.includes('api.'))
    return r
      .setHeader('content-type', 'text/html')
      .end(
        '<span itemprop="name">Ada</span>' +
          'pinned-item-list-item-content <a href="/a/b'
            .concat(
              Math.random() < 0.5 ? '"' : '',
              '> aria-label="stars"</svg> 9k <p class="pinned-item-desc"><img src=x onerror=1>',
            )
            .repeat(3),
      );
  if (Math.random() < 0.1) r.statusCode = 500;
  r.setHeader('content-type', q.url.includes('.html') ? 'text/html' : 'application/json').end(odd());
});
await new Promise((ok) => other.listen(0, '127.0.0.1', ok));
const there = 'localhost:' + other.address().port;
const srv = spawn(process.execPath, [app + '/server/server.mjs'], {
  env: {
    ...process.env,
    PORT: port,
    CANOPY_DATA: dir,
    CANOPY_LIMIT: '100000',
    CANOPY_LINKCHECK: '0',
    CANOPY_IMPORT_TEST: there,
  },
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
/* a page for somebody else, and the links that go with it */
const care = (await rq('POST', '/api/care/new', { name: 'Fuzz client', folder: 'A' })).j?.id || 'x';
const src = [
    'api',
    'talk',
    'entry',
    'shorts',
    'news',
    'club',
    'saved',
    'parts',
    'live',
    'goods',
    'mind',
    'tied',
    'bits',
    'care',
    'rooms',
    'stock',
    'parcels',
  ]
    .map((x) => fs.readFileSync(app + '/server/' + x + '.ts', 'utf8'))
    .join(''),
  apis = [
    ...new Set([...src.matchAll(/'(GET|POST|PUT) (\/api\/[\w/]+)'/g)].map((m) => m[1] + ' ' + m[2])),
  ].filter(
    (x) =>
      !/delete$|signout|password|signup|signin|import|prove|api\/feed/.test(x) || /messages\/delete/.test(x),
  );
const csrc = ['visitor', 'owner', 'crew', 'polls', 'gifts', 'half', 'money']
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
    'name draft rev force handle card to reply body site about id done on sum url file paste zip kind from label why note ai shy stat tool args days slug check type types start end at off day zone tz open hours mins token t act key note place addr title min max gap q page links pin later stage body drop email file what news answers answer files form tags stars show key id code u word client auth sig ticket trust camp via made told soon look do day place guests seat subject auto cost try sure kind hours url pics k to h off role folder shelf away code user ids mine more part style foot from job demo live pages name l done'.split(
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
  if (Math.random() < 0.3) o.what = R(['Course', 'Cut']);
  if (Math.random() < 0.3) o.form = R(['Start', R(V)]);
  if (Math.random() < 0.4) o.to = 'fuzzone';
  if (Math.random() < 0.3) o.id = care;
  if (Math.random() < 0.2) o.ids = [care, R(V)];
  if (Math.random() < 0.3) o.role = R(['editor', 'admin', 'reviewer', 'reader', 'owner', 'start', R(V)]);
  if (Math.random() < 0.2) o.pin = 'LEMON42';
  if (Math.random() < 0.3) o.file = lent;
  if (Math.random() < 0.3) o.state = R(['make', 'way', 'pick', 'done', R(V)]);
  if (Math.random() < 0.2) o.k = R(['story', 'shop', R(V)]);
  if (Math.random() < 0.2) o.u = R([`http://${there}/x.html`, 'http://127.0.0.1/', R(V)]);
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
      { t: 'Start', q: R(['When?\nWhere? *', '[One | Two] Which?', R(V)]), b: '1' },
      {
        u: R(['https://github.com/ada', 'https://orcid.org/0000-0002-1825-0097', `http://${there}/x`]),
        t: 'New',
      },
      { t: 'Course', v: '12+', n: '3' },
      { t: 'Open day', at: R(['2099-01-01T10:00', '1999-01-01T10:00', '275760-09-13']), d: 'Now' },
      { t: 'Mia', d: 'Good', r: R([5, 99, -1, 'x']), s: 'Google' },
      {
        t: 'Row',
        p: '$745,000',
        g: R(['43.6,-79.3', '999,999', 'https://www.google.com/maps/@1,2,3z', R(V)]),
      },
      { t: 'Need?', o: R(['One = 900\nTwo = 1 to 9e99', '= = =\n\n=', R(V)]), m: R(['CAD', R(V)]) },
      { d: R(['M5V, M6*', '*', R(V)]), y: 'Yes' },
      { t: 'Try', h: R(['<script>1</script>', '</textarea><img src=x onerror=1>', R(V)]) },
      { h: R(['fuzzone', 'nobody', R(V)]), t: 'Pal' },
      { t: 'Show', at: R(['2099-01-01T10:00Z', '2099-13-41T99:99Z', R(V)]), b: '1', n: R(['2', '-5', R(V)]) },
      { k: R(['iban', 'upi', 'interac', R(V)]), v: R(['DE89370400440532013000', 'a@b', R(V)]) },
    ]);
    return Math.random() < 0.4 ? { ...x, [R(['t', 'd', 'u', 'f', 'at', 'r', 'p', 'g'])]: R(V) } : x;
  };
  return {
    k: R(
      'price pack ask video edge solid price pack ask video file say seen count place form feed wall num high note tip wait news give rate kit home cred week calc area swap demo club pals gig shop cash'
        .split(' ')
        .concat(R(V)),
    ),
    lock: R([true, false, false, false, R(V)]),
    own: R([true, false, R(V)]),
    say: R([undefined, 'For assistants', R(V)]),
    when: R([
      undefined,
      undefined,
      { a: R(V), z: R(V) },
      { l: R(['CA,US', R(V)]) },
      { q: R(['word', R(V)]) },
      R(V),
    ]),
    l: R([[line(), line()], [line()], R(V)]),
  };
};
const dr = () => {
  const d = { ...good, pin: R(['LEMON42', 'LEMON42', R(V)]), extra: [part(), part(), part()] };
  for (const k of 'job look about name town line hours work msg more star tone font stat ai shy mark marked markBy info story path badge shade round edge room photo services own links extra pin cc phone call wa email mail list skin top pics order hand clap fx bye map pace mood face css terms foot fast'.split(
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
const late = [];
let i = 0;
while (Date.now() < end && !dead) {
  i++;
  const jobs = [];
  for (let k = 0; k < 8; k++) {
    const [m, p] = R([...apis, ...cals]).split(' ');
    /* sometimes on the page of somebody else, sometimes on one that is not theirs */
    const h =
      Math.random() < 0.2 ? { 'x-canopy-for': R([care, care, 'f'.repeat(32), 'x', '__proto__']) } : {};
    jobs.push(
      m === 'GET'
        ? rq(
            m,
            p +
              '?' +
              new URLSearchParams(
                Object.fromEntries(Object.entries(obj()).map(([a, b]) => [a, String(b).slice(0, 300)])),
              ),
            undefined,
            h,
          )
        : rq(m, p, Math.random() < 0.05 ? R(['{', '[]', 'null', '5', '"x"', '[[[[']) : obj(), h),
    );
  }
  /* a shopping assistant, half right and half broken */
  jobs.push(
    rq(
      R(['POST', 'PUT', 'GET']),
      '/fuzzone/ucp/v1/' +
        R([
          'checkout-sessions',
          'checkout-sessions/' +
            R(['x', '__proto__', '%00', 'f'.repeat(32)]) +
            R(['', '/complete', '/cancel']),
          'catalog/' + R(['search', 'lookup', 'product', 'x']),
        ]),
      R([
        ...V,
        { line_items: R([V, [{ item: { id: R(V) }, quantity: R(V) }], R(V)]), buyer: R(V), currency: R(V) },
        { query: R(V), ids: R([V, R(V)]), id: R(V), pagination: R([{ limit: R(V), cursor: R(V) }, R(V)]) },
      ]),
      Math.random() < 0.5
        ? {
            'idempotency-key': R(['a', 'x'.repeat(900)]),
            'ucp-agent': R(['profile="http://127.0.0.1/"', 'x']),
          }
        : {},
    ),
  );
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
  if (i % 2 === 0) {
    const u = () =>
      R([
        'github.com/ada',
        'https://orcid.org/0000-0002-1825-0097',
        `http://${there}/x.html`,
        'http://127.0.0.1/',
        'http://[::1]/',
        'ftp://a',
        'https://github.com:1/a',
      ]);
    /* looking up a name takes a while: nothing waits for it */
    if (late.length < 400)
      late.push(
        rq(
          'POST',
          '/api/import',
          Math.random() < 0.5
            ? { url: u() }
            : { urls: R([[u(), u(), u()], [u(), R([5, {}, null])], 'x', {}]) },
        ),
      );
    jobs.push(rq('POST', '/api/feed', { u: u() }));
    jobs.push(
      rq('POST', '/mcp', {
        jsonrpc: '2.0',
        id: R(V),
        method: R(['tools/call', 'tools/list', 'initialize', R(V)]),
        params: R([
          ...V,
          {
            name: R(['find_people', 'get_page', R(V)]),
            arguments: R([...V, { q: R(V), name: R(V), page: 'fuzzone', part: R(V) }]),
          },
        ]),
      }),
    );
    jobs.push(rq('GET', '/api/parts'));
    jobs.push(
      rq(
        'GET',
        '/fuzzone?for=' +
          encodeURIComponent(
            String(R([...V, 'prices', 'notes', '__proto__']))
              .slice(0, 300)
              .toWellFormed(),
          ),
      ),
    );
    jobs.push(rq('GET', '/c/' + R(['', '0'.repeat(32), '../x', 'f'.repeat(32)]) + '.jpg'));
    jobs.push(
      rq(
        'POST',
        '/api/partcard?key=' +
          R(['prices', 'x', '%00', '__proto__']) +
          '&sign=' +
          R(['', '0'.repeat(16), '%27']),
        R(['\xff\xd8\xff' + 'a'.repeat(300), 'a'.repeat(5e5), '']),
        { 'content-type': R(['image/jpeg', 'text/html', 'application/json']) },
      ),
    );
    jobs.push(
      rq('POST', '/api/shorts', {
        word: R(['fair', 'x', R(V)]),
        url: R(['', '#prices', R(V)]),
        to: R(['', R(V)]),
      }),
    );
    jobs.push(
      rq('POST', '/api/attach?to=fuzzone', R(['%PDF-1.4\n' + 'a'.repeat(300), 'MZ' + 'a'.repeat(300), '']), {
        'content-type': R(['application/pdf', 'image/jpeg', 'text/html']),
      }),
    );
  }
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
        '/api/site.zip',
        '/api/care/used.csv',
        '/api/stock',
        '/api/numbers.csv',
        '/api/lists.csv',
        '/fuzzone?easy=1',
        '/fuzzone?lang=' + R(['es', 'hi', 'xx', '__proto__', 'constructor']),
        '/api/words/' + R(['de', 'en', 'xx', '..%2f']),
        '/api/wallet/' + R(['apple', 'google', 'x']),
        '/api/playing?name=' + R(['fuzzone', '__proto__', '']),
        '/auth/' + R(['spotify', 'orcid', 'x']) + '?code=' + R(['a', '%00', '']) + '&state=x',
        '/fuzzone?18=1',
        '/fuzzone?meet=Leeds%20Fair',
        '/fuzzone/press',
        '/fuzzone/.well-known/ucp',
        '/order/' + R(['0'.repeat(32), 'x', '%00', '__proto__']),
        '/build/glb.js',
        '/directory?' +
          R(['near', 'for', 'lang', 'open', 'sort', 'page']) +
          '=' +
          R(['1', '%00', '__proto__', '-1', '9e9']),
        '/fuzzone/icon.svg',
        '/fuzzone/map',
        '/fuzzone/print',
        '/fuzzone/openapi.json',
        '/fuzzone/prices.json',
        '/fuzzone/feed.jsonl',
        '/fuzzone/tools/' + R(['get_tree_summary', 'x', '__proto__', '%00']),
        '/schema',
        '/schema/page-1.json',
        '/api/care/all.zip',
        '/api/export?for=' + R([care, 'x', '%00']),
        '/api/me?for=' + R([care, 'f'.repeat(32), '__proto__']),
        '/fuzzone/fair',
        '/fuzzone/table/' +
          encodeURIComponent(
            String(R([7, ...V]))
              .toWellFormed()
              .slice(0, 60),
          ),
        '/fuzzone/tables?n=' + R(['8', '-1', '9e9', 'x']),
        '/fuzzone/demo/' + R(['0', '1', '99', '-1']),
        '/fuzzone/' + R(['prices', 'dates', 'shop', 'demo', 'constructor']),
        '/fuzzone?to=' +
          encodeURIComponent(
            String(R(['word', ...V]))
              .toWellFormed()
              .slice(0, 60),
          ),
        '/fuzzone?lens=' + R(['client', 'work', '__proto__', 'constructor']),
      ])
        jobs.push(
          rq('GET', x).then((q) => {
            if (
              !/llms|json|csv|\/demo\//.test(x) &&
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
      '/status',
      '/status.json',
      '/names',
      '/join/' + R(['x', 'a'.repeat(22), '__proto__', '%00']),
      '/report/' + R(['a'.repeat(22), 'x', '%00']) + '?m=' + R(['2026-13', '9999-99', '%00', '']),
      '/draft/' + R(['a'.repeat(22), '0'.repeat(32), 'x', '%00']),
      '/ideas',
      '/picks',
      '/fuzzone/cv',
      '/e/' +
        encodeURIComponent(String(R(V)).toWellFormed()).slice(0, 200) +
        '?k=' +
        R(['', 'x', '%00', '__proto__']),
      '/?seat=' + encodeURIComponent(String(R(V)).toWellFormed()).slice(0, 200),
      '/fuzzone/book?try=' + R(['1', '', '%00']),
      '/canopy.key',
      '/storage/canopy.key',
      '/t/' + R(['0'.repeat(32), '..%2fcanopy.db', 'x']),
      '/a/' + R(['0'.repeat(32), '..%2fcanopy.db', 'x']),
      '/review/' + encodeURIComponent(String(R(V)).toWellFormed()).slice(0, 300),
      '/fuzzone/' + encodeURIComponent(String(R(V)).toWellFormed()).slice(0, 300),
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
        if (/server\/|storage|\.git|\/src\/|canopy\.db|canopy\.key/.test(x) && q.s === 200)
          bad.push(['LEAK', x]);
      }),
    );
  jobs.push(
    rq(
      'POST',
      '/ideas',
      R(['vote=', 'wish=', 'vote=map&vote=', 'x=']) + encodeURIComponent(String(R(V)).toWellFormed()),
      {
        'content-type': R(['application/x-www-form-urlencoded', 'text/plain', 'application/json']),
      },
    ),
  );
  await Promise.all(jobs.map((j) => j.catch((e) => bad.push(['NET', e.cause?.code || e.message]))));
}
await Promise.all(late.map((j) => j.catch((e) => bad.push(['NET', e.cause?.code || e.message]))));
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
