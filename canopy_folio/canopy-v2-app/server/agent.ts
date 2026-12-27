/* What AI assistants can do with a page: read it, see free times, and prepare a message or a booking.
   They can never send or book. Every prepared action is a link that a person opens and confirms. */
import type { json } from './render.ts';

type Answer = {
  content: { type: 'text'; text: string }[];
  structuredContent?: object;
  isError?: boolean;
};
type Visit = { id: string; name: string; mins: number; about: string; price: string };
/** One page, as an assistant may know it. */
export type Known = {
  url: string;
  /** The public data. */
  json: ReturnType<typeof json>;
  /** The booking address, or ''. */
  book: string;
  types: Visit[];
  /** The owner's time zone. */
  tz: string;
  times?: (type: string, from: string, days: number) => { times: number[]; first?: number };
};
type Field =
  | { type: 'string'; description: string; maxLength?: number; pattern?: string }
  | { type: 'integer'; description: string; minimum: number; maximum: number };
type Tool = {
  name: string;
  title: string;
  description: string;
  inputSchema: {
    type: 'object';
    properties: Record<string, Field>;
    required?: string[];
    additionalProperties: false;
  };
};

const TEXT = (t: object): Answer => ({
  content: [{ type: 'text', text: JSON.stringify(t, null, 1) }],
  structuredContent: t,
});
const BAD = (t: string): Answer => ({ content: [{ type: 'text', text: t }], isError: true });
const S = (p: Record<string, Field> = {}, r: string[] = []): Tool['inputSchema'] => ({
  type: 'object',
  properties: p,
  ...(r.length ? { required: r } : {}),
  additionalProperties: false,
});
const str = (d: string, n = 200): Field => ({ type: 'string', description: d, maxLength: n });
export const VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
export const tools = (p: Known) => {
  const all: Tool[] = [
    {
      name: 'get_tree_summary',
      title: 'What this page offers',
      description: `A short overview of ${p.json.name}: what they do, what they offer and how to reach them. Start here.`,
      inputSchema: S(),
    },
    {
      name: 'list_capabilities',
      title: 'What can be done here',
      description: 'Everything a visitor can do on this page, and what always needs a person to confirm.',
      inputSchema: S(),
    },
    {
      name: 'get_node_details',
      title: 'Details of one part',
      description: 'Full details of one part of the page. Use an id from get_tree_summary.',
      inputSchema: S(
        { id: str('For example "services", "projects", "links", "contact", "hours" or "booking"', 40) },
        ['id'],
      ),
    },
    ...(p.book
      ? [
          {
            name: 'get_available_slots',
            title: 'Free times',
            description: `Free start times for a visit with ${p.json.name}. Times are ISO 8601 in UTC, with the local time beside them.`,
            inputSchema: S({
              visit: str('Which kind of visit. Leave out for the first kind.', 60),
              from: {
                type: 'string',
                description: 'First day, YYYY-MM-DD. Leave out for today.',
                pattern: '^\\d{4}-\\d{2}-\\d{2}$',
              },
              days: {
                type: 'integer',
                minimum: 1,
                maximum: 31,
                description: 'How many days to look at. 7 if left out.',
              },
            }),
          },
          {
            name: 'draft_booking',
            title: 'Prepare a booking',
            description:
              'Prepares a booking and returns a link. NOTHING is booked until the person opens the link and confirms it themselves. Always tell them so.',
            inputSchema: S(
              {
                visit: str('Which kind of visit', 60),
                start: { type: 'string', description: 'A start time from get_available_slots, ISO 8601' },
                name: str('The visitor’s name', 60),
                reply: str('The visitor’s email or phone', 120),
              },
              ['start'],
            ),
          },
        ]
      : []),
    ...(p.json.message
      ? [
          {
            name: 'draft_message',
            title: 'Prepare a message',
            description:
              'Prepares a message and returns a link. NOTHING is sent until the person opens the link and sends it themselves. Always tell them so.',
            inputSchema: S(
              {
                message: str('The message', 1000),
                name: str('The visitor’s name', 60),
                reply: str('The visitor’s email or phone', 120),
              },
              ['message'],
            ),
          },
        ]
      : []),
  ];
  return all.map((t) => ({
    ...t,
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  }));
};
export const call = async (p: Known, name: string, a: any = {}): Promise<Answer | null> => {
  const j = p.json;
  const frag = (o: Record<string, any>) =>
    '#' + new URLSearchParams(Object.entries(o).filter((x) => x[1])).toString();
  const pick = (v: unknown) =>
    v
      ? p.types.find((t) => t.name.toLowerCase() === String(v).toLowerCase()) ||
        p.types.find((t) => t.name.toLowerCase().includes(String(v).toLowerCase()))
      : p.types[0];
  if (!tools(p).some((t) => t.name === name)) {
    return null;
  }
  if (!a || typeof a !== 'object' || Array.isArray(a)) {
    a = {};
  }
  if (name === 'get_tree_summary') {
    return TEXT({
      name: j.name,
      about: [j.job, j.town].filter(Boolean).join(', '),
      summary: j.summary || undefined,
      status: j.status || undefined,
      parts: [
        {
          id: 'services',
          count: j.services.length,
          names: j.services.slice(0, 8),
          ...(j.details ? { details: true } : {}),
        },
        ...(j.credentials ? [{ id: 'credentials', names: j.credentials }] : []),
        ...(j.projects ? [{ id: 'projects', names: j.projects.map((x) => x.name) }] : []),
        ...(j.timeline ? [{ id: 'timeline', count: j.timeline.length }] : []),
        { id: 'links', count: j.links.length },
        { id: 'contact', ways: Object.keys(j.contact) },
        ...(j.hours ? [{ id: 'hours' }] : []),
        ...(p.book ? [{ id: 'booking', visits: p.types.map((t) => t.name) }] : []),
      ],
      page: p.url,
    });
  }
  if (name === 'list_capabilities') {
    return TEXT({
      can_read: ['page', 'services', 'links', 'contact', ...(p.book ? ['free times'] : [])],
      can_prepare: [...(j.message ? ['message'] : []), ...(p.book ? ['booking'] : [])],
      always_needs_a_person: ['sending a message', 'making, moving or cancelling a booking', 'any payment'],
      page: p.url,
    });
  }
  if (name === 'get_node_details') {
    const k = String(a.id || '').toLowerCase();
    const d: Record<string, object | null> = {
      services: { services: j.services.map((n) => (j.details?.[n] ? { name: n, ...j.details[n] } : n)) },
      credentials: j.credentials
        ? { credentials: j.credentials, note: 'Written by the owner, not checked by Canopy.' }
        : null,
      projects: j.projects ? { projects: j.projects } : null,
      timeline: j.timeline ? { timeline: j.timeline } : null,
      links: { links: j.links },
      contact: { contact: j.contact, message: j.message },
      hours: { hours: j.hours || 'Not given' },
      booking: p.book
        ? {
            booking: p.book,
            time_zone: p.tz,
            visits: p.types.map((t) => ({
              ...{ name: t.name, minutes: t.mins, about: t.about || undefined },
              price: t.price || undefined,
            })),
          }
        : null,
    };
    const n = Object.hasOwn(d, k) ? d[k] : null;
    return n ? TEXT(n) : BAD('There is no such part. Use services, links, contact, hours or booking.');
  }
  if (name === 'get_available_slots') {
    const t = pick(a.visit);
    if (!t) {
      return BAD('There is no such visit. The kinds are: ' + p.types.map((x) => x.name).join(', '));
    }
    const l = p.times!(
      t.id,
      /^\d{4}-\d\d-\d\d$/.test(a.from) ? a.from : '',
      Math.max(1, Math.min(31, parseInt(a.days) || 7)),
    );
    const f = new Intl.DateTimeFormat('en-GB', {
      timeZone: p.tz,
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
    return TEXT({
      visit: t.name,
      minutes: t.mins,
      price: t.price || undefined,
      time_zone: p.tz,
      free: l.times.slice(0, 60).map((x) => ({ start: new Date(x).toISOString(), local: f.format(x) })),
      more: l.times.length > 60 || undefined,
      next_free: l.times.length ? undefined : l.first ? new Date(l.first).toISOString() : 'nothing free',
      note: 'A person must confirm any booking.',
    });
  }
  if (name === 'draft_booking') {
    const t = pick(a.visit);
    const s = Date.parse(a.start);
    if (!t) {
      return BAD('There is no such visit.');
    }
    if (
      !s ||
      Math.abs(s - Date.now()) > 800 * 864e5 ||
      !p.times!(t.id, new Date(s - 864e5).toISOString().slice(0, 10), 3).times.includes(s)
    ) {
      return BAD('That time is not free. Ask for free times again.');
    }
    return TEXT({
      status: 'not booked yet',
      confirm_here:
        p.book + '?type=' + encodeURIComponent(t.name) + frag({ at: s, name: a.name, reply: a.reply }),
      tell_the_person: 'Open this link and tap Book it. Nothing is booked until then.',
    });
  }
  if (!String(a.message || '').trim()) {
    return BAD('Write the message first.');
  }
  return TEXT({
    status: 'not sent yet',
    confirm_here: p.url + frag({ write: String(a.message).slice(0, 1000), name: a.name, reply: a.reply }),
    tell_the_person: 'Open this link and tap Send. Nothing is sent until then.',
  });
};
/* one JSON-RPC message in, one answer out. No sessions, no cookies, nothing remembered. */
export const rpc = async (p: Known, m: any) => {
  const ok = (result: object) => ({ jsonrpc: '2.0', id: m.id, result });
  const no = (code: number, message: string) => ({
    jsonrpc: '2.0',
    id: m?.id ?? null,
    error: { code, message },
  });
  if (
    !m ||
    typeof m !== 'object' ||
    Array.isArray(m) ||
    m.jsonrpc !== '2.0' ||
    typeof m.method !== 'string'
  ) {
    return no(-32600, 'Not a valid request.');
  }
  if (m.id === undefined || m.id === null) {
    return null;
  }
  if (m.method === 'initialize') {
    return ok({
      protocolVersion: VERSIONS.includes(m.params?.protocolVersion) ? m.params.protocolVersion : VERSIONS[1],
      capabilities: { tools: {} },
      serverInfo: { name: 'canopy-page', title: p.json.name + ' on Canopy', version: '1.0.0' },
      instructions: `This is the page of ${p.json.name}. You can read it and prepare messages or bookings. You can never send or book: always give the person the link to confirm.`,
    });
  }
  if (m.method === 'ping') {
    return ok({});
  }
  if (m.method === 'tools/list') {
    return ok({ tools: tools(p) });
  }
  if (m.method === 'tools/call') {
    const r = await call(p, m.params?.name, m.params?.arguments);
    return r ? ok(r) : no(-32602, 'There is no such tool.');
  }
  return no(-32601, 'That is not supported here.');
};
export const manifest = (p: Known) => ({
  version: '1.0',
  name: p.json.name,
  username: p.json.username,
  page: p.url,
  data: p.url + '.json',
  mcp: { url: p.url + '/mcp', transport: 'streamable-http', authentication: 'none' },
  tools: tools(p).map((t) => ({ name: t.name, description: t.description })),
  policy: { assistants_may: ['read', 'prepare'], person_must_confirm: ['send', 'book', 'pay'] },
});
export const llms = (p: Known): string => {
  const j = p.json;
  const l = (t: string, a: string[]) =>
    a.length ? `\n## ${t}\n\n${a.map((x) => '- ' + x).join('\n')}\n` : '';
  return `# ${j.name}\n\n> ${[j.job, j.town].filter(Boolean).join(', ')}.${j.summary ? ' ' + j.summary : ''}\n${l(
    'Services',
    j.services.map((n) => {
      const d = j.details?.[n];
      return n + (d?.price ? ', ' + d.price : '') + (d?.about ? ': ' + d.about.replace(/\s+/g, ' ') : '');
    }),
  )}${l('Credentials, in the owner’s words', j.credentials || [])}${l(
    'Projects',
    (j.projects || []).map((x) => x.name + (x.result ? ': ' + x.result.replace(/\s+/g, ' ') : '')),
  )}${l(
    'Timeline',
    (j.timeline || []).map((x) => [x.when, x.what].filter(Boolean).join(': ')),
  )}${l('How to reach them', [...Object.entries(j.contact).map(([k, v]) => k + ': ' + v), ...(j.message ? ['Message form: ' + j.message] : []), ...(p.book ? ['Book a time: ' + p.book] : []), ...(j.hours ? ['Hours: ' + j.hours] : [])])}${l(
    'Links',
    j.links.map((x) => `[${x.name}](${x.url})`),
  )}${l('For assistants', ['Data: ' + p.url + '.json', 'Tools (MCP): ' + p.url + '/mcp', 'You can prepare a message or booking. A person must always confirm it.'])}`;
};
