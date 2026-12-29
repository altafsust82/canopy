/* Deposits, receipts, money back, a practice payment and proposals, through a stand-in for Invoice Optic. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ana as start, type Got, type Loose } from './help.ts';

const ok = (r: Got): Loose => {
  assert.equal(r.status, 200, JSON.stringify(r.json));
  return r.json;
};
const no = (r: Got, status: number, at?: string) => {
  assert.equal(r.status, status, JSON.stringify(r.json));
  if (at) assert.equal(r.json.at, at);
};
const KEY = 'io_' + 'k'.repeat(40);
const set = async (types: Loose[] = [{ price: 50 }], rules: Loose = {}, card: Loose = {}) => {
  const inv = new Map<string, Loose>(),
    gone = new Map<string, Loose>();
  let down = '';
  const x = await start(types, rules, {
    invoices: 'https://i.example',
    call: async (m: string, url: string, _h: object, body?: string) => {
      const p = url.replace('https://i.example/api/v1', ''),
        id = p.split('/')[2]!,
        b = body ? JSON.parse(body) : {};
      if (down === 'all') throw new Error('down');
      if (p === '/me') return { code: 200, json: { id: 'u' } };
      if (p === '/practice-payment')
        return {
          code: 201,
          json: { data: { link: '/practice-pay?p=' + encodeURIComponent(JSON.stringify(b)) } },
        };
      if (p === '/invoices' && m === 'POST') {
        const k = 'inv' + (inv.size + 1),
          total = b.lines.reduce((a: number, l: Loose) => a + l.unit_price, 0);
        inv.set(k, { id: k, total, balance: total, status: 'draft', asked: b, payments: [] });
        return { code: 201, json: { data: inv.get(k) } };
      }
      const d = inv.get(id);
      if (!d) return { code: 404, json: null };
      if (p.endsWith('/share')) Object.assign(d, { status: 'sent', pay_link: '/i/token-' + id + '-xx' });
      if (p.endsWith('/refund')) {
        const y = d.payments.find((q: Loose) => q.id === b.payment);
        if (!gone.has(b.key)) {
          gone.set(b.key, b);
          y.refunded += b.amount;
        }
        if (down === 'after') throw new Error('down');
      }
      return { code: 200, json: { data: d } };
    },
  });
  ok(await x.own('POST', 'card', { key: KEY, ...card }));
  const pay = (id = 'inv1') => {
      const d = inv.get(id)!;
      Object.assign(d, { status: 'paid', balance: 0 });
      d.payments.push({ id: 'pi_' + id, amount: d.total, refunded: 0, lost: 0 });
    },
    see = async (t: string) => (
      x.db.exec('UPDATE cal_bookings SET looked=0'),
      ok(await x.call('GET', 'booking?t=' + t))
    );
  return { ...x, inv, gone, pay, see, fail: (v: string) => (down = v) };
};

test('a deposit: only that part by card, the rest at the visit', async () => {
  const x = await set([{ price: 50, name: 'Haircut' }], {}, { must: true, part: 30 }),
    b = ok(await x.book(x.ids[0]!, x.at(9)));
  assert.deepEqual([b.dep, b.rest, b.total, b.price], [15, 35, 15, 50]);
  assert.match(x.inv.get('inv1')!.asked.lines[0].description, /^Deposit for Haircut, /);
  assert.equal(b.receipt, '');
  x.pay();
  const s = await x.see(b.key);
  assert.deepEqual([s.card, s.rest, s.receipt], ['paid', 35, 'https://i.example/i/token-inv1-xx/pdf']);
  const v = ok(await x.own('GET', 'desk')).next[0];
  assert.deepEqual([v.paid, v.dep], [15, 15]);
  const p = ok(await x.own('GET', 'payments')).in[0];
  assert.deepEqual([p.sum, p.part, p.name], [15, true, 'Vera']);
  assert.match(p.receipt, /\/pdf$/);
  /* a very small price is asked in full, and a strange percentage is not taken */
  ok(await x.own('POST', 'card', { must: true, part: 33 }));
  assert.equal(ok(await x.own('GET', 'desk')).pay.part, 100);
  no(await x.call('GET', 'payments'), 401);
});

