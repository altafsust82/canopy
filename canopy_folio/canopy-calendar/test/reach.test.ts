/* Messages that leave by themselves. Nothing is really sent. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Never, type Box, type Letter } from '../src/mail.ts';
import { phone } from '../src/reach.ts';
import { LANGS, WORDS } from '../src/words.ts';
import { ana as start, make, type Loose, type Got } from './help.ts';

const ok = (r: Got): Loose => {
  assert.equal(r.status, 200, JSON.stringify(r.json));
  return r.json;
};
const no = (r: Got, status: number, at?: string) => {
  assert.equal(r.status, status, JSON.stringify(r.json));
  if (at) assert.equal(r.json.at, at);
};
const wait = () => new Promise((r) => setTimeout(r, 40)),
  OWN = { host: 'smtp.a.example', port: 465, user: 'ana', from: 'ana@a.example', pass: 'secret-1' },
  SID = 'AC' + '0'.repeat(32);
const set = async (types: Loose[] = [{}], rules: Loose = {}, o: Loose = {}) => {
  const mails: { box: Box; m: Letter }[] = [],
    texts: URLSearchParams[] = [];
  let bad: Error | null = null,
    code = 201;
  const x = await start(types, rules, {
    site: 'https://c.example',
    mail: async (box: Box, m: Letter) => {
      if (bad) throw bad;
      mails.push({ box, m });
    },
    call: async (_: string, url: string, _h: object, body: string) => {
      assert.match(url, /^https:\/\/api\.twilio\.com\/2010-04-01\/Accounts\/AC/);
      if (code < 300) texts.push(new URLSearchParams(body));
      return { code, json: null };
    },
    ...o,
  });
  return { ...x, mails, texts, fail: (e: Error | null) => (bad = e), says: (n: number) => (code = n) };
};

test('every language has every word, with the same gaps', () => {
  const gaps = (t: string) => (t.match(/\{\w+\}/g) || []).sort().join();
  for (const l of LANGS)
    for (const [k, v] of Object.entries(WORDS.en)) {
      const t = WORDS[l][k as 'hi'];
      assert.ok(t, l + ' ' + k);
      assert.equal(gaps(t), gaps(v), l + ' ' + k);
    }
});

test('nothing leaves until the owner switches it on, and no password ever comes back', async () => {
  const x = await set();
  ok(await x.book(x.ids[0]!, x.at(9)));
  await wait();
  assert.equal(x.mails.length, 0);
  no(await x.own('POST', 'reach', { mail: 'app' }), 400, 'mail');
  no(await x.own('POST', 'reach', { mail: 'own' }), 400, 'host');
  no(await x.own('POST', 'reach', { ...OWN, mail: 'own', pass: '' }), 400, 'pass');
  no(await x.own('POST', 'reach', { me: 'nobody' }), 400, 'me');
  no(await x.call('POST', 'reach', { body: {} }), 401);
  const d = await x.own('POST', 'reach', { ...OWN, mail: 'own' });
  assert.equal(ok(d).reach.pass, true);
  assert.ok(!JSON.stringify(d.json).includes('secret-1'));
  assert.ok(!JSON.stringify(x.db.prepare('SELECT * FROM cal_reach').all()).includes('secret-1'), 'locked');
  /* another server never gets the password of the first */
  no(await x.own('POST', 'reach', { host: 'evil.example' }), 400, 'pass');
});

