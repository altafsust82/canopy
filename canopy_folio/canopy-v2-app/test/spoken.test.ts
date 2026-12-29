/* Spoken sentences: what is said is found, what is not said is not made up. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { figures, spoken } from '../src/spoken.ts';

const JOBS = ['Photographer', 'Wedding photographer', 'Potter', 'Plumber', 'Baker', 'Yoga teacher', 'Tutor'];
test('a potter, a photographer and a plumber', () => {
  let o = spoken(
    "Hi, I'm Ada Moor and I'm a potter based in Leeds. I make bowls, cups and moon jars for every day. A cup is 12 pounds and lessons are £60 an hour. Write to ada@a.example.",
    JOBS,
  );
  assert.deepEqual([o.name, o.job, o.town, o.mail], ['Ada Moor', 'Potter', 'Leeds', 'ada@a.example']);
  assert.deepEqual(o.own, [
    { t: 'Bowls' },
    { t: 'Cups' },
    { t: 'Moon jars' },
    { t: 'Cup', p: '£12' },
    { t: 'Lessons', p: '£60 an hour' },
  ]);
  assert.equal(o.line, 'I make bowls, cups and moon jars for every day.');

  o = spoken(
    'My name is Jonas Reed. I am a wedding photographer from New York. A whole day starts at a thousand two hundred dollars. Call 212 555 0100',
    JOBS,
  );
  assert.deepEqual(
    [o.name, o.job, o.town, o.tel],
    ['Jonas Reed', 'Wedding photographer', 'New York', '212 555 0100'],
  );
  assert.deepEqual(o.own, [{ t: 'Whole day', p: 'from $1200' }]);

  o = spoken('we fix boilers, leaking taps and blocked drains in Dhaka since May', JOBS);
  assert.deepEqual([o.name, o.job, o.town], ['', '', 'Dhaka']);
  assert.deepEqual(
    o.own.map((x) => x.t),
    ['Boilers', 'Leaking taps', 'Blocked drains'],
  );
});
test('nothing is made up, and long or strange words do not hurt', () => {
  assert.deepEqual(spoken('', JOBS), { name: '', job: '', town: '', line: '', mail: '', tel: '', own: [] });
  const o = spoken('I am open on Monday and speak English. I am a tutor.', JOBS);
  assert.deepEqual([o.name, o.job, o.town, o.own.length], ['', 'Tutor', '', 0]);
  const t = Date.now();
  spoken('I make '.repeat(900) + 'a and '.repeat(900), JOBS);
  spoken('A'.repeat(4000), JOBS);
  spoken('is 1 '.repeat(1000), JOBS);
  assert.ok(Date.now() - t < 1500, 'quick: ' + (Date.now() - t));
  assert.equal(figures('forty five pounds and a hundred and fifty euros'), '45 pounds and 150 euros');
});
