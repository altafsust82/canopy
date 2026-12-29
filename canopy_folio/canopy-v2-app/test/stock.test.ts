/* The shelf of shared pictures, the spreadsheet of what every page used, and letters in the page's own lettering. */
import assert from 'node:assert/strict';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { lettering } from '../server/lettering.ts';
import { owner, start } from './home.ts';

const JPG = new Uint8Array(400).fill(7);
JPG.set([255, 216, 255, 224]);

test('a picture on the shelf, on a page of a client, and who can see it', async () => {
  const c = await start();
  const [ana, bo, eve] = [c.browser(), c.browser(), c.browser()];
  await owner(ana, { job: 'Photographer', name: 'Ana Reis' }, 'anareis');
  await owner(bo, { job: 'Designer', name: 'Bo Lind' }, 'bolind');
  await owner(eve, { job: 'Baker', name: 'Eve Moor' }, 'evemoor');
  const { photo } = (await ana('POST', '/api/photo', JPG, { 'content-type': 'image/jpeg' })).o;
  let r = await ana('POST', '/api/stock', { photo, name: 'Our logo <b>' });
  assert.equal(r.s, 200);
  const id = r.o.stock[0].id;
  assert.equal((await bo('POST', '/api/stock', { photo })).s, 400, 'not their photo');
  const made = (await ana('POST', '/api/care/new', { name: 'Client One', folder: 'Shops' })).o.made;
  const { url } = (await ana('POST', '/api/care/key', { id: made, role: 'editor' })).o;

  assert.equal((await bo('GET', `/api/stock/${id}.jpg`)).s, 404);
  const key = new URL(url).pathname;
  const page = (await bo('GET', key)).o as string;
  assert.match(page, /<form/);
  r = await bo('POST', key, new TextEncoder().encode('yes=1'), {
    'content-type': 'application/x-www-form-urlencoded',
  });
  assert.ok(r.s < 400, 'joined: ' + r.s);

  assert.deepEqual(
    (await bo('GET', '/api/stock')).o.stock.map((x: { name: string; mine: boolean }) => [x.name, x.mine]),
    [['Our logo <b>', false]],
  );
  assert.equal((await bo('GET', `/api/stock/${id}.jpg`)).bytes.length, 400);
  assert.equal((await eve('GET', `/api/stock/${id}.jpg`)).s, 404);
  assert.equal((await c.browser()('GET', `/api/stock/${id}.jpg`)).s, 401);
  assert.equal((await eve('GET', '/api/stock')).o.stock.length, 0);
  assert.equal((await eve('POST', '/api/stock/use', { id, page: made, as: 'work' })).s, 404);

  /* the helper puts it on the client's page, and it stays there when it leaves the shelf */
  assert.equal((await bo('POST', '/api/stock/use', { id, page: made, as: 'work' })).s, 200);
  assert.equal((await bo('POST', '/api/stock/use', { id, page: made, as: 'photo' })).s, 200);
  await bo('POST', '/api/stock/drop', { id });
  assert.equal((await ana('GET', '/api/stock')).o.stock.length, 1, 'only its owner takes it away');
  await ana('POST', '/api/stock/drop', { id });
  const d = (await ana('GET', '/api/me', undefined, { 'x-canopy-for': made })).o.page.draft;
  assert.match(d.photo, /^\/p\/[0-9a-f]{32}\.jpg$/);
  assert.equal(d.work.length, 1);
  assert.notEqual(d.photo, d.work[0]);

  /* what every page used */
  await c.browser()('POST', '/api/message', {
    to: 'anareis',
    name: 'Tom',
    reply: 'tom@a.example',
    body: 'Hello there',
  });
  const db = new DatabaseSync(path.join(c.dir, 'canopy.db'));
  const m = new Date().toISOString().slice(0, 7);
  db.prepare("INSERT INTO used SELECT id,?,'ask',7 FROM pages WHERE slug='anareis'").run(m);
  db.close();
  const sheet = (await ana('GET', '/api/care/used.csv')).o as string;
  assert.match(sheet, /Month,Folder,Page/);
  assert.match(sheet, new RegExp(`${m},,Ana Reis,/anareis,\\d+,1,0,0,0,7,0,0,`));
  assert.match(sheet, new RegExp(`${m},Shops,Client One,`));
  assert.ok(!sheet.includes('Eve Moor'));
  /* a helper who only edits does not bill */
  assert.ok(!((await bo('GET', '/api/care/used.csv')).o as string).includes('Client One'));
});

test('letters follow the page', () => {
  assert.equal(lettering({ look: 'photo' }), '');
  assert.equal(lettering({ look: 'photo', font: 'serif' }), 'serif');
  assert.equal(lettering({ look: 'trade' }), 'poster');
  assert.equal(lettering({ look: 'no such look' }), '');
});
