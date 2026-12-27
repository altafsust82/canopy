/* Small promises from the feature list that the other files do not prove. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ana } from './help.ts';

test('the thank-you words and link reach the visitor only after booking', async () => {
  const x = await ana([{}], { thanks: 'Bring warm socks.', link: 'https://ana.example/map' });
  const open = JSON.stringify((await x.call('GET', 'open?who=ana')).json);
  assert.ok(!open.includes('warm socks'));
  const b = (await x.book(x.ids[0]!, x.at(10))).json;
  assert.ok(
    JSON.stringify(b).includes('Bring warm socks.') && JSON.stringify(b).includes('https://ana.example/map'),
  );
  /* a link that runs a script is never kept */
  const r = await x.own('PUT', 'rules', { rules: { ...x.r, link: 'javascript:alert(1)' } });
  assert.ok(r.status === 400 || !String(r.json.rules.link).startsWith('javascript'));
});

test('a break set for one visit only counts around that visit', async () => {
  const x = await ana([{ gap: 45 }, { name: 'Short' }]),
    [long, short] = x.ids as [string, string];
  assert.equal((await x.book(short, x.at(9))).status, 200);
  assert.ok(!(await x.times(long)).times.includes(x.at(10)));
  assert.ok((await x.times(long)).times.some((t: number) => t >= x.at(10.75)));
  assert.ok((await x.times(short)).times.includes(x.at(10)));
});

test('twelve kinds of visit and twelve people, not more', async () => {
  const many = (n: number) =>
    Array.from({ length: n }, (_, i) => ({ name: 'V' + i, mins: 30, place: 'here' as const }));
  const x = await ana(many(12));
  assert.equal(x.ids.length, 12);
  const more = await x.own('PUT', 'rules', { rules: { ...x.r, types: many(13) } });
  assert.ok(more.status === 400 || more.json.rules.types.length === 12);
  const team = (n: number) =>
    Array.from({ length: n }, (_, i) => ({
      id: i.toString(16).padStart(12, '0'),
      name: 'P' + i,
      hours: null,
      off: [],
    }));
  assert.equal(
    (await x.own('PUT', 'rules', { rules: { ...x.r, staff: team(12) } })).json.rules.staff.length,
    12,
  );
  const crowd = await x.own('PUT', 'rules', { rules: { ...x.r, staff: team(13) } });
  assert.ok(crowd.status === 400 || crowd.json.rules.staff.length === 12);
});

test('the spreadsheet holds every booking, and never runs what a stranger typed', async () => {
  const x = await ana([{ price: 40 }]);
  await x.book(x.ids[0]!, x.at(10), {
    name: '=HYPERLINK("http://bad.example")',
    note: 'One, two\nthree',
    reply: '+44 7700 900123',
  });
  await x.own('POST', 'block', { start: x.at(13), end: x.at(14), note: 'Lunch' });
  const t = (await x.own('GET', 'sheet')).json.text as string;
  assert.ok(
    t.includes(x.day + ',10:00,11:00,Lesson') && t.includes('"\'=HYPERLINK(""http://bad.example"")"'),
  );
  assert.ok(t.includes(',+44 7700 900123,') && t.includes('"One, two three"') && !t.includes('Lunch'));
  assert.equal((await x.call('GET', 'sheet')).status, 401);
});
