// Sends one email through a mailbox somebody already has. Only what a booking message needs, and nothing to install.
import { randomBytes } from 'node:crypto';
import net from 'node:net';
import tls from 'node:tls';
import { found, Oops, TEST } from './get.ts';

export type Box = { host: string; port: number; user: string; pass: string; from: string };
export type Letter = {
  to: string;
  subject: string;
  text: string;
  html: string;
  /** Shown as the sender's name. */
  name: string;
  /** Where an answer goes. */
  back: string;
  /** What kind of letter it is, for the programs that carry it. Without this it is an automatic one. */
  how?: 'auto' | 'answer' | 'news';
  /** The address that takes somebody off the list. Mail programs show it as a button. */
  leave?: string;
};
/** A refusal that another try will not change. */
export class Never extends Oops {}

const plain = (v: string) => v.replace(/[\r\n\0]+/g, ' ').trim(),
  /** Any words, safe inside a header line. */
  word = (v: string) => {
    const l: string[] = [];
    let c = '';
    for (const x of plain(v)) {
      if (Buffer.byteLength(c + x) > 42) {
        l.push(c);
        c = '';
      }
      c += x;
    }
    return [...l, c].map((x) => `=?UTF-8?B?${Buffer.from(x).toString('base64')}?=`).join('\r\n ');
  },
  part = (type: string, v: string) =>
    `Content-Type: ${type}; charset=utf-8\r\nContent-Transfer-Encoding: base64\r\n\r\n${Buffer.from(v)
      .toString('base64')
      .replace(/.{76}/g, '$&\r\n')}\r\n`;
export const isAddress = (v: string): boolean =>
  v.length < 200 && /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/.test(v);

export const letter = (b: Box, m: Letter, now = new Date()): string => {
  const edge = 'b' + randomBytes(12).toString('hex');
  return [
    `From: ${word(m.name)} <${b.from}>`,
    `To: <${m.to}>`,
    ...(m.back ? [`Reply-To: <${m.back}>`] : []),
    `Subject: ${word(m.subject)}`,
    `Date: ${now.toUTCString().replace('GMT', '+0000')}`,
    `Message-ID: <${randomBytes(16).toString('hex')}@${b.from.split('@')[1]}>`,
    ...(m.how === 'news'
      ? []
      : ['Auto-Submitted: ' + (m.how === 'answer' ? 'auto-replied' : 'auto-generated')]),
    ...(m.leave && /^https?:\/\/[\w.:/~%?=&-]+$/.test(m.leave)
      ? [
          `List-Unsubscribe: <${m.leave}>`,
          ...(m.leave.startsWith('https:') ? ['List-Unsubscribe-Post: List-Unsubscribe=One-Click'] : []),
        ]
      : []),
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${edge}"`,
    '',
    `--${edge}\r\n${part('text/plain', m.text)}--${edge}\r\n${part('text/html', m.html)}--${edge}--`,
    '',
  ].join('\r\n');
};

/** Talks to the mail server, one line at a time. ca: for tests. */
export const post = async (b: Box, m: Letter, ca?: string): Promise<void> => {
  if (!isAddress(m.to) || !isAddress(b.from) || (m.back && !isAddress(m.back)))
    throw new Never('That email address cannot be used.');
  const test = !!TEST() && `${b.host}:${b.port}` === TEST();
  if (!test && b.port !== 465 && b.port !== 587) throw new Oops('Use port 465 or 587.');
  const ip = test ? '127.0.0.1' : await found(b.host),
    safe = { servername: b.host, minVersion: 'TLSv1.2' as const, ...(ca ? { ca } : {}) };
  let s: net.Socket =
      b.port === 465 ? tls.connect({ host: ip, port: 465, ...safe }) : net.connect(b.port, ip),
    got = '',
    wake: (() => void) | null = null,
    bad: Error | null = null;
  const gone = (e?: Error) => {
      const t = (e as NodeJS.ErrnoException | undefined)?.code || '';
      bad ??=
        e instanceof Oops
          ? e
          : new Oops(
              /CERT|SELF_SIGNED|TLS/.test(t)
                ? 'The mail server could not be trusted.'
                : 'The mail server did not answer.',
            );
      wake?.();
    },
    listen = (x: net.Socket) => {
      x.setTimeout(15000, () => x.destroy(new Oops('The mail server did not answer.')));
      x.on('data', (d: Buffer) => {
        got += d.toString('latin1');
        if (got.length > 65536) x.destroy(new Oops('The mail server did not answer.'));
        wake?.();
      });
      x.on('error', gone);
      x.on('close', () => gone());
    };
  listen(s);
  const answer = async (): Promise<{ code: number; text: string }> => {
      for (;;) {
        const e = /^(\d{3})(?: .*)?\r?\n/m.exec(got);
        if (e) {
          const text = got.slice(0, e.index + e[0].length);
          got = got.slice(e.index + e[0].length);
          return { code: +e[1]!, text };
        }
        if (bad) throw bad;
        await new Promise<void>((ok) => (wake = ok));
        wake = null;
      }
    },
    ask = async (line: string, want: number[], no = 'The mail server refused this message.') => {
      if (line) s.write(line + '\r\n');
      const r = await answer();
      if (want.includes(r.code)) return r.text;
      throw r.code >= 500 && line.startsWith('RCPT')
        ? new Never('This address does not take email.')
        : new Oops(no);
    };
  try {
    await ask('', [220]);
    let can = await ask('EHLO canopy', [250]);
    if (b.port !== 465 && !(test && !/STARTTLS/i.test(can))) {
      await ask('STARTTLS', [220], 'The mail server does not offer a safe connection.');
      const raw = s;
      raw.removeAllListeners();
      got = ''; // nothing said before the safe connection counts
      s = await new Promise<tls.TLSSocket>((ok, no) => {
        const t = tls.connect({ socket: raw, ...safe }, () => {
          t.removeAllListeners('error');
          ok(t);
        });
        raw.on('error', no);
        t.on('error', () => no(new Oops('The mail server could not be trusted.')));
      });
      listen(s);
      can = await ask('EHLO canopy', [250]);
    }
    const no = 'The mail server did not accept the name or password.';
    if (b.user) {
      const w64 = (v: string) => Buffer.from(v).toString('base64');
      if (/AUTH[ =].*PLAIN/i.test(can)) await ask('AUTH PLAIN ' + w64(`\0${b.user}\0${b.pass}`), [235], no);
      else {
        await ask('AUTH LOGIN', [334], no);
        await ask(w64(b.user), [334], no);
        await ask(w64(b.pass), [235], no);
      }
    }
    await ask(`MAIL FROM:<${b.from}>`, [250], 'The mail server does not let you send from this address.');
    await ask(`RCPT TO:<${m.to}>`, [250, 251]);
    await ask('DATA', [354]);
    await ask(letter(b, m).replace(/^\./gm, '..') + '\r\n.', [250]);
    s.write('QUIT\r\n');
  } finally {
    s.removeAllListeners('close');
    s.end();
    setTimeout(() => s.destroy(), 500).unref();
  }
};
