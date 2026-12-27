/* One safety copy of the database a day, kept for a week, in storage/backups. A copy is checked before older ones go. */
import { backup, DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
const NAME = /^canopy-(\d{4}-\d\d-\d\d)\.db$/;
const on = (t: number) => new Date(t).toISOString().slice(0, 10);
export const keep = async (db: DatabaseSync, dir: string, now = Date.now()) => {
  const to = path.join(dir, 'backups');
  const file = path.join(to, `canopy-${on(now)}.db`);
  const part = file + '.part';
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
  fs.renameSync(part, file);
  for (const f of fs.readdirSync(to)) {
    const d = f.match(NAME)?.[1];
    if (d && d < on(now - 6 * 864e5)) {
      fs.rmSync(path.join(to, f));
    }
  }
  return true;
};
export const daily = (db: DatabaseSync, dir: string, log: (...a: unknown[]) => void) => {
  let busy = false;
  const go = async () => {
    if (busy) {
      return;
    }
    busy = true;
    try {
      await keep(db, dir);
    } catch (e) {
      log('safety copy failed:', (e as Error).message);
    } finally {
      busy = false;
    }
  };
  go();
  setInterval(go, 36e5).unref();
};
