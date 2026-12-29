import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

/* The browser gets build/ and the server reads src/. They must be the same code. */
for (const mode of ['app', 'public', 'cv', 'map', 'glb']) {
  test(`build/${mode}.js is up to date with src/`, async () => {
    const root = fileURLToPath(new URL('..', import.meta.url));
    const made = await build({ root, mode, logLevel: 'silent', build: { write: false } });
    const first = Array.isArray(made) ? made[0] : made;
    assert.ok(first && 'output' in first);
    const kept = fs.readFileSync(`${root}build/${mode}.js`, 'utf8').replaceAll('\r\n', '\n');
    assert.equal(kept, first.output[0].code, 'Run: npm run build');
  });
}
