/* The Universal Commerce Protocol, version 2026-08-25, for one page: shopping assistants can look through the prices and put an order
   together. Paying and ordering stay with people: every order ends at a link that the buyer opens, reads and sends. That is the
   protocol’s own "requires_escalation", so nothing here ever takes money or says that something was sold. */
import { createHash } from 'node:crypto';
import type { IncomingMessage as Req } from 'node:http';
import { call, type Known } from './agent.ts';
import { id } from './auth.ts';
import { str } from './clean.ts';
import { get } from './import.ts';
import { items, type Item } from './terms.ts';
import { host } from './where.ts';

export const VERSION = '2026-08-25';
const DOCS = 'https://ucp.dev/' + VERSION;
const CHECKOUT = 'dev.ucp.shopping.checkout';
const SEARCH = 'dev.ucp.shopping.catalog.search';
const LOOKUP = 'dev.ucp.shopping.catalog.lookup';
const CAPS: Record<string, [spec: string, schema: string]> = {
  [CHECKOUT]: ['checkout', 'checkout'],
  [SEARCH]: ['catalog/search', 'catalog_search'],
  [LOOKUP]: ['catalog/lookup', 'catalog_lookup'],
};
export type Reply = { code: number; o: object; more?: Record<string, string> };

/** Only exact prices in a known money can be ordered this way. "From 40" needs a person. */
const goods = (p: Known): Item[] =>
  items(p.json, p.terms).filter((x) => x.amount > 0 && x.currency && !x.from && !x.to);
/** Whether there is anything on this page that an assistant could put in an order. */
export const sells = (p: Known): boolean => goods(p).length > 0;

export const profile = (p: Known): object => ({
  ucp: {
    version: VERSION,
    services: {
      'dev.ucp.shopping': [
        {
          version: VERSION,
          spec: DOCS + '/specification/overview',
          transport: 'rest',
          endpoint: p.url + '/ucp/v1',
          schema: DOCS + '/services/shopping/rest.openapi.json',
        },
      ],
    },
    capabilities: Object.fromEntries(
      Object.entries(CAPS).map(([k, [spec, schema]]) => [
        k,
        [
          {
            version: VERSION,
            spec: `${DOCS}/specification/shopping/${spec}`,
            schema: `${DOCS}/schemas/shopping/${schema}.json`,
          },
        ],
      ]),
    ),
    payment_handlers: {},
  },
});

/* ---- which version both sides speak ---- */

const seen = new Map<string, { at: number; v: string[] | Trouble; caps: string[] }>();
type Trouble = { code: number; name: string; say: string };
const versions = (x: unknown): string[] =>
  (Array.isArray(x) ? x : []).map((y) => String(y?.version || '')).filter((y) => /^\d{4}-\d\d-\d\d$/.test(y));
/** Reads who the assistant says it is. Asked again after ten minutes at the earliest. */
const platform = async (agent: string): Promise<{ v: string[] | Trouble; caps: string[] }> => {
  const url = /(?:^|[\s,;])profile="(https:\/\/[^"\s]{4,500})"/.exec(agent)?.[1];
  if (!url)
    return {
      caps: [],
      v: {
        code: 400,
        name: 'invalid_profile_url',
        say: 'Send UCP-Agent: profile="https://…" with every request.',
      },
    };
  const had = seen.get(url);
  if (had && Date.now() - had.at < 6e5) return had;
  const now: { at: number; v: string[] | Trouble; caps: string[] } = { at: Date.now(), caps: [], v: [] };
  try {
    const f = await get(host(url.slice(8)), { accept: 'application/json', max: 3e5, ms: 5000 });
    try {
      const u = JSON.parse(f.body.toString('utf8')).ucp;
      now.v = /^\d{4}-\d\d-\d\d$/.test(u?.version) ? [u.version] : [];
      now.caps = Object.entries(u?.capabilities || {})
        .filter(([, l]) => versions(l).includes(VERSION))
        .map(([k]) => k);
      if (!now.v.length) throw Error();
    } catch {
      now.v = { code: 422, name: 'profile_malformed', say: 'The profile is not a UCP profile.' };
    }
  } catch {
    now.v = { code: 424, name: 'profile_unreachable', say: 'The profile could not be read.' };
  }
  if (seen.size > 300) seen.delete(seen.keys().next().value!);
  seen.set(url, now);
  return now;
};

/* ---- the catalog ---- */

const places = (money: string): number =>
  new Intl.NumberFormat('en', { style: 'currency', currency: money }).resolvedOptions()
    .maximumFractionDigits ?? 2;
