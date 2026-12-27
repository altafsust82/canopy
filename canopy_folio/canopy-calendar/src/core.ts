// What the visitor's side and the owner's side both need: whose calendar, what is taken, and what fits.
import { createHash, randomBytes } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { read } from './away.ts';
import { personOf, store } from './db.ts';
import { get as fetched, Oops } from './get.ts';
import { full } from './rules.ts';
import { busyOf, rulesOf, slotAt, slots, teamOf, type Fit, type Slot } from './slots.ts';
import { addDays, local, moment } from './time.ts';
import {
  No,
  type Booking,
  type CalendarRow,
  type Ice,
  type More,
  type Owner,
  type Person,
  type Rules,
  type Taken,
  type Visit,
} from './types.ts';

export const DAY = 864e5;
export const id = (n = 16): string => randomBytes(n).toString('hex');
export const sha = (t: string): string => createHash('sha256').update(t).digest('hex');
export const PLACE = {
  here: 'At their place',
  yours: 'They come to you',
  phone: 'By phone',
  online: 'Online',
};

export type Options = {
  db: DatabaseSync;
  find(name: string | null, owner?: string): Owner | null | undefined;
  /** Multiplies every limit on how often something can be tried. */
  limit?: number;
  home?: string;
  ice?: Ice[];
  fetch?(url: string): Promise<string>;
};
/** A booking with the calendar it is in. */
export type Known = Booking & { owner: string; rules: string };
type Link = {
  id: string;
  cal: string;
  name: string;
  url: string;
  tried: number;
  ok: number;
  err: string;
  staff: string;
};

export const isPhone = (v: string): boolean => {
  const digits = v.replace(/\D/g, '').length;
  return /^[+\d\s().-]+$/.test(v) && digits > 6 && digits < 16;
};
export const isMail = (v: string): boolean => /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/.test(v);
export const moreOf = (b: Pick<Booking, 'more'>): More =>
  b.more ? (JSON.parse(b.more) as More) : { answers: [], extras: [] };
/** A start time years away is a mistake or an attack. */
export const soonish = (t: number): boolean =>
  Number.isSafeInteger(t) && Math.abs(t - Date.now()) < 800 * DAY;

