// The tables. All start with cal_, so they can live inside another product's file.
import type { DatabaseSync, SQLInputValue, StatementSync } from 'node:sqlite';

const TABLES = `
  CREATE TABLE IF NOT EXISTS cal_calendars(id TEXT PRIMARY KEY,owner TEXT NOT NULL UNIQUE,name TEXT NOT NULL,rules TEXT NOT NULL,feed TEXT NOT NULL UNIQUE,created INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS cal_bookings(id TEXT PRIMARY KEY,cal TEXT NOT NULL REFERENCES cal_calendars(id) ON DELETE CASCADE,secret TEXT NOT NULL UNIQUE,start INTEGER NOT NULL,end INTEGER NOT NULL,type TEXT NOT NULL,kind TEXT NOT NULL,place TEXT NOT NULL,name TEXT NOT NULL,reply TEXT NOT NULL,addr TEXT NOT NULL DEFAULT '',note TEXT NOT NULL DEFAULT '',status TEXT NOT NULL,at INTEGER NOT NULL,seen INTEGER NOT NULL DEFAULT 0);
  CREATE INDEX IF NOT EXISTS cal_b ON cal_bookings(cal,start);
  CREATE TABLE IF NOT EXISTS cal_links(id TEXT PRIMARY KEY,cal TEXT NOT NULL REFERENCES cal_calendars(id) ON DELETE CASCADE,name TEXT NOT NULL,url TEXT NOT NULL,tried INTEGER NOT NULL DEFAULT 0,ok INTEGER NOT NULL DEFAULT 0,err TEXT NOT NULL DEFAULT '');
  CREATE TABLE IF NOT EXISTS cal_away(link TEXT NOT NULL REFERENCES cal_links(id) ON DELETE CASCADE,start INTEGER NOT NULL,end INTEGER NOT NULL);
  CREATE INDEX IF NOT EXISTS cal_a ON cal_away(link,end);
  CREATE TABLE IF NOT EXISTS cal_people(cal TEXT NOT NULL REFERENCES cal_calendars(id) ON DELETE CASCADE,person TEXT NOT NULL,note TEXT NOT NULL,PRIMARY KEY(cal,person));
  CREATE TABLE IF NOT EXISTS cal_wait(id TEXT PRIMARY KEY,cal TEXT NOT NULL REFERENCES cal_calendars(id) ON DELETE CASCADE,type TEXT NOT NULL,staff TEXT NOT NULL,name TEXT NOT NULL,reply TEXT NOT NULL,person TEXT NOT NULL,note TEXT NOT NULL,a TEXT NOT NULL,b TEXT NOT NULL,n INTEGER NOT NULL,at INTEGER NOT NULL,seen INTEGER NOT NULL DEFAULT 0);
  CREATE INDEX IF NOT EXISTS cal_w ON cal_wait(cal,at);
  CREATE TABLE IF NOT EXISTS cal_once(id TEXT PRIMARY KEY,cal TEXT NOT NULL REFERENCES cal_calendars(id) ON DELETE CASCADE,secret TEXT NOT NULL UNIQUE,type TEXT NOT NULL,note TEXT NOT NULL,until INTEGER NOT NULL,at INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS cal_pass(id TEXT PRIMARY KEY,cal TEXT NOT NULL REFERENCES cal_calendars(id) ON DELETE CASCADE,code TEXT NOT NULL,name TEXT NOT NULL,type TEXT NOT NULL,total INTEGER NOT NULL,left INTEGER NOT NULL,until TEXT NOT NULL,at INTEGER NOT NULL,UNIQUE(cal,code));
  CREATE TABLE IF NOT EXISTS cal_code(id TEXT PRIMARY KEY,cal TEXT NOT NULL REFERENCES cal_calendars(id) ON DELETE CASCADE,code TEXT NOT NULL,kind TEXT NOT NULL,sum REAL NOT NULL,type TEXT NOT NULL,until TEXT NOT NULL,most INTEGER NOT NULL,used INTEGER NOT NULL,once INTEGER NOT NULL,at INTEGER NOT NULL,UNIQUE(cal,code));
  CREATE TABLE IF NOT EXISTS cal_poll(id TEXT PRIMARY KEY,cal TEXT NOT NULL REFERENCES cal_calendars(id) ON DELETE CASCADE,link TEXT NOT NULL UNIQUE,title TEXT NOT NULL,mins INTEGER NOT NULL,note TEXT NOT NULL,times TEXT NOT NULL,done INTEGER NOT NULL,at INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS cal_vote(id TEXT PRIMARY KEY,poll TEXT NOT NULL REFERENCES cal_poll(id) ON DELETE CASCADE,secret TEXT NOT NULL,name TEXT NOT NULL,picks TEXT NOT NULL,at INTEGER NOT NULL);
  CREATE INDEX IF NOT EXISTS cal_v ON cal_vote(poll,at);
  CREATE TABLE IF NOT EXISTS cal_crew(id TEXT PRIMARY KEY,cal TEXT NOT NULL REFERENCES cal_calendars(id) ON DELETE CASCADE,person TEXT NOT NULL,secret TEXT NOT NULL UNIQUE,kind TEXT NOT NULL,until INTEGER NOT NULL,at INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS cal_hook(id TEXT PRIMARY KEY,cal TEXT NOT NULL REFERENCES cal_calendars(id) ON DELETE CASCADE,url TEXT NOT NULL,secret TEXT NOT NULL,ok INTEGER NOT NULL DEFAULT 0,err TEXT NOT NULL DEFAULT '',at INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS cal_send(id INTEGER PRIMARY KEY AUTOINCREMENT,hook TEXT NOT NULL REFERENCES cal_hook(id) ON DELETE CASCADE,event TEXT NOT NULL,ref TEXT NOT NULL,at INTEGER NOT NULL,tries INTEGER NOT NULL,next INTEGER NOT NULL);
  CREATE INDEX IF NOT EXISTS cal_n ON cal_send(hook,next);
  CREATE TABLE IF NOT EXISTS cal_reach(cal TEXT PRIMARY KEY REFERENCES cal_calendars(id) ON DELETE CASCADE,data TEXT NOT NULL,locks TEXT NOT NULL,ok INTEGER NOT NULL,err TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS cal_out(id INTEGER PRIMARY KEY AUTOINCREMENT,cal TEXT NOT NULL REFERENCES cal_calendars(id) ON DELETE CASCADE,say TEXT NOT NULL,refs TEXT NOT NULL,at INTEGER NOT NULL,tries INTEGER NOT NULL,next INTEGER NOT NULL);
  CREATE INDEX IF NOT EXISTS cal_o ON cal_out(cal,next);
  CREATE TABLE IF NOT EXISTS cal_sent(cal TEXT NOT NULL,who TEXT NOT NULL,day TEXT NOT NULL,n INTEGER NOT NULL,PRIMARY KEY(cal,who,day)) WITHOUT ROWID;
  CREATE TABLE IF NOT EXISTS cal_refund(id TEXT PRIMARY KEY,cal TEXT NOT NULL REFERENCES cal_calendars(id) ON DELETE CASCADE,ref TEXT NOT NULL,inv TEXT NOT NULL,sum REAL NOT NULL,name TEXT NOT NULL,state TEXT NOT NULL,at INTEGER NOT NULL);
  CREATE INDEX IF NOT EXISTS cal_f ON cal_refund(cal,at);
  CREATE TABLE IF NOT EXISTS cal_half(id TEXT PRIMARY KEY,cal TEXT NOT NULL REFERENCES cal_calendars(id) ON DELETE CASCADE,person TEXT NOT NULL,reply TEXT NOT NULL,name TEXT NOT NULL,type TEXT NOT NULL,lang TEXT NOT NULL,at INTEGER NOT NULL,sent INTEGER NOT NULL DEFAULT 0,UNIQUE(cal,person));
  CREATE TABLE IF NOT EXISTS cal_deal(id TEXT PRIMARY KEY,cal TEXT NOT NULL REFERENCES cal_calendars(id) ON DELETE CASCADE,inv TEXT NOT NULL,pay TEXT NOT NULL,title TEXT NOT NULL,name TEXT NOT NULL,reply TEXT NOT NULL,sum REAL NOT NULL,part INTEGER NOT NULL,state TEXT NOT NULL,note TEXT NOT NULL DEFAULT '',at INTEGER NOT NULL,looked INTEGER NOT NULL DEFAULT 0);
  CREATE INDEX IF NOT EXISTS cal_d ON cal_deal(cal,at);
  CREATE TABLE IF NOT EXISTS cal_part(id TEXT PRIMARY KEY,cal TEXT NOT NULL REFERENCES cal_calendars(id) ON DELETE CASCADE,deal TEXT NOT NULL REFERENCES cal_deal(id) ON DELETE CASCADE,n INTEGER NOT NULL,inv TEXT NOT NULL,pay TEXT NOT NULL,sum REAL NOT NULL,due INTEGER NOT NULL,paid INTEGER NOT NULL DEFAULT 0,looked INTEGER NOT NULL DEFAULT 0,UNIQUE(deal,n));
  CREATE TABLE IF NOT EXISTS cal_pay(cal TEXT PRIMARY KEY REFERENCES cal_calendars(id) ON DELETE CASCADE,lock TEXT NOT NULL,must INTEGER NOT NULL,ok INTEGER NOT NULL,err TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS cal_gift(id TEXT PRIMARY KEY,cal TEXT NOT NULL REFERENCES cal_calendars(id) ON DELETE CASCADE,code TEXT NOT NULL,secret TEXT NOT NULL UNIQUE,link TEXT NOT NULL,sum REAL NOT NULL,left REAL NOT NULL,who TEXT NOT NULL,reply TEXT NOT NULL,name TEXT NOT NULL,words TEXT NOT NULL,lang TEXT NOT NULL,until TEXT NOT NULL,at INTEGER NOT NULL,state TEXT NOT NULL,inv TEXT NOT NULL DEFAULT '',pay TEXT NOT NULL DEFAULT '',total REAL NOT NULL DEFAULT 0,looked INTEGER NOT NULL DEFAULT 0,settled INTEGER NOT NULL DEFAULT 0,UNIQUE(cal,code));`;

