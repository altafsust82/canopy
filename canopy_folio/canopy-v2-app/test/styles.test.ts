/* The page's own drawing and the things around it (sheets, buttons, owner bar) share one document.
   A short class name used by both once covered the photo of a whole look. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const files = (d: string): string[] =>
  fs
    .readdirSync(path.join(root, d), { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => fs.readFileSync(path.join(e.parentPath, e.name), 'utf8'));

test('no style from outside the page lands on a part of the page', () => {
  const drawn = new Set<string>();
  for (const s of [...files('src/page'), ...files('src/drawn')]) {
    for (const m of s.matchAll(/class="([^"]*)"/g))
      for (const c of m[1]!.replace(/\$\{[^}]*\}/g, ' ').split(/[\s'?:]+/)) drawn.add(c);
    /* a class handed over as words: inner(top + who, ' ab') */
    for (const m of s.matchAll(/' ([a-z][\w-]*)'/g)) drawn.add(m[1]!);
  }
  assert.ok(drawn.has('ab') && drawn.has('nm'), 'the classes of the page were found');
  /* the page itself wears these: a part with the same name would take its colours away */
  for (const c of ['dk', 'au', 'front']) assert.ok(!drawn.has(c), `${c} belongs to the whole page`);
  const css = fs
    .readFileSync(path.join(root, 'public.css'), 'utf8')
    .replace(/\/\*[^]*?\*\//g, '')
    .replace(/:is\([^()]*\)/g, '');
  /* these are meant for the page: a photo that opens large, and drawings that move once */
  const meant = new Set(['opn', 'se', 'tk']);
  const clash = [...css.matchAll(/([^{}]+)\{/g)]
    .flatMap((m) => m[1]!.split(','))
    .map((x) => /^\s*\.([\w-]+)(?::[\w-]+)*\s*$/.exec(x)?.[1])
    .filter((c): c is string => !!c && drawn.has(c) && !meant.has(c));
  assert.deepEqual([...new Set(clash)], []);
});
