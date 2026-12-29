/* Where an order is: the seller says it, the buyer sees it behind one private link. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path1 from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { owner, start } from './home.ts';

test('an order on its way', async () => {
  const c = await start();
  const [ana, bo, any] = [c.browser(), c.browser(), c.browser()];
  const D = { name: 'Ana Moor', job: 'Potter', about: 'person', town: 'Leeds', look: 'photo', msg: true };
  await owner(ana, D, 'ana-moor');
  await owner(bo, { ...D, name: 'Bo Reed' }, 'bo-reed');
  const w = await any('POST', '/api/message', {
    to: 'ana-moor',
    name: 'Cy Lane',
    reply: 'cy@b.example',
    about: 'An order',
    body: 'I would like to order 2 cups',
  });
  assert.equal(w.s, 200);
  const m = (await ana('GET', '/api/messages')).o.messages[0];
  assert.equal(m.parcel, undefined);
  const say = (who: typeof ana, more: object) =>
    who('POST', '/api/parcel', { id: m.id, state: 'way', ...more });
  assert.equal((await say(any, {})).s, 401);
  assert.equal((await say(bo, {})).s, 400);
  assert.equal((await say(ana, { state: 'lost' })).s, 400);
  for (const url of ['1Z999', 'javascript:alert(1)', 'http://10.0.0.1/x'])
    assert.equal((await say(ana, { url })).s, 400, url);
  const o = await say(ana, { url: 'post.example/track?id=12&x="><script>', note: 'Packed <b>well</b>' });
  assert.equal(o.s, 200, JSON.stringify(o.o));
  const link: string = o.o.parcel.link;
  const path = new URL(link).pathname;
  assert.match(path, /^\/order\/[0-9a-f]{32}$/);
  const g = await any('GET', path);
  const h = String(g.bytes);
  assert.equal(g.s, 200);
  assert.match(h, /<h1>On its way<\/h1>/);
  assert.match(h, /aria-current="step">On its way/);
  assert.match(h, /href="https:\/\/post\.example\/track\?id=12/);
  assert.ok(!h.includes('<b>well') && !h.includes('<script>"') && h.includes('Packed'));
  /* the buyer reads it in their own language */
  const de = await any('GET', path, undefined, { 'accept-language': 'de' });
  assert.match(de.o, /lang="de">Deine Bestellung bei /);
  assert.match(de.o, /lang="de">Unterwegs</);
  /* nothing about the buyer or the order itself */
  assert.ok(!/Cy Lane|cy@b|cups/.test(h));
  assert.match(String(g.h.get('x-robots-tag')), /noindex/);
  /* the same link says the newest word */
  const d = await say(ana, { state: 'pick' });
  assert.equal(d.o.parcel.link, link);
  assert.match(String((await any('GET', path)).bytes), /<h1>Ready to collect/);
  assert.equal((await ana('GET', '/api/messages')).o.messages[0].parcel.state, 'pick');
  assert.equal((await any('GET', '/order/' + 'a'.repeat(32))).s, 404);
  /* finished files stay shut until everything is paid */
  const file = 'https://files.example/ana/full-size';
  await say(ana, { state: 'done', file });
  let f = String((await any('GET', path)).bytes);
  assert.match(f, /They open here once everything is paid/);
  assert.ok(!f.includes('files.example'));
  assert.equal((await say(ana, { file: 'javascript:alert(1)' })).s, 400);
  await say(ana, { state: 'done', file, free: true });
  f = String((await any('GET', path)).bytes);
  assert.match(f, /href="https:\/\/files\.example\/ana\/full-size"[^>]*>Open your files/);
  await say(ana, { state: 'done', file });
  assert.ok(!String((await any('GET', path)).bytes).includes('files.example'));
  /* by itself, once the proposal and all its parts are paid */
  await ana('POST', '/api/cal/begin', { tz: 'UTC' });
  const db = new DatabaseSync(
    path1.join(
      c.dir,
      fs.readdirSync(c.dir).find((x) => /\.db$/.test(x))!,
    ),
  );
  db.exec('PRAGMA busy_timeout=4000');
  const cal = (db.prepare('SELECT id FROM cal_calendars').get() as { id: string }).id;
  db.prepare(
    "INSERT INTO cal_deal(id,cal,inv,pay,title,name,reply,sum,part,state,at) VALUES('d1',?,'i','p','Shoot','Cy','CY@b.example',900,30,'deposit',?)",
  ).run(cal, Date.now());
  assert.ok(!String((await any('GET', path)).bytes).includes('files.example'), 'only the deposit is paid');
  const part = db.prepare(
    "INSERT INTO cal_part(id,cal,deal,n,inv,pay,sum,due,paid) VALUES(?,?,'d1',?,'i','p',315,1,?)",
  );
  part.run('p1', cal, 1, 5);
  part.run('p2', cal, 2, 0);
  assert.ok(!String((await any('GET', path)).bytes).includes('files.example'), 'one part is still open');
  db.prepare("UPDATE cal_part SET paid=9 WHERE id='p2'").run();
  assert.ok(String((await any('GET', path)).bytes).includes('files.example'));
  db.close();
  assert.ok((await ana('GET', '/api/messages')).o.messages[0].parcel.free > 0);
  /* gone with the message */
  await ana('POST', '/api/messages/delete', { id: m.id });
  assert.equal((await any('GET', path)).s, 404);
});
