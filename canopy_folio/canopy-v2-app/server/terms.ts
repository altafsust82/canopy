/* Prices, quotes and shop feeds for assistants. A quote is never an offer by itself: the owner confirms it. */
import { BAD, inputs, TEXT, type Answer, type Field, type Known, type Told, type Tool } from './agent.ts';
import { priceOf, type Need, type Price, type Terms } from '../src/terms.ts';

export type Item = Price & {
  id: string;
  name: string;
  kind: 'service' | 'price' | 'package' | 'shop';
  group?: string;
  about?: string;
  gone?: true;
  url?: string;
  photo?: string;
};
const plain = (t: string): string =>
  t
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
/** Everything on the page that has a price, each with a name of its own. */
export const items = (j: Told, t: Terms = {}): Item[] => {
  const all: Omit<Item, 'id' | keyof Price>[] = [];
  const says: (string | undefined)[] = [];
  const add = (say: string | undefined, x: Omit<Item, 'id' | keyof Price>) => {
    all.push(x);
    says.push(say);
  };
  for (const n of j.services || []) {
    const d = j.details?.[n];
    add(d?.price, { kind: 'service', name: n, about: d?.about });
  }
  for (const x of j.prices || [])
    add(x.price, { kind: 'price', name: x.name!, group: x.group, about: x.about });
  for (const x of j.packages || [])
    add(x.price, {
      kind: 'package',
      name: x.name!,
      about: x.includes?.join('; '),
      ...(x.full_now ? { gone: true as const } : {}),
    });
  for (const x of j.shop || [])
    add(x.price, {
      kind: 'shop',
      name: x.name!,
      group: x.group,
      about: x.about,
      url: x.url,
      photo: x.photo,
      ...(x.sold_out ? { gone: true as const } : {}),
    });
  const used = new Set<string>();
  return all.flatMap((x, i) => {
    const p = priceOf(says[i], t.money);
    if (!p || !x.name) return [];
    const word = `${x.kind}-${plain(x.name).replace(/ /g, '-')}`.slice(0, 70).toWellFormed();
    let id = word;
    for (let n = 2; used.has(id); n++) id = `${word}-${n}`;
    used.add(id);
    return [
      Object.fromEntries(
        Object.entries({ id, ...x, ...p }).filter(([, v]) => v !== undefined && v !== ''),
      ) as unknown as Item,
    ];
  });
};
const ASKED: Record<Need, string> = {
  day: 'the day they need it',
  budget: 'how much they want to spend',
  reply: 'how to reach them, an email or a phone number',
};
/** The rules of the owner, as an assistant reads them. */
export const rules = (t: Terms | undefined): object | undefined =>
  t && {
    prices_in: t.money,
    smallest_job: t.least,
    ask_days_ahead: t.notice,
    ask_the_person_first: t.need?.map((k) => ASKED[k]),
    a_price_holds_days: t.holds,
    paid_at_the_start_percent: t.down,
    if_they_cancel: t.off,
  };
export const PRICES = (p: Known): object => ({
  version: '1.0',
  page: p.url,
  updated: p.json.updated,
  terms: rules(p.terms),
  note: 'The owner wrote these prices. "amount" is the number in them, "from" means it can be more. A price without a currency does not say which money it is. Only the owner can confirm a price.',
  prices: items(p.json, p.terms).map(({ say, gone, photo: _, kind, ...x }) => ({
    ...x,
    kind: kind === 'price' ? 'price list' : kind,
    as_written: say,
    ...(gone ? { available: false } : {}),
  })),
});

/* the assistants’ file and this one use each other, so this one makes its own fields */
const str = (description: string, maxLength: number): Field => ({ type: 'string', description, maxLength });
export const QUOTE = {
  items: {
    type: 'array',
    maxItems: 20,
    description: 'What the person wants, with names or ids from the prices of the page.',
    items: {
      type: 'object',
      properties: {
        name: { type: 'string', maxLength: 120 },
        count: { type: 'integer', minimum: 1, maximum: 1000 },
      },
      required: ['name'],
      additionalProperties: false,
    },
  },
  day: {
    type: 'string',
    description: 'The day the person needs it, YYYY-MM-DD',
    pattern: '^\\d{4}-\\d{2}-\\d{2}$',
  },
  budget: str('What the person wants to spend, in their words', 60),
  note: str('Anything else the owner should know', 400),
  name: str('The visitor’s name', 60),
  reply: str('The visitor’s email or phone', 120),
} satisfies Record<string, Field>;
export const SAY =
  'Adds up the prices on the page for what a person wants, and returns a draft quote with a link. It is NOT an offer: the owner confirms the price after the person opens the link and sends it themselves. Always tell them so.';
