// Reads one calendar address the owner gave. A server that opens addresses for people must never reach its own network,
// so every name is looked up, every answer checked, and the connection goes to exactly that checked address.
import http from 'node:http';
import https from 'node:https';
import type { LookupAddress } from 'node:dns';
import dns from 'node:dns/promises';
import net from 'node:net';
import zlib from 'node:zlib';
import type { Readable } from 'node:stream';

export class Oops extends Error {}
const no4 = new net.BlockList(),
  yes6 = new net.BlockList(),
  no6 = new net.BlockList();
for (const [a, n] of [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24],
  ['192.88.99.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4],
] as const)
  no4.addSubnet(a, n);
yes6.addSubnet('2000::', 3, 'ipv6');
for (const [a, n] of [
  ['2001::', 23],
  ['2001:db8::', 32],
  ['2002::', 16],
  ['3fff::', 20],
] as const)
  no6.addSubnet(a, n, 'ipv6');
export const open = (ip: string): boolean =>
  net.isIPv4(ip) ? !no4.check(ip) : net.isIPv6(ip) && yes6.check(ip, 'ipv6') && !no6.check(ip, 'ipv6');
/* tests only: one local host:port. Never once there is a public address. */
export const TEST = () =>
  process.env.CANOPY_URL || process.env.CALENDAR_URL ? '' : process.env.CALENDAR_LINK_TEST || '';
type Got = { to: URL; text?: undefined } | { text: string; to?: undefined };
type Send = { body?: string; head: Record<string, string>; method?: string; hear?: boolean };
/** What another program answered. */
export type Heard = { code: number; json: unknown };
/** Looks a name up and refuses everything that is not on the open internet. */
export const found = async (host: string): Promise<string> => {
  let l: LookupAddress[];
  try {
    l = await dns.lookup(host, { all: true });
  } catch {
    throw new Oops('That address was not found.');
  }
  if (!l.length || l.some((x) => !open(x.address))) throw new Oops('That address cannot be read from here.');
  return (l.find((x) => x.family === 4) || l[0]!).address;
};
const once = async (u: URL, max: number, ms: number, send?: Send): Promise<Got> => {
  const test = !!TEST() && u.host === TEST(),
    host = u.hostname;
  if (!test) {
    if (
      u.protocol !== 'https:' ||
      u.username ||
      u.password ||
      u.port ||
      net.isIP(host.replace(/^\[|\]$/g, ''))
    )
      throw new Oops('Use the full address, starting with https.');
  }
  const ip = test ? '127.0.0.1' : await found(host);
  return new Promise((ok, no) => {
    const q = (u.protocol === 'https:' ? https : http).request(
      {
        method: send ? send.method || 'POST' : 'GET',
        protocol: u.protocol,
        host: ip,
        ...(test ? {} : { servername: host }),
        port: u.port || undefined,
        path: u.pathname + u.search,
        headers: {
          host: u.host,
          'user-agent': 'CanopyCalendar/1.0',
          accept: 'text/calendar, text/plain;q=0.8',
          'accept-encoding': 'gzip',
          ...(send ? { accept: 'application/json', ...send.head } : {}),
          ...(send?.body === undefined ? {} : { 'content-length': String(Buffer.byteLength(send.body)) }),
        },
        signal: AbortSignal.timeout(ms),
      },
      (r) => {
        const to = r.headers.location,
          code = r.statusCode || 0;
        if (send?.hear) {
          const l: Buffer[] = [],
            s: Readable = r.headers['content-encoding'] === 'gzip' ? r.pipe(zlib.createGunzip()) : r;
          let n = 0;
          s.on('data', (d: Buffer) => {
            n += d.length;
            if (n > max) q.destroy(new Oops('It did not answer.'));
            else l.push(d);
          });
          s.on('end', () => ok({ text: code + ' ' + Buffer.concat(l).toString('utf8') }));
          s.on('error', () => no(new Oops('It did not answer.')));
          return;
        }
        if (send) {
          /* what it says does not matter, only that it took it */
          r.destroy();
          return code >= 200 && code < 300 ? ok({ text: '' }) : no(new Oops(`It answered with ${code}.`));
        }
        if ([301, 302, 303, 307, 308].includes(code) && to) {
          r.resume();
          try {
            return ok({ to: new URL(to, u) });
          } catch {
            return no(new Oops('That address does not work.'));
          }
        }
        if (code !== 200) {
          r.resume();
          return no(
            new Oops(
              [401, 403, 404, 410].includes(code)
                ? 'That calendar address no longer works. Make a new one and paste it here.'
                : 'That calendar did not answer. Try again later.',
            ),
          );
        }
        const s: Readable = r.headers['content-encoding'] === 'gzip' ? r.pipe(zlib.createGunzip()) : r,
          l: Buffer[] = [];
        let n = 0;
        s.on('data', (d: Buffer) => {
          n += d.length;
          if (n > max) return void q.destroy(new Oops('That calendar is too large to read.'));
          l.push(d);
        });
        s.on('end', () => ok({ text: Buffer.concat(l).toString('utf8') }));
        s.on('error', () => no(new Oops('That calendar could not be read.')));
      },
    );
    q.on('error', (e) =>
      no(
        e instanceof Oops
          ? e
          : new Oops(send ? 'It did not answer.' : 'That calendar did not answer. Try again later.'),
      ),
    );
    q.end(send?.body);
  });
};
/** Sends something to an address the owner gave. The same checks, and it is never followed elsewhere. */
export const post = (url: string, body: string, head: Record<string, string>): Promise<unknown> =>
  once(new URL(url), 0, 8000, { body, head });
/** Asks another program something and reads its answer. Never followed elsewhere. */
export const call = async (
  method: string,
  url: string,
  head: Record<string, string>,
  body?: string,
): Promise<Heard> => {
  const r = await once(new URL(url), 5e5, 1e4, {
      ...{ method, head, hear: true },
      ...(body === undefined ? {} : { body }),
    }),
    t = r.text || '';
  let json: unknown = null;
  try {
    json = JSON.parse(t.slice(4));
  } catch {
    /* the number says enough */
  }
  return { code: Number(t.slice(0, 3)), json };
};
export const get = async (url: string, { max = 12e6, ms = 12000 } = {}): Promise<string> => {
  let u = new URL(url);
  for (let i = 0; i < 5; i++) {
    const r = await once(u, max, ms);
    if (!r.to) return r.text;
    u = r.to;
  }
  throw new Oops('That address keeps sending us elsewhere.');
};
