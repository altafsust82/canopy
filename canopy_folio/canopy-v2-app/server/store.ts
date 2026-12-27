// Everything Canopy keeps: people, sessions, pages, addresses and photos, in one SQLite file.
import { DatabaseSync, type StatementSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

/* ---- what each table holds ---- */
export type User = { id: string; email: string; pass: string | null; created: number };
export type PageRow = {
  id: string;
  user: string;
  slug: string | null;
  draft: string;
  /** Goes up with every save, so two devices never overwrite each other. */
  rev: number;
  /** The published copy, or null while the page is offline. */
  live: string | null;
  live_at: number | null;
  listed: number;
  find: string;
  card: string | null;
};
/** A page that is online. */
export type LiveRow = PageRow & { slug: string; live: string; live_at: number };
export type Message = {
  id: string;
  page: string;
  name: string;
  reply: string;
  body: string;
  about: string;
  at: number;
  read: number;
  done: number;
  won: number;
  sent: number;
  nudged: number;
  soon: string;
  via: string;
  /** What the owner wrote for themselves, when it should come back, and how far it is. */
  note: string;
  later: number;
  stage: string;
};
type Value = string | number | bigint | null | Uint8Array;
export type Store = ReturnType<typeof open>;

export const open = (dir: string) => {
  fs.mkdirSync(dir, { recursive: true });
  const db = new DatabaseSync(path.join(dir, 'canopy.db'));
  db.exec('PRAGMA journal_mode=WAL;PRAGMA foreign_keys=ON;PRAGMA busy_timeout=3000;PRAGMA secure_delete=ON;');
  const version = () => db.prepare('PRAGMA user_version').get()!.user_version as number;
  if (version() < 1) {
    db.exec(`BEGIN;
    CREATE TABLE users(id TEXT PRIMARY KEY,email TEXT NOT NULL UNIQUE COLLATE NOCASE,pass TEXT,created INTEGER NOT NULL);
    CREATE TABLE sessions(hash TEXT PRIMARY KEY,user TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,expires INTEGER NOT NULL);
    CREATE TABLE identities(provider TEXT NOT NULL,sub TEXT NOT NULL,user TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,PRIMARY KEY(provider,sub));
    CREATE TABLE pages(id TEXT PRIMARY KEY,user TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,slug TEXT UNIQUE,draft TEXT NOT NULL,rev INTEGER NOT NULL DEFAULT 1,live TEXT,live_at INTEGER,listed INTEGER NOT NULL DEFAULT 0,find TEXT NOT NULL DEFAULT '');
    CREATE TABLE slugs(slug TEXT PRIMARY KEY,page TEXT REFERENCES pages(id) ON DELETE SET NULL);
    CREATE TABLE photos(id TEXT PRIMARY KEY,user TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,bytes BLOB NOT NULL,created INTEGER NOT NULL);
    CREATE INDEX s_user ON sessions(user);CREATE INDEX p_user ON photos(user);CREATE INDEX p_listed ON pages(listed,live_at);
    PRAGMA user_version=1;COMMIT;`);
  }
  /* 2: messages from visitors, people who follow a page, and the picture shown when a link is shared */
  if (version() < 2) {
    db.exec(`BEGIN;
    ALTER TABLE pages ADD COLUMN card TEXT;
    CREATE TABLE messages(id TEXT PRIMARY KEY,page TEXT NOT NULL REFERENCES pages(id) ON DELETE CASCADE,name TEXT NOT NULL,reply TEXT NOT NULL,body TEXT NOT NULL,about TEXT NOT NULL DEFAULT '',at INTEGER NOT NULL,read INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE follows(who TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,page TEXT NOT NULL REFERENCES pages(id) ON DELETE CASCADE,at INTEGER NOT NULL,blocked INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(who,page));
    CREATE INDEX m_page ON messages(page,at);CREATE INDEX f_page ON follows(page,at);
    PRAGMA user_version=2;COMMIT;`);
  }
  /* 3: counts of visits and taps (numbers only, never who), answered messages, and reports about a page */
  if (version() < 3) {
    db.exec(`BEGIN;
    CREATE TABLE hits(page TEXT NOT NULL REFERENCES pages(id) ON DELETE CASCADE,day TEXT NOT NULL,kind TEXT NOT NULL,label TEXT NOT NULL DEFAULT '',n INTEGER NOT NULL,PRIMARY KEY(page,day,kind,label)) WITHOUT ROWID;
    CREATE TABLE reports(id TEXT PRIMARY KEY,page TEXT REFERENCES pages(id) ON DELETE CASCADE,why TEXT NOT NULL,note TEXT NOT NULL,at INTEGER NOT NULL);
    ALTER TABLE messages ADD COLUMN done INTEGER NOT NULL DEFAULT 0;
    PRAGMA user_version=3;COMMIT;`);
  }
  /* 4: what a message brought in, written down by the owner, and websites somebody proved are theirs */
  if (version() < 4) {
    db.exec(`BEGIN;
    ALTER TABLE messages ADD COLUMN won REAL NOT NULL DEFAULT 0;
    CREATE TABLE proofs(user TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,site TEXT NOT NULL,at INTEGER NOT NULL,PRIMARY KEY(user,site)) WITHOUT ROWID;
    PRAGMA user_version=4;COMMIT;`);
  }
  /* 5: when the owner answered a message, and how often a follow-up went out */
  if (version() < 5) {
    db.exec(`BEGIN;
    ALTER TABLE messages ADD COLUMN sent INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE messages ADD COLUMN nudged INTEGER NOT NULL DEFAULT 0;
    PRAGMA user_version=5;COMMIT;`);
  }
  /* 6: when a visitor needs it, and which website they came from. Both help to answer the right message first. */
  if (version() < 6) {
    db.exec(`BEGIN;
    ALTER TABLE messages ADD COLUMN soon TEXT NOT NULL DEFAULT '';
    ALTER TABLE messages ADD COLUMN via TEXT NOT NULL DEFAULT '';
    PRAGMA user_version=6;COMMIT;`);
  }
  /* 7: promises to people who moved here, such as a free first year. One for each old page and each account. */
  if (version() < 7) {
    db.exec(`BEGIN;
    CREATE TABLE perks(ref TEXT PRIMARY KEY,code TEXT NOT NULL UNIQUE,user TEXT UNIQUE REFERENCES users(id) ON DELETE CASCADE,at INTEGER NOT NULL) WITHOUT ROWID;
    PRAGMA user_version=7;COMMIT;`);
  }
  /* 8: notes, "later" and stages for messages, answers that are ready, files on a page, and what assistants did */
  if (version() < 8) {
    db.exec(`BEGIN;
    ALTER TABLE messages ADD COLUMN note TEXT NOT NULL DEFAULT '';
    ALTER TABLE messages ADD COLUMN later INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE messages ADD COLUMN stage TEXT NOT NULL DEFAULT '';
    CREATE TABLE ready(id TEXT PRIMARY KEY,page TEXT NOT NULL REFERENCES pages(id) ON DELETE CASCADE,name TEXT NOT NULL,body TEXT NOT NULL,at INTEGER NOT NULL);
    CREATE TABLE files(id TEXT PRIMARY KEY,user TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,kind TEXT NOT NULL,size INTEGER NOT NULL,bytes BLOB NOT NULL,created INTEGER NOT NULL);
    CREATE TABLE calls(id INTEGER PRIMARY KEY,page TEXT NOT NULL REFERENCES pages(id) ON DELETE CASCADE,at INTEGER NOT NULL,who TEXT NOT NULL,tool TEXT NOT NULL,ok INTEGER NOT NULL);
    CREATE INDEX r_page ON ready(page,at);CREATE INDEX f_user ON files(user);CREATE INDEX c_page ON calls(page,at);
    PRAGMA user_version=8;COMMIT;`);
  }
  const c = new Map<string, StatementSync>();
  const q = (s: string) => {
    let p = c.get(s);
    if (!p) {
      c.set(s, (p = db.prepare(s)));
    }
    return p;
  };
  return {
    db,
    get: <T = Record<string, any>>(s: string, ...a: Value[]) => q(s).get(...a) as T | undefined,
    all: <T = Record<string, any>>(s: string, ...a: Value[]) => q(s).all(...a) as T[],
    /** How many: for "SELECT count(*) n". */
    count: (s: string, ...a: Value[]) => q(s).get(...a)!.n as number,
    run: (s: string, ...a: Value[]) => q(s).run(...a),
    tx<T>(f: () => T): T {
      db.exec('BEGIN IMMEDIATE');
      try {
        const r = f();
        db.exec('COMMIT');
        return r;
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
  };
};
