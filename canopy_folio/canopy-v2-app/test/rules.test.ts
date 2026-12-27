import assert from 'node:assert/strict';
import { test } from 'node:test';
import { amount, cash, full, mailOk, phoneOk, risky, shown } from '../src/rules.ts';

const mine = { phone: '07700 900123', cc: 'GB', email: 'me@home.example' };

test('a private phone and email never reach the page', () => {
  const s = shown({ ...mine, call: false, wa: false, mail: false });
  assert.deepEqual(s.facts, []);
  assert.ok(!JSON.stringify(s).includes('7700'));
  assert.ok(!JSON.stringify(s).includes('home.example'));
});

test('what the owner chose to show is shown', () => {
  const s = shown({ ...mine, call: true, wa: true, mail: true, hours: ' 9 to 5 ' });
  assert.deepEqual(s.facts, [
    ['Phone', '+447700900123'],
    ['Email', 'me@home.example'],
    ['Hours', '9 to 5'],
  ]);
  assert.equal(s.links.whatsapp, '+447700900123');
});

test('a wrong number is not shown, even when switched on', () => {
  const s = shown({ phone: '0770', cc: 'GB', call: true, wa: true });
  assert.equal(s.call, false);
  assert.deepEqual(s.links, {});
});

test('with "my name on my pictures", the clean picture stays private', () => {
  const s = shown({
    mark: true,
    work: ['clean.jpg'],
    marked: { 'clean.jpg': 'signed.jpg' },
    story: [{ t: 'Kitchen', w: 'clean.jpg' }],
  });
  assert.ok(!JSON.stringify(s).includes('clean.jpg'));
});

test('unknown choices are dropped', () => {
  const s = shown({ stat: 'constructor', tone: 'pink', shade: 'auto' });
  assert.deepEqual([s.stat, s.tone, s.shade], ['', '', 'auto']);
});

test('phone numbers by country', () => {
  assert.equal(full({ phone: '06 1234 567', cc: 'IT' }), '+39061234567');
  assert.equal(full({ phone: '1 (212) 555-0100', cc: 'US' }), '+12125550100');
  assert.equal(full({ phone: '0044 7700 900123', cc: 'FR' }), '+447700900123');
  assert.equal(phoneOk({ phone: '212 555 010', cc: 'US' }), false);
});

test('links that hide where they go are refused', () => {
  for (const u of [
    'https://bank.com:x@evil.example',
    '10.0.0.1/a',
    'https://xn--pple-43d.com',
    'shop.com:8080',
    'ftp://shop.com',
    'shop',
  ])
    assert.notEqual(risky(u), '', u);
  assert.equal(risky('shop.com/my-book'), '');
});

test('money and email', () => {
  assert.equal(amount('£1,250.50'), 1250.5);
  assert.equal(amount('1.250,50'), 1250.5);
  assert.equal(amount('free'), 0);
  assert.equal(cash(1250.5, 'GB'), '£1,250.50');
  assert.equal(mailOk('you@email.com'), true);
  assert.equal(mailOk('you@email'), false);
});
