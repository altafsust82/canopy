import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { clean, pub } from '../server/clean.ts';
import { loadLibrary } from '../server/library.ts';
import type { About } from '../server/render.ts';

/* Published pages, drawn the way the server draws them, in every look there is. */
loadLibrary(fileURLToPath(new URL('..', import.meta.url)));
const { html, json } = await import('../server/render.ts');
const { IDS } = await import('../src/page/index.ts');
const LOOKS = ['photo', ...IDS, ...CanopyProfiles.D!.map((d) => d.id)];

const about: About = {
  un: 'ines',
  url: 'https://canopy.example/ines',
  base: 'https://canopy.example',
  at: Date.UTC(2026, 0, 2),
};

const page = (draft: object) => {
  const kept = clean({ job: 'Plumber', name: 'Ines Varga', ...draft }, () => true);
  assert.ok(kept, 'the draft is accepted');
  const l = pub(kept);
  return { page: html(l, about), data: JSON.stringify(json(l, about)) };
};

test('there are 34 looks', () => assert.equal(new Set(LOOKS).size, 34));

test('every look is a finished page with only a name and one link', () => {
  for (const look of LOOKS) {
    const t = page({ look, links: { instagram: 'ines.v' } }).page;
    assert.match(t, /<h[12][^>]*>Ines|<h1/, look);
    assert.ok(t.includes('Ines'), look);
    assert.ok(t.includes('instagram.com/ines.v'), look);
    assert.doesNotMatch(t, /undefined|\[object |NaN|>null</, look);
  }
});

test('what someone types is never read as code', () => {
  const bad = '<img src=x onerror=alert(1)>"\'';
  for (const look of LOOKS) {
    const t = page({
      look,
      name: bad,
      town: bad,
      line: bad,
      about: bad,
      hours: bad,
      own: [bad],
      on: [bad],
      star: bad,
      more: [{ t: bad, u: 'https://shop.example/"><script>alert(1)</script>' }],
      links: { web: 'https://x.example/"onmouseover="alert(1)' },
    }).page;
    assert.doesNotMatch(t, /<img src=x/i, look);
    assert.doesNotMatch(t, /<script>alert/i, look);
    assert.doesNotMatch(t, /"\s*onmouseover=/i, look);
  }
});

test('a phone number and email that are switched off stay out of every look', () => {
  for (const look of LOOKS) {
    const { page: shown, data } = page({
      look,
      phone: '07700 900123',
      cc: 'GB',
      email: 'me@home.example',
      call: false,
      wa: false,
      mail: false,
      links: { instagram: 'ines.v' },
    });
    assert.ok(!(shown + data).includes('7700'), look);
    assert.ok(!(shown + data).includes('home.example'), look);
  }
});
