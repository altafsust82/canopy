/* The mail sender against a small mail server on this computer. */
import assert from 'node:assert/strict';
import net from 'node:net';
import { test } from 'node:test';
import { letter, post, type Box, type Letter } from '../src/mail.ts';
import { vault } from '../src/vault.ts';

const m: Letter = {
  ...{ to: 'v@v.example', subject: 'Réservé\r\nBcc: x@x.example', text: 'Hi\n.\nthere', html: '<b>Hi</b>' },
  ...{ name: 'Ana "A" <a@a>\r\nX: y', back: 'ana@a.example' },
};
const serve = async (o: { login?: boolean; refuse?: string; mute?: boolean } = {}) => {
  const lines: string[] = [];
  let data = '';
  const s = net.createServer((c) => {
    let body = false,
      got = '',
      step = 0;
    c.on('error', () => {});
    if (!o.mute) c.write('220 hello\r\n');
    else c.end();
    c.on('data', (d) => {
      got += d.toString('latin1');
      for (let i = got.indexOf('\r\n'); i >= 0; i = got.indexOf('\r\n')) {
        const l = got.slice(0, i);
        got = got.slice(i + 2);
        if (body) {
          if (l === '.') {
            body = false;
            c.write('250 taken\r\n');
          } else data += l + '\n';
          continue;
        }
        lines.push(l);
        if (o.refuse && l.startsWith(o.refuse)) c.write('550 no\r\n');
        else if (l.startsWith('EHLO')) c.write(`250-hi\r\n250 AUTH ${o.login ? 'LOGIN' : 'PLAIN LOGIN'}\r\n`);
        else if (l === 'AUTH LOGIN') c.write('334 VXNlcg==\r\n');
        else if (o.login && step < 2 && /^[A-Za-z0-9+/=]+$/.test(l))
          c.write(step++ ? '235 in\r\n' : '334 UGFzcw==\r\n');
        else if (l.startsWith('AUTH PLAIN')) c.write('235 in\r\n');
        else if (l === 'DATA') {
          body = true;
          c.write('354 go\r\n');
        } else c.write('250 ok\r\n');
      }
    });
  });
  await new Promise<void>((ok) => s.listen(0, '127.0.0.1', ok));
  const port = (s.address() as net.AddressInfo).port;
  process.env.CALENDAR_LINK_TEST = `localhost:${port}`;
  const box: Box = { host: 'localhost', port, user: 'me', pass: 'päss', from: 'me@a.example' };
  return { lines, box, data: () => data, stop: () => s.close() };
};

test('a letter carries no line somebody slipped in', () => {
  const l = letter({ host: '', port: 465, user: '', pass: '', from: 'me@a.example' }, m),
    head = l.slice(0, l.indexOf('\r\n\r\n'));
  assert.ok(!/^(Bcc|X):/m.test(head));
  assert.match(head, /^To: <v@v\.example>$/m);
  assert.ok(l.split('\r\n').every((x) => x.length < 200));
});

test('news can be stopped from the mail program, and never says it is automatic', () => {
  const head = (o: Partial<Letter>) =>
    letter({ host: '', port: 465, user: '', pass: '', from: 'me@a.example' }, { ...m, ...o }).split(
      '\r\n\r\n',
    )[0]!;
  assert.match(head({}), /^Auto-Submitted: auto-generated$/m);
  assert.match(head({ how: 'answer' }), /^Auto-Submitted: auto-replied$/m);
  const n = head({ how: 'news', leave: 'https://c.example/news/no/a/b' });
  assert.ok(!n.includes('Auto-Submitted'));
  assert.match(n, /^List-Unsubscribe: <https:\/\/c\.example\/news\/no\/a\/b>$/m);
  assert.match(n, /^List-Unsubscribe-Post: List-Unsubscribe=One-Click$/m);
  assert.ok(!head({ leave: 'http://localhost:1/x' }).includes('One-Click'));
  assert.ok(!head({ leave: 'https://a.example/>\r\nBcc: x' }).includes('List-'));
});

test('signs in both ways and sends', async () => {
  for (const login of [false, true]) {
    const s = await serve({ login });
    await post(s.box, m);
    assert.ok(s.lines.includes('RCPT TO:<v@v.example>'));
    assert.ok(
      s.lines.includes(
        login
          ? Buffer.from('päss').toString('base64')
          : 'AUTH PLAIN ' + Buffer.from('\0me\0päss').toString('base64'),
      ),
    );
    assert.match(s.data(), /Subject: =\?UTF-8\?B\?/);
    s.stop();
  }
});

test('says what went wrong in plain words', async () => {
  for (const [refuse, say] of [
    ['AUTH', /name or password/],
    ['RCPT', /does not take email/],
    ['MAIL', /send from this address/],
  ] as const) {
    const s = await serve({ refuse });
    await assert.rejects(post(s.box, m), say);
    s.stop();
  }
  const s = await serve({ mute: true });
  await assert.rejects(post(s.box, m), /did not answer/);
  s.stop();
  await assert.rejects(post(s.box, { ...m, to: 'a@b.example>\r\nDATA' }), /cannot be used/);
  /* never into the network it runs in, and never a door that is not for mail */
  await assert.rejects(post({ ...s.box, host: 'localhost', port: 465 }, m), /cannot be read/);
  await assert.rejects(post({ ...s.box, host: 'example.com', port: 25 }, m), /465 or 587/);
  delete process.env.CALENDAR_LINK_TEST;
});

test('locked text opens only with its key and in its place', () => {
  const a = vault(Buffer.alloc(32, 1)),
    b = vault(Buffer.alloc(32, 2)),
    x = a.shut('here', 'geheim');
  assert.equal(a.open('here', x), 'geheim');
  assert.equal(a.open('there', x), '');
  assert.equal(b.open('here', x), '');
  assert.equal(a.open('here', 'rubbish'), '');
});
