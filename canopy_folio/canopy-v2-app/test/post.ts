/* A small mail server on this computer. It keeps what it gets and sends nothing on. */
import net from 'node:net';
import { after } from 'node:test';

export type Got = { to: string; head: string; text: string; html: string };
const word = (v: string) =>
  v
    .replace(/\?=\s*=\?/g, '?==?')
    .replace(/=\?UTF-8\?B\?([^?]*)\?=/gi, (_, b) => Buffer.from(b, 'base64').toString());

export const post = async () => {
  const mails: Got[] = [];
  let refuse = '';
  const s = net.createServer((c) => {
    let body: string[] | null = null;
    let got = '';
    let to = '';
    c.on('error', () => {});
    c.write('220 hello\r\n');
    c.on('data', (d) => {
      got += d.toString('latin1');
      for (let i = got.indexOf('\r\n'); i >= 0; i = got.indexOf('\r\n')) {
        const l = got.slice(0, i);
        got = got.slice(i + 2);
        if (body) {
          if (l !== '.') {
            body.push(l);
            continue;
          }
          const all = body.join('\n');
          const at = all.indexOf('\n\n');
          const parts = [...all.matchAll(/base64\n(?:[\w-]+:.*\n)*\n([A-Za-z0-9+/=\n]+)/g)].map((x) =>
            Buffer.from(x[1]!.replace(/\n/g, ''), 'base64').toString(),
          );
          mails.push({ to, head: word(all.slice(0, at)), text: parts[0] || '', html: parts[1] || '' });
          body = null;
          c.write('250 taken\r\n');
        } else if (l.startsWith('EHLO')) c.write('250-hi\r\n250 AUTH PLAIN LOGIN\r\n');
        else if (l.startsWith('AUTH')) c.write('235 in\r\n');
        else if (l.startsWith('RCPT')) {
          to = l.slice(l.indexOf('<') + 1, l.indexOf('>'));
          c.write(refuse && to.startsWith(refuse) ? '550 nobody\r\n' : '250 ok\r\n');
        } else if (l === 'DATA') {
          body = [];
          c.write('354 go\r\n');
        } else c.write('250 ok\r\n');
      }
    });
  });
  await new Promise<void>((ok) => s.listen(0, '127.0.0.1', ok));
  after(() => s.close());
  const port = (s.address() as net.AddressInfo).port;
  return {
    mails,
    refuse: (v: string) => (refuse = v),
    env: {
      CALENDAR_LINK_TEST: `localhost:${port}`,
      CANOPY_MAIL: `smtp://me:pw@localhost:${port}`,
      CANOPY_MAIL_FROM: 'hello@canopy.example',
    },
    /** Waits until this many letters came, or says which did. */
    async until(n: number) {
      for (let i = 0; i < 100 && mails.length < n; i++) await new Promise((r) => setTimeout(r, 50));
      if (mails.length < n) throw Error(`only ${mails.length} of ${n}: ` + mails.map((x) => x.to).join());
      return mails;
    },
  };
};