export const tool = (): Tool => ({
  name: 'draft_quote',
  title: 'Prepare a quote',
  description: SAY,
  inputSchema: inputs(QUOTE, ['items']),
});
const two = (n: number): number => Math.round(n * 100) / 100;
const show = (n: number, m?: string): string =>
  n.toLocaleString('en-GB', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) +
  (m ? ' ' + m : '');

/** `link` makes the signed address with the message in it. */
export const quote = (p: Known, a: any, link: (message: string) => string, until: string): Answer => {
  const t = p.terms || {};
  const l = items(p.json, t);
  const names = l.filter((x) => !x.gone).map((x) => x.name);
  const want: any[] = Array.isArray(a.items) ? a.items.slice(0, 20) : [];
  if (!want.length) {
    return BAD({
      code: 'missing',
      field: 'items',
      message: 'There is nothing to add up yet.',
      allowed: names.slice(0, 40),
      next: 'Ask the person which of these they want, and how many.',
    });
  }
  const lines: { x: Item; n: number }[] = [];
  for (const w of want) {
    const k = String(w?.name || '');
    const x =
      l.find((y) => y.id === k) ||
      l.find((y) => plain(y.name) === plain(k)) ||
      (plain(k).length > 2 ? l.find((y) => plain(y.name).includes(plain(k))) : undefined);
    if (!x || x.gone) {
      return BAD({
        code: x ? 'not_free' : 'no_such_part',
        field: 'items',
        message: x
          ? `“${x.name}” is not available now.`
          : `There is no price for “${k.slice(0, 80)}” on this page.`,
        allowed: names.slice(0, 40),
        next: x
          ? 'Offer the person something else from this list.'
          : 'Use names from this list. For anything else, use draft_message so the owner can say a price.',
      });
    }
    const n = Math.max(1, Math.min(1000, Math.round(Number(w.count)) || 1));
    const had = lines.find((y) => y.x === x);
    if (had) had.n = Math.min(1000, had.n + n);
    else lines.push({ x, n });
  }
  const moneys = new Set(lines.map((y) => y.x.currency || ''));
  if (moneys.size > 1) {
    return BAD({
      code: 'bad_answer',
      field: 'items',
      message: 'These prices are not all in the same money.',
      next: 'Prepare one quote for each currency.',
    });
  }
  const day = /^\d{4}-\d\d-\d\d$/.test(a.day) && Date.parse(a.day) ? String(a.day) : '';
  const budget = String(a.budget || '')
    .trim()
    .slice(0, 60);
  const reply = String(a.reply || '').trim();
  const lack = (t.need || []).find((k) => !{ day, budget, reply }[k]);
  if (lack) {
    return BAD({
      code: 'missing',
      field: lack,
      message: `The owner wants to know ${ASKED[lack]}.`,
      next: 'Ask the person, then try again. Never guess it.',
    });
  }
  const soon = new Date(Date.now() + (t.notice || 0) * 864e5).toISOString().slice(0, 10);
  if (day && day < soon) {
    return BAD({
      code: 'bad_time',
      field: 'day',
      message: t.notice
        ? `The owner needs ${t.notice} ${t.notice === 1 ? 'day' : 'days'} for this. The first possible day is ${soon}.`
        : 'That day is over.',
      next: 'Ask the person whether a later day works.',
    });
  }
  const m = [...moneys][0] || undefined;
  const low = two(lines.reduce((s, y) => s + y.x.amount * y.n, 0));
  const high = two(lines.reduce((s, y) => s + (y.x.to || y.x.amount) * y.n, 0));
  const open = lines.some((y) => y.x.from);
  if (t.least && Math.max(low, high) < t.least && !open) {
    return BAD({
      code: 'too_small',
      field: 'items',
      message: `The owner takes jobs from ${show(t.least, m)}. This comes to ${show(high, m)}.`,
      next: 'Tell the person, and ask whether they want to add something.',
    });
  }
  const total = `${open ? 'from ' : ''}${show(low, m)}${high > low ? ' to ' + show(high, m) : ''}`;
  const holds = t.holds ? new Date(Date.now() + t.holds * 864e5).toISOString().slice(0, 10) : undefined;
  const text = [
    'I would like:',
    ...lines.map((y) => `${y.n} × ${y.x.name}, ${y.x.say}`),
    `Together: ${total}`,
    ...(day ? [`Needed on ${day}`] : []),
    ...(budget ? [`Budget: ${budget}`] : []),
    ...(a.note ? [String(a.note).trim().slice(0, 400)] : []),
    'Please confirm the price.',
  ].join('\n');
  return TEXT({
    status: 'a draft, not an offer',
    lines: lines.map((y) => ({
      name: y.x.name,
      count: y.n,
      each: y.x.say,
      sum: two(y.x.amount * y.n),
      ...(y.x.per ? { per: y.x.per } : {}),
    })),
    total: { low, high, can_be_more: open || undefined, currency: m, in_words: total },
    deposit: t.down ? { percent: t.down, low: two((low * t.down) / 100) } : undefined,
    price_holds_until: holds,
    if_they_cancel: t.off,
    note: m ? undefined : 'The owner did not say which money this is. Do not assume it.',
    confirm_here: link(text.slice(0, 1000).toWellFormed()),
    tell_the_person:
      'Open this link, read it and tap Send. The owner then confirms the price. Nothing is ordered or paid until then.',
    link_works_until: until,
  });
};

