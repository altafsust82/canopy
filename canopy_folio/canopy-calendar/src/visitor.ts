// What a visitor can do: look, book, ask for a place on the waiting list, change, cancel, and enter the video room.
import { personOf } from './db.ts';
import { canGive, giftOf, giftVisitor, plainCode } from './gifts.ts';
import { askedOf, HOLD } from './pay.ts';
import { halfVisitor } from './half.ts';
import { id, isMail, isPhone, moreOf, sha, soonish, type Core, type Known } from './core.ts';
import { crewVisitor } from './crew.ts';
import { pollVisitor } from './polls.ts';
import * as room from './room.ts';
import { text } from './rules.ts';
import { addDays, isDate, local } from './time.ts';
import { isLang } from './words.ts';
import { No, type Api, type Booking, type More, type Owner, type Rules, type Visit } from './types.ts';

type Pass = { id: string; type: string; left: number; until: string };
type Cut = {
  id: string;
  code: string;
  kind: '%' | '-';
  sum: number;
  type: string;
  until: string;
  most: number;
  used: number;
  once: number;
};
type Once = { id: string; type: string; until: number };
const words = (v: unknown): string[] =>
  Array.isArray(v) ? (v as unknown[]).slice(0, 20).filter((x): x is string => typeof x === 'string') : [];

/** Carries what a practice booking showed out of the transaction that is taken back. */
class Tried extends Error {
  seen: object;
  constructor(seen: object) {
    super('tried');
    this.seen = seen;
  }
}

