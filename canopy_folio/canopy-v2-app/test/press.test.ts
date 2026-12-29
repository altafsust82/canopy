/* The press kit: only for pages that ask for press, and only what everybody sees. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { owner, start } from './home.ts';

test('a ZIP with photos and facts, and nothing private in it', async () => {
  const c = await start();
  const ana = c.browser();
  const JPG = new Uint8Array(400).fill(7);
  JPG.set([255, 216, 255, 224]);
  let o = await owner(ana, { job: 'Singer', name: 'Ana Reis' }, 'anareis');
  const see = c.browser();
  assert.equal((await see('GET', '/anareis/press')).s, 404, 'nobody asked for press');
  const { photo } = (await ana('POST', '/api/photo', JPG, { 'content-type': 'image/jpeg' })).o;
  const draft = {
    ...{ job: 'Singer', name: 'Ana Reis', photo, line: 'Songs about the sea.' },
    ...{ email: 'secret@a.example', mail: false, pics: { [photo]: { d: 'Ana on a pier' } } },
    extra: [
      { k: 'seen', l: [{ t: 'The Sea Paper', u: 'paper.example' }] },
      { k: 'file', lock: true, l: [] },
    ],
  };
  const r = await ana('PUT', '/api/draft', { draft, rev: o.page.rev });
  o = (await ana('POST', '/api/publish', { rev: r.o.page.rev, handle: 'anareis' })).o;
  const z = await see('GET', '/anareis/press');
  assert.equal(z.s, 200);
  assert.equal(z.h.get('content-type'), 'application/zip');
  const names = z.bytes.toString('latin1');
  assert.ok(names.includes('ABOUT.txt') && names.includes('photos/ana-reis.jpg'));
  assert.ok(!names.includes('secret@'));
  assert.match((await see('GET', '/anareis')).o, /href="\/anareis\/press" download/);
});
