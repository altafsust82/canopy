/* The card for the wallet of a phone. The certificates are made here and are worth nothing elsewhere. */
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { owner, start } from './home.ts';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'canopy-card-'));
after(() => fs.rmSync(dir, { recursive: true, force: true }));
const no = spawnSync('openssl', ['version']).status !== 0 && 'openssl is not on this computer';
/** What is inside a ZIP, read from its list at the end. */
const parts = async (b: Uint8Array<ArrayBuffer>) => {
  const { zip } = await import('../src/zip.ts');
  const o = new Map<string, Buffer>();
  for (const e of await zip(new Blob([b]))) o.set(e.name, Buffer.from(await (await e.open()).arrayBuffer()));
  return o;
};
const D = { name: 'Zoë Moor', job: 'Potter', about: 'person', town: 'Leeds', look: 'photo', list: true };

test('Apple gets a signed card, Google a signed link', { skip: no }, async () => {
  const ssl = (...a: string[]) => execFileSync('openssl', a, { cwd: dir, stdio: 'pipe' });
  for (const n of ['pass', 'wwdr'])
    ssl(
      ...`req -x509 -newkey rsa:2048 -nodes -keyout ${n}.key -out ${n}.pem -days 30 -subj /CN=${n}/O=Test`.split(
        ' ',
      ),
    );
  const g = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  fs.writeFileSync(
    path.join(dir, 'g.json'),
    JSON.stringify({
      client_email: 'card@x.example',
      private_key_id: 'k1',
      private_key: g.privateKey.export({ type: 'pkcs8', format: 'pem' }),
    }),
  );
  const { wallet } = await import('../server/wallet.ts');
  const said: unknown[] = [];
  const w = wallet(
    {
      ...{
        APPLE_PASS_ID: 'pass.x',
        APPLE_TEAM_ID: 'T1',
        APPLE_PASS_CERT: 'pass.pem',
        APPLE_PASS_KEY: 'pass.key',
      },
      ...{ APPLE_WWDR: 'wwdr.pem', GOOGLE_WALLET_ISSUER: '338', GOOGLE_WALLET_KEY: 'g.json' },
    },
    dir,
    (...a) => said.push(a),
  );
  assert.deepEqual([w.list, said], [['apple', 'google'], []]);
  const card = {
    id: 'abc123',
    name: D.name,
    work: 'Potter',
    town: 'Leeds',
    url: 'https://canopy.example/zoe',
  };
  const f = await parts(new Uint8Array(w.apple!(card)));
  const pass = JSON.parse(f.get('pass.json')!.toString());
  assert.equal(pass.generic.primaryFields[0].value, 'Zoë Moor');
  assert.equal(pass.barcodes[0].message, card.url);
  const list = JSON.parse(f.get('manifest.json')!.toString());
  for (const [n, sum] of Object.entries(list))
    assert.equal(crypto.createHash('sha1').update(f.get(n)!).digest('hex'), sum, n);
  assert.deepEqual(Object.keys(list).length + 2, f.size);
  /* another program agrees with the signature, and not once a letter is changed */
  fs.writeFileSync(path.join(dir, 'sig'), f.get('signature')!);
  fs.writeFileSync(path.join(dir, 'list'), f.get('manifest.json')!);
  const check = () =>
    spawnSync(
      'openssl',
      'smime -verify -binary -inform DER -in sig -content list -CAfile pass.pem -purpose any'.split(' '),
      { cwd: dir, encoding: 'utf8' },
    );
  assert.match(check().stderr, /Verification successful/i);
  fs.appendFileSync(path.join(dir, 'list'), ' ');
  assert.notEqual(check().status, 0);

  const [h, p, s] = new URL(w.google!(card)).pathname.split('/').at(-1)!.split('.') as [
    string,
    string,
    string,
  ];
  assert.ok(crypto.verify('sha256', Buffer.from(h + '.' + p), g.publicKey, Buffer.from(s, 'base64url')));
  const o = JSON.parse(Buffer.from(p, 'base64url').toString());
  assert.deepEqual(
    [o.aud, o.typ, o.payload.genericObjects[0].id, o.payload.genericObjects[0].header.defaultValue.value],
    ['google', 'savetowallet', '338.abc123', 'Zoë Moor'],
  );

  /* a wrong key switches it off and says why, and Canopy still starts */
  const bad = wallet(
    {
      ...{
        APPLE_PASS_ID: 'pass.x',
        APPLE_TEAM_ID: 'T1',
        APPLE_PASS_CERT: 'pass.pem',
        APPLE_PASS_KEY: 'wwdr.key',
      },
      ...{ APPLE_WWDR: 'wwdr.pem', GOOGLE_WALLET_ISSUER: '338', GOOGLE_WALLET_KEY: '../missing.json' },
    },
    dir,
    (...a) => said.push(a),
  );
  assert.deepEqual([bad.list, said.length], [[], 2]);
});

test('without an account nothing is offered', async () => {
  const home = await start();
  const zoe = home.browser();
  assert.equal((await zoe('GET', '/api/wallet/apple')).s, 401);
  await owner(zoe, D, 'zoe');
  assert.equal((await zoe('GET', '/api/me')).o.cards, undefined);
  assert.equal((await zoe('GET', '/api/wallet/apple')).s, 404);
});
