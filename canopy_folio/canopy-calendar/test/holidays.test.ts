import assert from 'node:assert/strict';
import test from 'node:test';

/* the desk's code asks the browser for its language while it loads */
const { easter, holidays } = await import('../browser/desk/holidays.ts');
const days = (land: string, from: string) =>
  Object.fromEntries(holidays(land, from).map((x) => [x.name, x.date]));

test('Easter falls on the right Sunday', () => {
  const known = { 2024: '03-31', 2025: '04-20', 2026: '04-05', 2027: '03-28', 2028: '04-16', 2038: '04-25' };
  for (const [y, d] of Object.entries(known)) assert.equal(easter(+y), `${y}-${d}`);
});
test('holidays that move are on their day', () => {
  const us = days('US', '2027-01-01');
  assert.equal(us['Martin Luther King Jr. Day'], '2027-01-18');
  assert.equal(us['Memorial Day'], '2027-05-31');
  assert.equal(us.Thanksgiving, '2027-11-25');
  const ca = days('CA', '2027-01-01');
  assert.equal(ca['Victoria Day'], '2027-05-24');
  assert.equal(ca.Thanksgiving, '2027-10-11');
  assert.equal(days('CA', '2026-01-01')['Victoria Day'], '2026-05-18');
  const de = days('DE', '2026-01-01');
  assert.equal(de['Ascension Day'], '2026-05-14');
  assert.equal(de['Whit Monday'], '2026-05-25');
  assert.equal(days('IE', '2027-01-01')['St Brigid’s Day'], '2027-02-01');
  assert.equal(days('NL', '2025-01-01')['King’s Day'], '2025-04-26');
});
test('a British holiday on a weekend moves to the next working day', () => {
  const a = days('GB', '2027-06-01');
  assert.equal(a['Christmas Day (moved)'], '2027-12-27');
  assert.equal(a['Boxing Day (moved)'], '2027-12-28');
  /* Christmas on a Sunday: Boxing Day keeps the Monday */
  const b = days('GB', '2022-06-01');
  assert.equal(b['Boxing Day'], '2022-12-26');
  assert.equal(b['Christmas Day (moved)'], '2022-12-27');
});
test('only the coming twelve months, in order', () => {
  const l = holidays('FR', '2027-05-10');
  assert.ok(l.every((x) => x.date >= '2027-05-10' && x.date <= '2028-05-09'));
  assert.deepEqual(
    l,
    [...l].sort((a, b) => (a.date < b.date ? -1 : 1)),
  );
  assert.deepEqual(holidays('XX', '2027-01-01'), []);
});
