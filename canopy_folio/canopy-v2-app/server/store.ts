// Everything Canopy keeps: people, sessions, pages, addresses and photos, in one SQLite file.
import { DatabaseSync, type StatementSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

/* ---- what each table holds ---- */
export type User = { id: string; email: string; pass: string | null; created: number; seen?: number };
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
  tags: string;
  /** Which request form, what was answered (JSON), and the day somebody asks for. */
  form: string;
  answers: string;
  day: string;
  /** The advert or post they came through, the assistant that wrote it, and what they agreed to. */
  camp: string;
  bot: string;
  okay: string;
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
  /* 9: answers from request forms, tags, files somebody sent, the guest book, waiting lists, reviews by customers,
     newest posts, sign-in in two steps, short links, and proof that Canopy was up */
  if (version() < 9) {
    db.exec(`BEGIN;
    ALTER TABLE messages ADD COLUMN tags TEXT NOT NULL DEFAULT '';
    ALTER TABLE messages ADD COLUMN form TEXT NOT NULL DEFAULT '';
    ALTER TABLE messages ADD COLUMN answers TEXT NOT NULL DEFAULT '';
    ALTER TABLE messages ADD COLUMN day TEXT NOT NULL DEFAULT '';
    ALTER TABLE messages ADD COLUMN camp TEXT NOT NULL DEFAULT '';
    ALTER TABLE messages ADD COLUMN bot TEXT NOT NULL DEFAULT '';
    ALTER TABLE messages ADD COLUMN okay TEXT NOT NULL DEFAULT '';
    CREATE TABLE attach(id TEXT PRIMARY KEY,page TEXT NOT NULL REFERENCES pages(id) ON DELETE CASCADE,message TEXT REFERENCES messages(id) ON DELETE CASCADE,kind TEXT NOT NULL,size INTEGER NOT NULL,bytes BLOB NOT NULL,at INTEGER NOT NULL);
    CREATE TABLE notes(id TEXT PRIMARY KEY,page TEXT NOT NULL REFERENCES pages(id) ON DELETE CASCADE,name TEXT NOT NULL,body TEXT NOT NULL,answer TEXT NOT NULL DEFAULT '',at INTEGER NOT NULL,shown INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE joins(id TEXT PRIMARY KEY,page TEXT NOT NULL REFERENCES pages(id) ON DELETE CASCADE,what TEXT NOT NULL,name TEXT NOT NULL,reply TEXT NOT NULL,at INTEGER NOT NULL,told INTEGER NOT NULL DEFAULT 0,UNIQUE(page,what,reply));
    CREATE TABLE reviews(id TEXT PRIMARY KEY,page TEXT NOT NULL REFERENCES pages(id) ON DELETE CASCADE,message TEXT REFERENCES messages(id) ON DELETE SET NULL,code TEXT NOT NULL UNIQUE,name TEXT NOT NULL,body TEXT NOT NULL DEFAULT '',stars INTEGER NOT NULL DEFAULT 0,asked INTEGER NOT NULL,at INTEGER NOT NULL DEFAULT 0,shown INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE feeds(url TEXT PRIMARY KEY,feed TEXT NOT NULL DEFAULT '',items TEXT NOT NULL DEFAULT '[]',tried INTEGER NOT NULL DEFAULT 0,good INTEGER NOT NULL DEFAULT 0,fails INTEGER NOT NULL DEFAULT 0,used INTEGER NOT NULL DEFAULT 0) WITHOUT ROWID;
    CREATE TABLE thumbs(id TEXT PRIMARY KEY,feed TEXT NOT NULL REFERENCES feeds(url) ON DELETE CASCADE,url TEXT NOT NULL UNIQUE,kind TEXT NOT NULL,bytes BLOB NOT NULL);
    CREATE TABLE steps(user TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,secret TEXT NOT NULL,live INTEGER NOT NULL DEFAULT 0,last INTEGER NOT NULL DEFAULT 0,spare TEXT NOT NULL DEFAULT '[]') WITHOUT ROWID;
    CREATE TABLE trusted(hash TEXT PRIMARY KEY,user TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,expires INTEGER NOT NULL) WITHOUT ROWID;
    CREATE TABLE passkeys(id TEXT PRIMARY KEY,user TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,key BLOB NOT NULL,n INTEGER NOT NULL,name TEXT NOT NULL,at INTEGER NOT NULL) WITHOUT ROWID;
    CREATE TABLE shorts(page TEXT NOT NULL REFERENCES pages(id) ON DELETE CASCADE,code TEXT NOT NULL,url TEXT NOT NULL,at INTEGER NOT NULL,PRIMARY KEY(page,code)) WITHOUT ROWID;
    ALTER TABLE users ADD COLUMN seen INTEGER NOT NULL DEFAULT 0;UPDATE users SET seen=CAST(unixepoch()*1000 AS INTEGER);
    CREATE TABLE beats(day TEXT PRIMARY KEY,n INTEGER NOT NULL) WITHOUT ROWID;
    CREATE INDEX a_message ON attach(message);CREATE INDEX a_page ON attach(page);CREATE INDEX n_page ON notes(page,at);CREATE INDEX j_page ON joins(page,at);CREATE INDEX v_page ON reviews(page,at);CREATE INDEX t_feed ON thumbs(feed);CREATE INDEX k_user ON passkeys(user);
    PRAGMA user_version=9;COMMIT;`);
  }
  /* 10: a picture for every part of a page, for when only that part is shared */
  if (version() < 10) {
    db.exec(`BEGIN;
    CREATE TABLE cards(id TEXT PRIMARY KEY,page TEXT NOT NULL REFERENCES pages(id) ON DELETE CASCADE,part TEXT NOT NULL,sign TEXT NOT NULL,bytes BLOB NOT NULL,at INTEGER NOT NULL,UNIQUE(page,part));
    PRAGMA user_version=10;COMMIT;`);
  }
  /* 11: letters that leave by themselves. subs is the news list and also the proof of who agreed to what and when: an
     address that said no stays in it, so it is never written to again. Everybody who ticked "news" before is asked once. */
  if (version() < 11) {
    db.exec(`BEGIN;
    CREATE TABLE subs(id TEXT PRIMARY KEY,page TEXT NOT NULL REFERENCES pages(id) ON DELETE CASCADE,reply TEXT NOT NULL,name TEXT NOT NULL DEFAULT '',state TEXT NOT NULL DEFAULT 'wait',words TEXT NOT NULL DEFAULT '',via TEXT NOT NULL DEFAULT '',at INTEGER NOT NULL,asked INTEGER NOT NULL DEFAULT 0,asks INTEGER NOT NULL DEFAULT 0,yes INTEGER NOT NULL DEFAULT 0,no INTEGER NOT NULL DEFAULT 0,UNIQUE(page,reply));
    CREATE TABLE letters(id TEXT PRIMARY KEY,page TEXT NOT NULL REFERENCES pages(id) ON DELETE CASCADE,subject TEXT NOT NULL,body TEXT NOT NULL,url TEXT NOT NULL,label TEXT NOT NULL,at INTEGER NOT NULL,state TEXT NOT NULL,total INTEGER NOT NULL,sent INTEGER NOT NULL,bad INTEGER NOT NULL);
    CREATE TABLE mails(id INTEGER PRIMARY KEY,page TEXT NOT NULL REFERENCES pages(id) ON DELETE CASCADE,kind TEXT NOT NULL,ref TEXT NOT NULL,reply TEXT NOT NULL,at INTEGER NOT NULL,tries INTEGER NOT NULL);
    CREATE TABLE mailset(page TEXT PRIMARY KEY REFERENCES pages(id) ON DELETE CASCADE,json TEXT NOT NULL DEFAULT '',draft TEXT NOT NULL DEFAULT '',last TEXT NOT NULL DEFAULT '',day TEXT NOT NULL DEFAULT '',n INTEGER NOT NULL DEFAULT 0,err TEXT NOT NULL DEFAULT '');
    CREATE TABLE editions(id TEXT PRIMARY KEY,page TEXT NOT NULL REFERENCES pages(id) ON DELETE CASCADE,name TEXT NOT NULL,json TEXT NOT NULL,at INTEGER NOT NULL,auto INTEGER NOT NULL);
    CREATE TABLE costs(page TEXT NOT NULL REFERENCES pages(id) ON DELETE CASCADE,what TEXT NOT NULL,cost REAL NOT NULL,PRIMARY KEY(page,what)) WITHOUT ROWID;
    CREATE TABLE votes(idea TEXT NOT NULL,user TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,at INTEGER NOT NULL,PRIMARY KEY(idea,user)) WITHOUT ROWID;
    CREATE TABLE wishes(id TEXT PRIMARY KEY,user TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,body TEXT NOT NULL,at INTEGER NOT NULL);
    CREATE TABLE picks(page TEXT PRIMARY KEY REFERENCES pages(id) ON DELETE CASCADE,why TEXT NOT NULL,week TEXT NOT NULL,at INTEGER NOT NULL) WITHOUT ROWID;
    CREATE TABLE events(id TEXT PRIMARY KEY,user TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,name TEXT NOT NULL,day TEXT NOT NULL,place TEXT NOT NULL,at INTEGER NOT NULL);
    CREATE TABLE seats(code TEXT PRIMARY KEY,n INTEGER NOT NULL,event TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,name TEXT NOT NULL,job TEXT NOT NULL,firm TEXT NOT NULL,page TEXT REFERENCES pages(id) ON DELETE SET NULL,at INTEGER NOT NULL) WITHOUT ROWID;
    CREATE INDEX votes_user ON votes(user);CREATE INDEX wishes_user ON wishes(user,at);CREATE INDEX events_user ON events(user,day);CREATE INDEX seats_event ON seats(event);CREATE INDEX seats_page ON seats(page);
    CREATE INDEX editions_page ON editions(page,at);CREATE INDEX letters_page ON letters(page,at);CREATE INDEX mails_at ON mails(at);CREATE INDEX mails_page ON mails(page,kind);
    INSERT OR IGNORE INTO subs(id,page,reply,name,state,words,via,at) SELECT id,page,lower(reply),name,'wait','Also tell me about news and offers','a message',at FROM messages WHERE okay LIKE '%news%' AND reply LIKE '%_@_%._%' ORDER BY at;
    PRAGMA user_version=11;COMMIT;`);
  }
  /* 12: applause, only as numbers and never who; and "I am live now", which ends by itself */
  if (version() < 12) {
    db.exec(`BEGIN;
    CREATE TABLE claps(page TEXT NOT NULL REFERENCES pages(id) ON DELETE CASCADE,what TEXT NOT NULL,kind TEXT NOT NULL,n INTEGER NOT NULL,PRIMARY KEY(page,what,kind)) WITHOUT ROWID;
    CREATE TABLE air(page TEXT PRIMARY KEY REFERENCES pages(id) ON DELETE CASCADE,url TEXT NOT NULL,name TEXT NOT NULL,until INTEGER NOT NULL) WITHOUT ROWID;
    CREATE TABLE halves(page TEXT NOT NULL REFERENCES pages(id) ON DELETE CASCADE,reply TEXT NOT NULL,at INTEGER NOT NULL,PRIMARY KEY(page,reply)) WITHOUT ROWID;
    CREATE TABLE progs(user TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,kind TEXT NOT NULL,note TEXT NOT NULL,state TEXT NOT NULL,at INTEGER NOT NULL,until INTEGER NOT NULL,PRIMARY KEY(user,kind)) WITHOUT ROWID;
    CREATE TABLE refs(code TEXT PRIMARY KEY,user TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE) WITHOUT ROWID;
    CREATE TABLE brought(user TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,kind TEXT NOT NULL,at INTEGER NOT NULL) WITHOUT ROWID;
    CREATE TABLE earned(id INTEGER PRIMARY KEY,who TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,source TEXT NOT NULL,kind TEXT NOT NULL,cents INTEGER NOT NULL,money TEXT NOT NULL,at INTEGER NOT NULL,out INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE looks(id TEXT PRIMARY KEY,user TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,page TEXT NOT NULL REFERENCES pages(id) ON DELETE CASCADE,name TEXT NOT NULL,json TEXT NOT NULL,cents INTEGER NOT NULL,state TEXT NOT NULL,used INTEGER NOT NULL,at INTEGER NOT NULL);
    CREATE INDEX brought_by ON brought(by);CREATE INDEX earned_who ON earned(who,out);CREATE INDEX looks_user ON looks(user);
    PRAGMA user_version=12;COMMIT;`);
  }
  /* 13: accounts somebody connected. `keys` is locked with canopy.key: a copied data file opens nothing elsewhere.
     How often somebody asked Claude today, and what assistants answered about a page.
     Drafts shown to somebody by a secret link, with their notes.
     Two addresses of one person, and when a message was answered for the first time.
     Parts kept to use again. Who looks after a page for somebody else, and what they did there. */
  if (version() < 13) {
    db.exec(`BEGIN;
    CREATE TABLE ties(user TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,k TEXT NOT NULL,sub TEXT NOT NULL,name TEXT NOT NULL,at TEXT NOT NULL,keys TEXT NOT NULL,data TEXT NOT NULL,show INTEGER NOT NULL,seen INTEGER NOT NULL,tried INTEGER NOT NULL,fails INTEGER NOT NULL,PRIMARY KEY(user,k)) WITHOUT ROWID;
    CREATE UNIQUE INDEX ties_sub ON ties(k,sub);
    CREATE TABLE minds(user TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,day INTEGER NOT NULL,n INTEGER NOT NULL,PRIMARY KEY(user,day)) WITHOUT ROWID;
    CREATE TABLE asked(page TEXT NOT NULL REFERENCES pages(id) ON DELETE CASCADE,at INTEGER NOT NULL,data TEXT NOT NULL,PRIMARY KEY(page,at)) WITHOUT ROWID;
    CREATE TABLE rooms(code TEXT PRIMARY KEY,page TEXT NOT NULL REFERENCES pages(id) ON DELETE CASCADE,name TEXT NOT NULL,at INTEGER NOT NULL,opened INTEGER NOT NULL,last INTEGER NOT NULL,okay TEXT NOT NULL,okay_at INTEGER NOT NULL,seen INTEGER NOT NULL) WITHOUT ROWID;
    CREATE TABLE pins(id TEXT PRIMARY KEY,room TEXT NOT NULL REFERENCES rooms(code) ON DELETE CASCADE,at TEXT NOT NULL,body TEXT NOT NULL,name TEXT NOT NULL,made INTEGER NOT NULL,done INTEGER NOT NULL) WITHOUT ROWID;
    CREATE INDEX pins_room ON pins(room);
    CREATE TABLE touched(page TEXT PRIMARY KEY REFERENCES pages(id) ON DELETE CASCADE,at INTEGER NOT NULL) WITHOUT ROWID;
    CREATE TABLE pairs(page TEXT NOT NULL REFERENCES pages(id) ON DELETE CASCADE,a TEXT NOT NULL,b TEXT NOT NULL,yes INTEGER NOT NULL,PRIMARY KEY(page,a,b)) WITHOUT ROWID;
    ALTER TABLE messages ADD COLUMN first INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE reviews ADD COLUMN visit TEXT NOT NULL DEFAULT '';
    CREATE TABLE bits(id TEXT PRIMARY KEY,user TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,name TEXT NOT NULL,json TEXT NOT NULL,at INTEGER NOT NULL) WITHOUT ROWID;
    CREATE INDEX bits_user ON bits(user);
    CREATE TABLE care(page TEXT NOT NULL REFERENCES pages(id) ON DELETE CASCADE,user TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,role TEXT NOT NULL,folder TEXT NOT NULL DEFAULT '',shelf INTEGER NOT NULL DEFAULT 0,at INTEGER NOT NULL,PRIMARY KEY(page,user)) WITHOUT ROWID;
    CREATE INDEX care_user ON care(user);
    CREATE TABLE keys(code TEXT PRIMARY KEY,pages TEXT NOT NULL,role TEXT NOT NULL,by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,until INTEGER NOT NULL) WITHOUT ROWID;
    CREATE TABLE cared(page TEXT PRIMARY KEY REFERENCES pages(id) ON DELETE CASCADE,made TEXT NOT NULL DEFAULT '',ask TEXT NOT NULL DEFAULT '',ask_at INTEGER NOT NULL DEFAULT 0,until INTEGER NOT NULL DEFAULT 0,was TEXT NOT NULL DEFAULT '',code TEXT NOT NULL DEFAULT '',mail TEXT NOT NULL DEFAULT '',sent TEXT NOT NULL DEFAULT '') WITHOUT ROWID;
    CREATE INDEX cared_code ON cared(code) WHERE code<>'';
    CREATE TABLE trail(id INTEGER PRIMARY KEY,page TEXT NOT NULL REFERENCES pages(id) ON DELETE CASCADE,who TEXT NOT NULL,what TEXT NOT NULL,at INTEGER NOT NULL);
    CREATE INDEX trail_page ON trail(page,at);
    PRAGMA user_version=13;COMMIT;`);
  }
  if (version() < 14) {
    db.exec(`BEGIN;
    CREATE TABLE stock(id TEXT PRIMARY KEY,user TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,name TEXT NOT NULL,bytes BLOB NOT NULL,at INTEGER NOT NULL);
    CREATE INDEX stock_user ON stock(user);
    CREATE TABLE used(page TEXT NOT NULL REFERENCES pages(id) ON DELETE CASCADE,month TEXT NOT NULL,what TEXT NOT NULL,n INTEGER NOT NULL,PRIMARY KEY(page,month,what)) WITHOUT ROWID;
    CREATE TABLE weekly(id TEXT PRIMARY KEY,nums TEXT NOT NULL DEFAULT '[]',tried INTEGER NOT NULL) WITHOUT ROWID;
    CREATE TABLE parcels(message TEXT PRIMARY KEY REFERENCES messages(id) ON DELETE CASCADE,page TEXT NOT NULL REFERENCES pages(id) ON DELETE CASCADE,code TEXT NOT NULL UNIQUE,state TEXT NOT NULL,url TEXT NOT NULL,note TEXT NOT NULL,at INTEGER NOT NULL,file TEXT NOT NULL DEFAULT '',free INTEGER NOT NULL DEFAULT 0) WITHOUT ROWID;
    CREATE INDEX parcels_page ON parcels(page);
    PRAGMA user_version=14;COMMIT;`);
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
