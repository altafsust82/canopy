/* Stickers: only the known ones, in their place, and nothing dangerous in the words. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sticksOf, stickText } from '../src/sticks.ts';
import { owner, start } from './home.ts';

test('a line of stickers is cleaned', () => {
  const l = sticksOf('star,50,20,-12,16;gun,1,1,1,1;tape,900,-5,x,400,%3Cb%3Ehi;tape,1,1,1,1,%E0%A4%A;heart');
  assert.deepEqual(l, [
    { k: 'star', x: 50, y: 20, r: -12, s: 16 },
    { k: 'tape', x: 100, y: 0, r: 0, s: 60, t: '<b>hi' },
    { k: 'tape', x: 1, y: 1, r: 1, s: 8, t: 'Hello' },
    { k: 'heart', x: 50, y: 30, r: 0, s: 18 },
  ]);
  assert.deepEqual(sticksOf(stickText(l)), l);
  assert.equal(sticksOf('star,1,1,1,1;'.repeat(50)).length, 12);
});

test('they show on the page', async () => {
  const c = await start();
  await owner(
    c.browser(),
    {
      job: 'Baker',
      name: 'Eve Moor',
      mood: 'foil',
      stick: 'star,50,20,-12,16;burst,20,20,4,20,%3Ci%3ENew;x',
    },
    'evemoor',
  );
  const h = (await c.browser()('GET', '/evemoor')).o as string;
  assert.equal(h.match(/class="stk[ "]/g)?.length, 2);
  assert.ok(!h.includes('<i>New'));
  assert.match(h, /class="mdg"/);
  assert.ok(!h.includes('data-sk='), 'nobody can move them on the public page');
});
