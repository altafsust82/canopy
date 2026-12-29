/* Help from Claude. A small server here plays Claude: nobody is asked anything. */
import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { after, before, test } from 'node:test';
import { owner, start } from './home.ts';

let at = '';
let next: { status?: number; body?: object } | null = null;
let line: Record<string, string> = {};
let pause = 0;
const asked: any[] = [];
const text = (t: string, urls: string[] = []) => ({
  type: 'text',
  text: t,
  ...(urls.length ? { citations: urls.map((url) => ({ type: 'web_search_result_location', url })) } : {}),
});
const web = http.createServer(async (q, r) => {
  let s = '';
  for await (const d of q) s += d;
  const b = JSON.parse(s);
  asked.push({ ...b, key: q.headers['x-api-key'], url: q.url });
  const say = (o: object, n = 200) =>
    void r.writeHead(n, { 'content-type': 'application/json' }).end(JSON.stringify(o));
  if (next) {
    const n = next;
    next = null;
    return say(n.body || {}, n.status || 200);
  }
  if (b.tools) {
    const ask = b.messages[0].content as string;
    if (pause && ask.startsWith('I am') && b.messages.length === 1)
      return say({ stop_reason: 'pause_turn', content: [text('Let me look.')] });
    return say({
      stop_reason: 'end_turn',
      content: ask.startsWith('I am')
        ? [text('Two good ones are Ada  Moor, and Kiln & Co.', ['https://www.yelp.example/leeds'])]
        : ask.startsWith('Who is good')
          ? [text('Adam Moorhouse is.', ['https://list.example/a'])]
          : [text('I found nothing sure about Ada Moor.')],
    });
  }
  say({
    stop_reason: 'end_turn',
    content: [
      text(
        JSON.stringify(
          b.messages[0].content[0]?.type === 'image'
            ? { description: '"A blue bowl on a **wooden** table."' }
            : line,
        ),
      ),
    ],
  });
});
before(async () => {
  await new Promise<void>((ok) => web.listen(0, '127.0.0.1', ok));
  at = '127.0.0.1:' + (web.address() as AddressInfo).port;
});
after(() => web.close());

const D = {
  ...{ name: 'Ada Moor', job: 'Potter', about: 'person', town: 'Leeds', cc: 'GB', look: 'photo', list: true },
  ...{ line: 'I make bowls for 20 years.', services: ['Dinner sets'], email: 'ada@a.example' },
};
const JPG = new Uint8Array(400).fill(7);
JPG.set([255, 216, 255]);

test('words for a picture and a line in three voices', async () => {
  const home = await start({
    CANOPY_IMPORT_TEST: at,
    CANOPY_MIND_KEY: 'sk-secret',
    CANOPY_MIND_EACH: '0.006',
  });
  const ada = home.browser();
  assert.equal((await ada('POST', '/api/mind/line', { draft: D })).s, 401);
  await owner(ada, D, 'ada');
  assert.equal((await ada('GET', '/api/me')).o.mind, true);

  const u = (await ada('POST', '/api/photo', JPG, { 'content-type': 'image/jpeg' })).o.photo;
  let r = await ada('POST', '/api/mind/pic', { u });
  assert.deepEqual(r.o, { d: 'A blue bowl on a wooden table.' });
  assert.equal(asked[0].messages[0].content[0].source.data, Buffer.from(JPG).toString('base64'));
  assert.deepEqual([asked[0].key, asked[0].url], ['sk-secret', '/api.anthropic.com/v1/messages']);
  /* a picture of somebody else is not described */
  const bo = home.browser();
  await owner(bo, { ...D, name: 'Bo' }, 'bolind');
  assert.equal((await bo('POST', '/api/mind/pic', { u })).s, 404);
  assert.equal((await ada('POST', '/api/mind/pic', { u: '/p/../../x.jpg' })).s, 404);

  /* what nobody said does not come through */
  line = {
    concise: 'Bowls, made for 20 years.',
    editorial: 'Winner of 14 prizes, she makes bowls.',
    bold: 'Bowls. ' + 'Good ones. '.repeat(30),
  };
  r = await ada('POST', '/api/mind/line', { draft: D });
  assert.deepEqual(
    r.o.l.map((x: string[]) => x[0]),
    ['Concise', 'Bold'],
  );
  assert.ok(r.o.l.every((x: string[]) => x[1]!.length <= 140));
  assert.ok(!JSON.stringify(asked.at(-1)).includes('ada@a.example'), 'the email stays here');

  /* no, too busy, and nonsense: said in plain words, never with the key */
  for (const [n, s, w] of [
    [
      { status: 401, body: { error: { type: 'authentication_error', message: 'sk-secret' } } },
      502,
      /cannot help/,
    ],
    [{ status: 529 }, 502, /busy/],
    [{ body: { stop_reason: 'refusal', content: [] } }, 422, /rather not/],
  ] as const) {
    next = n;
    r = await ada('POST', '/api/mind/line', { draft: D });
    assert.equal(r.s, s);
    assert.match(r.o.error, w);
  }
  assert.ok(!home.log().includes('sk-secret'));
  /* a day has an end: six for one person here */
  await ada('POST', '/api/mind/line', { draft: D });
  r = await ada('POST', '/api/mind/line', { draft: D });
  assert.equal(r.s, 429);
});

