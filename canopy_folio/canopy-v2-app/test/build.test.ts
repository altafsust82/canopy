import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

/* The browser gets build/shared.js and the server reads src/. They must be the same rules. */
test('build/shared.js is up to date with src/', async () => {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const made = await build({ root, logLevel: 'silent', build: { write: false } });
  const first = Array.isArray(made) ? made[0] : made;
  assert.ok(first && 'output' in first);
  const kept = fs.readFileSync(root + 'build/shared.js', 'utf8').replaceAll('\r\n', '\n');
  assert.equal(kept, first.output[0].code, 'Run: npm run build');
});