const minor = (n: number, money: string): number => Math.round(n * 10 ** places(money));
const product = (p: Known, x: Item, inputs?: object[]): object => {
  const price = { amount: minor(x.amount, x.currency!), currency: x.currency! };
  const description = { plain: x.about || x.name };
  return {
    id: x.id,
    title: x.name,
    description,
    url: x.url || p.url,
    ...(x.group ? { categories: [{ value: x.group, taxonomy: 'merchant' }] } : {}),
    price_range: { min: price, max: price },
    ...(x.photo ? { media: [{ type: 'image', url: x.photo, alt_text: x.name }] } : {}),
    variants: [
      {
        id: x.id,
        title: x.name,
        description,
        price,
        availability: { available: !x.gone },
        ...(inputs ? { inputs } : {}),
      },
    ],
  };
};
const flat = (t: unknown): string =>
  String(t ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
const fits = (x: Item, f: any): boolean => {
  const n = minor(x.amount, x.currency!);
  const c = Array.isArray(f?.categories) ? f.categories.slice(0, 20).map(flat) : [];
  return (
    (!c.length || c.includes(flat(x.group))) &&
    !(Number.isFinite(f?.price?.min) && n < f.price.min) &&
    !(Number.isFinite(f?.price?.max) && n > f.price.max)
  );
};
const err = (code: string, content: string, severity = 'recoverable', path?: string) => ({
  type: 'error',
  code,
  content,
  severity,
  ...(path ? { path } : {}),
});

/* ---- orders in the making. They live six hours, in memory only, and hold nothing the buyer did not hand over. ---- */

type Line = { id: string; item: string; n: number };
type Order = {
  page: string;
  lines: Line[];
  buyer: { name: string; reply: string };
  off: boolean;
  until: number;
};
const LIFE = 6 * 36e5;
const orders = new Map<string, Order>();
const answers = new Map<string, { page: string; hash: string; r: Reply; until: number }>();
const tidy = (m: Map<string, { until: number }>, most: number): void => {
  const now = Date.now();
  for (const [k, x] of m) if (x.until < now || m.size > most) m.delete(k);
};
/** What was sent, or the message that says what is wrong with it. */
const readOrder = (p: Known, b: any): Pick<Order, 'lines' | 'buyer'> | ReturnType<typeof err> => {
  const l = goods(p);
  const want: any[] = Array.isArray(b?.line_items) ? b.line_items.slice(0, 20) : [];
  if (!want.length)
    return err('missing', 'An order needs at least one thing.', 'unrecoverable', '$.line_items');
  const lines: Line[] = [];
  for (const [i, w] of want.entries()) {
    const x = l.find((y) => y.id === w?.item?.id);
    const n = w?.quantity;
    const at = `$.line_items[${i}]`;
    if (!x) return err('not_found', 'This page does not sell that.', 'unrecoverable', at + '.item.id');
    if (x.gone) return err('out_of_stock', `“${x.name}” is not available now.`, 'unrecoverable', at);
    if (!Number.isInteger(n) || n < 1 || n > 1000)
      return err('invalid', 'Say how many, from 1 to 1000.', 'unrecoverable', at + '.quantity');
    const had = lines.find((y) => y.item === x.id);
    if (had) had.n = Math.min(1000, had.n + n);
    else lines.push({ id: 'li_' + (lines.length + 1), item: x.id, n });
  }
  if (new Set(lines.map((y) => l.find((x) => x.id === y.item)!.currency)).size > 1)
    return err(
      'invalid',
      'These prices are not all in the same money. Make one order for each.',
      'unrecoverable',
    );
  return {
    lines,
    buyer: {
      name: str([b.buyer?.first_name, b.buyer?.last_name].filter((x) => typeof x === 'string').join(' '), 60),
      reply: str(b.buyer?.email, 120) || str(b.buyer?.phone_number, 40),
    },
  };
};
/** The order as the protocol writes it, with the page’s prices of this moment. */
const show = async (
  p: Known,
  k: string,
  o: Order,
  by: string,
  base: string,
  note?: object,
): Promise<object> => {
  const l = goods(p);
  const rows = o.lines.flatMap((y) => {
    const x = l.find((z) => z.id === y.item);
    return x ? [{ ...y, x }] : [];
  });
  const money = rows[0]?.x.currency || 'USD';
  const sum = (n: number) => [
    { type: 'subtotal', amount: n },
    { type: 'total', amount: n },
  ];
  const all = rows.reduce((n, y) => n + minor(y.x.amount, money) * y.n, 0);
  const messages: object[] = note ? [note] : [];
  let to = '';
  if (!o.off) {
    const q = await call(
      p,
      'draft_quote',
      { items: rows.map((y) => ({ name: y.item, count: y.n })), ...o.buyer },
      by,
    );
    const a = q?.structuredContent as { confirm_here?: string; error?: { field: string; message: string } };
    if (rows.length < o.lines.length)
      messages.push(err('changed', 'Something in this order is not sold any more.'));
    /* one thing that has a shop of its own is bought there */
    const shop = rows.length === 1 && rows[0]!.x.url;
    to = shop || a?.confirm_here || p.url;
    messages.push(
      shop || a?.confirm_here
        ? err(
            'buyer_confirms',
            shop
              ? 'The buyer finishes this order in the seller’s own shop.'
              : 'Nothing is ordered or paid yet. The buyer opens the link, reads the order and sends it. The seller then confirms the price.',
            'requires_buyer_input',
          )
        : err(
            'buyer_confirms',
            a?.error?.message || 'The buyer finishes this on the page.',
            'requires_buyer_input',
          ),
    );
  }
  return {
    ucp: {
      version: VERSION,
      status: 'success',
      capabilities: { [CHECKOUT]: [{ version: VERSION }] },
      payment_handlers: {},
    },
    id: k,
    status: o.off ? 'canceled' : 'requires_escalation',
    currency: money,
    line_items: rows.map((y) => ({
      id: y.id,
      item: {
        id: y.item,
        title: y.x.name,
        price: minor(y.x.amount, money),
        ...(y.x.photo ? { image_url: y.x.photo } : {}),
      },
      quantity: y.n,
      totals: sum(minor(y.x.amount, money) * y.n),
    })),
    totals: sum(all),
    messages,
    links: [{ type: 'privacy_policy', url: base + '/privacy' }],
    expires_at: new Date(o.until).toISOString(),
    ...(to ? { continue_url: to } : {}),
  };
};

const no = (code: number, name: string, say: string, more?: Record<string, string>): Reply => ({
  code,
  o: { code: name, content: say },
  ...(more ? { more } : {}),
});
const failed = (capability: string, m: object): object => ({
  ucp: {
    version: VERSION,
    status: 'error',
    capabilities: { [capability]: [{ version: VERSION }] },
    ...(capability === CHECKOUT ? { payment_handlers: {} } : {}),
  },
  messages: [m],
});
const good = (capability: string) => ({
  version: VERSION,
  status: 'success',
  capabilities: { [capability]: [{ version: VERSION }] },
});

/** One request to /{name}/ucp/v1/… `page` is the page’s own id, `base` the address of this Canopy. */
export const serve = async (
  q: Req,
  p: Known,
  { page, path, by, base, raw }: { page: string; path: string; by: string; base: string; raw: Buffer },
): Promise<Reply> => {
  const M = q.method || 'GET';
  const h = (k: string): string => String(q.headers[k] || '');
  const m =
    /^\/(?:checkout-sessions(?:\/([0-9a-f]{32})(?:\/(complete|cancel))?)?|catalog\/(search|lookup|product))$/.exec(
      path,
    );
  if (!m) return no(404, 'not_found', 'There is nothing at this address.');
  const [, order, act, look] = m;
  const allowed = look || act || !order ? 'POST' : 'GET, PUT';
  if (!allowed.split(', ').includes(M))
    return no(405, 'method_not_allowed', 'Use ' + allowed + '.', { allow: allowed });
  const need = look === 'search' ? SEARCH : look ? LOOKUP : CHECKOUT;
  const who = await platform(h('ucp-agent'));
  if (!Array.isArray(who.v)) return no(who.v.code, who.v.name, who.v.say);
  if (!who.v.includes(VERSION))
    return {
      code: 422,
      o: {
        code: 'version_unsupported',
        content: `This page speaks UCP ${VERSION}.`,
        severity: 'unrecoverable',
        continue_url: p.url,
      },
    };
  if (!who.caps.includes(need))
    return {
      code: 200,
      o: failed(
        need,
        err('capabilities_incompatible', `Both sides need ${need} ${VERSION}.`, 'unrecoverable'),
      ),
    };
  let b: any = {};
  if (M !== 'GET') {
    if (!/^application\/json\b/.test(h('content-type'))) return no(415, 'invalid', 'Send JSON.');
    const digest = /sha-256=:([A-Za-z0-9+/=]{20,80}):/.exec(h('content-digest'))?.[1];
    if (digest && digest !== createHash('sha256').update(raw).digest('base64'))
      return no(400, 'digest_mismatch', 'The body is not what Content-Digest says.');
    try {
      b = JSON.parse(raw.toString('utf8') || '{}');
      if (!b || typeof b !== 'object' || Array.isArray(b)) throw Error();
    } catch {
      return no(400, 'invalid', 'That could not be read.');
    }
  }
  const l = goods(p);
  if (look === 'search') {
    const words = flat(str(b.query, 200)).split(' ').filter(Boolean);
    if (!words.length && !b.filters) return no(400, 'missing', 'Send a query or filters.');
    const hit = l
      .filter((x) => fits(x, b.filters))
      .map((x) => {
        const t = flat([x.name, x.group, x.about].join(' '));
        return { x, n: words.filter((w) => t.includes(w)).length };
      })
      .filter((y) => !words.length || y.n > 0)
      .sort((a, z) => z.n - a.n);
    const size = Math.min(50, Math.max(1, Math.floor(Number(b.pagination?.limit)) || 10));
    const from = Math.max(0, parseInt(str(b.pagination?.cursor, 12), 36) || 0);
    const next = from + size;
    return {
      code: 200,
      o: {
        ucp: good(SEARCH),
        products: hit.slice(from, next).map((y) => product(p, y.x)),
        pagination: {
          has_next_page: hit.length > next,
          total_count: hit.length,
          ...(hit.length > next ? { cursor: next.toString(36) } : {}),
        },
      },
    };
  }
  if (look === 'lookup') {
    const ids: string[] = Array.isArray(b.ids) ? b.ids.filter((x: unknown) => typeof x === 'string') : [];
    if (!ids.length) return no(400, 'missing', 'Send ids.');
    if (ids.length > 50) return no(400, 'request_too_large', 'Ask for up to 50 at once.');
    return {
      code: 200,
      o: {
        ucp: good(LOOKUP),
        products: l
          .filter((x) => ids.includes(x.id) && fits(x, b.filters))
          .map((x) => product(p, x, [{ id: x.id, match: 'exact' }])),
      },
    };
  }
  if (look) {
    const x = l.find((y) => y.id === b.id);
    return {
      code: 200,
      o: x
        ? { ucp: good(LOOKUP), product: product(p, x) }
        : failed(LOOKUP, err('not_found', 'This page does not sell that.', 'unrecoverable', '$.id')),
    };
  }

  /* the same request sent twice gives the same answer, and never two orders */
  let key = '';
  let hash = '';
  if (M !== 'GET') {
    const k = h('idempotency-key');
    if (!k || k.length > 200) return no(400, 'missing', 'Send an Idempotency-Key.');
    key = page + ' ' + k;
    hash = createHash('sha256').update(`${M} ${path}\n`).update(raw).digest('hex');
    const had = answers.get(key);
    if (had && had.until > Date.now())
      return had.hash === hash
        ? had.r
        : no(409, 'idempotency_conflict', 'This Idempotency-Key was used for something else.');
  }
  const keep = (r: Reply): Reply => {
    if (key) {
      tidy(answers, 4000);
      answers.set(key, { page, hash, r, until: Date.now() + 864e5 });
    }
    return r;
  };
  if (!order) {
    const x = readOrder(p, b);
    if ('type' in x) return keep({ code: 200, o: failed(CHECKOUT, x) });
    const k = id();
    const o: Order = { page, ...x, off: false, until: Date.now() + LIFE };
    tidy(orders, 4000);
    orders.set(k, o);
    return keep({ code: 201, o: await show(p, k, o, by, base) });
  }
  const o = orders.get(order);
  if (!o || o.page !== page || o.until < Date.now())
    return no(404, 'not_found', 'This order is not here any more. Start a new one.');
  if (M === 'GET') return { code: 200, o: await show(p, order, o, by, base) };
  if (act === 'cancel') {
    o.off = true;
    return keep({ code: 200, o: await show(p, order, o, by, base) });
  }
  if (o.off)
    return keep({
      code: 200,
      o: await show(
        p,
        order,
        o,
        by,
        base,
        err('canceled', 'This order was cancelled. Start a new one.', 'unrecoverable'),
      ),
    });
  if (act)
    return keep({
      code: 200,
      o: await show(p, order, o, by, base, {
        type: 'info',
        code: 'not_here',
        content: 'Orders cannot be completed by an assistant here.',
      }),
    });
  const x = readOrder(p, b);
  if ('type' in x)
    return keep({ code: 200, o: await show(p, order, o, by, base, { ...x, severity: 'recoverable' }) });
  Object.assign(o, x);
  return keep({ code: 200, o: await show(p, order, o, by, base) });
};