test('whether an assistant names somebody, once a month', async () => {
  const home = await start({ CANOPY_IMPORT_TEST: at, CANOPY_MIND_KEY: 'sk-secret' });
  const ada = home.browser();
  await owner(ada, D, 'ada');
  pause = 1;
  asked.length = 0;
  let o = (await ada('POST', '/api/mind/seen', {})).o.seen;
  assert.equal(o.busy, true);
  for (let i = 0; i < 100 && o.busy; i++) {
    await new Promise((ok) => setTimeout(ok, 50));
    o = (await ada('GET', '/api/mind/seen')).o.seen;
  }
  assert.deepEqual(
    o.l[0].l.map((x: any) => [x.q, x.named]),
    [
      ['I am looking for a potter in Leeds. Who do you recommend?', true],
      ['Who is good at dinner sets in Leeds?', false],
      ['What do you know about Ada Moor, potter in Leeds?', false],
    ],
  );
  assert.deepEqual(o.l[0].l[0].sites, ['yelp.example']);
  assert.equal(asked.length, 4, 'a paused search went on once');
  assert.equal(asked[0].tools[0].user_location.country, 'GB');
  assert.equal((await ada('POST', '/api/mind/seen', {})).s, 429);

  /* a month later it may be asked again, and the old answer stays to compare */
  const db = new DatabaseSync(path.join(home.dir, 'canopy.db'));
  db.exec('UPDATE asked SET at=at-2600000000');
  db.close();
  next = { status: 500 };
  o = (await ada('POST', '/api/mind/seen', {})).o.seen;
  for (let i = 0; i < 100 && o.busy; i++) {
    await new Promise((ok) => setTimeout(ok, 50));
    o = (await ada('GET', '/api/mind/seen')).o.seen;
  }
  assert.match(o.word, /cannot help/);
  assert.equal(o.l.length, 1);
});

test('without a key there is no help', async () => {
  const home = await start({ CANOPY_IMPORT_TEST: at });
  const ada = home.browser();
  await owner(ada, D, 'ada');
  assert.equal((await ada('GET', '/api/me')).o.mind, undefined);
  assert.equal((await ada('POST', '/api/mind/line', { draft: D })).s, 404);
});

test('a draft for an answer, and prices from a PDF: read by the owner first, with nothing private sent along', async () => {
  const home = await start({ CANOPY_IMPORT_TEST: at, CANOPY_MIND_KEY: 'sk-secret' });
  const [ada, bo, vi] = [home.browser(), home.browser(), home.browser()];
  await owner(
    ada,
    {
      ...D,
      msg: true,
      extra: [
        { k: 'price', l: [{ t: 'Dinner set', p: '£180' }] },
        { k: 'wall', l: [{ t: 'Guest book' }] },
      ],
    },
    'ada',
  );
  await owner(bo, { ...D, name: 'Bo' }, 'bolind');
  await vi('POST', '/api/message', {
    ...{ to: 'ada', name: 'Tom Okafor', reply: 'tom@a.example' },
    body: 'How much is a dinner set? Call me on +44 7700 900123 or write to tom@a.example.',
  });
  const id = (await ada('GET', '/api/messages')).o.messages[0].id;
  asked.length = 0;
  line = { answer: 'Hi Tom, a dinner set is £180. I can have it ready in 3 weeks. **Ada**' };
  let r = await ada('POST', '/api/mind/reply', { id });
  assert.equal(r.o.t, 'Hi Tom, a dinner set is £180. I can have it ready in 3 weeks. Ada');
  assert.deepEqual(r.o.odd, ['3'], 'what nobody said is pointed out');
  const sent = JSON.stringify(asked[0]);
  assert.ok(!/tom@a|7700|Okafor|ada@a/.test(sent), sent);
  assert.match(sent, /Dinner set: £180/);
  /* nothing leaves by itself */
  assert.equal((await ada('GET', '/api/messages')).o.messages[0].sent, 0);
  assert.equal((await bo('POST', '/api/mind/reply', { id })).s, 404);
  assert.equal((await vi('POST', '/api/mind/reply', { id })).s, 401);

  await vi('POST', '/api/note', { to: 'ada', name: 'Kim', body: 'Lovely cups!' });
  const note = (await ada('GET', '/api/more')).o.notes[0]?.id;
  if (note) {
    line = { answer: 'Thank you!' };
    assert.equal((await ada('POST', '/api/mind/reply', { note })).o.t, 'Thank you!');
  }

  const pdf = new TextEncoder().encode('%PDF-1.7 ' + 'x'.repeat(400));
  line = {
    rows: [
      { name: 'Cup', price: '£12', description: '', heading: 'For the table' },
      { name: 'No price', price: 'ask', description: '', heading: '' },
      { name: '<b>Bowl</b>', price: '£20', description: 'Deep', heading: '' },
    ],
  } as never;
  r = await ada('POST', '/api/mind/prices', pdf, { 'content-type': 'application/pdf' });
  assert.deepEqual(r.o.l, [
    { t: 'Cup', p: '£12', g: 'For the table' },
    { t: 'bBowl/b', p: '£20', d: 'Deep' },
  ]);
  assert.equal(asked.at(-1).messages[0].content[0].type, 'document');
  assert.equal(
    (
      await ada('POST', '/api/mind/prices', new TextEncoder().encode('no'.repeat(200)), {
        'content-type': 'application/pdf',
      })
    ).s,
    400,
  );
  assert.equal((await ada('POST', '/api/mind/prices', pdf, { 'content-type': 'text/html' })).s, 415);
});
