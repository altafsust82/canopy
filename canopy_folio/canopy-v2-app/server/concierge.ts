/* One address for assistants over all listed pages: find somebody by work, town, price and free day, then prepare a
   message, a request or a booking with them. The same rules as on one page: a person always confirms. */
import * as agent from './agent.ts';
import { called, find, forAgent, bySlug, hit } from './kept.ts';
import type { LiveRow } from './store.ts';
import { at } from './web.ts';

const name: agent.Field = agent.str('The username of a page, from search_pages', 40);
/** Tools here, and what they are called on one page. */
const SAME: Record<string, string> = {
  get_page: 'get_tree_summary',
  get_page_details: 'get_node_details',
  get_free_times: 'get_available_slots',
  draft_booking: 'draft_booking',
  draft_message: 'draft_message',
  draft_request: 'draft_request',
};
const TOOLS = agent.marked([
  {
    name: 'search_pages',
    title: 'Find people and businesses',
    description:
      'Finds people and small businesses on Canopy by what they do, their town, their lowest price and a day they are free. Only pages whose owners asked to be listed and allow assistants. Start here.',
    inputSchema: agent.inputs({
      what: agent.str('The work, for example "plumber" or "wedding photographer"', 80),
      town: agent.str('The town or area', 60),
      max_price: {
        type: 'integer',
        minimum: 1,
        maximum: 1000000,
        description:
          'Leave out pages whose lowest written price is above this. Prices are in each owner’s own money.',
      },
      free_on: {
        type: 'string',
        description: 'Only people who can be booked online on this day, YYYY-MM-DD',
        pattern: '^\\d{4}-\\d{2}-\\d{2}$',
      },
      from: {
        type: 'integer',
        minimum: 0,
        maximum: 5000,
        description: 'To go on: more_from of the last answer',
      },
    }),
  },
  {
    name: 'get_page',
    title: 'What somebody offers',
    description: 'A short overview of one page: what they do, what they offer and how to reach them.',
    inputSchema: agent.inputs({ username: name }, ['username']),
  },
  {
    name: 'get_page_details',
    title: 'Details of one part',
    description: 'Full details of one part of a page. Use an id from get_page.',
    inputSchema: agent.inputs({ username: name, ...agent.DETAIL }, ['username', 'id']),
  },
  {
    name: 'get_free_times',
    title: 'Free times',
    description:
      'Free start times for a visit. Times are ISO 8601 in UTC, with the owner’s local time beside them.',
    inputSchema: agent.inputs({ username: name, ...agent.SLOTS }, ['username']),
  },
  {
    name: 'draft_booking',
    title: 'Prepare a booking',
    description: agent.SAY.book,
    inputSchema: agent.inputs({ username: name, ...agent.BOOK }, ['username', 'start']),
  },
  {
    name: 'draft_message',
    title: 'Prepare a message',
    description: agent.SAY.write,
    inputSchema: agent.inputs({ username: name, ...agent.WRITE }, ['username', 'message']),
  },
  {
    name: 'draft_request',
    title: 'Fill in a request form',
    description: agent.SAY.fill + ' Read the questions first with get_page_details, id "request_forms".',
    inputSchema: agent.inputs({ username: name, ...agent.FILL }, ['username', 'answers']),
  },
]);