test('booked, moved, reminded and cancelled, in the language of the visitor', async () => {
  const x = await set([{ name: 'Coupe', place: 'here' }], { where: '1 rue A' }),
    [k] = x.ids as [string];
  ok(await x.own('POST', 'reach', { ...OWN, mail: 'own', me: 'boss@a.example' }));
  const b = ok(await x.book(k, x.at(9), { lang: 'fr' }));
  await wait();
  assert.deepEqual(
    x.mails.map((y) => y.m.to),
    ['v@v.example', 'boss@a.example'],
  );
  const [first] = x.mails;
  assert.match(first!.m.subject, /^C’est réservé: Coupe/);
  assert.ok(first!.m.text.includes('https://c.example/cal/b/' + b.key));
  assert.equal(first!.m.back, 'boss@a.example');
  assert.equal(first!.box.pass, 'secret-1');
  assert.match(x.mails[1]!.m.subject, /^A new booking: Vera/);
  ok(await x.call('POST', 'move', { body: { t: b.key, start: x.at(11) } }));
  await wait();
  assert.match(x.mails[2]!.m.subject, /changé d’heure/);
  /* near now, and booked long ago: one reminder, once */
  const soon = () =>
    x.db
      .prepare('UPDATE cal_bookings SET start=?,end=?,at=1')
      .run(Date.now() + 20 * 36e5, Date.now() + 21 * 36e5);
  soon();
  x.mails.length = 0;
  await x.cal.tick();
  await x.cal.tick();
  assert.equal(x.mails.length, 1);
  assert.match(x.mails[0]!.m.subject, /^Rappel/);
  assert.ok(ok(await x.own('GET', 'desk')).next[0].told > 0, 'the owner sees it');
  ok(await x.call('POST', 'cancel', { body: { t: b.key } }));
  await wait();
  assert.match(x.mails[1]!.m.subject, /annulée/);
  assert.match(x.mails[2]!.m.subject, /was cancelled/);
});

test('a series is one message, and what the owner does does not come back to the owner', async () => {
  const x = await set([{ repeat: true }]),
    [k] = x.ids as [string];
  ok(await x.own('POST', 'reach', { ...OWN, mail: 'own', me: 'boss@a.example' }));
  const b = ok(await x.book(k, x.at(9), { starts: [x.at(9), x.at(9, 7), x.at(9, 14)] }));
  await wait();
  assert.equal(x.mails.length, 2);
  assert.equal(x.mails[0]!.m.text.match(/at 09:00|09:00/g)!.length >= 3, true);
  x.mails.length = 0;
  ok(await x.own('POST', 'answer', { id: b.id, yes: false, all: true }));
  await wait();
  assert.equal(x.mails.length, 1);
  assert.equal(x.mails[0]!.m.to, 'v@v.example');
});

test('a request says it is one, then the answer follows', async () => {
  const x = await set([{}], { ask: true });
  ok(await x.own('POST', 'reach', { ...OWN, mail: 'own' }));
  const b = ok(await x.book(x.ids[0]!, x.at(9)));
  await wait();
  assert.match(x.mails[0]!.m.subject, /request was sent/);
  assert.match(x.mails[0]!.m.text, /Ana still has to say yes/);
  ok(await x.own('POST', 'answer', { id: b.id, yes: true }));
  await wait();
  assert.match(x.mails[1]!.m.subject, /confirmed/);
});

test('mail that fails is tried again, a wrong address is not, and the owner sees why', async () => {
  const x = await set();
  ok(await x.own('POST', 'reach', { ...OWN, mail: 'own' }));
  x.fail(new Error('down'));
  ok(await x.book(x.ids[0]!, x.at(9)));
  await wait();
  const r = ok(await x.own('GET', 'desk')).reach;
  assert.equal(r.err, 'It could not be sent.');
  assert.equal(r.waiting, 1);
  x.fail(new Never('This address does not take email.'));
  x.db.prepare('UPDATE cal_out SET next=0').run();
  await x.cal.tick();
  assert.equal(ok(await x.own('GET', 'desk')).reach.waiting, 0);
  no(await x.own('POST', 'tryreach', { to: 'ana@a.example' }), 400);
  x.fail(null);
  ok(await x.own('POST', 'tryreach', { to: 'ana@a.example' }));
  assert.equal(ok(await x.own('GET', 'desk')).reach.err, '');
  no(await x.own('POST', 'tryreach', { to: '+44 7700 900123' }), 400);
});

