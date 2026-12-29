/* Pages of one person: what is the same comes once, and what differs can be chosen. Citation numbers stay fresh. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isCount, newer } from '../src/reads.ts';
import { together } from '../server/sources.ts';
import { weekly } from '../server/weekly.ts';

const base = { feel: '', line: '', job: '', mail: '', tel: '' };
test('the same thing twice comes once, and different words can be chosen', () => {
  const o = together([
    {
      u: 'https://a.example',
      r: {
        ...{
          ...base,
          name: 'Ana Reis',
          line: 'I make pots.',
          nets: { instagram: 'https://instagram.com/ana' },
        },
        more: [{ t: 'Shop', u: 'https://www.shop.example/?utm_source=ig&id=4' }],
        own: [{ t: 'Moon jar' }],
      },
    },
    {
      u: 'https://b.example',
      r: {
        ...{
          ...base,
          name: 'ana  reis',
          line: 'Potter in Leeds.',
          nets: { instagram: 'https://m.instagram.com/ana/?igsh=zz' },
        },
        more: [{ t: 'My shop', u: 'http://shop.example?id=4&fbclid=1' }],
        own: [{ t: 'Moon-jar' }, { t: 'Cup' }],
      },
    },
  ]);
  assert.deepEqual(
    o.more.map((x) => x.t),
    ['Shop'],
  );
  assert.deepEqual(
    o.own!.map((x) => x.t),
    ['Moon jar', 'Cup'],
  );
  assert.deepEqual(o.alts, { line: [{ v: 'Potter in Leeds.', i: 1 }] });
});

test('only numbers that OpenAlex counted are looked up again, once a week', async () => {
  assert.deepEqual(
    ['Citations, Dec 2026', 'h-index, Jan 2027', 'Citations', 'Weddings, May 2026'].map(isCount),
    [true, true, false, false],
  );
  const l = [
    { v: '10', t: 'Citations, Dec 2026' },
    { v: '9', t: 'Weddings' },
  ];
  assert.deepEqual(newer(l, [{ v: '12', t: 'Citations, Jan 2027' }]), [
    { v: '12', t: 'Citations, Jan 2027' },
    l[1],
  ]);
  const told: string[] = [];
  const s = { get: () => undefined, all: () => [], run: (q: string) => told.push(q) } as never;
  const w = weekly(s, () => {});
  assert.equal(await w.next(), false);
  assert.deepEqual(w.of({ links: { orcid: 'https://orcid.org/0000-0002-1825-0097' } }), []);
  assert.equal(told.length, 0);
});
