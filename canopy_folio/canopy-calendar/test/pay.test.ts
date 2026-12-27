/* Paying by card through a stand-in for Invoice Optic, and gift cards. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ana as start, type Loose, type Got } from './help.ts';

const ok = (r: Got): Loose => {
  assert.equal(r.status, 200, JSON.stringify(r.json));
  return r.json;
};
const no = (r: Got, status: number, at?: string) => {
  assert.equal(r.status, status, JSON.stringify(r.json));
  if (at) assert.equal(r.json.at, at);
};
const KEY = 'io_' + 'k'.repeat(40);
const set = async (types: Loose[] = [{ price: 50 }], rules: Loose = {}, must = false) => {
  const inv = new Map<string, Loose>();
  let down = false;
  const x = await start(types, rules, {
    invoices: 'https://i.example',
    call: async (m: string, url: string, head: Record<string, string>, body?: string) => {
      if (down) throw new Error('down');
      if (head.authorization !== 'Bearer ' + KEY) return { code: 401, json: null };
      const p = url.replace('https://i.example/api/v1', ''),
        id = p.split('/')[2]!;
      if (p === '/me') return { code: 200, json: { id: 'u' } };
      if (p === '/invoices' && m === 'POST') {
        const b = JSON.parse(body!),
          k = 'inv' + (inv.size + 1),
          sum = b.lines.reduce((a: number, l: Loose) => a + l.unit_price, 0),
          total = Math.round(sum * (b.tax_rate === 0 ? 1 : 1.13) * 100) / 100;
        inv.set(k, { id: k, total, balance: total, status: 'draft', asked: b });
        return { code: 201, json: { data: inv.get(k) } };
      }
      const d = inv.get(id);
      if (!d) return { code: 404, json: null };
      if (p.endsWith('/share')) Object.assign(d, { status: 'sent', pay_link: '/i/token-' + id + '-xx' });
      return { code: 200, json: { data: d } };
    },
  });
  ok(await x.own('POST', 'card', { key: KEY, must }));
  const pay = (id = 'inv1') => Object.assign(inv.get(id)!, { status: 'paid', balance: 0 }),
    later = () => x.db.exec('UPDATE cal_bookings SET looked=0; UPDATE cal_gift SET looked=0'),
    see = async (t: string) => (later(), ok(await x.call('GET', 'booking?t=' + t)));
  return { ...x, inv, pay, see, later, fail: (v: boolean) => (down = v) };
};
const left = (x: { db: Loose }, code: string) =>
  x.db.prepare('SELECT left FROM cal_gift WHERE code=?').get(code)!.left;

test('a wrong key is refused, a right one is kept locked', async () => {
  const x = await set();
  no(await x.own('POST', 'card', { key: 'abc' }), 400, 'key');
  no(await x.own('POST', 'card', { key: 'io_' + 'x'.repeat(40) }), 400, 'key');
  assert.ok(!JSON.stringify(ok(await x.own('GET', 'desk'))).includes(KEY));
  assert.ok(!JSON.stringify(x.db.prepare('SELECT * FROM cal_pay').all()).includes(KEY));
  no(await x.call('POST', 'card', { body: {} }), 401);
});

test('pay now or at the visit: the ticket shows the real total, then that it is paid', async () => {
  const x = await set(),
    b = ok(await x.book(x.ids[0]!, x.at(9)));
  assert.equal(b.card, 'open');
  assert.equal(b.total, 56.5, 'with tax');
  assert.match(b.pay, /^https:\/\/i\.example\/i\//);
  assert.equal((await x.see(b.key)).card, 'open');
  x.pay();
  const s = await x.see(b.key);
  assert.deepEqual([s.card, s.pay], ['paid', '']);
  const [v] = ok(await x.own('GET', 'desk')).next;
  assert.deepEqual([v.paid, v.card, v.due], [56.5, 'paid', 0]);
  /* when paying is broken the booking still stands */
  x.fail(true);
  assert.equal(ok(await x.book(x.ids[0]!, x.at(11))).card, '');
  assert.match(ok(await x.own('GET', 'desk')).pay.err, /did not answer/);
});

test('pay first: the time is kept for half an hour, then let go', async () => {
  const x = await set([{ price: 50 }], {}, true),
    [k] = x.ids as [string],
    b = ok(await x.book(k, x.at(9)));
  assert.ok(b.due > Date.now());
  assert.ok(!(await x.times(k)).times.includes(x.at(9)), 'kept');
  x.db.prepare('UPDATE cal_bookings SET due=?').run(Date.now() - 1000);
  await x.cal.tick();
  assert.equal((await x.see(b.key)).status, 'off');
  assert.ok((await x.times(k)).times.includes(x.at(9)), 'free again');
  /* paid too late, but the time is still there */
  x.pay();
  assert.equal((await x.see(b.key)).status, 'ok');
  /* and when somebody else has it by then */
  const c = ok(await x.book(k, x.at(11)));
  x.db.prepare("UPDATE cal_bookings SET due=? WHERE inv='inv2'").run(Date.now() - 1000);
  await x.cal.tick();
  const d = ok(await x.book(k, x.at(11), { reply: 'w@w.example' }));
  x.pay('inv2');
  const s = await x.see(c.key);
  assert.deepEqual([s.status, s.card], ['off', 'paid']);
  assert.equal((await x.see(d.key)).status, 'ok');
  const lost = ok(await x.own('GET', 'desk')).past.find((v: Loose) => v.card === 'paid');
  assert.equal(lost.seen, false, 'the owner is told');
  /* no way to pay: no booking, and the time is free */
  x.fail(true);
  no(await x.book(k, x.at(14)), 503);
  assert.ok((await x.times(k)).times.includes(x.at(14)));
});