export const visitor = (C: Core) => {
  const { get, all, run, safe, slow, rules, open, byKey, whoOf } = C;

  const typeOf = (r: Rules, k: unknown): Visit => {
    const t = r.types.find((x) => x.id === k);
    if (!t) throw new No(400, 'Choose what you would like to book.', 'type');
    return t;
  };
  /** A visit with the chosen extras. In a class everybody starts and stops together, so extras only add money. */
  const sized = (t: Visit, picked: string[]) => {
    const l = t.extras.filter((x) => picked.includes(x.id));
    return {
      type: { ...t, mins: Math.min(1440, t.mins + (t.seats > 1 ? 0 : l.reduce((a, x) => a + x.mins, 0))) },
      names: l.map((x) => x.name),
      cost: l.reduce((a, x) => a + x.price, 0),
    };
  };
  const ticketOf = (cal: string, o: unknown): Once | null => {
    if (typeof o !== 'string' || !o) return null;
    const x = get<Once>('SELECT id,type,until FROM cal_once WHERE cal=? AND secret=?', cal, sha(o));
    if (!x || x.until < Date.now())
      throw new No(404, 'This link has been used or is too old. Ask for a new one.');
    return x;
  };
  const people = (v: unknown, t: Pick<Visit, 'seats'>) => {
    const n = Number(v ?? 1);
    return Number.isInteger(n) && n > 0 && n <= Math.min(20, t.seats) ? n : 1;
  };
  const lateOf = (b: Known, r: Rules) => b.start - r.late * 36e5 < Date.now();

  const cents = (n: number) => Math.round(n * 100) / 100;
  /** What the visitor sees of a booking. */
  const seenBy = (b: Known, w: Owner | null, base = '') => {
    const r = rules(b),
      m = moreOf(b);
    return {
      id: b.id,
      room: C.video(r, b) ? base + '/cal/room/' + C.roomOf(b) : undefined,
      start: b.start,
      end: b.end,
      mins: Math.round((b.end - b.start) / 6e4),
      kind: b.kind,
      type: b.type,
      place: b.place,
      where:
        b.place === 'yours'
          ? b.addr
          : b.place === 'here' || (b.place === 'online' && !r.video)
            ? r.where
            : '',
      status: b.status,
      with: w?.name || '',
      who: w?.slug || '',
      back: w?.back || '',
      book: w?.book || '',
      tz: r.tz,
      past: b.start < Date.now(),
      on: r.on,
      staff: C.personIn(r, b.staff)?.name || '',
      n: b.n,
      price: b.price,
      money: r.money,
      pass: !!b.pass,
      gift: b.gsum,
      ...{ total: b.total, card: b.settled ? 'paid' : b.pay && b.status === 'ok' ? 'open' : '' },
      ...{ pay: b.settled || b.status !== 'ok' ? '' : b.pay, due: b.due },
      /* a part by card, the rest at the visit. And the receipt, once it is paid. */
      ...{ dep: b.dep, rest: b.dep ? cents(b.price - b.dep) : 0, given: b.back },
      receipt: b.settled && b.pay ? b.pay + '/pdf' : '',
      table: C.tableIn(r, b.tab),
      extras: m.extras,
      code: m.code || '',
      late: r.late,
      fixed: lateOf(b, r),
      thanks: r.thanks,
      link: r.link,
      policy: r.policy,
      others: b.series
        ? all<{ id: string; start: number; status: string }>(
            'SELECT id,start,status FROM cal_bookings WHERE series=? AND cal=? ORDER BY start',
            b.series,
            b.cal,
          )
        : [],
    };
  };
  const inRoom = (o: { r?: unknown; h?: unknown }) => {
    const b =
      typeof o.r === 'string' && /^[0-9a-f]{32}$/.test(o.r)
        ? get<Known>(
            'SELECT b.*,c.owner,c.rules FROM cal_bookings b JOIN cal_calendars c ON c.id=b.cal WHERE b.room=?',
            o.r,
          )
        : undefined;
    if (!b || !rules(b).video) throw new No(404, 'This room was not found.');
    return {
      b,
      role: o.h === C.hostKey(b) ? ('host' as const) : ('guest' as const),
      open: b.status === 'ok' && Date.now() > b.start - 15 * 6e4 && Date.now() < b.end + 36e5,
    };
  };

  /** Checks a name and a way to answer. */
  const contact = (body: Record<string, unknown>, phoneOnly = false) => {
    const name = text(body.name, 60),
      reply = text(body.reply, 120),
      phone = isPhone(reply);
    if (!name) throw new No(400, 'Add your name.', 'name');
    if (phoneOnly && !phone) throw new No(400, 'Add the phone number to call you on.', 'reply');
    if (!phone && !isMail(reply))
      throw new No(400, 'Add an email or phone number, so they can reach you.', 'reply');
    return { name, reply };
  };
  const answers = (t: Visit, v: unknown): More['answers'] => {
    const given = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
    return t.asks.flatMap((q): More['answers'] => {
      const raw = given[q.id],
        a =
          q.kind === 'tick'
            ? raw === true || raw === 'yes'
              ? 'Yes'
              : ''
            : q.kind === 'choice'
              ? q.options.includes(String(raw))
                ? String(raw)
                : ''
              : text(raw, 300);
      if (!a && q.must)
        throw new No(
          400,
          q.kind === 'tick' ? 'Please tick: ' + q.ask : 'Please answer: ' + q.ask,
          'q-' + q.id,
        );
      return a || q.kind === 'tick' ? [[q.ask, a || 'No']] : [];
    });
  };
  const passOf = (cal: string, code: string, t: Visit, day: string, n: number): Pass => {
    const p = get<Pass>(
      'SELECT id,type,left,until FROM cal_pass WHERE cal=? AND code=?',
      cal,
      plainCode(code),
    );
    if (!p) throw new No(400, 'This code is not right.', 'pass');
    if (p.until && p.until < day) throw new No(400, 'This pass has run out.', 'pass');
    if (p.type && p.type !== t.id) throw new No(400, 'This pass is for another kind of visit.', 'pass');
    if (p.left < n)
      throw new No(
        400,
        p.left ? `This pass has ${p.left} left. You need ${n}.` : 'This pass is used up.',
        'pass',
      );
    return p;
  };

  /** A discount code, checked. null when there is no such code, then it may be a pass. */
  const cutOf = (cal: string, code: string, t: Visit, day: string, person: string): Cut | null => {
    const x = get<Cut>('SELECT * FROM cal_code WHERE cal=? AND code=?', cal, plainCode(code));
    if (!x) return null;
    if (x.until && x.until < day) throw new No(400, 'This code has run out.', 'pass');
    if (x.type && x.type !== t.id) throw new No(400, 'This code is for another kind of visit.', 'pass');
    if (x.most && x.used >= x.most) throw new No(400, 'This code has been used up.', 'pass');
    if (
      x.once &&
      person &&
      C.count(
        "SELECT count(*) n FROM cal_bookings WHERE cal=? AND code=? AND person=? AND status<>'off'",
        ...[cal, x.id, person],
      )
    )
      throw new No(400, 'You have used this code before.', 'pass');
    return x;
  };
  const cutWords = (x: Cut, money: string) =>
    x.kind === '%'
      ? x.sum + '% off'
      : new Intl.NumberFormat('en', { style: 'currency', currency: money }).format(x.sum) + ' off';
  const api: Api = {
    ...giftVisitor(C),
    ...pollVisitor(C),
    ...crewVisitor(C),
    ...halfVisitor(C),
    'GET open'({ query, owner }) {
      const { w, c, r } = open(query.who, owner),
        one = ticketOf(c.id, query.o),
        ways = one || query.v ? [] : r.route.l.filter((x) => x.say),
        plain = r.types.filter((t) => (one ? t.id === one.type : !t.hidden || t.id === query.v)),
        /* a hidden visit that an answer leads to comes along, but is not in the list */
        shown = [...plain, ...r.types.filter((t) => !plain.includes(t) && ways.some((x) => x.type === t.id))];
      return {
        name: w.name,
        about: w.about || '',
        photo: w.photo || '',
        tz: r.tz,
        ask: r.ask,
        ahead: r.ahead,
        today: local(r.tz, Date.now()).date,
        types: shown.map((t) => ({
          ...(plain.includes(t) ? {} : { hidden: true }),
          ...{ id: t.id, name: t.name, mins: t.mins, place: t.place, about: t.about, price: t.price },
          ...{
            seats: t.seats,
            repeat: t.repeat && !one,
            asks: t.asks,
            extras: t.extras,
            months: t.months || [],
            pick: t.pick,
            table: t.table,
            areas: t.table ? [...new Set(r.tables.map((x) => x.area))].filter(Boolean) : [],
          },
          staff: r.staff.length > 1 && !t.table ? C.team(r, t) : [],
        })),
        money: r.money,
        late: r.late,
        policy: r.policy,
        wait: r.wait && !one,
        pass: C.count('SELECT count(*) n FROM cal_pass WHERE cal=? AND left>0', c.id) > 0,
        code: C.count('SELECT count(*) n FROM cal_code WHERE cal=? AND (most=0 OR used<most)', c.id) > 0,
        gift: C.count("SELECT count(*) n FROM cal_gift WHERE cal=? AND left>0 AND state='on'", c.id) > 0,
        gifts: canGive(C, c, r) && !one ? r.gifts.sums : [],
        card: ((p) => (p ? (p.must && !r.ask ? 'must' : 'can') : ''))(C.pay.row(c.id)),
        part: C.pay.row(c.id)?.part ?? 100,
        nudge: C.reach.on(c.id)?.mail !== undefined && C.reach.on(c.id)!.mail !== 'off',
        once: !!one,
        ...(ways.length > 1 && r.route.ask ? { route: { ask: r.route.ask, l: ways } } : {}),
      };
    },

    /* what a code is worth, before booking */
    'POST code'({ body, ip, owner }) {
      slow('p' + ip, 30, 60);
      const { c, r } = open(body.who, owner),
        code = text(body.code, 30),
        t = typeOf(r, body.type),
        day = local(r.tz, Date.now()).date,
        x = code ? cutOf(c.id, code, t, day, personOf(text(body.reply, 120))) : null;
      if (x) return { kind: x.kind, sum: x.sum };
      const g = giftOf(C, c.id, code, day);
      if (g) return { kind: 'gift', sum: g.left };
      passOf(c.id, code, t, day, people(body.n, t));
      return { kind: 'pass', sum: 0 };
    },

    /* free start times for one kind of visit. "first" is the next free moment, so an empty month can point to a full one. */
    'GET times'({ query, ip, owner }) {
      slow('t' + ip, 400, 10);
      const { c, r } = open(query.who, owner),
        had = query.t ? byKey(query.t, query.id) : null,
        b = had?.cal === c.id ? had : null,
        base = b ? r.types.find((t) => t.id === b.type) : typeOf(r, query.type),
        type = b
          ? { ...base, id: b.type, mins: Math.round((b.end - b.start) / 6e4) }
          : sized(base!, (query.extras || '').split(',')).type,
        today = local(r.tz, Date.now()).date,
        from = isDate(query.from) ? query.from : today,
        days = Math.max(1, Math.min(45, parseInt(query.days || '') || 31)),
        want = {
          type,
          staff: b ? C.personIn(r, b.staff)?.id || '' : query.staff || '',
          n: b ? b.n : people(query.n, { seats: type.seats ?? 1 }),
          not: b?.id || '',
          hold: text(query.hold, 40),
          area: b ? '' : text(query.area, 30),
        },
        l = C.times(c, r, want, from, days);
      let first = l[0]?.t || null;
      for (
        let a = addDays(from, days), i = 0;
        i < 14 && !first && a <= addDays(today, r.ahead);
        i++, a = addDays(a, 31)
      )
        first = C.times(c, r, want, a, 31)[0]?.t || null;
      return {
        times: l.map((s) => s.t),
        first,
        ...((type.seats ?? 1) > 1 && !type.table
          ? { left: Object.fromEntries(l.map((s) => [s.t, s.left])) }
          : {}),
      };
    },

    /* the same time every week, or every second or fourth: which of those dates are free? */
    'GET again'({ query, ip, owner }) {
      slow('t' + ip, 400, 10);
      const { c, r } = open(query.who, owner),
        base = typeOf(r, query.type),
        start = Number(query.start),
        weeks = [1, 2, 4].includes(Number(query.weeks)) ? Number(query.weeks) : 1,
        times = Math.max(2, Math.min(12, parseInt(query.times || '') || 2));
      if (!base.repeat) throw new No(400, 'This visit cannot be repeated.');
      if (!soonish(start)) throw new No(400, 'Choose a time first.', 'start');
      const want = {
        type: sized(base, (query.extras || '').split(',')).type,
        staff: query.staff || '',
        n: people(query.n, base),
      };
      return {
        dates: Array.from({ length: times }, (_, i) => {
          const s = C.weeksOn(r, start, i * weeks);
          return { start: s, free: !!C.place(c, r, want, s) };
        }),
      };
    },

    /* a time that somebody is looking at is kept for a few minutes, so nobody loses it while typing */
    'POST hold'({ body, ip, owner }) {
      slow('h' + ip, 90, 60);
      const { c, r } = open(body.who, owner),
        old = text(body.hold, 40);
      if (!body.start) {
        C.holds.drop(c.id, old);
        return { key: '', until: 0 };
      }
      const one = ticketOf(c.id, body.once),
        plain = typeOf(r, one ? one.type : body.type),
        { type } = sized(plain, words(body.extras)),
        n = people(body.n, plain),
        start = Number(body.start),
        spot = C.place(
          c,
          r,
          { type, staff: text(body.staff, 12), n, hold: old, area: text(body.area, 30) },
          start,
        );
      if (!spot) throw new No(409, 'That time was just taken. Please choose another.', 'start');
      return C.holds.keep(
        c.id,
        { start, end: start + type.mins * 6e4, type: type.id, n, ...spot, gap: type.gap ?? 0 },
        ip,
        old,
      );
    },

    async 'POST book'({ body, ip, base, quiet, owner }) {
      if (body.site) return { key: '', start: 0 };
      const { w, c, r } = open(body.who, owner),
        trial = body.try === true,
        one = ticketOf(c.id, body.once),
        plain = typeOf(r, one ? one.type : body.type),
        { type, names, cost } = sized(plain, words(body.extras)),
        n = people(body.n, plain),
        dates = Array.isArray(body.starts)
          ? [...new Set((body.starts as unknown[]).slice(0, 12).map(Number))]
          : [],
        starts = dates.length > 1 && !one ? dates.sort((a, b) => a - b) : [Number(body.start)],
        { name, reply } = contact(body, type.place === 'phone'),
        hold = text(body.hold, 40),
        area = text(body.area, 30),
        /* they say what to pay, from the price up */
        mine = plain.pick && body.pay !== undefined && body.pay !== '' ? cents(Number(body.pay)) : type.price,
        addr = text(body.addr, 160);
      if (type.place === 'yours' && !addr) throw new No(400, 'Add the address to come to.', 'addr');
      if (starts.length > 1 && !plain.repeat) throw new No(400, 'This visit cannot be repeated.');
      if (!(mine >= 0 && mine <= 1e5)) throw new No(400, 'Write the amount as a number.', 'pay');
      if (mine < type.price) throw new No(400, `The least is ${type.price}.`, 'pay');
      /* practice: everything happens as for a client, then all of it is taken back */
      if (trial && c.owner !== owner) throw new No(403, 'Only the owner of this calendar can practise.');
      if (!trial && !r.on) throw new No(404, 'This calendar is not open for bookings.');
      const more: More = { answers: answers(plain, body.answers), extras: names };
      const by = typeof body.made === 'string' && body.made ? C.helper?.(c.owner, body.made) : '';
      if (by) more.by = by.slice(0, 40);
      const camp = quiet ? '' : text(body.camp, 80).replace(/[^\p{L}\p{N} ._/+-]/gu, ''),
        host = quiet ? '' : text(body.via, 120).toLowerCase(),
        via = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host) ? C.named(host).slice(0, 60) : '';
      if (r.policy && body.agree !== true)
        throw new No(400, 'Please accept the rules for bookings.', 'agree');
      if (trial) slow('y' + c.id, 60, 60);
      else {
        slow('b' + ip, 10, 60);
        slow('c' + c.id, 120, 60);
      }
      const code = text(body.pass, 30);
      if (code) slow('p' + ip, 30, 60);
      C.near.delete(c.id);
      const card = C.pay.row(c.id),
        first = !!card?.must && !r.ask;
      const onceRow =
        one &&
        Object.values(get<Record<string, string | number>>('SELECT * FROM cal_once WHERE id=?', one.id)!);
      let key = '';
      const made: string[] = [];
      const write = () => {
        const now = Date.now();
        if (r.each) {
          const ahead = C.count(
            "SELECT count(*) n FROM cal_bookings WHERE cal=? AND person=? AND status<>'off' AND start>?",
            c.id,
            personOf(reply),
            now,
          );
          if (ahead + starts.length > r.each)
            throw new No(
              409,
              `You can have ${r.each} ${r.each === 1 ? 'booking' : 'bookings'} ahead of you at a time.`,
              'reply',
            );
        }
        const today = local(r.tz, now).date,
          cut = code ? cutOf(c.id, code, plain, today, personOf(reply)) : null,
          gift = code && !cut ? giftOf(C, c.id, code, today) : null,
          pass = code && !cut && !gift ? passOf(c.id, code, plain, today, n * starts.length) : null,
          series = starts.length > 1 ? id() : '';
        if (cut) more.code = `${cut.code}, ${cutWords(cut, r.money)}`;
        /* an amount is taken off once, from the first dates on */
        let off = cut?.kind === '-' ? cut.sum : 0;
        let left = gift?.left ?? 0;
        for (const start of starts) {
          const whole = cents((pass ? 0 : mine * n) + cost),
            less = cut?.kind === '%' ? cents((whole * cut.sum) / 100) : Math.min(off, whole);
          if (cut?.kind === '-') off = cents(off - less);
          const used = Math.min(left, cents(whole - less));
          left = cents(left - used);
          const price = cents(whole - less - used),
            spot = C.place(c, r, { type, staff: text(body.staff, 12), n, hold, area }, start);
          if (!spot)
            throw new No(
              409,
              starts.length > 1
                ? 'One of those dates was just taken. Please check them again.'
                : 'That time was just taken. Please choose another.',
              'start',
            );
          if (used) more.gift = used;
          else delete more.gift;
          const x = C.write(
            c,
            {
              ...{ start, end: start + type.mins * 6e4, type: type.id, kind: type.name, place: type.place },
              ...{ name, reply, addr, note: text(body.note, 500), status: r.ask ? 'ask' : 'ok' },
              ...{ staff: spot.staff, tab: spot.tab, n, series, pass: pass?.id || '' },
              ...{ price, code: cut?.id || '', gift: used ? gift!.id : '', gsum: used },
              ...{ lang: isLang(body.lang) ? body.lang : '', due: first ? now + HOLD * 6e4 : 0 },
              ...{ camp, via },
              more:
                more.answers.length || more.extras.length || more.code || used || by
                  ? JSON.stringify(more)
                  : '',
            },
            true,
          );
          key ||= x.key;
          made.push(x.id);
        }
        if (pass) run('UPDATE cal_pass SET left=left-? WHERE id=?', n * starts.length, pass.id);
        if (cut) run('UPDATE cal_code SET used=used+1 WHERE id=?', cut.id);
        if (gift) run('UPDATE cal_gift SET left=? WHERE id=?', left, gift.id);
        if (one) run('DELETE FROM cal_once WHERE id=?', one.id);
        /* nothing to pay: a pass or a gift card covers it all */
        if (first && !made.some((k) => get<Booking>('SELECT * FROM cal_bookings WHERE id=?', k)!.price > 0))
          for (const k of made) {
            run('UPDATE cal_bookings SET due=0 WHERE id=?', k);
            C.fresh(k, true);
          }
        if (trial) {
          const l = made.map((k) => get<Booking>('SELECT * FROM cal_bookings WHERE id=?', k)!),
            sum =
              card && !r.ask
                ? cents(l.reduce((a, b) => a + askedOf(b.price, card.part) * +(b.price > 0), 0))
                : 0;
          throw new Tried({
            ...{ key: '', ...seenBy(byKey(key), w, base), due: 0 },
            tried: {
              ...{ open: r.on, sum, must: first && sum > 0, part: card?.part ?? 100 },
              ...C.reach.would(c, l),
            },
          });
        }
      };
      try {
        safe(write);
      } catch (e) {
        if (e instanceof Tried) return e.seen;
        throw e;
      }
      C.holds.drop(c.id, hold);
      const rows = made.map((k) => get<Booking>('SELECT * FROM cal_bookings WHERE id=?', k)!);
      if (card && !r.ask && rows.some((b) => b.price > 0))
        try {
          await C.pay.bill(rows, r, base + '/cal/b/' + key);
        } catch (e) {
          /* paying first is a must here, so without a way to pay there is no booking. Otherwise they pay at the visit. */
          if (first) {
            safe(() => {
              for (const b of rows) C.drop(b, 1);
              for (const b of rows) run('DELETE FROM cal_bookings WHERE id=?', b.id);
              if (onceRow) run('INSERT INTO cal_once VALUES(?,?,?,?,?,?,?)', ...onceRow);
            });
            throw e;
          }
        }
      return { key, ...seenBy(byKey(key), w, base) };
    },

    /* nothing suits: leave a name for when a place comes free */
    'POST queue'({ body, ip, owner }) {
      if (body.site) return { ok: 1 };
      const { c, r } = open(body.who, owner),
        type = typeOf(r, body.type),
        { name, reply } = contact(body),
        today = local(r.tz, Date.now()).date,
        a = isDate(body.a) && body.a > today ? body.a : today,
        b = isDate(body.b) && body.b >= a ? body.b : addDays(a, 30);
      if (!r.wait) throw new No(404, 'There is no waiting list here.');
      slow('q' + ip, 6, 60);
      if (C.count('SELECT count(*) n FROM cal_wait WHERE cal=?', c.id) >= 300)
        throw new No(409, 'The waiting list is full.');
      run('DELETE FROM cal_wait WHERE cal=? AND person=? AND type=?', c.id, personOf(reply), type.id);
      const k = id();
      run(
        'INSERT INTO cal_wait VALUES(?,?,?,?,?,?,?,?,?,?,?,?,0)',
        ...[k, c.id, type.id, C.personIn(r, text(body.staff, 12))?.id || '', name, reply, personOf(reply)],
        ...[text(body.note, 200), a, b, people(body.n, type), Date.now()],
      );
      C.tell(c.id, 'waiting.new', k);
      return { ok: 1 };
    },

    async 'GET booking'({ query, ip, base }) {
      slow('k' + ip, 400, 10);
      await C.pay.look(byKey(query.t, query.id));
      const b = byKey(query.t, query.id);
      return seenBy(b, whoOf(b.owner), base);
    },
    'POST cancel'({ body, ip, base }) {
      slow('k' + ip, 200, 10);
      const b = byKey(body.t, body.id),
        r = rules(b),
        soon = `Changes are possible until ${r.late} hours before. Please contact them instead.`;
      if (b.start < Date.now()) throw new No(400, 'This visit has already started.');
      if (lateOf(b, r)) throw new No(400, soon);
      safe(() => {
        const l =
          body.all === true && b.series
            ? all<Known>('SELECT * FROM cal_bookings WHERE series=? AND cal=?', b.series, b.cal)
            : [b];
        for (const x of l) if (!lateOf(x, r)) C.drop(x, 0, true);
      });
      C.near.delete(b.cal);
      return seenBy(byKey(body.t, body.id), whoOf(b.owner), base);
    },
    'POST move'({ body, ip, base }) {
      slow('k' + ip, 200, 10);
      const b = byKey(body.t, body.id),
        c = C.mine(b.owner)!,
        r = rules(c),
        start = Number(body.start),
        mins = Math.round((b.end - b.start) / 6e4);
      if (b.status === 'off' || b.start < Date.now())
        throw new No(400, 'This booking can no longer be moved.');
      if (lateOf(b, r))
        throw new No(400, `Changes are possible until ${r.late} hours before. Please contact them instead.`);
      if (!r.on) throw new No(404, 'This calendar is not open for bookings.');
      safe(() => {
        const type = { ...r.types.find((t) => t.id === b.type), id: b.type, mins },
          spot = C.place(c, r, { type, staff: C.personIn(r, b.staff)?.id || '', n: b.n, not: b.id }, start);
        if (!spot) throw new No(409, 'That time was just taken. Please choose another.', 'start');
        run(
          'UPDATE cal_bookings SET start=?,end=?,status=?,staff=?,tab=?,seen=0,told=0,hinted=0,nudged=0 WHERE id=?',
          ...[start, start + mins * 6e4, r.ask ? 'ask' : 'ok', spot.staff, spot.tab, b.id],
        );
        C.moved(b.id, true);
      });
      C.near.delete(c.id);
      return seenBy(byKey(body.t, body.id), whoOf(b.owner), base);
    },

    /* the video room: who is it with, and may we go in yet? */
    'GET room'({ query, ip }) {
      slow('k' + ip, 200, 10);
      const { b, role, open: now } = inRoom(query),
        w = whoOf(b.owner),
        host = role === 'host';
      return {
        role,
        open: now,
        start: b.start,
        end: b.end,
        kind: b.kind,
        status: b.status,
        over: Date.now() > b.end + 36e5,
        you: host ? w?.name || '' : b.name,
        with: host ? b.name : w?.name || '',
        back: host ? '' : w?.back || '',
        there: room.there(b.room, host ? 'guest' : 'host'),
        ice: now ? C.ice : [],
      };
    },
    'POST room'({ body, ip }) {
      slow('g' + ip, 1500, 10);
      const { b, role, open: now } = inRoom(body),
        me = text(body.id, 40);
      if (me.length < 8) throw new No(400, 'That could not be read.');
      if (body.do === 'leave') return room.leave(b.room, role, me);
      if (!now) throw new No(403, 'This room is closed right now.');
      if (body.do === 'join') return room.join(b.room, role, me);
      return room.pass(b.room, role, me, body.m);
    },
    'GET wait'({ query, ip }) {
      slow('g' + ip, 1500, 10);
      const { b, role, open: now } = inRoom(query);
      if (!now) return { gone: 1 };
      return room.wait(b.room, role, text(query.id, 40));
    },
  };
  return { api, seenBy };
};
export type Visitor = ReturnType<typeof visitor>;