test('money goes back once, from here, all of it or a part', async () => {
  const x = await set(),
    b = ok(await x.book(x.ids[0]!, x.at(9))),
    refund = (sum: unknown) => x.own('POST', 'refund', { id: b.id, sum });
  no(await refund(10), 400, 'sum');
  x.pay();
  await x.see(b.key);
  assert.deepEqual(ok(await x.own('GET', 'payment?id=' + b.id)), { left: 50, lost: 0 });
  no(await refund(0), 400, 'sum');
  no(await refund(51), 400, 'sum');
  let v = ok(await refund(20)).next[0];
  assert.deepEqual([v.back, v.paid], [20, 30]);
  assert.equal((await x.see(b.key)).given, 20);
  /* Invoice Optic did it, but its answer was lost: asking again gives nothing twice */
  x.fail('after');
  no(await refund(10), 502, 'sum');
  x.fail('');
  v = ok(await refund(10)).next[0];
  assert.deepEqual([v.back, v.paid, x.gone.size], [30, 20, 2]);
  assert.equal(x.inv.get('inv1')!.payments[0].refunded, 30);
  ok(await refund(20));
  no(await refund(1), 400, 'sum');
  assert.equal(ok(await x.own('GET', 'payments')).back.length, 3);
  x.inv.get('inv1')!.payments[0].lost = 5;
  assert.equal(ok(await x.own('GET', 'payment?id=' + b.id)).lost, 5);
  no(await x.call('POST', 'refund', { owner: 'o2', body: { id: b.id, sum: 1 } }), 400);
});

test('several dates on one invoice: each gives back its own part', async () => {
  const x = await set([{ price: 20, repeat: true }]),
    b = ok(await x.book(x.ids[0]!, x.at(9), { starts: [x.at(9), x.at(9, 7)] }));
  x.pay();
  await x.see(b.key);
  assert.equal(ok(await x.own('GET', 'payment?id=' + b.id)).left, 20);
  ok(await x.own('POST', 'refund', { id: b.id, sum: 20 }));
  assert.deepEqual(
    ok(await x.own('GET', 'desk')).next.map((v: Loose) => v.paid),
    [0, 20],
  );
});

test('a practice payment comes from Invoice Optic and leads back here', async () => {
  const x = await set([{ price: 50 }], {}, { part: 50 }),
    r = ok(await x.own('POST', 'trypay', { sum: 40, what: 'Yoga', back: '/ana/book?try=1' })),
    b = JSON.parse(new URL(r.link).searchParams.get('p')!);
  assert.deepEqual([b.amount, b.back, b.name], [20, 'http://x/ana/book?try=1', 'Ana']);
  for (const back of ['https://evil.example/', '//evil.example', ''])
    no(await x.own('POST', 'trypay', { sum: 40, back }), 400);
  no(await x.call('POST', 'trypay', { body: { sum: 40, back: '/' } }), 401);
  assert.equal(x.inv.size, 0);
});