test('texts go only where the owner’s clients are, and never too many', async () => {
  assert.equal(phone('07700 900123', '44'), '+447700900123');
  assert.equal(phone('0044 7700 900123', '44'), '+447700900123');
  assert.equal(phone('+33 6 12 34 56 78', '44'), '');
  assert.equal(phone('(416) 555-0123', '1'), '+14165550123');
  assert.equal(phone('1 416 555 0123', '1'), '+14165550123');
  assert.equal(phone('+1 876 555 0123', '1', '+14165550100'), '', 'costs far more');
  const x = await set();
  no(
    await x.own('POST', 'reach', { text: 'own', sid: 'AC1', num: '+447700900000', token: 't', cc: '44' }),
    400,
    'sid',
  );
  no(await x.own('POST', 'reach', { text: 'own', sid: SID, num: '+447700900000', token: 't' }), 400, 'cc');
  ok(
    await x.own('POST', 'reach', {
      text: 'own',
      sid: SID,
      num: '+447700900000',
      token: 't',
      cc: '44',
      most: 2,
    }),
  );
  for (let i = 0; i < 4; i++) ok(await x.book(x.ids[0]!, x.at(9 + i), { reply: '07700 90012' + i }));
  ok(await x.book(x.ids[0]!, x.at(14), { reply: '+1 900 555 0123' }));
  await wait();
  assert.equal(x.texts.length, 2, 'the most in a day');
  assert.equal(x.texts[0]!.get('To'), '+447700900120');
  assert.match(x.texts[0]!.get('Body')!, /^Ana: you’re booked\. Lesson, .*https:\/\/c\.example\/cal\/b\//);
});

test('the shared mailbox works for everybody and is no way to advertise', async () => {
  const app = { mail: { ...OWN, from: 'hello@c.example' } },
    x = await set([{}], {}, { app });
  ok(await x.own('POST', 'reach', { mail: 'app' }));
  ok(await x.book(x.ids[0]!, x.at(9), { name: 'Win-now.example/x free money' }));
  await wait();
  assert.equal(x.mails[0]!.box.from, 'hello@c.example');
  assert.ok(!/Win-now/.test(x.mails[0]!.m.text + x.mails[0]!.m.html));
  /* one inbox cannot be filled */
  for (let d = 0; d < 4; d++) for (let h = 10; h < 16; h++) await x.book(x.ids[0]!, x.at(h, d));
  await wait();
  assert.equal(x.mails.length, 12);
  x.cal.remove('o1');
  for (const t of ['reach', 'out', 'sent'])
    assert.equal(x.db.prepare(`SELECT count(*) n FROM cal_${t} WHERE cal<>''`).get()!.n, 0, t);
  assert.ok(make);
});

test('the product around it sends its own letters through the same mailbox', async () => {
  const x = await set(),
    m = { to: 'v@v.example', subject: 'News', title: 'News', words: 'One.\n\nTwo <b>.', short: 'Short' };
  assert.deepEqual(x.cal.ways('o1'), { mail: '', from: '', text: '', me: '' });
  assert.equal(x.cal.ways('o2'), null);
  assert.equal((await x.cal.send('o1', m)).ok, false);
  ok(await x.own('POST', 'reach', { ...OWN, mail: 'own', me: 'boss@a.example' }));
  assert.deepEqual(x.cal.ways('o1'), { mail: 'own', from: 'ana@a.example', text: '', me: 'boss@a.example' });
  assert.deepEqual(
    await x.cal.send('o1', { ...m, how: 'news', leave: ['No more', 'https://c.example/news/no/1/2'] }),
    { ok: true },
  );
  const l = x.mails[0]!.m;
  assert.equal(l.how, 'news');
  assert.equal(l.back, 'boss@a.example');
  assert.match(l.html, /<p[^>]*>One\.<\/p><p[^>]*>Two &#60;b&#62;\.<\/p>/);
  assert.match(l.text, /No more: https:\/\/c\.example\/news\/no\/1\/2/);
  /* a phone number needs a text account, another try helps when the mailbox does not answer, and not when nobody is there */
  assert.deepEqual(await x.cal.send('o1', { ...m, to: '+14165550100' }), {
    ...{ ok: false, why: 'Enough for today to this address.', again: false },
  });
  x.fail(new Never('Nobody'));
  assert.deepEqual(await x.cal.send('o1', m), { ok: false, why: 'Nobody', again: false });
});