/* what came later. A file from an older version gets these columns the first time it is opened. */
const LATER: Record<string, Record<string, string>> = {
  cal_bookings: {
    paid: 'REAL NOT NULL DEFAULT 0',
    room: "TEXT NOT NULL DEFAULT ''",
    staff: "TEXT NOT NULL DEFAULT ''",
    n: 'INTEGER NOT NULL DEFAULT 1',
    price: 'REAL NOT NULL DEFAULT 0',
    more: "TEXT NOT NULL DEFAULT ''",
    series: "TEXT NOT NULL DEFAULT ''",
    mark: "TEXT NOT NULL DEFAULT ''",
    pass: "TEXT NOT NULL DEFAULT ''",
    person: "TEXT NOT NULL DEFAULT ''",
    told: 'INTEGER NOT NULL DEFAULT 0',
    code: "TEXT NOT NULL DEFAULT ''",
    hinted: 'INTEGER NOT NULL DEFAULT 0',
    lang: "TEXT NOT NULL DEFAULT ''",
    link: "TEXT NOT NULL DEFAULT ''",
    nudged: 'INTEGER NOT NULL DEFAULT 0',
    inv: "TEXT NOT NULL DEFAULT ''",
    pay: "TEXT NOT NULL DEFAULT ''",
    total: 'REAL NOT NULL DEFAULT 0',
    due: 'INTEGER NOT NULL DEFAULT 0',
    settled: 'INTEGER NOT NULL DEFAULT 0',
    looked: 'INTEGER NOT NULL DEFAULT 0',
    /* this payment was already taken off a later proposal */
    used: 'INTEGER NOT NULL DEFAULT 0',
    gift: "TEXT NOT NULL DEFAULT ''",
    gsum: 'REAL NOT NULL DEFAULT 0',
    camp: "TEXT NOT NULL DEFAULT ''",
    via: "TEXT NOT NULL DEFAULT ''",
    tab: "TEXT NOT NULL DEFAULT ''",
    dep: 'REAL NOT NULL DEFAULT 0',
    back: 'REAL NOT NULL DEFAULT 0',
  },
  cal_half: { hinted: 'INTEGER NOT NULL DEFAULT 0' },
  /* how many days a proposal holds */
  cal_deal: { days: 'INTEGER NOT NULL DEFAULT 30' },
  cal_pay: { part: 'INTEGER NOT NULL DEFAULT 100' },
  cal_links: { staff: "TEXT NOT NULL DEFAULT ''" },
};

