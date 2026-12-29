/* Tables, times that are kept while somebody types, paying what you want, and one reminder for those who did not finish. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Letter } from '../src/mail.ts';
import { ana, type Got, type Loose } from './help.ts';

const ok = (r: Got): Loose => {
  assert.equal(r.status, 200, JSON.stringify(r.json));
  return r.json;
};
const no = (r: Got, status: number, at?: string) => {
  assert.equal(r.status, status, JSON.stringify(r.json));
  if (at) assert.equal(r.json.at, at);
};
const T = (name: string, seats: number, count = 1, area = '') => ({ name, seats, count, area });
const inn = () =>
  ana([{ name: 'Dinner', mins: 120, table: true }, { name: 'Tasting' }], {
    tables: [T('Bar', 2, 2, 'Inside'), T('Round', 6, 1, 'Inside'), T('Garden', 4, 1, 'Outside')] as Loose,
  });

test('a party gets the smallest free table, and a full house says no', async () => {
  const x = await inn(),
    [k, other] = x.ids as [string, string],
    [bar, round, garden] = x.r.tables.map((t) => t.id);
  assert.equal(x.r.types[0]!.seats, 6, 'as big as the biggest table');
  const at = (o: Loose) => x.book(k, x.at(12), o),
    tab = (b: Loose) => x.db.prepare('SELECT tab FROM cal_bookings WHERE id=?').get(b.id)!.tab;
  assert.equal(tab(ok(await at({ n: 2 }))), bar);
  assert.equal(tab(ok(await at({ n: 3 }))), garden);
  assert.equal(tab(ok(await at({ n: 1 }))), bar, 'the second one of these');
  assert.ok((await x.times(k, '&n=5')).times.includes(x.at(12)));
  assert.equal(tab(ok(await at({ n: 2 }))), round, 'nothing smaller is left');
  no(await at({ n: 2 }), 409, 'start');
  assert.ok(!(await x.times(k, '&n=2')).times.includes(x.at(12)));
  assert.ok(!(await x.times(k, '&n=2')).times.includes(x.at(13)), 'they are still eating');
  assert.ok((await x.times(k, '&n=2')).times.includes(x.at(14)));
  /* another kind of visit goes on beside it */
  assert.ok((await x.times(other)).times.includes(x.at(12)));
  ok(await x.book(other, x.at(14)));
  assert.ok((await x.times(k)).times.includes(x.at(14)));
  /* closed is closed for tables too */
  ok(await x.own('POST', 'block', { start: x.at(15), end: x.at(17) }));
  assert.ok(!(await x.times(k)).times.includes(x.at(14)));
});

test('where to sit is a wish that is kept, and the owner can move a party', async () => {
  const x = await inn(),
    [k] = x.ids as [string],
    [bar, , garden] = x.r.tables.map((t) => t.id);
  assert.deepEqual(ok(await x.call('GET', 'open?who=ana')).types[0].areas, ['Inside', 'Outside']);
  const b = ok(await x.book(k, x.at(12), { n: 2, area: 'Outside' }));
  assert.equal(b.table, 'Garden, Outside');
  no(await x.book(k, x.at(12), { n: 2, area: 'Outside' }), 409, 'start');
  assert.ok(!(await x.times(k, '&area=Outside')).times.includes(x.at(12)));
  no(await x.book(k, x.at(12), { n: 2, area: 'Roof' }), 409, 'start');
  const d = ok(await x.own('POST', 'shift', { id: b.id, start: x.at(12), tab: bar }));
  assert.equal(d.next[0].tab, bar);
  assert.equal(ok(await x.own('POST', 'shift', { id: b.id, start: x.at(14) })).next[0].tab, bar, 'keeps it');
  no(await x.own('POST', 'shift', { id: b.id, start: x.at(12), tab: 'ffffffffffff' }), 409);
  const add = (o: Loose) => x.own('POST', 'add', { type: k, start: x.at(12), name: 'Walk-in', n: 4, ...o });
  assert.equal(ok(await add({ tab: garden })).next[0].tab, garden);
  no(await add({ tab: garden }), 409, 'start');
  /* a move by the guest picks a table again */
  const m = ok(await x.call('POST', 'move', { body: { t: b.key, start: x.at(9) } }));
  assert.equal(m.start, x.at(9));
  assert.ok(m.table);
});

