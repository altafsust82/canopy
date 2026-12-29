/* Strengths as a web, and a 3D model that people can turn. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { open } from '../src/glb/read.ts';
import { score } from '../src/rules.ts';
import { notModel } from '../server/model.ts';
import { jar } from './model.ts';
import { owner, start } from './home.ts';

test('a score is 0 to 10, and a model is read as it is', () => {
  assert.deepEqual(['7', '7,46', '9 / 10', '0', '11', '-1', '', 'x'].map(score), [
    '7',
    '7.5',
    '9',
    '0',
    '',
    '',
    '',
    '',
  ]);
  const b = jar();
  assert.equal(notModel(b), '');
  const m = open(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer);
  assert.equal(m.shapes.length, 1);
  assert.equal(m.shapes[0]!.i!.length, 24 * 40 * 6);
  assert.ok(Math.abs(m.high[1]! - 2.2) < 0.001, 'the size at its place counts');
  const up = m.shapes[0]!.up;
  assert.ok(Math.hypot(up[300]!, up[301]!, up[302]!) > 0, 'directions are worked out');
  assert.match(notModel(jar((d) => (d.buffers[0].uri = 'http://x.example/a.bin'))), /everything inside/);
  assert.match(
    notModel(jar((d) => (d.extensionsRequired = ['KHR_draco_mesh_compression']))),
    /without compression/,
  );
  assert.match(notModel(jar((d) => (d.meshes = []))), /no shape/);
  assert.match(notModel(jar((d) => (d.accessors[0].count = 9e6))), /too many/);
  assert.match(notModel(b.subarray(0, 900) as Buffer), /damaged/);
});

test('both parts on a page', async () => {
  const c = await start();
  const ana = c.browser();
  const glb = { 'content-type': 'model/gltf-binary' };
  const one = await owner(ana, { job: 'Potter', name: 'Ana Reis' }, 'anareis');
  const f = (await ana('POST', '/api/file', new Uint8Array(jar()), glb)).o.file as string;
  assert.match(f, /\.glb$/);
  const bad = await ana(
    'POST',
    '/api/file',
    new Uint8Array(jar((d) => (d.images = [{ uri: 'http://x.example/a.png' }]))),
    glb,
  );
  assert.equal(bad.s, 400);
  assert.equal((await c.browser()('GET', f)).s, 404, 'not on the page yet');
  const draft = {
    job: 'Potter',
    name: 'Ana Reis',
    extra: [
      {
        k: 'edge',
        l: [
          { t: 'Fast <b>answers', v: '9', w: '5' },
          { t: 'Craft', v: '10', w: '7' },
          { t: 'Price', v: '6', w: '6' },
          { t: 'Nothing', v: '99' },
        ],
      },
      {
        k: 'solid',
        l: [
          { f, t: 'Moon jar', d: 'Stoneware' },
          { f: '/f/' + '0'.repeat(32) + '.glb', t: 'Gone' },
        ],
      },
    ],
  };
  const r = await ana('PUT', '/api/draft', { draft, rev: one.page.rev });
  assert.equal(r.s, 200);
  assert.equal((await ana('POST', '/api/publish', { rev: r.o.page.rev, handle: 'anareis' })).s, 200);
  const see = c.browser();
  const h = (await see('GET', '/anareis')).o as string;
  assert.equal(h.match(/<polygon class="m"/g)?.length, 1);
  assert.match(h, /Fast &(lt|#60);b/);
  assert.ok(!h.includes('>Nothing<') && !h.includes('Gone'));
  assert.match(h, new RegExp(`data-3d="${f}"`));
  const g = await see('GET', f);
  assert.equal(g.s, 200);
  assert.equal(g.h.get('content-type'), 'model/gltf-binary');
  const j = (await see('GET', '/anareis.json')).o;
  assert.equal(JSON.stringify(j).includes('Moon jar'), true);
});
