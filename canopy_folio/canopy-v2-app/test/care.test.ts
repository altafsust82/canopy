/* Looking after pages for others: roles, invitations, approvals, one style for many, reports and giving a page away. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { known } from '../server/roles.ts';
import { owner, start } from './home.ts';

const c = await start();
const DRAFT = {
  name: 'North Studio',
  job: 'Web designer',
  about: 'business',
  town: 'Leeds',
  look: 'photo',
  msg: true,
};
type Ask = ReturnType<typeof c.browser>;
const agency = c.browser();
await owner(agency, DRAFT, 'northstudio');
const page = (l: { name: string }[], n: string) => l.find((x) => x.name === n)! as any;
const form = (ask: Ask, url: string, o: Record<string, string> = {}) =>
  ask('POST', new URL(url).pathname, new TextEncoder().encode(new URLSearchParams(o).toString()), {
    'content-type': 'application/x-www-form-urlencoded',
  });
const forP = (id: string) => ({ 'x-canopy-for': id });
const join = async (ask: Ask, id: string, role: string) => {
  const k = (await agency('POST', '/api/care/key', { id, role })).o;
  return { url: k.url as string, r: await form(ask, k.url) };
};
const signup = async (email: string) => {
  const b = c.browser();
  assert.equal((await b('POST', '/api/signup', { email, password: 'plum tree river 91' })).s, 200);
  return b;
};

test('every answer of the server is on a list, so nothing lands on the wrong page', async () => {
  const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '../server');
  const all = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.ts'))
    .flatMap((f) => [
      ...fs.readFileSync(path.join(dir, f), 'utf8').matchAll(/'((?:GET|POST|PUT) \/api\/[^']*)'\s*[(:]/g),
    ])
    .map((m) => m[1]!);
  assert.ok(all.length > 90);
  /* these are refused on somebody else's page, on purpose */
  const only = ['POST /api/delete', 'POST /api/tie', 'GET /api/tie/places'];
  assert.deepEqual(
    all.filter((k) => !known(k) && !only.includes(k)),
    [],
  );
});

let kiln = '';
let tea = '';
test('a page for a client is made, changed and put online without mixing with the own page', async () => {
  let o = (await agency('POST', '/api/care/new', { name: 'Kiln & Co', job: 'Potter', folder: 'Leeds' })).o;
  kiln = o.made;
  o = (await agency('POST', '/api/care/new', { name: 'Tea House', job: 'Cafe' })).o;
  tea = o.made;
  assert.equal(o.pages.length, 3);
  assert.deepEqual(
    [o.pages[0].mine, page(o.pages, 'Kiln & Co').folder, page(o.pages, 'Kiln & Co').held],
    [true, 'Leeds', true],
  );
  let s = (await agency('GET', '/api/me', undefined, forP(kiln))).o;
  assert.deepEqual(
    [s.page.draft.name, s.user.email.includes('invalid'), s.care.role],
    ['Kiln & Co', false, 'owner'],
  );
  s = (
    await agency(
      'PUT',
      '/api/draft',
      { draft: { ...s.page.draft, line: 'Mugs and bowls', town: 'York' }, rev: s.page.rev },
      forP(kiln),
    )
  ).o;
  assert.equal(s.page.draft.line, 'Mugs and bowls');
  s = (await agency('POST', '/api/publish', { rev: s.page.rev, handle: 'kilnco' }, forP(kiln))).o;
  assert.equal(s.page.slug, 'kilnco');
  assert.equal((await agency('GET', '/api/me')).o.page.draft.name, 'North Studio');
  assert.equal((await agency('GET', '/kilnco')).s, 200);
  /* a message and a booking desk of its own */
  await c.browser()('POST', '/api/message', {
    to: 'kilnco',
    name: 'Ana Reis',
    reply: 'ana@one.example',
    body: 'Six mugs please',
  });
  assert.equal((await agency('GET', '/api/messages', undefined, forP(kiln))).o.messages.length, 1);
  assert.equal((await agency('GET', '/api/messages')).o.messages.length, 0);
  o = (await agency('GET', '/api/care')).o;
  assert.equal(page(o.pages, 'Kiln & Co').unread, 1);
  /* nobody else gets near it */
  const tom = await signup('tom@else.example');
  assert.equal((await tom('GET', '/api/me', undefined, forP(kiln))).s, 404);
  assert.equal((await tom('PUT', '/api/draft', { draft: {}, rev: 1 }, forP(kiln))).s, 404);
  assert.equal((await tom('GET', '/api/care/one?id=' + kiln)).s, 404);
  assert.equal((await tom('GET', '/api/export?for=' + kiln)).s, 404);
  /* the account itself cannot be used through a page */
  assert.equal((await agency('POST', '/api/delete', { sure: true }, forP(kiln))).s, 403);
});