export const core = ({ db, find, limit = 1, home = 'Canopy', ice = [], fetch = fetched }: Options) => {
  const S = store(db),
    { get, all, run, safe, count } = S;

  const hits = new Map<string, number[]>();
  const slow = (k: string, n: number, min: number) => {
    const t = Date.now(),
      l = (hits.get(k) || []).filter((x) => t - x < min * 6e4);
    if (l.length >= n * limit) throw new No(429, 'Too many tries. Wait a while, then try again.');
    l.push(t);
    hits.set(k, l);
    if (hits.size > 5000) for (const [h, v] of hits) if (t - (v.at(-1) ?? 0) > 36e5) hits.delete(h);
  };

  const read1 = new Map<string, Rules>();
  /** The settings of a calendar. Reading the same text twice gives the same object: never change it. */
  const rules = (c: { rules: string }): Rules => {
    let r = read1.get(c.rules);
    if (!r) {
      if (read1.size > 300) read1.clear();
      read1.set(c.rules, (r = full(c.rules)));
    }
    return r;
  };
  const mine = (owner: string) => get<CalendarRow>('SELECT * FROM cal_calendars WHERE owner=?', owner);
  const must = (owner: string): CalendarRow => {
    const c = mine(owner);
    if (!c) throw new No(400, 'Start your calendar first.');
    return c;
  };
  const whoOf = (owner: string) => find(null, owner) || null;

  /** Whose calendar may this visitor see? Only one that is switched on. */
  const open = (who: unknown): { w: Owner; c: CalendarRow; r: Rules } => {
    const w = typeof who === 'string' ? find(who) : null,
      c = w?.owner ? mine(w.owner) : undefined,
      r = c && rules(c);
    if (!w || !c || !r?.on) throw new No(404, 'This calendar is not open for bookings.');
    return { w, c, r };
  };

  /** The booking behind a private link. "one" chooses another visit of the same series. */
  const byKey = (t: unknown, one?: unknown): Known => {
    const Q = 'SELECT b.*,c.owner,c.rules FROM cal_bookings b JOIN cal_calendars c ON c.id=b.cal WHERE ',
      b = typeof t === 'string' && t.length === 48 ? get<Known>(Q + 'b.secret=?', sha(t)) : undefined,
      x =
        b && typeof one === 'string' && one && one !== b.id
          ? b.series
            ? get<Known>(Q + 'b.id=? AND b.series=? AND b.cal=?', one, b.series, b.cal)
            : undefined
          : b;
    if (!x) throw new No(404, 'This booking was not found.');
    return x;
  };

  /* ---- what is taken ---- */
  const gapOf = (r: Rules, type: string) => r.types.find((t) => t.id === type)?.gap ?? 0;
  const booked = (c: CalendarRow, a: number, b: number, not = ''): Taken[] => {
    const r = rules(c);
    return all<Taken & { type: string }>(
      "SELECT start,end,staff,type,n FROM cal_bookings WHERE cal=? AND status<>'off' AND id<>? AND end>? AND start<?",
      c.id,
      not,
      a,
      b,
    ).map((x) => ({ ...x, gap: x.type ? gapOf(r, x.type) : 0 }));
  };
  const away = (c: CalendarRow, a: number, b: number) =>
    all<{ start: number; end: number; staff: string }>(
      'SELECT a.start,a.end,l.staff FROM cal_away a JOIN cal_links l ON l.id=a.link WHERE l.cal=? AND a.end>? AND a.start<? ORDER BY a.start',
      c.id,
      a,
      b,
    );
  const busy = (c: CalendarRow, a: number, b: number, not?: string): Taken[] => [
    ...booked(c, a, b, not),
    ...away(c, a, b),
  ];

  type Want = { type: Fit & Partial<Visit>; staff?: string; n?: number; not?: string };
  /* a limit for each week looks at the whole week, so the range is a week wider on both sides */
  const wide = (r: Rules) => (r.weekMax ? 9 : 2) * DAY;
  const team = (r: Rules, w: Want) => teamOf(r, { staff: w.type.staff || [] }, w.staff);
  /** Every free start time from a day on, whoever it is with, with the most places left. */
  const times = (c: CalendarRow, r: Rules, w: Want, from: string, days: number, now = Date.now()): Slot[] => {
    const a = Date.parse(from + 'T00:00:00Z'),
      l = busy(c, a - wide(r), a + days * DAY + wide(r), w.not),
      best = new Map<number, Slot>();
    for (const p of team(r, w))
      for (const s of slots({
        rules: rulesOf(r, p),
        type: w.type,
        busy: busyOf(l, p),
        from,
        days,
        now,
        ...(w.n ? { n: w.n } : {}),
      })) {
        const had = best.get(s.t);
        if (!had || s.left > had.left) best.set(s.t, s);
      }
    return [...best.values()].sort((x, y) => x.t - y.t);
  };
  /** Who takes this time: the class that already has people in it, otherwise whoever has least to do that day. */
  const place = (c: CalendarRow, r: Rules, w: Want, start: number): { staff: string } | null => {
    if (!soonish(start)) return null;
    const l = busy(c, start - wide(r), start + wide(r), w.not),
      day = local(r.tz, start).date,
      can = team(r, w).flatMap((p) => {
        const mineToo = busyOf(l, p),
          s = slotAt({
            rules: rulesOf(r, p),
            type: w.type,
            busy: mineToo,
            start,
            ...(w.n ? { n: w.n } : {}),
          });
        return s
          ? [
              {
                staff: p?.id || '',
                joined: s.joined,
                load: p
                  ? mineToo.filter((x) => x.type && x.staff === p.id && local(r.tz, x.start).date === day)
                      .length
                  : 0,
              },
            ]
          : [];
      });
    can.sort((x, y) => Number(y.joined) - Number(x.joined) || x.load - y.load);
    return can[0] || null;
  };
  /** Does the owner's own entry run into something? Opening hours do not matter here. */
  const clash = (
    c: CalendarRow,
    a: number,
    b: number,
    staff: string,
    o: { not?: string; type?: Visit; n?: number } = {},
  ): boolean => {
    let used = 0;
    for (const x of booked(c, a, b, o.not)) {
      if (staff && x.staff && x.staff !== staff) continue;
      if (o.type && o.type.seats > 1 && x.type === o.type.id && x.start === a && x.end === b)
        used += x.n ?? 1;
      else return true;
    }
    return !!o.type && o.type.seats > 1 && used + (o.n ?? 1) > o.type.seats;
  };
  const personIn = (r: Rules, staff: string): Person | undefined => r.staff.find((p) => p.id === staff);
  /** The same clock time some weeks on, also when the clocks change in between. */
  const weeksOn = (r: Rules, start: number, weeks: number): number => {
    const l = local(r.tz, start);
    return moment(r.tz, addDays(l.date, weeks * 7), l.min);
  };

  /* ---- writing ---- */
  type Fresh = Pick<Booking, 'start' | 'end' | 'name' | 'status'> & Partial<Booking>;
  /** Writes one booking down and gives back the key of its private link. */
  const write = (c: CalendarRow, b: Fresh): { key: string; id: string } => {
    const key = id(24),
      k = id();
    run(
      `INSERT INTO cal_bookings(id,cal,secret,start,end,type,kind,place,name,reply,addr,note,status,at,seen,staff,n,price,more,series,pass,person)
       VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      k,
      c.id,
      sha(key),
      b.start,
      b.end,
      b.type || '',
      b.kind || '',
      b.place || '',
      b.name,
      b.reply || '',
      b.addr || '',
      b.note || '',
      b.status,
      Date.now(),
      b.seen || 0,
      b.staff || '',
      b.n || 1,
      b.price || 0,
      b.more || '',
      b.series || '',
      b.pass || '',
      personOf(b.reply || '') || (b.kind ? 'name:' + b.name.toLowerCase() : ''),
    );
    return { key, id: k };
  };
  /** Cancels, and gives a visit paid with a pass back to it. */
  const drop = (b: Booking, seen: 0 | 1) => {
    if (b.status === 'off') return;
    run("UPDATE cal_bookings SET status='off',seen=? WHERE id=?", seen, b.id);
    if (b.pass) run('UPDATE cal_pass SET left=min(total,left+?) WHERE id=?', b.n, b.pass);
  };

  /* ---- the video room: the guest and the owner have different addresses for it ---- */
  const roomOf = (b: Pick<Booking, 'id' | 'room'>): string => {
    if (!b.room) {
      b.room = id();
      run('UPDATE cal_bookings SET room=? WHERE id=?', b.room, b.id);
    }
    return b.room;
  };
  const hostKey = (b: Pick<Booking, 'cal' | 'room'>) => sha('host' + b.cal + b.room).slice(0, 32);
  const video = (r: Rules, b: Pick<Booking, 'place'>) => b.place === 'online' && r.video;

  /* ---- the owner's other calendars: read again when somebody looks for a time, never in the background.
     A calendar that does not answer keeps its last known times. ---- */
  const near = new Map<string, { t: number; v: string; r: string }>();
  const going = new Map<string, Promise<unknown>>();
  const pull = (l: Link): Promise<unknown> => {
    const had = going.get(l.id);
    if (had) return had;
    const p = (async () => {
      const t = Date.now();
      try {
        const c = get<{ rules: string }>('SELECT rules FROM cal_calendars WHERE id=?', l.cal),
          x = read(await fetch(l.url), { home: c ? rules(c).tz : 'UTC' });
        if (!x) throw new Oops('That address does not lead to a calendar.');
        if (!get('SELECT 1 FROM cal_links WHERE id=?', l.id)) return;
        safe(() => {
          run('DELETE FROM cal_away WHERE link=?', l.id);
          for (const [a, b] of x.busy) run('INSERT INTO cal_away VALUES(?,?,?)', l.id, a, b);
          run("UPDATE cal_links SET tried=?,ok=?,err='' WHERE id=?", t, t, l.id);
        });
        near.delete(l.cal);
      } catch (e) {
        run(
          'UPDATE cal_links SET tried=?,err=? WHERE id=?',
          t,
          e instanceof Oops ? e.message : 'That calendar could not be read.',
          l.id,
        );
        throw e;
      }
    })().finally(() => going.delete(l.id));
    p.catch(() => {});
    going.set(l.id, p);
    return p;
  };
  const refresh = async (c: CalendarRow, age: number, ms: number): Promise<void> => {
    const l = all<Link>('SELECT * FROM cal_links WHERE cal=? AND tried<?', c.id, Date.now() - age);
    if (l.length)
      await Promise.race([
        Promise.allSettled(l.map(pull)),
        new Promise((r) => {
          setTimeout(r, ms).unref();
        }),
      ]);
  };

  return {
    ...{ get, all, run, safe, count, slow, rules, mine, must, open, byKey, whoOf },
    ...{
      away,
      busy,
      team: (r: Rules, t: Visit) => teamOf(r, t).flatMap((p) => (p ? [{ id: p.id, name: p.name }] : [])),
      times,
      place,
      clash,
      personIn,
      weeksOn,
      write,
      drop,
      roomOf,
      hostKey,
      video,
    },
    ...{ near, refresh, find, fetch, home, ice },
  };
};
export type Core = ReturnType<typeof core>;