test('a time is kept while somebody types, for others but not for them', async () => {
  const x = await ana([{}]),
    [k] = x.ids as [string],
    hold = (o: Loose = {}, ip = '9') =>
      x.call('POST', 'hold', { ip, body: { who: 'ana', type: k, start: x.at(9), ...o } });
  const h = ok(await hold());
  assert.ok(h.until > Date.now() + 5 * 6e4);
  assert.ok(!(await x.times(k)).times.includes(x.at(9)));
  assert.ok((await x.times(k, '&hold=' + h.key)).times.includes(x.at(9)), 'still theirs');
  no(await x.book(k, x.at(9)), 409, 'start');
  no(await hold({}, '8'), 409, 'start');
  /* another time instead: the first is free again */
  const h2 = ok(await hold({ start: x.at(11), hold: h.key }));
  assert.ok((await x.times(k)).times.includes(x.at(9)));
  ok(await x.book(k, x.at(11), { hold: h2.key }));
  ok(await hold({ start: 0, hold: 'x' }));
  /* one visitor cannot keep everything, and booking still works then */
  assert.ok(ok(await hold({ start: x.at(13) })).key);
  assert.ok(ok(await hold({ start: x.at(14) })).key);
  assert.equal(ok(await hold({ start: x.at(15) })).key, '');
  ok(await x.book(k, x.at(15)));
  for (let i = 0; i < 20; i++) await hold({ start: x.at(9 + (i % 7), 1 + Math.floor(i / 7)) }, 'ip' + i);
  const l = (await x.call('GET', `times?who=ana&type=${k}&from=${x.day}&days=9`)).json.times.length;
  assert.ok(l > 40, 'at most twelve are kept: ' + l);
  /* the owner is never held up */
  ok(await x.own('POST', 'add', { type: k, start: x.at(13), name: 'Zoe' }));
});

test('pay what you want, but not less than the least', async () => {
  const x = await ana([{ price: 20, pick: true }, { pick: true }, { price: 20 }]),
    [a, b, c] = x.ids as [string, string, string];
  assert.equal(ok(await x.book(a, x.at(9), { pay: 35.5 })).price, 35.5);
  assert.equal(ok(await x.book(a, x.at(10), { pay: '' })).price, 20);
  no(await x.book(a, x.at(11), { pay: 19 }), 400, 'pay');
  for (const pay of ['x', -1, 1e9]) no(await x.book(b, x.at(11), { pay }), 400, 'pay');
  assert.equal(ok(await x.book(b, x.at(11), { pay: 0 })).price, 0);
  assert.equal(ok(await x.book(c, x.at(12), { pay: 1 })).price, 20, 'only where the owner allows it');
});

test('one reminder for somebody who did not finish, and none for who did', async () => {
  const mails: Letter[] = [];
  const x = await ana(
      [{ name: 'Yoga' }],
      {},
      {
        site: 'https://c.example',
        find: (n: string | null, k?: string) =>
          n === 'ana' || k === 'o1' ? { owner: 'o1', slug: 'ana', name: 'Ana', book: '/ana/book' } : null,
        mail: async (_: Loose, m: Letter) => void mails.push(m),
      },
    ),
    half = (o: Loose = {}) =>
      x.call('POST', 'half', {
        body: { who: 'ana', type: x.ids[0], reply: 'v@v.example', name: 'Vera', ...o },
      }),
    n = () => x.db.prepare('SELECT count(*) n FROM cal_half').get()!.n,
    later = () => x.db.exec('UPDATE cal_half SET at=at-7200000');
  no(await half({ reply: '555' }), 400, 'reply');
  ok(await half());
  assert.equal(n(), 0, 'the owner sends no mail');
  assert.equal(ok(await x.call('GET', 'open?who=ana')).nudge, false);
  ok(
    await x.own('POST', 'reach', {
      ...{ mail: 'own', host: 'smtp.a.example', port: 465, user: 'ana', from: 'ana@a.example', pass: 'p' },
      news: false,
    }),
  );
  assert.equal(ok(await x.call('GET', 'open?who=ana')).nudge, true);
  ok(await half());
  await x.cal.tick();
  assert.equal(mails.length, 0, 'not yet');
  later();
  await x.cal.tick();
  await x.cal.tick();
  assert.equal(mails.length, 1);
  assert.match(mails[0]!.text, new RegExp('https://c.example/ana/book\\?v=' + x.ids[0]));
  assert.match(mails[0]!.text, /Hello Vera/);
  /* asked again the same week: no second one */
  ok(await half());
  later();
  await x.cal.tick();
  assert.equal(mails.length, 1);
  /* finished, or changed their mind */
  ok(await half({ reply: 'w@w.example' }));
  ok(await x.book(x.ids[0]!, x.at(9), { reply: 'W@w.example' }));
  ok(await half({ reply: 'z@z.example' }));
  ok(await half({ reply: 'z@z.example', off: true }));
  mails.length = 0;
  later();
  await x.cal.tick();
  assert.ok(!mails.some((m) => /finish/.test(m.subject)));
});
