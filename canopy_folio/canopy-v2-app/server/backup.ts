/* One safety copy of the database a day, kept for a week, in storage/backups. A copy is checked before older ones go.
   Copies are locked with storage/canopy.key, so somebody who finds one can read nothing. CANOPY_COPIES names a second folder,
   for example on another disk. To open one: node tools/restore.mjs */
import { backup, DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { pipeline } from 'node:stream/promises';
import { keyFor } from './locker.ts';
const NAME = /^canopy-(\d{4}-\d\d-\d\d)\.(?:db|locked)$/;
/** Locks a file: 12 bytes to begin with, the data, and 16 bytes that prove nothing was changed. */
export const lockFile = async (from: string, to: string) => {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', keyFor('copies'), iv);
  const out = fs.createWriteStream(to, { mode: 0o600 });
  out.write(iv);
  await pipeline(fs.createReadStream(from), c, out, { end: false });
  await new Promise<void>((ok, no) => {
    out.on('error', no);
    out.end(c.getAuthTag(), () => ok());
  });
};
export const openFile = async (from: string, to: string) => {
  const size = fs.statSync(from).size;
  const head = Buffer.alloc(12);
  const tag = Buffer.alloc(16);
  const f = fs.openSync(from, 'r');
  fs.readSync(f, head, 0, 12, 0);
  fs.readSync(f, tag, 0, 16, size - 16);
  fs.closeSync(f);
  const d = createDecipheriv('aes-256-gcm', keyFor('copies'), head, { authTagLength: 16 });
  d.setAuthTag(tag);
  try {
    await pipeline(
      fs.createReadStream(from, { start: 12, end: size - 17 }),
      d,
      fs.createWriteStream(to, { mode: 0o600 }),
    );
  } catch {
    fs.rmSync(to, { force: true });
    throw Error(
      'This copy cannot be opened. It was changed, or storage/canopy.key is not the key it was locked with.',
    );
  }
};
const on = (t: number) => new Date(t).toISOString().slice(0, 10);
export const keep = async (db: DatabaseSync, dir: string, now = Date.now(), second = '') => {
  const to = path.join(dir, 'backups');
  const file = path.join(to, `canopy-${on(now)}.locked`);
  const part = path.join(to, 'open.part');
  if (fs.existsSync(file)) {
    return false;
  }
  fs.mkdirSync(to, { recursive: true });
  fs.rmSync(part, { force: true });
  await backup(db, part);
  const c = new DatabaseSync(part);
  let good;
  try {
    c.exec('PRAGMA journal_mode=DELETE');
    good = c.prepare('PRAGMA quick_check').get()!.quick_check === 'ok';
  } finally {
    c.close();
  }
  if (!good) {
    throw Error('the copy is damaged, so older copies were kept');
  }
  await lockFile(part, file + '.part');
  fs.rmSync(part);
  fs.renameSync(file + '.part', file);
  if (second) {
    fs.mkdirSync(second, { recursive: true });
    /* whole or not at all: nobody finds half a copy under its real name */
    const whole = path.join(second, path.basename(file));
    fs.copyFileSync(file, whole + '.part');
    fs.renameSync(whole + '.part', whole);
  }
  for (const w of second ? [to, second] : [to]) {
    for (const f of fs.readdirSync(w)) {
      const d = f.match(NAME)?.[1];
      if (d && d < on(now - 6 * 864e5)) {
        fs.rmSync(path.join(w, f));
      }
    }
  }
  return true;
};
export const daily = (db: DatabaseSync, dir: string, log: (...a: unknown[]) => void, second = '') => {
  let busy = false;
  const go = async () => {
    if (busy) {
      return;
    }
    busy = true;
    try {
      await keep(db, dir, Date.now(), second);
    } catch (e) {
      log('safety copy failed:', (e as Error).message);
    } finally {
      busy = false;
    }
  };
  void go();
  setInterval(go, 36e5).unref();
};
