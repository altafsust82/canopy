/* Canopy itself. Started by server.mjs. */
import http from 'node:http';
import { daily } from './backup.ts';
import { HOME, LOCAL, base, env, host, log, phone, port, secure, store } from './settings.ts';
import { No, here, json, near, seen } from './web.ts';
import { counts, oidc, posts, s, ties } from './kept.ts';
import { route } from './route.ts';
import { tick } from './letters.ts';
import { tidyEvents } from './club.ts';

const server = http.createServer((q, r) => {
  here
    .run(seen(q), () => route(q, r))
    .catch((e: any) => {
      if (e.busy) {
        e = new No(503, 'Canopy is busy. Try again in a moment.');
      }
      const no = e instanceof No || e instanceof URIError || e.code === 'ERR_INVALID_URL';
      if (!no) {
        log(q.method, q.url!.split('?')[0], e.stack);
      }
      if (r.headersSent) {
        r.destroy();
        return;
      }
      json(q, r, e instanceof No ? e.code : no ? 400 : 500, {
        error: e instanceof No ? e.message : 'Something went wrong here. Try again.',
        at: e.more,
      });
    });
});

if (env.CANOPY_URL && !secure && !LOCAL.test(HOME.host)) {
  console.log(
    'CANOPY_URL must start with https:// so passwords are never sent in the open. Canopy did not start.',
  );
  process.exit(1);
}

daily(s.db, store, log, env.CANOPY_COPIES || '');

/* proof that Canopy was up: one mark a minute. /status shows it. */
const beat = () => {
  try {
    s.run(
      'INSERT INTO beats VALUES(?,1) ON CONFLICT(day) DO UPDATE SET n=n+1',
      new Date().toISOString().slice(0, 10),
    );
  } catch (e) {
    log('no mark this minute:', (e as Error).message);
  }
};
beat();
setInterval(beat, 6e4).unref();
/* letters that are due, and what was left over when Canopy stopped */
setTimeout(tick, 5e3).unref();
setInterval(tick, 6e4).unref();

/* once an hour: files nobody sent, old channels and old "trust this browser" marks go */
setInterval(() => {
  try {
    s.run('DELETE FROM attach WHERE message IS NULL AND at<?', Date.now() - 36e5);
    s.run('DELETE FROM trusted WHERE expires<?', Date.now());
    s.run('DELETE FROM halves WHERE at<?', Date.now() - 7 * 864e5);
    posts.sweep();
    tidyEvents();
    void ties.sweep();
    void counts.next();
  } catch (e) {
    log('cleaning up failed:', (e as Error).message);
  }
}, 36e5).unref();

server.maxConnections = 2000;

process.on('unhandledRejection', (e: any) => log('left over:', e?.stack || e));

/* long enough for a 10 MB file from a slow phone */
server.requestTimeout = 12e4;

server.headersTimeout = 1e4;

server.on('error', (e: NodeJS.ErrnoException) => {
  console.log(e.code === 'EADDRINUSE' ? `Canopy is already running at ${base}` : e.message);
  process.exit(1);
});

server.listen(port, host, () =>
  console.log(
    `Canopy is running at ${base}\n${
      phone
        ? near()
            .map((x) => `On your phone: http://${x.ip}:${port}\n`)
            .join('') + `QR code: ${base}/phone\n`
        : ''
    }${oidc.list.length ? 'Sign-in with: ' + oidc.list.map((x) => x.name).join(', ') : 'Google sign-in is off. See server/README.md to turn it on.'}\nClose this window to stop it.`,
  ),
);

for (const x of ['SIGINT', 'SIGTERM']) {
  process.on(x, () => {
    server.close();
    server.closeAllConnections();
    s.db.close();
    process.exit(0);
  });
}
