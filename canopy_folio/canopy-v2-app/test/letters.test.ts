/* Letters that leave by themselves, and news for people who said yes. A mail server on this computer takes them. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { weekOf } from '../server/week.ts';
import { owner, start } from './home.ts';
import { post } from './post.ts';

test('a week begins on Monday at eight, where the owner is', () => {
  const at = (v: string) => Date.parse(v);
  assert.deepEqual(weekOf('UTC', at('2026-12-28T07:59Z')), { monday: '2026-12-28', due: false });
  assert.deepEqual(weekOf('UTC', at('2026-12-28T08:00Z')), { monday: '2026-12-28', due: true });
  /* still Sunday in Toronto, already Monday morning in Tokyo */
  assert.deepEqual(weekOf('America/Toronto', at('2026-12-28T01:00Z')), { monday: '2026-12-21', due: false });
  assert.deepEqual(weekOf('Asia/Tokyo', at('2026-12-28T01:00Z')), { monday: '2026-12-28', due: true });
  assert.equal(weekOf('UTC', at('2026-12-31T12:00Z')).due, false, 'on Thursday it is too late');
  assert.equal(weekOf('', at('2027-01-01T12:00Z')).monday, '2026-12-28');
});

const D = { job: 'Potter', name: 'Nora Finch', msg: true, look: 'photo', about: 'person', services: [] };
const PART = { k: 'news', l: [{ t: 'Studio news', d: 'New work, once a month' }] };
const set = async () => {
  const mail = await post();
  const home = await start(mail.env);
  const ask = home.browser();
  await owner(ask, { ...D, extra: [PART] }, 'nora');
  const visitor = home.browser();
  const on = async (more: object = {}) => {
    await ask('POST', '/api/cal/begin', { tz: 'UTC' });
    const r = await ask('POST', '/api/cal/reach', { mail: 'app', me: 'boss@a.example', ...more });
    assert.equal(r.s, 200, JSON.stringify(r.o));
  };
  return { mail, home, ask, visitor, on };
};
const linkIn = (t: string, how: string) =>
  new RegExp(`http://localhost:\\d+(/news/${how}/[\\w-]+/[\\w-]+)`).exec(t)?.[1] || '';

