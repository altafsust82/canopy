/* What an owner hands over and gets back: their own colours, the card for the printer, people met at an event, and the numbers. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hue, lch, OWN, ratio } from '../src/page/colour.ts';
import { pdf } from '../src/app/share/pdf.ts';
import * as Rules from '../src/rules.ts';
import { owner, start } from './home.ts';

test('a colour of their own is taken as a hue: every one of them stays easy to read', () => {
  for (let r = 0; r < 256; r += 51)
    for (let g = 0; g < 256; g += 51)
      for (let b = 0; b < 256; b += 51) {
        const c = '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
        const t = hue('Barber', c);
        assert.ok(ratio(t.c, '#ffffff') > 7, c + ' on white: ' + t.c);
        assert.ok(ratio(t.c, t.soft) > 7, c + ' on its own soft: ' + t.c + ' ' + t.soft);
      }
  /* blue stays blue */
  assert.ok(Math.abs(lch(hue('Barber', '#1b4fd8').c)[2] - lch('#1b4fd8')[2]) < 0.2);
  assert.ok(!OWN.test('#fff;}') && !OWN.test('red'));
  assert.equal(Rules.toned('#1b4fd8'), '#1b4fd8');
  assert.equal(Rules.toned('#1B4FD8;x'), '');
  assert.equal(Rules.toned('constructor'), '');
});

test('the card for the printer: a real PDF with the size after cutting and the edge around it', () => {
  const jpg = Uint8Array.from([255, 216, 1, 2, 3, 255, 217]);
  const b = Buffer.from(
    pdf(
      [
        { jpg, w: 2150, h: 1441 },
        { jpg, w: 2150, h: 1441 },
      ],
      { w: 85, h: 55, bleed: 3 },
    ),
  );
  const t = b.toString('latin1');
  assert.match(t, /^%PDF-1\.6/);
  assert.match(t, /%%EOF\s*$/);
  assert.match(t, /\/Count 2/);
  const box = (n: string) =>
    new RegExp(`/${n}\\s*\\[([^\\]]+)\\]`)
      .exec(t)![1]!
      .trim()
      .split(/\s+/)
      .map((v) => (+v * 25.4) / 72);
  const near = (a: number, z: number) => assert.ok(Math.abs(a - z) < 0.01, `${a} is not ${z}`);
  const [m, cut] = [box('MediaBox'), box('TrimBox')];
  near(m[2]!, 91);
  near(m[3]!, 61);
  near(cut[2]! - cut[0]!, 85);
  near(cut[3]! - cut[1]!, 55);
  near(cut[0]!, 3);
  /* the table at the end says where each part begins, and that is true */
  const from = +/startxref\s+(\d+)/.exec(t)![1]!;
  assert.equal(t.slice(from, from + 4), 'xref');
  const rows = [...t.slice(from).matchAll(/^(\d{10}) \d{5} n/gm)].map((x) => +x[1]!);
  assert.ok(rows.length >= 8);
  rows.forEach((at, i) => assert.ok(t.slice(at).startsWith(`${i + 1} 0 obj`), 'part ' + (i + 1)));
});

test('met at an event, and what each service brought in', async () => {
  const { browser } = await start();
  const me = browser();
  await owner(
    me,
    { job: 'Barber', name: 'Tom Reed', services: ['Cut'], msg: true, tone: '#1b4fd8' },
    'tomreed',
  );
  const write = (name: string, about: string, camp?: string) =>
    browser()('POST', '/api/message', {
      to: 'tomreed',
      name,
      reply: name + '@b.example',
      body: 'Good to meet you.',
      about,
      ...(camp ? { camp } : {}),
    });
  assert.equal((await write('ada', 'Cut', 'Met at Leeds Fair')).s, 200);
  assert.equal((await write('bea', 'Shave', 'Met at ' + 'x'.repeat(90))).s, 200);
  assert.equal((await write('cal', 'Cut', 'spring flyer')).s, 200);
  let all = (await me('GET', '/api/messages')).o.messages;
  const of = (n: string) => all.find((m: { name: string }) => m.name === n);
  assert.deepEqual([of('ada').tags].flat().join(), 'Leeds Fair');
  assert.ok([of('bea').tags].flat().join().length <= 24);
  assert.equal([of('cal').tags].flat().join(), '');
  for (const [n, sum] of [
    ['ada', '40'],
    ['bea', '15.50'],
    ['cal', '60'],
  ] as const) {
    assert.equal((await me('POST', '/api/messages/won', { id: of(n).id, sum })).s, 200);
  }
  const st = (await me('GET', '/api/stats?days=7')).o;
  assert.deepEqual(st.earned, [
    { t: 'Cut', sum: 100, n: 2, cost: 0 },
    { t: 'Shave', sum: 15.5, n: 1, cost: 0 },
  ]);
  assert.equal(st.lines.touch.length, 7);
  assert.equal(st.lines.touch.at(-1), 3);
  assert.equal(st.lines.views.length, st.lines.taps.length);
  all = (await me('GET', '/api/me')).o;
  assert.equal(all.page.draft.tone, '#1b4fd8');
});
