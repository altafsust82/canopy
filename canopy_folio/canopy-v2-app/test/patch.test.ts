/* The patcher changes only what differs. Node has no page of its own, so a few lines here stand in for one. */
import assert from 'node:assert/strict';
import { test } from 'node:test';

type Bits = Record<string, string>;
class Thing {
  nodeType = 1;
  nodeValue: string | null = null;
  parent: Thing | null = null;
  childNodes: Thing[] = [];
  bits = new Map<string, string>();
  typed: string | null = null;
  checked = false;
  nodeName: string;
  constructor(nodeName: string) {
    this.nodeName = nodeName;
  }
  get id() {
    return this.bits.get('id') || '';
  }
  get type() {
    return this.bits.get('type') || 'text';
  }
  get dataset() {
    return Object.fromEntries(
      [...this.bits].filter(([k]) => k.startsWith('data-')).map(([k, v]) => [k.slice(5), v]),
    );
  }
  get classList() {
    return (this.bits.get('class') || '').split(' ').filter(Boolean);
  }
  get attributes() {
    return [...this.bits].map(([name, value]) => ({ name, value }));
  }
  getAttribute = (n: string) => this.bits.get(n) ?? null;
  hasAttribute = (n: string) => this.bits.has(n);
  setAttribute = (n: string, v: string) => void this.bits.set(n, v);
  removeAttribute = (n: string) => void this.bits.delete(n);
  get textContent(): string {
    return this.nodeType === 3 ? this.nodeValue! : this.childNodes.map((c) => c.textContent).join('');
  }
  get firstChild(): Thing | null {
    return this.childNodes[0] ?? null;
  }
  get nextSibling(): Thing | null {
    const l = this.parent!.childNodes;
    return l[l.indexOf(this) + 1] ?? null;
  }
  remove() {
    if (this.parent) this.parent.childNodes = this.parent.childNodes.filter((x) => x !== this);
    this.parent = null;
  }
  insertBefore(n: Thing, at: Thing | null) {
    n.remove();
    this.childNodes.splice(at ? this.childNodes.indexOf(at) : this.childNodes.length, 0, n);
    n.parent = this;
  }
  /* once somebody typed, the words inside no longer decide what a field shows */
  get value() {
    return this.typed ?? (this.nodeName === 'TEXTAREA' ? this.textContent : (this.bits.get('value') ?? ''));
  }
  set value(v: string) {
    this.typed = v;
  }
}
class Input extends Thing {}
class Area extends Thing {}
class Choice extends Thing {}
Object.assign(globalThis, { HTMLInputElement: Input, HTMLTextAreaElement: Area, HTMLSelectElement: Choice });
const { inside } = await import('../src/page/patch.ts');

const h = (tag: string, bits: Bits = {}, ...l: (Thing | string)[]): Thing => {
  const e = new (tag === 'input' ? Input : tag === 'textarea' ? Area : Thing)(tag.toUpperCase());
  for (const [k, v] of Object.entries(bits)) e.bits.set(k, v);
  for (const x of l) {
    const n = typeof x === 'string' ? new Thing('#text') : x;
    if (typeof x === 'string') {
      n.nodeType = 3;
      n.nodeValue = x;
    }
    e.insertBefore(n, null);
  }
  return e;
};
const patch = (a: Thing, b: Thing) => inside(a as unknown as Node, b as unknown as Node);

test('what is still right stays the same element', () => {
  const name = h('h1', {}, 'Nora');
  const box = h('div', {}, name, h('p', {}, 'Leeds'));
  patch(box, h('div', {}, h('h1', { class: '' }, 'Nora Finch'), h('p', {}, 'Leeds')));
  assert.equal(box.childNodes[0], name);
  assert.equal(name.textContent, 'Nora Finch');
});

test('a row that is gone does not move the others', () => {
  const rows = ['a', 'b', 'c'].map((k) => h('button', { 'data-mo': k }, k));
  const box = h('div', {}, ...rows);
  let moved = 0;
  const put = box.insertBefore.bind(box);
  box.insertBefore = (n, at) => {
    moved++;
    put(n, at);
  };
  patch(box, h('div', {}, h('button', { 'data-mo': 'b' }, 'b'), h('button', { 'data-mo': 'c' }, 'c')));
  assert.deepEqual(box.childNodes, rows.slice(1));
  assert.equal(moved, 0);
});

test('a new order keeps every element', () => {
  const [a, b, c] = ['a', 'b', 'c'].map((k) => h('li', { 'data-key': k }, k));
  const box = h('ul', {}, a!, b!, c!);
  patch(box, h('ul', {}, h('li', { 'data-key': 'c' }, 'c'), h('li', { 'data-key': 'a' }, 'a')));
  assert.deepEqual(box.childNodes, [c, a]);
});

test('a written answer stays in its box', () => {
  const area = h('textarea', { 'data-key': 'n' });
  const box = h('div', {}, area);
  area.value = 'Hello there';
  patch(box, h('div', {}, h('textarea', { 'data-key': 'n' }, 'Hello there')));
  assert.equal(box.childNodes[0], area);
  assert.equal(area.value, 'Hello there');
});

test('fields and switches follow what is true now', () => {
  const box = h('div', {}, h('input', { id: 'n', value: 'x' }), h('input', { id: 'c', type: 'checkbox' }));
  box.childNodes[0]!.value = 'typed';
  patch(
    box,
    h('div', {}, h('input', { id: 'n', value: 'y' }), h('input', { id: 'c', type: 'checkbox', checked: '' })),
  );
  assert.equal(box.childNodes[0]!.value, 'y');
  assert.equal(box.childNodes[1]!.checked, true);
});

test('what fills itself, and what must stay, is left alone', () => {
  const inner = h('p', {}, 'calendar');
  const box = h(
    'div',
    {},
    h('div', { id: 'cd', 'data-hold': '', style: 'x' }, inner),
    h('div', { 'data-keep': '' }),
  );
  patch(box, h('div', {}, h('div', { id: 'cd', 'data-hold': '' })));
  assert.equal(box.childNodes[0]!.childNodes[0], inner);
  assert.equal(box.childNodes.length, 2);
});
