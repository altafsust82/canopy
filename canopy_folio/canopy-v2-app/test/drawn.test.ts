import assert from 'node:assert/strict';
import { test } from 'node:test';
import { css, DARK, draw, IDS, V } from '../src/drawn/index.ts';
import type { Helpers, Page, Row } from '../src/drawn/types.ts';
import { hex } from '../src/page/colour.ts';

const E = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const row = (cls: string) => (o: Row) => `<p class="${cls}">${o.i ?? ''}${E(o.t)}</p>`;
const bare = {
  E,
  T: (url: string, html: string, cls = '') => `<a class="${cls}" href="${E(url)}">${html}</a>`,
  I: { GO: '', UP: '', TEL: '', SAVE: '' },
  me: { live: true },
  n: 'Ines',
  kind: 'person',
  p: { c: 'Ask me' },
  face: '',
  work: [],
  star: [],
  sv: [],
  acc: [],
  ask: null,
  brief: true,
  jb: '',
  un: '',
  pl: '',
  ln: '',
  dl: '',
  icons: '',
  tag: 'h1',
  lines: (text: string) => ({ l: [text], s: 40 }),
  px: (s: number) => `font-size:${s}px`,
  real: true,
  opt: {},
} as unknown as Page;
const helpers = (c: Page): Helpers => ({
  img: (src, cls) => `<div class="${cls}"><img src="${E(src)}"></div>`,
  nm: () => `<h1>${E(c.n)}</h1>`,
  row,
  serv: row,
  saved: () => '',
  gal: (photos) => photos.map((s) => `<img src="${E(s)}">`).join(''),
  acts: '',
  bd: '',
  ex: '',
  book: null,
});
const page = (id: (typeof IDS)[number], over: Partial<Page> = {}) => {
  const c = { ...bare, ...over };
  return draw(id, c, helpers(c));
};
/* every tag that opens also closes */
const balanced = (html: string) => {
  const open: string[] = [];
  for (const [, end, name, self] of html.matchAll(/<(\/?)([a-z][a-z0-9]*)(?:"[^"]*"|[^">])*?(\/?)>/gi)) {
    if (self || name === 'img') continue;
    if (!end) open.push(name!);
    else if (open.pop() !== name) return false;
  }
  return !open.length;
};
const services: Row[] = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'].map((t) => ({
  t,
  u: '#message',
}));
const photos = ['/p/1.jpg', '/p/2.jpg', '/p/3.jpg'];

for (const id of IDS) {
  test(`${id}: complete with only a name, and with everything`, () => {
    for (const over of [{}, { work: photos }, { face: '/p/me.jpg' }, { n: '李小龙' }, { n: '🌿' }]) {
      for (let many = 0; many <= services.length; many++) {
        const sv = services.slice(0, many);
        const html = page(id, { ...over, sv, brief: !many });
        assert.ok(html.toLowerCase().includes((over.n ?? 'Ines').toLowerCase()), 'the name is there');
        assert.ok(!/undefined|NaN|\[object/.test(html), 'nothing is missing');
        assert.ok(balanced(html), 'every tag is closed');
        for (const o of sv) assert.equal(html.split(`${o.t}</p>`).length, 2, `${o.t} is there once`);
        for (const src of over.work ?? []) assert.ok(html.includes(src), src);
      }
    }
  });

  test(`${id}: a name cannot add code to the page`, () => {
    const html = page(id, { n: '<img src=x onerror=alert(1)>', face: '"><script>', work: ['"><script>'] });
    assert.ok(!/<script|<img src=x/i.test(html));
  });

  test(`${id}: has colours for light and dark, and its own rules`, () => {
    const hex = () => '#123456';
    for (const tone of ['', 'teal']) {
      const both = V[id]({ hex }, { h: 1, c: '#111111', soft: '', g1: '', g2: '' }, { tone });
      assert.equal(both.length, 2);
      for (const one of both)
        assert.ok(one.every((x) => typeof x === 'string' && x && !x.includes('undefined')));
    }
    assert.ok(id in DARK);
    assert.ok(css(id, 'BASE').startsWith('BASE') && !css(id, '').includes('undefined'));
  });
}

test('words are easy to read in every look, light and dark, in every colour an owner can pick', () => {
  const rgb = (c: string) => [1, 3, 5, 7].map((i) => (c.length > i ? parseInt(c.slice(i, i + 2), 16) : 255));
  const over = (top: string, below: string): number[] => {
    const [a, b] = [rgb(top), rgb(below)];
    return [0, 1, 2].map((i) => (a[i]! * a[3]! + b[i]! * (255 - a[3]!)) / 255);
  };
  const light = (c: number[]) =>
    [0.2126, 0.7152, 0.0722].reduce((n, w, i) => {
      const v = c[i]! / 255;
      return n + w * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    }, 0);
  const apart = (a: number[], b: number[]) => {
    const [x, y] = [light(a), light(b)].sort((p, q) => q - p) as [number, number];
    return (x + 0.05) / (y + 0.05);
  };
  const weak: string[] = [];
  for (const id of IDS)
    for (const h of [0.05, 5.76, 4.92, 4.42, 3.42, 2.62, 0.85, 0.3])
      for (const tone of ['', 'teal'])
        V[id]({ hex }, { h, c: '#8a1f4f', soft: '#f6dbe6', g1: '#8a1f4f', g2: '#d37db8' }, { tone }).forEach(
          ([page, ink, soft, card, , accent, on, more = ''], i) => {
            const at = (words: string, t: number[]) => apart(over(words, page), t);
            /* a pale card on a dark page brings its own ink */
            const own = (name: string) => new RegExp(`--${name}:(#\\w+)`).exec(more)?.[1];
            const [bg, box] = [over(page, page), over(card, page)];
            for (const [what, n] of [
              ['words', at(ink, bg)],
              ['small words', at(soft, bg)],
              ['words on a card', at(own('ct') || ink, box)],
              ['small words on a card', at(own('cs') || soft, box)],
              ['button', at(on, over(accent, page))],
            ] as [string, number][])
              if (n < 4.5) weak.push(`${id} ${i ? 'dark' : 'light'} ${h}: ${what} ${n.toFixed(2)}`);
          },
        );
  assert.deepEqual([...new Set(weak)], []);
});