/** One person, however they wrote their email or number. */
export const personOf = (reply: string): string =>
  reply.includes('@') ? reply.trim().toLowerCase() : reply.replace(/\D/g, '').replace(/^00/, '');

export const store = (db: DatabaseSync) => {
  db.exec(TABLES);
  for (const [table, cols] of Object.entries(LATER)) {
    const has = new Set(
      db
        .prepare(`PRAGMA table_info(${table})`)
        .all()
        .map((c) => c.name),
    );
    for (const [name, type] of Object.entries(cols))
      if (!has.has(name)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${name} ${type}`);
    if (table === 'cal_bookings' && !has.has('person')) {
      const set = db.prepare('UPDATE cal_bookings SET person=? WHERE id=?');
      for (const b of db.prepare("SELECT id,reply FROM cal_bookings WHERE kind<>''").all())
        set.run(personOf(String(b.reply)), b.id as string);
    }
  }
  db.exec(`CREATE INDEX IF NOT EXISTS cal_r ON cal_bookings(room) WHERE room<>'';
    CREATE INDEX IF NOT EXISTS cal_s ON cal_bookings(series) WHERE series<>'';
    CREATE INDEX IF NOT EXISTS cal_p ON cal_bookings(cal,person);
    CREATE INDEX IF NOT EXISTS cal_i ON cal_bookings(cal,inv) WHERE inv<>''`);

  const kept = new Map<string, StatementSync>(),
    say = (s: string) => {
      let p = kept.get(s);
      if (!p) kept.set(s, (p = db.prepare(s)));
      return p;
    };
  return {
    get: <T>(s: string, ...a: SQLInputValue[]) => say(s).get(...a) as T | undefined,
    all: <T>(s: string, ...a: SQLInputValue[]) => say(s).all(...a) as T[],
    run: (s: string, ...a: SQLInputValue[]) => say(s).run(...a),
    /** How many. */
    count: (s: string, ...a: SQLInputValue[]) => Number(say(s).get(...a)?.n ?? 0),
    /** All of it or nothing, and nobody else in between. */
    safe: <T>(f: () => T): T => {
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
export type Store = ReturnType<typeof store>;
