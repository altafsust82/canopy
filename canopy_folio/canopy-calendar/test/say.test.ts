/* Every line a visitor can read is there in every language, with the same gaps. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { LANGS } from '../src/words.ts';

const at = (p: string) => new URL('../' + p, import.meta.url),
  read = (p: string) => fs.readFileSync(at(p), 'utf8'),
  list = (d: string) => fs.readdirSync(at(d)).map((f) => d + '/' + f),
  un = (s: string) => s.replace(/\\(['"\\])/g, '$1');

export const lines = (): Set<string> => {
  /* these are put together from parts in the server */
  const all = new Set<string>([
    'Get a booking page like this',
    'Something went wrong. Try again.',
    'Please tick: {what}',
    'Please answer: {what}',
    'This pass has {left} left. You need {n}.',
    'This pass is used up.',
    'You can have {n} booking ahead of you at a time.',
    'You can have {n} bookings ahead of you at a time.',
    'One of those dates was just taken. Please check them again.',
    'That time was just taken. Please choose another.',
    'Changes are possible until {n} hours before. Please contact them instead.',
    'Card payment is not working right now. Please try again later, or contact them.',
  ]);
  for (const f of [...list('browser/book'), ...list('browser/room'), ...list('browser/shared')]) {
    const s = read(f);
    for (const m of s.matchAll(/\b(?:t|w|word|heard)\(\s*'((?:[^'\\]|\\.)*)'/g)) all.add(un(m[1]!));
    for (const m of s.matchAll(/\bmany\(\s*[^,]+,\s*'([^']*)',\s*'([^']*)'/g)) all.add(m[1]!).add(m[2]!);
  }
  /* what the server can answer to a visitor */
  const owner = ['title', 'mins', 'd'];
  for (const f of ['visitor', 'gifts', 'polls', 'core', 'pay', 'room', 'half'])
    for (const m of read(`src/${f}.ts`).matchAll(
      /new No\(\s*\d+,\s*(?:'((?:[^'\\]|\\.)*)'|`([^`]*)`)(?:,\s*'(\w+)')?/g,
    ))
      if (!owner.includes(m[3] || ''))
        all.add(un(m[1] ?? m[2]!).replace(/\$\{[^}]*?(\w+)\}/g, (_, k: string) => `{${k}}`));
  all.delete('Changes are possible until {late} hours before. Please contact them instead.');
  /* these only the owner can meet */
  for (const k of [
    'Start your calendar first.',
    'There are too many gift cards. Remove used ones first.',
    'How much is on it?',
    'The key starts with io_. Copy all of it.',
    'Paste the key from Invoice Optic.',
    'Thirty polls is the most. Remove one first.',
    'This poll is already decided.',
    'Choose one of the times that are still ahead.',
    'There is already something in your calendar at that time.',
    'There is no card payment left to give back.',
  ])
    all.delete(k);
  for (const k of all) if (k.includes('${')) all.delete(k);
  return all;
};
const gaps = (s: string) => (s.match(/\{\w+\}/g) || []).sort().join();

test('every line is there in every language', () => {
  const all = lines();
  assert.ok(all.size > 150, String(all.size));
  for (const l of LANGS.filter((x) => x !== 'en')) {
    const o = JSON.parse(read(`web/${l}.json`)) as Record<string, string>;
    const missing = [...all].filter((k) => !o[k]);
    assert.deepEqual(missing, [], l + ' lacks');
    for (const [k, v] of Object.entries(o)) {
      assert.ok(all.has(k), `${l}: nobody says "${k}"`);
      assert.equal(gaps(v), gaps(k), `${l}: ${k}`);
      assert.ok(!/["<>]/.test(v), `${l}: ${v}`);
    }
  }
});
