import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { fromBuffer, read, readText } from '../server/import.ts';
import { loadLibrary } from '../server/library.ts';
import { open } from '../server/store.ts';

loadLibrary(fileURLToPath(new URL('..', import.meta.url)));
const { help } = await import('../server/render.ts');

test('only pages of Buffer count as pages of Buffer', () => {
  for (const [u, ref] of [
    ['https://Ana.start.page/', 'ana.start.page'],
    ['https://start.page/ana', 'start.page/ana'],
    ['https://web.archive.org/web/20250101000000id_/https://ana.start.page/', 'ana.start.page'],
    ['https://start.page.evil.com/ana', ''],
    ['https://evil.com/?u=ana.start.page', ''],
    ['https://mystart.page/', ''],
    ['nonsense', ''],
  ] as const)
    assert.equal(fromBuffer(u), ref, u);
});
test('a free year is given once for each old page and each account', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'canopy-'));
  const s = open(dir);
  for (const u of ['a', 'b'])
    s.run('INSERT INTO users(id,email,pass,created) VALUES(?,?,NULL,1)', u, u + '@x.example');
  for (const [r, c] of ['one', 'two'].entries()) s.run('INSERT INTO perks VALUES(?,?,NULL,1)', 'page' + r, c);
  const take = (u: string, c: string) =>
    s.run('UPDATE OR IGNORE perks SET user=? WHERE code=? AND user IS NULL', u, c);
  take('a', 'one');
  take('b', 'one');
  take('a', 'two');
  const l = s.all<{ user: string }>('SELECT user FROM perks ORDER BY ref').map((x) => x.user);
  assert.deepEqual(l, ['a', null]);
  s.run('DELETE FROM users WHERE id=?', 'a');
  assert.equal(s.count('SELECT count(*) n FROM perks'), 1);
  s.db.close();
  fs.rmSync(dir, { recursive: true, force: true });
});

test('a page or a text made to keep the server busy is read in no time', () => {
  const full = (x: string, n: number) => x.repeat(Math.floor(n / x.length));
  for (const x of [
    '<',
    '<a ',
    '<a>',
    '<meta ',
    '<script',
    '<script>',
    '<script type="application/json">',
    '<svg><style>',
    '<h1>',
    '<title>',
    '&amp;',
    'a.b@',
    'a.',
    '- ',
  ]) {
    const t0 = performance.now();
    read(full(x, 4e5) + '>', 'https://a.example/', help);
    readText(full(x, 6e4), help);
    assert.ok(performance.now() - t0 < 1500, `${x} took too long`);
  }
});