test('a proposal that runs out, takes off a first talk, and is paid in parts', async () => {
  const x = await set(),
    make = (o: Loose = {}) =>
      x.own('POST', 'deal', {
        ...{
          title: 'Logo',
          name: 'Ana',
          reply: 'ana@a.example',
          part: 25,
          lines: [{ what: 'Drawing', sum: 1000 }],
        },
        ...o,
      });
  let d = ok(await make({ days: 7 })).deals[0];
  assert.equal(x.inv.get('inv1')!.asked.due_in_days, 7);
  assert.equal(Math.round((d.until - d.at) / 864e5), 7);
  assert.equal(ok(await make({ days: 9 })).deals.length, 2, 'an odd number of days becomes 30');
  assert.equal(x.inv.get('inv2')!.asked.due_in_days, 30);
  /* nothing to take off yet, and never something that is not theirs */
  assert.equal(
    ok(await x.call('GET', 'credit', { owner: 'o1', query: { reply: 'ana@a.example' } })).credit,
    null,
  );
  x.db.exec(
    "INSERT INTO cal_bookings(id,cal,secret,start,end,type,kind,place,name,reply,status,at,person,settled,paid) SELECT 'talk',id,'sk',1e12,1e12,'t','First talk','here','Ana','ana@a.example','ok',1,'ana@a.example',1,80 FROM cal_calendars",
  );
  x.db
    .prepare("UPDATE cal_bookings SET start=?,end=? WHERE id='talk'")
    .run(Date.now() - 864e5, Date.now() - 8e7);
  const c = ok(await x.call('GET', 'credit', { owner: 'o1', query: { reply: 'Ana@A.example' } })).credit;
  assert.deepEqual([c.id, c.sum, c.what], ['talk', 80, 'First talk']);
  no(await make({ credit: 'talk', lines: [{ what: 'Small', sum: 50 }] }), 400, 'lines');
  ok(await make({ credit: 'talk' }));
  const l = x.inv.get('inv3')!.asked.lines[0];
  assert.equal(l.unit_price, 920);
  assert.match(l.description, /80 paid for First talk is taken off/);
  assert.equal(
    ok(await x.call('GET', 'credit', { owner: 'o1', query: { reply: 'ana@a.example' } })).credit,
    null,
    'only once',
  );
  /* parts: only after signing and the deposit, never twice */
  const parts = (n: number) => x.own('POST', 'parts', { id: d.id, n });
  no(await parts(3), 400);
  const a = x.inv.get('inv1')!;
  a.accepted = { name: 'Ana', at: '2026-01-01' };
  a.deposit = { amount: 250, paid_at: '2026-01-02' };
  x.db.exec('UPDATE cal_deal SET looked=0');
  ok(await x.own('GET', 'deals'));
  no(await parts(7), 400, 'n');
  d = ok(await parts(3)).deals.find((y: { id: string }) => y.id === d.id);
  assert.deepEqual(
    d.parts.map((p: { sum: number }) => p.sum),
    [250, 250, 250],
  );
  assert.equal(x.inv.get('inv6')!.asked.due_in_days, 90);
  assert.equal(x.inv.get('inv6')!.asked.tax_rate, 0);
  no(await parts(3), 400);
  assert.equal((await x.call('POST', 'parts', { body: { id: d.id, n: 2 } })).status, 401);
});

test('a proposal: sent, signed, deposit paid', async () => {
  const x = await set(),
    deal = (o: Loose = {}) =>
      x.own('POST', 'deal', {
        ...{ title: 'Garden wall', name: 'Tom', reply: 't@t.example', part: 30, words: 'Two days.' },
        lines: [
          { what: 'Stones', sum: 400 },
          { what: 'Work', sum: 600 },
        ],
        ...o,
      }),
    list = async () => {
      x.db.exec('UPDATE cal_deal SET looked=0');
      return ok(await x.own('GET', 'deals')).deals;
    };
  no(await deal({ name: '' }), 400, 'name');
  no(await deal({ title: '' }), 400, 'title');
  no(await deal({ lines: [{ what: 'Free' }] }), 400, 'lines');
  no(await deal({ part: 101 }), 400, 'part');
  const d = ok(await deal());
  assert.match(d.made, /^https:\/\/i\.example\/i\//);
  const a = x.inv.get('inv1')!;
  assert.deepEqual([a.asked.type, a.asked.deposit_pct, d.deals[0].state], ['estimate', 30, 'sent']);
  a.reply = { kind: 'changes', note: 'Lower please' };
  assert.deepEqual(((v) => [v.state, v.note])((await list())[0]), ['changes', 'Lower please']);
  a.reply = null;
  a.accepted = { name: 'Tom', at: '2026-01-01' };
  a.deposit = { amount: 300, paid_at: null };
  assert.equal((await list())[0].state, 'signed');
  a.deposit.paid_at = '2026-01-02';
  assert.equal((await list())[0].state, 'deposit');
  ok(await x.own('POST', 'undeal', { id: d.deals[0].id }));
  assert.equal((await list()).length, 0);
  x.fail('all');
  no(await deal(), 502);
  x.fail('');
  ok(await deal());
  x.cal.remove('o1');
  for (const t of ['deal', 'refund', 'half'])
    assert.equal(x.db.prepare(`SELECT count(*) n FROM cal_${t}`).get()!.n, 0);
});
