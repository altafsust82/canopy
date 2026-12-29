/* Shopping assistants through the Universal Commerce Protocol: they look, they put an order together, a person finishes it. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';
import { owner, start } from './home.ts';

const V = '2026-08-25';
const caps = (v: string, l = ['checkout', 'catalog.search', 'catalog.lookup']) =>
  Object.fromEntries(l.map((k) => ['dev.ucp.shopping.' + k, [{ version: v }]]));
let site: http.Server;
let at = '';
let reads = 0;
before(async () => {
  site = http.createServer((q, r) => {
    reads++;
    const o = {
      '/good.example/p': { ucp: { version: V, services: {}, capabilities: caps(V), payment_handlers: {} } },
      '/old.example/p': { ucp: { version: '2026-01-11', capabilities: caps('2026-01-11') } },
      '/look.example/p': { ucp: { version: V, capabilities: caps(V, ['catalog.search']) } },
      '/odd.example/p': { hello: 1 },
    }[q.url!];
    r.writeHead(o ? 200 : 404, { 'content-type': 'application/json' });
    r.end(o ? JSON.stringify(o) : '');
  });
  await new Promise<void>((ok) => site.listen(0, '127.0.0.1', ok));
  at = '127.0.0.1:' + (site.address() as AddressInfo).port;
});
after(() => site.close());

test('an order through a shopping assistant', async () => {
  const c = await start({ CANOPY_IMPORT_TEST: at });
  const ana = c.browser();
  const D = { name: 'Ana Moor', job: 'Potter', about: 'person', town: 'Leeds', look: 'photo', msg: true };
  const shop = {
    k: 'shop',
    l: [
      { t: 'Moon jar', p: '£240', g: 'Jars', d: 'Stoneware, 32 cm' },
      { t: 'Cup', p: '£12.50', g: 'Cups' },
      { t: 'Bowl', p: '£20', g: 'Bowls', s: '1' },
      { t: 'Plate', p: 'from £30', g: 'Plates' },
      { t: 'Print', p: '£35', u: 'https://shop.example/print' },
    ],
  };
  await owner(ana, { ...D, extra: [shop] }, 'ana-moor');
  await owner(c.browser(), { ...D, name: 'Bo Reed' }, 'bo-reed');
  await owner(c.browser(), { ...D, name: 'Cy Lane', ai: false, extra: [shop] }, 'cy-lane');
  const any = c.browser();
  const P = (await any('GET', '/ana-moor/.well-known/ucp')).o;
  assert.equal(P.ucp.version, V);
  assert.deepEqual(P.ucp.payment_handlers, {});
  assert.match(P.ucp.services['dev.ucp.shopping'][0].endpoint, /\/ana-moor\/ucp\/v1$/);
  assert.equal(Object.keys(P.ucp.capabilities).length, 3);
  /* nothing to sell, or no assistants wanted */
  for (const n of ['bo-reed', 'cy-lane', 'nobody-here'])
    assert.equal((await any('GET', `/${n}/.well-known/ucp`)).s, 404, n);

  let n = 0;
  const say = (M: string, path: string, b?: object, more: Record<string, string> = {}) =>
    any(M, '/ana-moor/ucp/v1' + path, b, {
      'ucp-agent': 'profile="https://good.example/p"',
      'idempotency-key': 'k' + ++n,
      ...more,
    });
  /* who asks, and in which version */
  const bad = async (agent: string) => {
    const x = await say('POST', '/catalog/search', { query: 'cup' }, { 'ucp-agent': agent });
    return [x.s, x.o.code || x.o.messages?.[0].code];
  };
  assert.deepEqual(await bad(''), [400, 'invalid_profile_url']);
  assert.deepEqual(await bad('profile="http://good.example/p"'), [400, 'invalid_profile_url']);
  assert.deepEqual(await bad('profile="https://gone.example/p"'), [424, 'profile_unreachable']);
  assert.deepEqual(await bad('profile="https://odd.example/p"'), [422, 'profile_malformed']);
  assert.deepEqual(await bad('profile="https://old.example/p"'), [422, 'version_unsupported']);
  const part = await say(
    'POST',
    '/checkout-sessions',
    {},
    { 'ucp-agent': 'profile="https://look.example/p"' },
  );
  assert.equal(part.o.messages[0].code, 'capabilities_incompatible');
  const was = reads;

  /* the prices: only exact ones, in pennies */
  const s = (await say('POST', '/catalog/search', { query: 'stoneware jar' })).o;
  assert.equal(s.ucp.status, 'success');
  assert.deepEqual(
    s.products.map((x: any) => x.title),
    ['Moon jar'],
  );
  assert.deepEqual(s.products[0].variants[0].price, { amount: 24000, currency: 'GBP' });
  assert.ok(s.products[0].description.plain && s.products[0].price_range.min && !s.pagination.has_next_page);
  const all = (await say('POST', '/catalog/search', { filters: {}, pagination: { limit: 2 } })).o;
  assert.equal(all.pagination.total_count, 4);
  assert.ok(all.pagination.has_next_page && all.pagination.cursor);
  const rest = (
    await say('POST', '/catalog/search', {
      filters: {},
      pagination: { limit: 2, cursor: all.pagination.cursor },
    })
  ).o;
  assert.equal(rest.products.length, 2);
  assert.equal(rest.pagination.has_next_page, false);
  const cheap = (
    await say('POST', '/catalog/search', { filters: { price: { max: 2000 }, categories: ['cups'] } })
  ).o;
  assert.deepEqual(
    cheap.products.map((x: any) => x.title),
    ['Cup'],
  );
  assert.equal((await say('POST', '/catalog/search', {})).s, 400);
  const jar = s.products[0].id;
  const cup = cheap.products[0].id;
  const look = (await say('POST', '/catalog/lookup', { ids: [cup, 'nothing'] })).o;
  assert.deepEqual(look.products[0].variants[0].inputs, [{ id: cup, match: 'exact' }]);
  assert.equal((await say('POST', '/catalog/product', { id: jar })).o.product.title, 'Moon jar');
  assert.equal((await say('POST', '/catalog/product', { id: 'x' })).o.ucp.status, 'error');

  /* an order: right sums, and the last word is with a person */
  const line = (id: string, quantity: unknown = 1) => ({ item: { id }, quantity });
  const body = {
    line_items: [line(cup, 2), line(jar)],
    buyer: { first_name: 'Dee', last_name: 'Fox', email: 'dee@b.example' },
  };
  const o = await say('POST', '/checkout-sessions', body, { 'idempotency-key': 'same' });
  assert.equal(o.s, 201, JSON.stringify(o.o));
  assert.equal(o.o.status, 'requires_escalation');
  assert.equal(o.o.currency, 'GBP');
  assert.deepEqual(o.o.totals, [
    { type: 'subtotal', amount: 26500 },
    { type: 'total', amount: 26500 },
  ]);
  assert.deepEqual(
    o.o.line_items.map((x: any) => [x.quantity, x.item.price, x.totals[1].amount]),
    [
      [2, 1250, 2500],
      [1, 24000, 24000],
    ],
  );
  assert.ok(o.o.messages.some((x: any) => x.severity === 'requires_buyer_input'));
  assert.ok(o.o.links.length && Date.parse(o.o.expires_at) > Date.now());
  const to = new URL(o.o.continue_url);
  assert.equal(to.pathname, '/ana-moor');
  assert.match(decodeURIComponent(to.hash.replace(/\+/g, ' ')), /2 × Cup.*Moon jar.*sig=/s);
  /* sent twice: one order. The same key for something else: refused */
  const two = await say('POST', '/checkout-sessions', body, { 'idempotency-key': 'same' });
  assert.equal(two.o.id, o.o.id);
  const other = await say(
    'POST',
    '/checkout-sessions',
    { line_items: [line(cup)] },
    { 'idempotency-key': 'same' },
  );
  assert.equal(other.s, 409);
  assert.equal((await say('POST', '/checkout-sessions', body, { 'idempotency-key': '' })).s, 400);
  const id = '/checkout-sessions/' + o.o.id;
  assert.equal((await say('GET', id)).o.totals[1].amount, 26500);
  assert.equal((await say('PUT', id, { line_items: [line(cup, 3)] })).o.totals[1].amount, 3750);
  /* it can never be completed here, and nothing reached the seller */
  const done = (await say('POST', id + '/complete', { payment: { instruments: [{ id: 'x' }] } })).o;
  assert.equal(done.status, 'requires_escalation');
  assert.equal(done.order, undefined);
  assert.equal((await ana('GET', '/api/messages')).o.messages.length, 0);
  const off = (await say('POST', id + '/cancel', {})).o;
  assert.equal(off.status, 'canceled');
  assert.equal(off.continue_url, undefined);
  assert.equal((await say('PUT', id, { line_items: [line(cup)] })).o.status, 'canceled');
  /* a thing with a shop of its own is bought there */
  const print = (await say('POST', '/catalog/search', { query: 'print' })).o.products[0].id;
  const p = (await say('POST', '/checkout-sessions', { line_items: [line(print)] })).o;
  assert.equal(p.continue_url, 'https://shop.example/print');
  /* what is wrong is said, and makes no order */
  const bowl = (await say('POST', '/catalog/search', { query: 'bowl' })).o.products[0];
  assert.equal(bowl.variants[0].availability.available, false);
  for (const [l, code] of [
    [[line('nothing')], 'not_found'],
    [[line(bowl.id)], 'out_of_stock'],
    [[line(cup, 0)], 'invalid'],
    [[line(cup, '2')], 'invalid'],
    [[], 'missing'],
    [null, 'missing'],
  ] as const) {
    const x = (await say('POST', '/checkout-sessions', { line_items: l })).o;
    assert.deepEqual([x.ucp.status, x.messages[0].code, x.id], ['error', code, undefined]);
  }
  /* an order belongs to one page, and other addresses do not exist */
  assert.equal((await say('GET', '/checkout-sessions/' + 'a'.repeat(32))).s, 404);
  assert.equal((await say('DELETE', id)).s, 405);
  assert.equal((await say('POST', '/orders', {})).s, 404);
  const sum = (t: string) => `sha-256=:${createHash('sha256').update(t).digest('base64')}:`;
  assert.equal(
    (await say('POST', '/catalog/search', { query: 'cup' }, { 'content-digest': sum('x') })).s,
    400,
  );
  const right = { query: 'cup' };
  assert.equal(
    (await say('POST', '/catalog/search', right, { 'content-digest': sum(JSON.stringify(right)) })).s,
    200,
  );
  assert.equal(reads, was + 1, 'a profile is read once, not with every request');
});