test('an editor asks, an approver says yes, a reader only looks', async () => {
  const ed = await signup('edit@studio.example');
  const { url, r } = await join(ed, kiln, 'editor');
  assert.equal(r.h.get('location'), '/?in=pages');
  /* a link works once */
  assert.equal((await ed('GET', new URL(url).pathname)).s, 404);
  let s = (await ed('GET', '/api/me', undefined, forP(kiln))).o;
  assert.equal(s.care.role, 'editor');
  s = (
    await ed(
      'PUT',
      '/api/draft',
      { draft: { ...s.page.draft, line: 'New words', foot: { t: 'not mine to change' } }, rev: s.page.rev },
      forP(kiln),
    )
  ).o;
  assert.deepEqual([s.page.draft.line, s.page.draft.foot], ['New words', undefined]);
  assert.equal((await ed('POST', '/api/publish', { rev: s.page.rev }, forP(kiln))).s, 403);
  assert.equal((await ed('GET', '/api/messages', undefined, forP(kiln))).s, 403);
  assert.equal((await ed('GET', '/api/cal/desk', undefined, forP(kiln))).s, 403);
  assert.equal((await ed('POST', '/api/care/key', { id: kiln, role: 'reader' })).s, 403);
  assert.equal((await ed('POST', '/api/care/ask', { id: kiln })).s, 200);
  assert.ok(page((await agency('GET', '/api/care')).o.pages, 'Kiln & Co').ask);
  const boss = await signup('boss@client.example');
  await join(boss, kiln, 'reviewer');
  assert.equal(
    (await boss('PUT', '/api/draft', { draft: s.page.draft, rev: s.page.rev }, forP(kiln))).s,
    403,
  );
  assert.equal((await boss('POST', '/api/care/no', { id: kiln, why: 'The town is wrong' })).s, 200);
  await ed('POST', '/api/care/ask', { id: kiln });
  s = (await boss('POST', '/api/publish', { rev: s.page.rev }, forP(kiln))).o;
  assert.deepEqual([s.page.changed, s.care.ask], [false, undefined]);
  const o = (await agency('GET', '/api/care/one?id=' + kiln)).o;
  assert.equal(o.people.length, 3);
  assert.ok(o.feed.some((x: { what: string }) => x.what.includes('The town is wrong')));
  assert.ok(o.feed.some((x: { what: string }) => x.what === 'put the page online'));
  /* a role changes, and somebody leaves */
  const id = o.people.find((x: { role: string }) => x.role === 'editor').id;
  assert.equal((await ed('POST', '/api/care/role', { id: kiln, user: id, role: 'admin' })).s, 403);
  await agency('POST', '/api/care/role', { id: kiln, user: id, role: 'reader' });
  assert.equal((await ed('PUT', '/api/draft', { draft: s.page.draft, rev: s.page.rev }, forP(kiln))).s, 403);
  assert.equal((await ed('GET', '/api/stats?days=7', undefined, forP(kiln))).s, 200);
  await agency('POST', '/api/care/leave', { id: kiln, user: id });
  assert.equal((await ed('GET', '/api/me', undefined, forP(kiln))).s, 404);
});

test('one style and one text at the foot go to many pages', async () => {
  let s = (await agency('GET', '/api/me')).o;
  s = (
    await agency('PUT', '/api/draft', {
      draft: {
        ...s.page.draft,
        tone: 'forest',
        font: 'serif',
        extra: [{ k: 'ask', l: [{ t: 'Do you post?', d: 'Yes.' }] }],
      },
      rev: s.page.rev,
    })
  ).o;
  const own = (await agency('GET', '/api/care')).o.pages[0].id;
  await agency('POST', '/api/care/foot', {
    id: own,
    t: 'North Studio Ltd, company 1234567',
    u: 'north.example/terms',
  });
  const o = (
    await agency('POST', '/api/care/push', {
      from: own,
      ids: [kiln, tea],
      style: true,
      foot: true,
      part: 'ask',
      live: true,
    })
  ).o;
  assert.deepEqual([o.now, o.wait], [1, 1]);
  const h = (await c.browser()('GET', '/kilnco')).bytes.toString();
  assert.match(h, /North Studio Ltd, company 1234567/);
  assert.match(h, /href="https:\/\/north\.example\/terms"/);
  assert.match(h, /Do you post\?/);
  const t = (await agency('GET', '/api/me', undefined, forP(tea))).o.page.draft;
  assert.deepEqual([t.tone, t.font, t.name], ['forest', 'serif', 'Tea House']);
});