/* The product feed that ChatGPT reads (OpenAI product feed schema, JSON lines). Only things with a photo and an exact price in a known
   money can be in it. Paying stays on the owner's side, so checkout is off. */
const LAND: Record<string, string> = {
  ...{ USD: 'US', CAD: 'CA', GBP: 'GB', AUD: 'AU', NZD: 'NZ', INR: 'IN', IDR: 'ID', SGD: 'SG', ZAR: 'ZA' },
  ...{ CHF: 'CH', SEK: 'SE', NOK: 'NO', DKK: 'DK', PLN: 'PL', BRL: 'BR', MXN: 'MX', JPY: 'JP', AED: 'AE' },
};
export const feed = (p: Known): string =>
  items(p.json, p.terms)
    .filter((x) => x.kind === 'shop' && x.photo && x.amount && !x.from && !x.to && LAND[x.currency || ''])
    .map(
      (x) =>
        JSON.stringify({
          item_id: `${p.json.username}-${x.id}`.slice(0, 100),
          title: x.name.slice(0, 150),
          description: (x.about || `${x.name} by ${p.json.name}`).slice(0, 5000),
          url: x.url || p.url + '#shop',
          brand: p.json.name,
          seller_name: p.json.name,
          seller_url: p.url,
          image_url: x.photo,
          price: x.amount.toFixed(2) + ' ' + x.currency,
          availability: x.gone ? 'out_of_stock' : 'in_stock',
          target_countries: [LAND[x.currency!]],
          is_eligible_search: true,
          is_eligible_checkout: false,
        }) + '\n',
    )
    .join('');

/* ---- the same tools as a plain web service, described the way programs expect it ---- */
export const openapi = (p: Known, tools: Tool[]): object => {
  const { origin, pathname } = new URL(p.url);
  const answer = (d: string) => ({
    description: d,
    content: { 'application/json': { schema: { type: 'object' } } },
  });
  return {
    openapi: '3.1.0',
    info: {
      title: `${p.json.name} on Canopy`,
      version: '1.0.0',
      description:
        'Read a page and prepare a message, a request, a quote or a booking. Nothing is sent, booked or paid until a person opens the link in the answer and confirms it.',
    },
    servers: [{ url: origin }],
    paths: {
      [pathname + '.json']: {
        get: {
          operationId: 'get_page',
          summary: 'The whole page as data',
          responses: { 200: answer('The page') },
        },
      },
      [pathname + '/prices.json']: {
        get: {
          operationId: 'get_prices',
          summary: 'Every price, with its number, its money and the terms',
          responses: { 200: answer('The prices') },
        },
      },
      ...Object.fromEntries(
        tools.map((t) => [
          `${pathname}/tools/${t.name}`,
          {
            post: {
              operationId: t.name,
              summary: t.title,
              description: t.description.slice(0, 300),
              requestBody: {
                required: !!t.inputSchema.required,
                content: { 'application/json': { schema: t.inputSchema } },
              },
              responses: {
                200: answer('The answer'),
                422: { $ref: '#/components/responses/Trouble' },
                429: { description: 'Too many questions. The Retry-After header says when to try again.' },
              },
            },
          },
        ]),
      ),
    },
    components: {
      responses: {
        Trouble: {
          description: 'Something does not fit. The answer says what, and what to try next.',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['error'],
                properties: {
                  error: {
                    type: 'object',
                    required: ['code', 'field', 'message', 'next'],
                    properties: {
                      code: { type: 'string' },
                      field: { type: 'string' },
                      message: { type: 'string' },
                      allowed: { type: 'array', items: { type: 'string' } },
                      next: { type: 'string' },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  };
};
