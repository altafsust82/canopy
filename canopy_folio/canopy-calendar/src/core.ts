// What the visitor's side and the owner's side both need: whose calendar, what is taken, and what fits.
import type { DatabaseSync } from 'node:sqlite';
import { createHash, randomBytes } from 'node:crypto';
import { read } from './away.ts';
import { personOf, store } from './db.ts';
import { call as called, get as fetched, Oops, post as posted, type Heard } from './get.ts';
import { holding } from './hold.ts';
import { hooks, type Outside } from './hooks.ts';
import { post as mailed, type Box, type Letter } from './mail.ts';
import { paying } from './pay.ts';
import { reaching, type App } from './reach.ts';
import { full } from './rules.ts';
import { busyOf, peak, rulesOf, slotAt, slots, teamOf, type Fit, type Need, type Slot } from './slots.ts';
import { tableAt, tablesOf } from './tables.ts';
import { addDays, local, moment } from './time.ts';
import { vault } from './vault.ts';
import {
  No,
  type Booking,
  type CalendarRow,
  type Ice,
  type More,
  type Owner,
  type Person,
  type Rules,
  type Table,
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
  /** Sends a signal to other software. */
  post?(url: string, body: string, head: Record<string, string>): Promise<unknown>;
  /** 32 bytes that lock saved passwords. Keep them outside the data file. Without them, passwords are forgotten when it stops. */
  key?: Buffer;
  /** The public address, for links in messages. */
  site?: string;
  /** A mailbox and a text account that every owner may use. */
  app?: App;
  /** Where Invoice Optic is. */
  invoices?: string;
  /** Which assistant prepared this link, or '' when it is not one of ours. */
  helper?(owner: string, link: string): string;
  /** What to call the website somebody came from: Instagram for l.instagram.com. */
  named?(host: string): string;
  /** An email or a text left, for whoever counts. */
  used?(owner: string, what: 'mail' | 'text'): void;
  /** What happened outside the calendar, for the programs that listen. */
  outside?: Outside;
  mail?(b: Box, m: Letter): Promise<void>;
  call?(method: string, url: string, head: Record<string, string>, body?: string): Promise<Heard>;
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

export const core = (o: Options) => {
  const { db, find, limit = 1, home = 'Canopy', ice = [], fetch = fetched, post = posted } = o,
    { mail = mailed, call = called, app = {}, site = '', invoices = 'https://invoiceoptic.app' } = o,
    V = vault(o.key || randomBytes(32));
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
  const H = hooks(S, rules, post, o.outside),
    holds = holding();
  const mine = (owner: string) => get<CalendarRow>('SELECT * FROM cal_calendars WHERE owner=?', owner);
  const must = (owner: string): CalendarRow => {
    const c = mine(owner);
    if (!c) throw new No(400, 'Start your calendar first.');
    return c;
  };
  const whoOf = (owner: string) => find(null, owner) || null;
  const R = reaching({ S, V, app, rules, whoOf, mail, call, site, ...(o.used ? { used: o.used } : {}) });

  /** Whose calendar may this visitor see? Only one that is switched on. */
  /** The calendar somebody books in. Its owner may look before it is open. */
  const open = (who: unknown, me = ''): { w: Owner; c: CalendarRow; r: Rules } => {
    const w = typeof who === 'string' ? find(who) : null,
      c = w?.owner ? mine(w.owner) : undefined,
      r = c && rules(c);
    if (!w || !c || !r || (!r.on && (!me || w.owner !== me)))
      throw new No(404, 'This calendar is not open for bookings.');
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
      "SELECT start,end,staff,type,n,tab FROM cal_bookings WHERE cal=? AND status<>'off' AND id<>? AND end>? AND start<?",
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
  const busy = (c: CalendarRow, a: number, b: number, not?: string, hold = ''): Taken[] => [
    ...booked(c, a, b, not),
    ...away(c, a, b),
    ...holds.kept(c.id, a, b, hold),
  ];

  /** When the rooms and things of a visit are in use. A class uses them once, however many people come. */
  const needOf = (r: Rules, needs: string[] | undefined, l: Taken[]): Need[] =>
    (needs || []).flatMap((k): Need[] => {
      const x = r.things.find((y) => y.id === k);
      if (!x) return [];
      const users = new Set(r.types.filter((t) => t.needs.includes(k)).map((t) => t.id)),
        used = new Map<string, [number, number]>();
      l.forEach((b, i) => {
        if (!b.type || !users.has(b.type)) return;
        const seats = r.types.find((t) => t.id === b.type)?.seats ?? 1;
        used.set(seats > 1 ? [b.type, b.start, b.end, b.staff].join() : String(i), [b.start, b.end]);
      });
      return [{ name: x.name, count: x.count, used: [...used.values()] }];
    });

  /** hold: the key of a time that is kept for this visitor. area: where they want to sit. */
  type Want = {
    type: Fit & Partial<Visit>;
    staff?: string;
    n?: number;
    not?: string;
    hold?: string;
    area?: string;
  };
  /* a limit for each week looks at the whole week, so the range is a week wider on both sides */
  const wide = (r: Rules) => (r.weekMax ? 9 : 2) * DAY;
  const team = (r: Rules, w: Want) =>
    w.type.table ? [null] : teamOf(r, { staff: w.type.staff || [] }, w.staff);
  const tables = (r: Rules, w: Want) => (w.type.table ? { tables: tablesOf(r, w.type, w.area) } : {});
  /** Every free start time from a day on, whoever it is with, with the most places left. */
  const times = (c: CalendarRow, r: Rules, w: Want, from: string, days: number, now = Date.now()): Slot[] => {
    const a = Date.parse(from + 'T00:00:00Z'),
      l = busy(c, a - wide(r), a + days * DAY + wide(r), w.not, w.hold),
      need = needOf(r, w.type.needs, l),
      best = new Map<number, Slot>();
    for (const p of team(r, w))
      for (const s of slots({
        rules: rulesOf(r, p),
        type: w.type,
        busy: busyOf(l, p),
        ...{ from, days, now, need },
        ...(w.n ? { n: w.n } : {}),
        ...tables(r, w),
      })) {
        const had = best.get(s.t);
        if (!had || s.left > had.left) best.set(s.t, s);
      }
    return [...best.values()].sort((x, y) => x.t - y.t);
  };
  /** Who takes this time: the class that already has people in it, otherwise whoever has least to do that day. */
  const place = (c: CalendarRow, r: Rules, w: Want, start: number): { staff: string; tab: string } | null => {
    if (!soonish(start)) return null;
    const l = busy(c, start - wide(r), start + wide(r), w.not, w.hold),
      need = needOf(r, w.type.needs, l),
      day = local(r.tz, start).date,
      can = team(r, w).flatMap((p) => {
        const mineToo = busyOf(l, p),
          s = slotAt({
            rules: rulesOf(r, p),
            type: w.type,
            busy: mineToo,
            ...{ start, need },
            ...(w.n ? { n: w.n } : {}),
            ...tables(r, w),
          });
        return s
          ? [
              {
                staff: p?.id || '',
                tab: s.tab || '',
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
      /* a table that is taken keeps nobody else busy, and a visit does not take a table */
      if (o.type?.table ? x.type || x.staff : x.tab && (o.type || staff)) continue;
      if (staff && x.staff && x.staff !== staff) continue;
      if (o.type && o.type.seats > 1 && x.type === o.type.id && x.start === a && x.end === b)
        used += x.n ?? 1;
      else return true;
    }
    return !!o.type && !o.type.table && o.type.seats > 1 && used + (o.n ?? 1) > o.type.seats;
  };
  /** A free table for the owner's own entries. want: this one, or none. */
  const tableFor = (
    c: CalendarRow,
    r: Rules,
    type: Visit,
    n: number,
    a: number,
    b: number,
    o: { not?: string; want?: string } = {},
  ): Table | null => {
    const gap = (type.gap ?? r.gap) * 6e4;
    return tableAt(
      r.tables.filter((x) => !o.want || x.id === o.want),
      booked(c, a - gap, b + gap, o.not),
      n,
      a,
      b,
      gap,
    );
  };
  /** For the owner's own entries: the name of a room or thing that is all in use, or ''. */
  const lacks = (
    c: CalendarRow,
    r: Rules,
    type: Visit | undefined,
    a: number,
    b: number,
    staff: string,
    not = '',
  ) => {
    if (!type?.needs.length) return '';
    const l = booked(c, a, b, not);
    if (
      type.seats > 1 &&
      l.some((x) => x.type === type.id && x.start === a && x.end === b && x.staff === staff)
    )
      return '';
    return needOf(r, type.needs, l).find((x) => peak(x.used, a, b) >= x.count)?.name || '';
  };
  /** "Window (terrace)", or '' when there is no table. */
  const tableIn = (r: Rules, k: string): string => {
    const x = k ? r.tables.find((t) => t.id === k) : undefined;
    return x ? x.name + (x.area ? `, ${x.area}` : '') : '';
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
  const write = (c: CalendarRow, b: Fresh, guest = false): { key: string; id: string } => {
    const key = id(24),
      k = id();
    run(
      `INSERT INTO cal_bookings(id,cal,secret,start,end,type,kind,place,name,reply,addr,note,status,at,seen,staff,n,price,more,series,pass,person,code,lang,link,due,gift,gsum,camp,via,tab)
       VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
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
      b.code || '',
      b.lang ||
        get<{ lang: string }>(
          "SELECT lang FROM cal_bookings WHERE cal=? AND person=? AND lang<>'' ORDER BY at DESC LIMIT 1",
          c.id,
          personOf(b.reply || ''),
        )?.lang ||
        '',
      b.kind ? V.shut('link', key) : '',
      b.due || 0,
      b.gift || '',
      b.gsum || 0,
      b.camp || '',
      b.via || '',
      b.tab || '',
    );
    if (b.kind && b.reply) run('DELETE FROM cal_half WHERE cal=? AND person=?', c.id, personOf(b.reply));
    /* somebody who has to pay first has nothing yet */
    if (b.kind && !b.due) fresh(k, guest);
    return { key, id: k };
  };
  const one = (k: string) => get<Booking>('SELECT * FROM cal_bookings WHERE id=?', k)!;
  /** A booking is there: everybody who should know is told. */
  const fresh = (k: string, guest: boolean): void => {
    const b = one(k);
    H.tell(b.cal, 'booking.new', k);
    R.tell(b, 'new', guest);
  };
  /** It has another time. */
  const moved = (k: string, guest: boolean): void => {
    const b = one(k);
    if (!b.kind || b.due) return;
    H.tell(b.cal, 'booking.moved', k);
    R.tell(b, 'moved', guest);
  };
  const agreed = (k: string): void => {
    const b = one(k);
    H.tell(b.cal, 'booking.confirmed', k);
    R.tell(b, 'yes', false);
  };
  /** Cancels, and gives a visit paid with a pass back to it. */
  const drop = (b: Booking, seen: 0 | 1, guest = false) => {
    if (b.status === 'off') return;
    run("UPDATE cal_bookings SET status='off',seen=? WHERE id=?", seen, b.id);
    if (b.pass) run('UPDATE cal_pass SET left=min(total,left+?) WHERE id=?', b.n, b.pass);
    /* a code counts once for a whole series, so it comes back with the last date of it */
    if (
      b.code &&
      !(b.series && count("SELECT count(*) n FROM cal_bookings WHERE series=? AND status<>'off'", b.series))
    )
      run('UPDATE cal_code SET used=max(0,used-1) WHERE id=?', b.code);
    if (b.gift) run('UPDATE cal_gift SET left=min(sum,round(left+?,2)) WHERE id=?', b.gsum, b.gift);
    if (b.kind && !b.due) {
      H.tell(b.cal, 'booking.cancelled', b.id);
      R.tell(b, 'off', guest);
    }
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

  /** A booking as the owner and the team see it. */
  const forDesk = (r: Rules) => (b: Booking) => {
    const m = moreOf(b);
    return {
      ...(video(r, b) ? { room: '/cal/room/' + roomOf(b) + '#' + hostKey(b) } : {}),
      ...{ id: b.id, start: b.start, end: b.end, type: b.type, kind: b.kind, place: b.place },
      ...{ name: b.name, reply: b.reply, addr: b.addr, note: b.note, status: b.status, at: b.at },
      ...{ seen: !!b.seen, paid: b.paid, staff: b.staff, n: b.n, price: b.price, mark: b.mark },
      ...{ series: b.series, pass: !!b.pass, person: b.person, told: b.told },
      ...{ answers: m.answers, extras: m.extras, code: m.code || '', gift: b.gsum, helper: m.by || '' },
      ...{ camp: b.camp, via: b.via, tab: b.tab, table: tableIn(r, b.tab) },
      ...{ dep: b.dep, back: b.back, receipt: b.settled && b.pay ? b.pay + '/pdf' : '' },
      ...{ total: b.total, due: b.due, card: b.settled ? 'paid' : b.inv ? 'open' : '' },
    };
  };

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

  const P = paying({
    ...{ get, all, run, safe, vault: V, call, site, invoices },
    /** Is the time of a booking that was let go still free? */
    fits: (b) => {
      const c = get<CalendarRow>('SELECT * FROM cal_calendars WHERE id=?', b.cal),
        r = c && rules(c),
        type = r?.types.find((t) => t.id === b.type);
      return (
        !!c &&
        !!r &&
        !clash(c, b.start, b.end, b.staff, { not: b.id, n: b.n, ...(type ? { type } : {}) }) &&
        (!b.tab || !type || !!tableFor(c, r, type, b.n, b.start, b.end, { not: b.id, want: b.tab })) &&
        !lacks(c, r, type, b.start, b.end, b.staff, b.id)
      );
    },
    paid: (l, back) => {
      for (const b of l) {
        run('UPDATE cal_bookings SET due=0 WHERE id=?', b.id);
        if (!back || b.status === 'off') continue;
        fresh(b.id, true);
      }
    },
    given: (k) => {
      const g = get<{ cal: string; reply: string }>('SELECT cal,reply FROM cal_gift WHERE id=?', k);
      if (g?.reply && R.on(g.cal)) R.put(g.cal, 'gift', k);
    },
    drop: (b) => drop(b, 1),
  });

  return {
    ...{ get, all, run, safe, count, slow, rules, mine, must, open, byKey, whoOf },
    ...{ vault: V, reach: R, pay: P, fresh, moved, agreed, site, holds, tableFor, tableIn },
    ...{
      away,
      busy,
      team: (r: Rules, t: Visit) => teamOf(r, t).flatMap((p) => (p ? [{ id: p.id, name: p.name }] : [])),
      times,
      place,
      clash,
      lacks,
      forDesk,
      personIn,
      weeksOn,
      write,
      drop,
      roomOf,
      hostKey,
      video,
    },
    helper: o.helper,
    named: o.named ?? ((host: string) => host.replace(/^(www|m|l|lm)\./, '')),
    ...{ near, refresh, find, fetch, home, ice, hooks: H, tell: H.tell },
  };
};
export type Core = ReturnType<typeof core>;
