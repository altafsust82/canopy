import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CanopyQR, type Grid } from '../src/qr.ts';

/** Seven rows of an eye, as a scanner looks for it. */
const EYE = ['1111111', '1000001', '1011101', '1011101', '1011101', '1000001', '1111111'];
const cut = (g: Grid, x: number, y: number) => g.slice(y, y + 7).map((r) => r.slice(x, x + 7).join(''));

test('a code is square, with three eyes', () => {
  const g = CanopyQR('https://canopy.example/ines-varga')!;
  const n = g.length;
  assert.ok(g.every((r) => r.length === n));
  assert.deepEqual(cut(g, 0, 0), EYE);
  assert.deepEqual(cut(g, n - 7, 0), EYE);
  assert.deepEqual(cut(g, 0, n - 7), EYE);
});

test('longer text gives a larger code, and too much gives none', () => {
  assert.equal(CanopyQR('a')!.length, 21);
  assert.ok(CanopyQR('a'.repeat(100))!.length > 21);
  assert.equal(CanopyQR('a'.repeat(200)), null);
});