test('news goes only to people who said yes, and one tap stops it', async () => {
  const { mail, ask, visitor, on } = await set();
  /* without a mailbox nothing leaves, and nobody is lost */
  assert.equal((await ask('GET', '/api/mail')).o.ways, null);
  assert.equal((await ask('POST', '/api/mail', { auto: { hello: true } })).s, 400);
  assert.deepEqual(
    (await visitor('POST', '/api/news', { to: 'nora', reply: 'Ann@V.example', name: 'Ann Lee' })).o,
    {
      ...{ ok: 1, mail: false },
    },
  );
  assert.equal((await visitor('POST', '/api/news', { to: 'nora', reply: 'nobody' })).s, 400);
  await on();
  assert.equal((await visitor('POST', '/api/news', { to: 'nora', reply: 'ben@v.example' })).o.mail, true);
  await mail.until(2);
  assert.deepEqual(mail.mails.map((x) => x.to).sort(), ['ann@v.example', 'ben@v.example']);
  assert.match(mail.mails[0]!.head, /Subject: Do you want news from /);
  /* asking again the same day sends nothing */
  await visitor('POST', '/api/news', { to: 'nora', reply: 'ben@v.example' });

  /* looking at the link changes nothing: mail programs open links too */
  const ann = linkIn(mail.mails.find((x) => x.to === 'ann@v.example')!.text, 'yes');
  assert.ok(ann);
  const page = await visitor('GET', ann);
  assert.match(page.o, /Yes, I want news/);
  const list = async () => (await ask('GET', '/api/mail')).o.subs as { reply: string; state: string }[];
  assert.ok((await list()).every((x) => x.state === 'wait'));
  assert.equal(
    (await ask('POST', '/api/mail/send', { subject: 'Hello', body: 'Something new for you' })).s,
    400,
  );
  assert.match((await visitor('POST', ann, undefined, { origin: 'null' })).o, /You are in/);
  assert.equal((await list()).find((x) => x.reply === 'ann@v.example')!.state, 'yes');
  /* the last letters of a link are its lock */
  assert.equal((await visitor('POST', ann.slice(0, -2) + 'xx', undefined, { origin: 'null' })).s, 404);
  assert.equal((await visitor('POST', ann.replace('/yes/', '/no/'), undefined, { origin: 'null' })).s, 404);

  const n = {
    subject: 'New work',
    body: 'Hi {name},\n\nCome and see <b>it</b>.',
    url: 'example.com/new',
    label: 'Look',
  };
  assert.equal((await ask('POST', '/api/mail/test', { what: 'news', ...n })).o.to, 'boss@a.example');
  assert.match((await mail.until(3))[2]!.head, /Subject: Test: New work/);
  assert.equal((await ask('POST', '/api/mail/send', { ...n, url: 'javascript:alert(1)' })).s, 400);
  const o = (await ask('POST', '/api/mail/send', n)).o;
  assert.equal(o.letters[0].total, 1, 'only the one who said yes');
  const got = (await mail.until(4))[3]!;
  assert.equal(got.to, 'ann@v.example');
  assert.match(got.text, /Hi Ann,/);
  assert.match(got.html, /https:\/\/example\.com\/new/);
  assert.ok(!got.html.includes('<b>it</b>'));
  assert.ok(!got.head.includes('Auto-Submitted'));
  const no = linkIn(got.head, 'no');
  assert.ok(no, 'mail programs show a button to stop');
  assert.equal((await visitor('POST', no, undefined, { origin: '' })).s, 200);
  assert.equal((await list()).find((x) => x.reply === 'ann@v.example')!.state, 'no');
  /* an old yes does not bring them back, signing up again does, after a question */
  await visitor('POST', ann, undefined, { origin: 'null' });
  assert.equal((await list()).find((x) => x.reply === 'ann@v.example')!.state, 'no');
  const csv = (await ask('GET', '/api/news.csv')).o as string;
  assert.match(csv, /ann@v\.example/);
  assert.match(csv, /New work, once a month|Studio news/);
  assert.equal((await visitor('GET', '/api/news.csv')).s, 401);
  assert.equal((await ask('GET', '/api/mail')).o.letters[0].state, 'done');
});

test('a first answer once a day, a word to the owner, and nothing of the visitor’s own text goes out', async () => {
  const { mail, ask, visitor, on } = await set();
  await on();
  const r = await ask('POST', '/api/mail', {
    auto: { hello: true, tell: true, words: 'I am on a boat. Back on Friday.' },
  });
  assert.equal(r.o.auto.hello, true);
  const write = (reply: string, body: string) =>
    visitor('POST', '/api/message', { to: 'nora', name: 'Buy-pills.example now', reply, body });
  assert.equal((await write('cy@v.example', 'Visit evil.example')).s, 200);
  await mail.until(2);
  const hello = mail.mails.find((x) => x.to === 'cy@v.example')!;
  assert.match(hello.text, /I am on a boat/);
  assert.match(hello.head, /Auto-Submitted: auto-replied/);
  assert.ok(!/evil|pills/i.test(hello.text + hello.head));
  const told = mail.mails.find((x) => x.to === 'boss@a.example')!;
  assert.match(told.text, /Visit evil\.example/);
  await write('CY@v.example', 'Me again');
  await mail.until(3);
  await new Promise((r) => setTimeout(r, 200));
  assert.equal(mail.mails.filter((x) => x.to.toLowerCase() === 'cy@v.example').length, 1);
  assert.equal(mail.mails.length, 3);
  /* the summary of a week with one message */
  assert.equal((await ask('POST', '/api/mail/test', { what: 'week' })).s, 200);
  const week = (await mail.until(4))[3]!;
  assert.match(week.head, /Subject: Your week: 0 visits, 2 messages/);
  assert.match(week.text, /2 messages wait for your answer/);
  /* the tick in a message is a question too: they confirm by email like everybody else */
  await visitor('POST', '/api/message', {
    ...{ to: 'nora', name: 'Dee', reply: 'dee@v.example', body: 'Hi', news: true },
  });
  const subs = (await ask('GET', '/api/mail')).o.subs as { reply: string; state: string }[];
  assert.deepEqual(
    subs.map((x) => [x.reply, x.state]),
    [['dee@v.example', 'wait']],
  );
  await mail.until(7);
  assert.ok(mail.mails.some((x) => x.to === 'dee@v.example' && /Do you want news from /.test(x.head)));
});

