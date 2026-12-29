/* Reading what owners type: places, choices, areas and ways to pay. */
import assert from 'node:assert/strict';
import test from 'node:test';
import * as R from '../src/reads.ts';
import { pinWords } from '../src/page/more.ts';

test('a place from a link or two numbers', () => {
  for (const v of [
    '43.6532, -79.3832',
    '(43.6532,-79.3832)',
    'https://www.google.com/maps/place/X/@43.6532,-79.3832,17z/data=!3m1',
    'https://www.google.com/maps/place/X/@43.1,-79.1,17z/data=!3d43.6532!4d-79.3832',
    'https://maps.apple.com/?ll=43.6532,-79.3832&q=Home',
    'https://www.openstreetmap.org/?mlat=43.6532&mlon=-79.3832#map=16/43.6/-79.3',
    'https://www.openstreetmap.org/#map=16/43.6532/-79.3832',
    'https://www.google.com/maps/search/?api=1&query=43.6532%2C-79.3832',
  ])
    assert.deepEqual(R.geo(v), [43.6532, -79.3832], v);
  for (const v of ['', 'Leeds', 'https://maps.app.goo.gl/abc', '0,0', '99,200', '12 Mill Lane 4', '%E0%A4%A'])
    assert.equal(R.geo(v), null, v);
});
test('pins stay on the map and apart from each other', () => {
  const l: R.Geo[] = [
    [43.65, -79.38],
    [43.65, -79.38],
    [43.65, -79.38],
    [43.66, -79.4],
    [43.64, -79.37],
  ];
  const { at, unit } = R.plot(l, 100, 67, 14);
  assert.ok(unit > 0);
  for (const [i, a] of at.entries()) {
    assert.ok(a[0] >= 6 && a[0] <= 94 && a[1] >= 6 && a[1] <= 61, String(a));
    for (const b of at.slice(i + 1)) assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > 9, `${a} ${b}`);
  }
  /* north is up, east is right */
  assert.ok(at[3]![1] < at[4]![1] && at[3]![0] < at[4]![0]);
  assert.deepEqual(R.plot([[1, 1]]).at, [[50, 32]]);
  const s = R.scale(unit);
  assert.match(s.words, /^\d+ k?m$/);
  assert.ok(s.wide <= 26);
});
test('choices with amounts', () => {
  assert.deepEqual(
    R.choices('A logo = 500 to 900\nA website = $2,000 – 4,000\nNot sure yet\n = 5\nOne = 1.250,50'),
    [
      { t: 'A logo', lo: 500, hi: 900 },
      { t: 'A website', lo: 2000, hi: 4000 },
      { t: 'Not sure yet', lo: 0, hi: 0 },
      { t: 'One', lo: 1250.5, hi: 1250.5 },
    ],
  );
  assert.equal(R.choices('a = 9 to 2')[0]!.hi, 9);
});
test('does somebody work there', () => {
  const l = 'M5V, M6*, Etobicoke, 90001-90099, LS1, 10115, São Paulo';
  for (const v of [
    'm5v 2t6',
    'M5V2T6',
    'm6g 1a1',
    'etobicoke',
    '90042',
    'LS1 4AP',
    'ls14ap',
    '10115',
    'sao paulo',
  ])
    assert.ok(R.covers(l, v), v);
  for (const v of ['M4V 2T6', '90100', 'LS11 4AP', 'Leeds', '', 'x', '101', '101150', 'Etobi'])
    assert.ok(!R.covers(l, v), v);
});
test('ways to pay, checked before they show', () => {
  assert.equal(R.payTo('iban', 'de89 3704 0044 0532 0130 00'), 'DE89370400440532013000');
  assert.equal(R.payTo('iban', 'DE89 3704 0044 0532 0130 01'), '');
  assert.equal(R.payTo('upi', 'ana@okbank'), 'ana@okbank');
  assert.equal(R.payTo('upi', 'ana@ok.bank/x'), '');
  assert.equal(R.payTo('interac', 'pay@ana.ca'), 'pay@ana.ca');
  assert.equal(R.payTo('pix', '123.456.789-09'), '12345678909');
  assert.equal(R.payTo('pix', 'hello'), '');
  /* the sample from the Brazilian central bank’s own manual */
  const c = R.payCode('pix', '123e4567-e12b-12d1-a456-426655440000', 'Fulano de Tal', 'BRASILIA');
  assert.equal(
    c,
    '00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***63041D3D',
  );
  assert.match(
    R.payCode('iban', 'DE89370400440532013000', 'Ana'),
    /^BCD\n002\n1\nSCT\n\nAna\nDE89370400440532013000$/,
  );
  assert.equal(R.payCode('interac', 'a@b.ca', 'Ana'), '');
  assert.equal(R.fours('DE89370400440532013000'), 'DE89 3704 0044 0532 0130 00');
});
test('demos and groups only from places we know', () => {
  assert.equal(
    R.demoOf('codepen.io/ana/pen/abcDEF')?.src,
    'https://codepen.io/ana/embed/abcDEF?default-tab=result',
  );
  assert.equal(R.demoOf('https://www.figma.com/proto/abc/X?node-id=1')?.from, 'Figma');
  assert.equal(
    R.demoOf('https://sketchfab.com/3d-models/vase-0123456789abcdef0123456789abcdef')?.from,
    'Sketchfab',
  );
  assert.equal(R.demoOf('https://evil.example/pen/abc'), null);
  assert.equal(R.demoOf('https://codepen.io.evil.example/a/pen/b'), null);
  assert.equal(R.groupOf('discord.gg/abc'), 'Discord');
  assert.equal(R.groupOf('https://team.slack.com/join'), 'team.slack.com');
  assert.equal(R.groupOf('https://discord.gg'), '');
  assert.equal(R.groupOf('https://evil.example/discord.gg'), '');
  assert.equal(R.inviteOf('https://discord.com/invite/abc-1'), 'abc-1');
});
test('when a part shows', () => {
  const w = R.whenOf({ a: '2027-01-10', z: '2027-01-20', l: 'ca, us, xx1', q: 'VIP Guests!' });
  assert.deepEqual(w, { a: '2027-01-10', z: '2027-01-20', l: 'CA,US', q: 'vipguests' });
  const now = Date.parse('2027-01-20T20:00Z');
  assert.ok(R.fits(w, { now, land: 'CA', word: 'vipguests' }));
  assert.ok(!R.fits(w, { now, land: 'GB', word: 'vipguests' }));
  assert.ok(!R.fits(w, { now, land: 'CA', word: '' }));
  assert.ok(!R.fits(w, { now: now + 3 * 864e5, land: 'CA', word: 'vipguests' }));
  assert.ok(!R.fits(w, { now: Date.parse('2027-01-09T00:00Z') }));
  assert.equal(R.whenOf({ a: '2027-02-31', z: 'x' }), undefined);
  assert.equal(R.whenOf({ a: '2027-02-03', z: '2027-01-01' })?.z, undefined);
});
test('one page in the order that suits the visitor', () => {
  const l = [{ k: 'file' }, { k: 'say' }, { k: 'price' }, { k: 'gig' }];
  assert.deepEqual(
    R.inOrder(l, 'client').map((x) => x.k),
    ['price', 'say', 'file', 'gig'],
  );
  assert.deepEqual(R.inOrder(l, ''), l);
  assert.equal(R.lensOf('recruiter'), 'work');
  assert.equal(R.lensOf('__proto__'), '');
});
test('a price on a pin', () => {
  assert.equal(pinWords('$745,000'), '$745k');
  assert.equal(pinWords('$1,200,000'), '$1.2m');
  assert.equal(pinWords('745.000 €'), '745k €');
  assert.equal(pinWords('Ask us'), 'Ask us');
  assert.equal(pinWords(''), '•');
});