test('several dates are one invoice, and a free visit is none', async () => {
  const x = await set([{ price: 20, repeat: true }, { price: 0 }], {}, true),
    b = ok(await x.book(x.ids[0]!, x.at(9), { starts: [x.at(9), x.at(9, 7)] }));
  assert.equal(x.inv.size, 1);
  assert.equal(x.inv.get('inv1')!.asked.lines.length, 2);
  x.pay();
  assert.equal((await x.see(b.key)).card, 'paid');
  assert.deepEqual(
    ok(await x.own('GET', 'desk')).next.map((v: Loose) => v.paid),
    [22.6, 22.6],
  );
  const free = ok(await x.book(x.ids[1]!, x.at(12)));
  assert.deepEqual([free.due, x.inv.size], [0, 1]);
});

test('the owner says yes first, then it can be paid', async () => {
  const x = await set([{ price: 50 }], { ask: true }, true),
    b = ok(await x.book(x.ids[0]!, x.at(9)));
  assert.deepEqual([b.status, b.due, b.pay], ['ask', 0, '']);
  ok(await x.own('POST', 'answer', { id: b.id, yes: true }));
  assert.match((await x.see(b.key)).pay, /^https/);
});

test('a gift card pays, keeps what is left, and gets back what was not used', async () => {
  const x = await start([{ price: 30 }]),
    [k] = x.ids as [string];
  no(await x.own('POST', 'newgift', { sum: 0 }), 400, 'sum');
  const d = ok(await x.own('POST', 'newgift', { sum: 50, name: 'Tom', words: 'Enjoy' })),
    { code } = d.gifts[0];
  const page = ok(await x.call('GET', 'gift?k=' + d.made.split('/').pop()));
  assert.deepEqual([page.code, page.left, page.name], [code, 50, 'Tom']);
  const typed = code.toLowerCase().replace(/(.{4})/g, '$1 ');
  assert.deepEqual(ok(await x.call('POST', 'code', { body: { who: 'ana', type: k, code: typed } })), {
    kind: 'gift',
    sum: 50,
  });
  const a = ok(await x.book(k, x.at(9), { pass: typed }));
  assert.deepEqual([a.price, a.gift, left(x, code)], [0, 30, 20]);
  const b = ok(await x.book(k, x.at(11), { pass: code }));
  assert.deepEqual([b.price, b.gift, left(x, code)], [10, 20, 0]);
  no(await x.book(k, x.at(13), { pass: code }), 400, 'pass');
  ok(await x.call('POST', 'cancel', { body: { t: a.key } }));
  assert.equal(left(x, code), 30);
  ok(await x.own('POST', 'stopgift', { id: d.gifts[0].id }));
  no(await x.book(k, x.at(13), { pass: code }), 400, 'pass');
  no(await x.call('POST', 'newgift', { body: {} }), 401);
});

test('somebody buys a gift card: the code shows only after it is paid', async () => {
  const x = await set([{ price: 30 }]),
    buy = (o: Loose = {}) =>
      x.call('POST', 'buygift', {
        body: { who: 'ana', sum: 50, name: 'Vera', reply: 'v@v.example', to: 'Tom', words: 'Enjoy', ...o },
      });
  no(await buy(), 404);
  await x.save({ gifts: { on: true, sums: [100, 25, 50] } });
  assert.deepEqual(ok(await x.call('GET', 'open?who=ana')).gifts, [25, 50, 100]);
  for (const sum of [5, 500, 'x']) no(await buy({ sum }), 400, 'sum');
  no(await buy({ reply: '' }), 400, 'reply');
  const { key } = ok(await buy()),
    see = async () => (x.later(), ok(await x.call('GET', 'gift?k=' + key)));
  assert.equal(x.inv.get('inv1')!.asked.tax_rate, 0);
  const w = await see();
  assert.deepEqual([w.state, w.code, w.total], ['wait', undefined, 50]);
  assert.equal(ok(await x.own('GET', 'desk')).gifts.length, 0);
  const code = x.db.prepare('SELECT code FROM cal_gift').get()!.code as string;
  no(await x.book(x.ids[0]!, x.at(9), { pass: code }), 400, 'pass');
  x.pay();
  assert.equal((await see()).code, code);
  assert.equal(ok(await x.book(x.ids[0]!, x.at(9), { pass: code })).price, 0);
  /* forgotten: the money stays, the person goes */
  x.db.prepare('UPDATE cal_bookings SET start=1,end=2').run();
  ok(await x.own('POST', 'forget', { p: 'v@v.example' }));
  const g = ok(await x.own('GET', 'desk')).gifts[0];
  assert.deepEqual([g.who, g.reply, g.left], ['', '', 20]);
  x.fail(true);
  no(await buy(), 503);
  assert.equal(x.db.prepare('SELECT count(*) n FROM cal_gift').get()!.n, 1);
  x.cal.remove('o1');
  for (const t of ['pay', 'gift']) assert.equal(x.db.prepare(`SELECT count(*) n FROM cal_${t}`).get()!.n, 0);
});