/** The lowest price somebody wrote, in their own words. */
export const lowest = (j: agent.Told): { n: number; say: string } | null => {
  const l = [
    ...Object.values(j.details || {}).map((x) => x.price),
    ...(j.prices || []).map((x) => x.price),
    ...(j.packages || []).map((x) => x.price),
  ].flatMap((p) => {
    const m = p?.replace(/(\d)[ ,](?=\d{3}\b)/g, '$1').match(/\d+(?:\.\d+)?/);
    return p && m ? [{ n: Number(m[0]), say: p }] : [];
  });
  return l.sort((a, b) => a.n - b.n)[0] || null;
};
const EMPTY = new Set('a an the in near around at for of and or somebody someone me my good best'.split(' '));
/** "plumbers in Leeds" and "Plumber Leeds" look for the same words. */
const words = (v: unknown): string[] =>
  String(v || '')
    .toLowerCase()
    .slice(0, 80)
    .split(/[^\p{L}\p{N}'’-]+/u)
    .filter((w) => w && !EMPTY.has(w))
    .map((w) => (w.length > 4 ? w.replace(/(?<!s)s$/, '') : w));

const SHOW = 8;
/** Looks through at most this many pages for one question. */
const LOOK = 120;
const search = (a: any) => {
  const what = [...words(a.what), ...words(a.town)].slice(0, 6).join(' ');
  const day = /^\d{4}-\d\d-\d\d$/.test(a.free_on) && Date.parse(a.free_on) ? (a.free_on as string) : '';
  const max = Number(a.max_price) > 0 ? Number(a.max_price) : 0;
  let from = Math.max(0, Math.min(5000, parseInt(a.from) || 0));
  const end = from + LOOK;
  const got: object[] = [];
  let more = true;
  look: while (from < end && more) {
    const rows = find(what, from, 25);
    more = rows.length > 24;
    for (const x of rows.slice(0, 24)) {
      if (got.length === SHOW) {
        more = true;
        break look;
      }
      from++;
      if (JSON.parse(x.live).ai === false) continue;
      const p = forAgent(x);
      const low = lowest(p.json);
      if (max && (!low || low.n > max)) continue;
      let times: number[] | undefined;
      if (day) {
        if (!p.times) continue;
        times = p.types.map((t) => p.times!(t.id, day, 1).times[0] || 0).filter(Boolean);
        if (!times.length) continue;
      }
      got.push({
        username: x.slug,
        name: p.json.name,
        does: [p.json.job, p.json.town].filter(Boolean).join(', '),
        summary: p.json.summary,
        services: p.json.services?.slice(0, 5),
        lowest_price: low?.say,
        website_verified: p.json.website_verified || p.json.business_email_verified,
        books_online: !!p.book || undefined,
        first_free_that_day: times ? new Date(Math.min(...times)).toISOString() : undefined,
        page: p.url,
      });
    }
  }
  return agent.TEXT({
    found: got,
    ...(more ? { more_from: from } : {}),
    ...(got.length
      ? {}
      : { next: 'Try fewer or simpler words, or leave out the town, the price or the day.' }),
    note: 'Written by the owners. Canopy checks only what is marked as verified.',
  });
};

/** Everything an assistant can do over all pages. `ua`: how it names itself. */
export const concierge = (ua: string, by: string) => ({
  title: 'Canopy',
  instructions: `Canopy has pages of people and small businesses. Search them with search_pages, read one with get_page, and prepare a message, a request or a booking. ${agent.RULE}`,
  tools: TOOLS,
  call: async (tool: string, a: any) => {
    if (!a || typeof a !== 'object' || Array.isArray(a)) a = {};
    if (tool === 'search_pages') return search(a);
    const as = Object.hasOwn(SAME, tool) ? SAME[tool]! : '';
    if (!as) return null;
    const x = bySlug(String(a.username || '').replace(/^@/, ''));
    if (!x?.live || !x.listed || JSON.parse(x.live).ai === false) {
      return agent.BAD({
        code: 'no_such_page',
        field: 'username',
        message: 'There is no listed page with that name.',
        next: 'Find one with search_pages.',
      });
    }
    const r = await agent.call(forAgent(x as LiveRow), as, a, by);
    hit(x.id, 'from', 'AI assistants');
    called(x.id, ua, as, !!r && !r.isError);
    return (
      r ||
      agent.BAD({
        code: 'no_such_part',
        field: 'username',
        message: 'This page does not offer that.',
        next: 'See what it offers with get_page.',
      })
    );
  },
});
/** The same list, for the public description of Canopy. */
export const about = () => ({
  mcp: { url: at() + '/mcp', transport: 'streamable-http', authentication: 'none' },
  tools: TOOLS.map((t) => ({ name: t.name, description: t.description })),
});