test('put away and brought back, tried and deleted, downloaded all at once', async () => {
  let o = (await agency('POST', '/api/care/shelf', { ids: [kiln], away: true })).o;
  assert.equal(page(o.pages, 'Kiln & Co').away, true);
  assert.equal(
    (await c.browser()('GET', '/kilnco')).s,
    410 === (await c.browser()('GET', '/kilnco')).s ? 410 : 404,
  );
  assert.equal((await agency('PUT', '/api/draft', { draft: {}, rev: 1 }, forP(kiln))).s, 409);
  o = (await agency('POST', '/api/care/shelf', { ids: [kiln], away: false })).o;
  assert.equal((await c.browser()('GET', '/kilnco')).s, 200);
  assert.equal((await agency('POST', '/api/care/shelf', { ids: [o.pages[0].id], away: true })).s, 400);
  o = (await agency('POST', '/api/care/new', { name: 'Pitch', demo: true, from: kiln })).o;
  const pitch = o.made;
  let s = (await agency('GET', '/api/me', undefined, forP(pitch))).o;
  assert.equal(s.page.draft.phone, '');
  assert.equal((await agency('POST', '/api/publish', { rev: s.page.rev }, forP(pitch))).s, 400);
  assert.equal((await agency('POST', '/api/care/end', { id: pitch, name: 'wrong' })).s, 400);
  o = (await agency('POST', '/api/care/end', { id: pitch, name: 'pitch' })).o;
  assert.equal(o.pages.length, 3);
  /* a page to try things goes by itself after a month */
  o = (await agency('POST', '/api/care/new', { name: 'Old pitch', demo: true })).o;
  const db = new DatabaseSync(path.join(c.dir, 'canopy.db'));
  db.prepare('UPDATE cared SET until=1 WHERE page=?').run(o.made);
  db.close();
  assert.equal((await agency('GET', '/api/care')).o.pages.length, 3);
  const z = await agency('GET', '/api/care/all.zip');
  assert.equal(z.s, 200);
  assert.ok(z.bytes.includes('northstudio.zip') && z.bytes.includes('kilnco.zip'));
  assert.equal((await agency('GET', '/api/export?for=' + kiln)).s, 200);
});

test('a client starts with a short form, reads a report, and gets the page for good', async () => {
  const k = (await agency('POST', '/api/care/key', { id: tea, role: 'start' })).o.url;
  const client = c.browser();
  assert.match(
    (await client('GET', new URL(k).pathname)).bytes.toString(),
    /North Studio is making a page for you/,
  );
  assert.equal((await form(client, k, { name: '' })).s, 200);
  const r = await form(client, k, {
    name: 'The Tea House',
    town: 'York',
    tel: '01904 555 010',
    words: 'Book a table',
  });
  assert.match(r.bytes.toString(), /Thank you, The Tea House/);
  const s = (await agency('GET', '/api/me', undefined, forP(tea))).o;
  assert.deepEqual(
    [s.page.draft.name, s.page.draft.town, s.page.draft.call],
    ['The Tea House', 'York', false],
  );
  /* the report has an address nobody can guess, and can be closed */
  const o = (await agency('POST', '/api/care/report', { id: kiln, mail: 'owner@kiln.example' })).o;
  const h = (await client('GET', new URL(o.report).pathname)).bytes.toString();
  assert.match(h, /Kiln &#38; Co/);
  assert.match(h, /Looked after by North Studio/);
  assert.ok(!/Took|not yet|asked for a yes/i.test(h));
  assert.match(h, /Messages<\/span><b>1</);
  await agency('POST', '/api/care/report', { id: kiln, off: true });
  assert.equal((await client('GET', new URL(o.report).pathname)).s, 404);
  /* giving it away: the client's own sign-in opens it, and the studio goes on helping */
  const mel = await signup('mel@kiln.example');
  const g = await join(mel, kiln, 'owner');
  assert.equal(g.r.h.get('location'), '/');
  let m = (await mel('GET', '/api/me')).o;
  assert.deepEqual([m.page.draft.name, m.user.email, m.page.msgs], ['Kiln & Co', 'mel@kiln.example', 1]);
  assert.equal(
    (await c.browser()('POST', '/api/signin', { email: 'mel@kiln.example', password: 'plum tree river 91' }))
      .s,
    200,
  );
  let p = page((await agency('GET', '/api/care')).o.pages, 'Kiln & Co');
  assert.deepEqual([p.role, p.held], ['admin', false]);
  assert.equal((await agency('POST', '/api/care/end', { id: kiln, name: 'Kiln & Co' })).s, 403);
  const who = (await mel('GET', '/api/care/one?id=' + kiln)).o;
  assert.equal(who.role, 'owner');
  await mel('POST', '/api/care/leave', {
    id: kiln,
    user: who.people.find((x: { role: string }) => x.role === 'admin').id,
  });
  p = page((await agency('GET', '/api/care')).o.pages, 'Kiln & Co');
  assert.equal(p, undefined);
  /* somebody with a page of their own cannot take a second one over by accident */
  const bad = await join(mel, tea, 'owner');
  assert.match(bad.r.bytes.toString(), /has a page already/);
  /* and the studio cannot leave a page without anybody */
  assert.equal((await agency('POST', '/api/delete', { password: 'plum tree river 91' })).s === 200, false);
  m = (await agency('GET', '/api/care')).o;
  assert.equal(m.pages.length, 2);
});