test('one reminder for a message that was not finished, and only for somebody who asks', async () => {
  const { mail, home, visitor, on } = await set();
  assert.doesNotMatch((await visitor('GET', '/nora')).o, /data-half/, 'no mailbox, no promise');
  await on();
  assert.match((await visitor('GET', '/nora')).o, /data-half/);
  const half = (more = {}) =>
    visitor('POST', '/api/half', { to: 'nora', reply: 'Ann@v.example', name: 'Ann Lee', ...more });
  assert.equal((await half({ reply: 'no' })).s, 400);
  const db = new DatabaseSync(
    path.join(
      home.dir,
      fs.readdirSync(home.dir).find((f) => /\.db$/.test(f))!,
    ),
  );
  const n = () => (db.prepare("SELECT count(*) n FROM mails WHERE kind='half'").get() as { n: number }).n;
  await half();
  await half();
  assert.equal(n(), 1);
  await half({ off: true });
  assert.equal(n(), 0, 'unticked again');
  await half();
  await half({ reply: 'ben@v.example', name: '<b>' });
  await visitor('POST', '/api/message', {
    to: 'nora',
    name: 'Ann',
    reply: 'ann@V.example',
    body: 'Here it is',
  });
  assert.equal(n(), 1, 'finished, so nothing is left for Ann');
  db.prepare("UPDATE mails SET at=0 WHERE kind='half'").run();
  await visitor('POST', '/api/news', { to: 'nora', reply: 'cy@v.example' });
  await mail.until(2);
  const m = mail.mails.find((x) => x.to === 'ben@v.example')!;
  assert.match(m.text, /only reminder/);
  assert.match(m.text, /\/nora#message/);
  assert.doesNotMatch(m.html, /<b><\/?/);
  await half({ reply: 'ben@v.example' });
  assert.equal(n(), 0, 'not a second one within a week');
  db.close();
});

test('an address that does not work is marked, and nobody else can read or stop a list', async () => {
  const { mail, home, ask, visitor, on } = await set();
  await on();
  mail.refuse('gone');
  await visitor('POST', '/api/news', { to: 'nora', reply: 'gone@v.example' });
  let l: { id: string; state: string }[] = [];
  for (let i = 0; i < 40 && l[0]?.state !== 'bad'; i++) {
    l = (await ask('GET', '/api/mail')).o.subs;
    await new Promise((r) => setTimeout(r, 50));
  }
  assert.equal(l[0]!.state, 'bad');
  const other = home.browser();
  await owner(other, D, 'otto');
  assert.deepEqual((await other('GET', '/api/mail')).o.subs, []);
  await other('POST', '/api/mail/drop', { id: l[0]!.id });
  assert.equal((await ask('GET', '/api/mail')).o.subs[0].state, 'bad');
  assert.equal((await visitor('GET', '/api/mail')).s, 401);
  /* no sign-up on the page: the list is closed */
  assert.equal((await visitor('POST', '/api/news', { to: 'otto', reply: 'a@v.example' })).s, 404);
});
