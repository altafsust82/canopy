/* The scripts in web/ are built from browser/. They are kept in the repository, so they must be the newest. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { build } from 'vite';

const here = path.join(import.meta.dirname, '..');
test('web/ is up to date with browser/', async () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'cal-build-'));
  try {
    for (const mode of ['book', 'desk', 'crew', 'room']) {
      await build({ root: here, mode, logLevel: 'silent', build: { outDir: out, emptyOutDir: false } });
      const same =
        fs.readFileSync(path.join(out, mode + '.js'), 'utf8') ===
        fs.readFileSync(path.join(here, 'web', mode + '.js'), 'utf8');
      assert.ok(same, `web/${mode}.js is old. Run: npm run build`);
    }
  } finally {
    fs.rmSync(out, { recursive: true, force: true });
  }
});
