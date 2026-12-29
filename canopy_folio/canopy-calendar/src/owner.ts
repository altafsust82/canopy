// What the owner can do at their desk: bookings, clients, settings, the team, passes, links and other calendars.
import { address, read } from './away.ts';
import { personOf } from './db.ts';
import { DAY, id, sha, soonish, type Core } from './core.ts';
import { crewOf, crewOwner } from './crew.ts';
import { forgetGiver, giftOwner, giftsOf, newCode } from './gifts.ts';
import { Oops } from './get.ts';
import { moneyOwner } from './money.ts';
import { numbers } from './numbers.ts';
import { sheet } from './sheet.ts';
import { pollOwner, pollsOf } from './polls.ts';
import { clean, start as begin, sum, text } from './rules.ts';
import { isDate, local } from './time.ts';
import { No, type Api, type Booking, type CalendarRow, type Rules, type Visit } from './types.ts';

type Waiting = {
  id: string;
  type: string;
  staff: string;
  name: string;
  reply: string;
  note: string;
  a: string;
  b: string;
  n: number;
  at: number;
};

export const ownerSide = (C: Core) => {
  const { get, all, run, safe, slow, count, rules, mine, must } = C;

  /** Who is waiting, and the first time that would suit each of them now. */
  const waiting = (c: CalendarRow, r: Rules) => {
    const today = local(r.tz, Date.now()).date;
    run('DELETE FROM cal_wait WHERE cal=? AND b<?', c.id, today);
    return all<Waiting>('SELECT * FROM cal_wait WHERE cal=? ORDER BY at LIMIT 100', c.id).map((w, i) => {
      const type = r.types.find((t) => t.id === w.type),
        from = w.a > today ? w.a : today,
        days = Math.min(62, Math.round((Date.parse(w.b) - Date.parse(from)) / DAY) + 1);
      return {
        ...{ id: w.id, type: w.type, kind: type?.name || '', staff: w.staff, name: w.name, reply: w.reply },
        ...{ note: w.note, a: w.a, b: w.b, n: w.n },
        /* looking takes time, so only for the first twenty */
        free:
          type && r.on && i < 20 ? C.times(c, r, { type, staff: w.staff, n: w.n }, from, days)[0]?.t || 0 : 0,
      };
    });
  };

  const desk = (owner: string) => {
    const c = mine(owner);
    if (!c) return { ready: false as const };
    const t = Date.now(),
      r = rules(c),
      links = all<{ id: string; name: string; ok: number; err: string; staff: string }>(
        'SELECT id,name,ok,err,staff FROM cal_links WHERE cal=? ORDER BY rowid',
        c.id,
      );
    run('DELETE FROM cal_once WHERE cal=? AND until<?', c.id, t);
    return {
      ready: true as const,
      rules: r,
      links,
      away: links.length
        ? C.away(c, t - 36 * 36e5, t + 130 * DAY)
            .slice(0, 3000)
            .map((x) => [x.start, x.end])
        : [],
      feed: c.feed,
      now: t,
      next: all<Booking>(
        "SELECT * FROM cal_bookings WHERE cal=? AND end>? AND status<>'off' ORDER BY start LIMIT 500",
        c.id,
        t - 36 * 36e5,
      ).map(C.forDesk(r)),
      past: all<Booking>(
        "SELECT * FROM cal_bookings WHERE cal=? AND (end<=? OR status='off') AND kind<>'' ORDER BY start DESC LIMIT 40",
        c.id,
        t,
      ).map(C.forDesk(r)),
      wait: waiting(c, r),
      once: all('SELECT id,type,note,until FROM cal_once WHERE cal=? ORDER BY at DESC LIMIT 50', c.id),
      passes: all(
        'SELECT id,code,name,type,total,left,until FROM cal_pass WHERE cal=? ORDER BY at DESC LIMIT 200',
        c.id,
      ),
      codes: all(
        'SELECT id,code,kind,sum,type,until,most,used,once FROM cal_code WHERE cal=? ORDER BY at DESC LIMIT 100',
        c.id,
      ),
      gifts: giftsOf(C, c),
      reach: C.reach.shown(c.id),
      sample: C.reach.sample(c),
      pay: ((p) => (p ? { must: !!p.must, part: p.part, ok: p.ok, err: p.err } : null))(C.pay.row(c.id)),
      polls: pollsOf(C, c),
      crew: crewOf(C, c),
      hooks: all('SELECT id,url,secret,ok,err FROM cal_hook WHERE cal=? ORDER BY at', c.id),
    };
  };
  type Row = Booking | undefined;
  const own = (c: CalendarRow, k: unknown): Booking => {
    const b: Row =
      typeof k === 'string'
        ? get<Booking>('SELECT * FROM cal_bookings WHERE id=? AND cal=?', k, c.id)
        : undefined;
    if (!b) throw new No(404, 'This booking was not found.');
    return b;
  };
  const kindOf = (r: Rules, k: unknown): Visit => {
    const t = r.types.find((x) => x.id === k);
    if (!t) throw new No(400, 'Choose the kind of visit.', 'type');
    return t;
  };
  const inTeam = (r: Rules, v: unknown): string => C.personIn(r, text(v, 12))?.id || '';

  const api: Api = {
    ...pollOwner(C, desk),
    ...crewOwner(C, desk),
    ...giftOwner(C, desk),
    ...moneyOwner(C, desk),
    'GET desk': ({ owner }) => desk(owner),
    'POST begin'({ owner, body, name }) {
      if (!mine(owner))
        run(
          'INSERT INTO cal_calendars VALUES(?,?,?,?,?,?)',
          ...[id(), owner, name],
          JSON.stringify(
            begin({
              tz: body.tz,
              money: body.money,
              types: Array.isArray(body.types)
                ? (body.types as unknown[]).map((t) => ({ name: text(t, 60) })).filter((t) => t.name)
                : [],
            }),
          ),
          ...[id(24), Date.now()],
        );
      return desk(owner);
    },
    'PUT rules'({ owner, body }) {
      slow('r' + owner, 600, 10);
      const c = must(owner),
        old = rules(c),
        x = clean(body.rules, old);
      if (!x.rules) throw new No(400, x.error, x.day);
      for (const p of old.staff)
        if (!x.rules.staff.some((y) => y.id === p.id)) {
          const n = count(
            "SELECT count(*) n FROM cal_bookings WHERE cal=? AND staff=? AND kind<>'' AND status<>'off' AND start>?",
            ...[c.id, p.id, Date.now()],
          );
          if (n)
            throw new No(
              400,
              `${p.name} still has ${n} ${n === 1 ? 'visit' : 'visits'}. Move or cancel them first.`,
            );
          run('UPDATE cal_links SET staff=? WHERE cal=? AND staff=?', '', c.id, p.id);
          run('DELETE FROM cal_crew WHERE cal=? AND person=?', c.id, p.id);
        }
      run('UPDATE cal_calendars SET rules=? WHERE id=?', JSON.stringify(x.rules), c.id);
      return desk(owner);
    },
    'POST seen'({ owner }) {
      const c = mine(owner);
      if (c) {
        run('UPDATE cal_bookings SET seen=1 WHERE cal=? AND seen=0', c.id);
        run('UPDATE cal_wait SET seen=1 WHERE cal=? AND seen=0', c.id);
      }
      return { ok: 1 };
    },

    /* ---- bookings ---- */
    async 'POST answer'({ owner, body, base }) {
      const c = mine(owner),
        b =
          c && typeof body.id === 'string'
            ? get<Booking>('SELECT * FROM cal_bookings WHERE id=? AND cal=?', body.id, c.id)
            : undefined;
      if (c && b && b.status !== 'off') {
        const yes: string[] = [];
        safe(() => {
          /* a request for several dates is answered as one, and so is "cancel all of them" */
          const l =
            b.series && (b.status === 'ask' || body.all === true)
              ? all<Booking>(
                  "SELECT * FROM cal_bookings WHERE series=? AND cal=? AND status<>'off' AND start>=?",
                  ...[b.series, c.id, Math.min(b.start, Date.now())],
                )
              : [b];
          for (const x of l)
            if (body.yes) {
              run("UPDATE cal_bookings SET status='ok' WHERE id=?", x.id);
              if (x.status === 'ask') yes.push(x.id);
            } else C.drop(x, b.seen ? 1 : 0);
        });
        const l = yes.map((k) => own(c, k)).filter((x) => x.price > 0 && !x.inv);
        if (l.length && C.pay.row(c.id)) {
          const key = C.vault.open('link', l[0]!.link);
          /* when it fails they pay at the visit, and Settings shows why */
          await C.pay.bill(l, rules(c), key && base + '/cal/b/' + key).catch(() => {});
        }
        for (const k of yes) C.agreed(k);
      }
      if (c) C.near.delete(c.id);
      return desk(owner);
    },
    /* written in by the owner: opening hours and limits do not apply, but nothing may be on top of something else */
    'POST add'({ owner, body, base }) {
      const c = must(owner),
        r = rules(c),
        type = kindOf(r, body.type),
        start = Number(body.start),
        mins = Number(body.mins) || type.mins,
        name = text(body.name, 60),
        weeks = [1, 2, 4].includes(Number(body.weeks)) ? Number(body.weeks) : 1,
        times = Math.max(1, Math.min(12, Number(body.times) || 1)),
        n = Math.max(1, Math.min(type.seats, Number(body.n) || 1));
      if (!name) throw new No(400, 'Add a name.', 'name');
      if (!soonish(start)) throw new No(400, 'Choose a day and a time.', 'start');
      if (!Number.isInteger(mins) || mins < 5 || mins > 1440)
        throw new No(400, 'Check how long it takes.', 'mins');
      if (!Number.isInteger(times) || !Number.isInteger(n)) throw new No(400, 'Check the numbers.');
      slow('x' + owner, 200, 60);
      let key = '';
      safe(() => {
        const series = times > 1 ? id() : '',
          able = type.table ? [] : C.team(r, type);
        for (let i = 0; i < times; i++) {
          const a = C.weeksOn(r, start, i * weeks),
            b = a + mins * 6e4,
            want = type.table ? '' : inTeam(r, body.staff),
            staff = want ? [want] : able.length ? able.map((p) => p.id) : [''],
            fits = staff.find((s) => !C.clash(c, a, b, s, { type, n }));
          if (fits === undefined)
            throw new No(
              409,
              times > 1
                ? `There is already something on ${new Intl.DateTimeFormat('en-GB', { timeZone: r.tz, day: 'numeric', month: 'long' }).format(a)}.`
                : 'There is already something at that time.',
              'start',
            );
          const tab = type.table ? C.tableFor(c, r, type, n, a, b, { want: text(body.tab, 12) }) : null;
          if (type.table && !tab) throw new No(409, 'No table for that many is free at that time.', 'start');
          const gone = C.lacks(c, r, type, a, b, fits);
          if (gone) throw new No(409, `${gone}: all in use at that time.`, 'start');
          const made = C.write(c, {
            ...{ start: a, end: b, type: type.id, kind: type.name, place: type.place, name, status: 'ok' },
            ...{ reply: text(body.reply, 120), addr: text(body.addr, 160), note: text(body.note, 500) },
            ...{ staff: fits, tab: tab?.id || '', n, price: type.price * n, series, seen: 1 },
          });
          key ||= made.key;
        }
        if (typeof body.wait === 'string') run('DELETE FROM cal_wait WHERE id=? AND cal=?', body.wait, c.id);
      });
      C.near.delete(c.id);
      return { ...desk(owner), made: base + '/cal/b/' + key };
    },
    'POST shift'({ owner, body }) {
      const c = must(owner),
        r = rules(c),
        b = own(c, body.id),
        start = Number(body.start),
        staff = r.staff.length ? inTeam(r, body.staff) || b.staff : b.staff,
        type = r.types.find((t) => t.id === b.type);
      if (b.status === 'off') throw new No(400, 'This booking is cancelled.');
      if (!soonish(start)) throw new No(400, 'Choose a day and a time.', 'start');
      slow('x' + owner, 200, 60);
      safe(() => {
        const end = start + b.end - b.start;
        if (C.clash(c, start, end, staff, { not: b.id, n: b.n, ...(type ? { type } : {}) }))
          throw new No(409, 'There is already something at that time.', 'start');
        const gone = C.lacks(c, r, type, start, end, staff, b.id);
        if (gone) throw new No(409, `${gone}: all in use at that time.`, 'start');
        /* the table they chose, or the one it was at, or another that fits */
        const asked = text(body.tab, 12),
          tab = type?.table
            ? asked && asked !== b.tab
              ? C.tableFor(c, r, type, b.n, start, end, { not: b.id, want: asked })
              : C.tableFor(c, r, type, b.n, start, end, { not: b.id, want: b.tab || '-' }) ||
                C.tableFor(c, r, type, b.n, start, end, { not: b.id })
            : null;
        if (type?.table && !tab) throw new No(409, 'No table for that many is free at that time.', 'start');
        run(
          'UPDATE cal_bookings SET start=?,end=?,staff=?,tab=?,told=0,hinted=0,nudged=0 WHERE id=?',
          ...[start, end, staff, tab?.id || '', b.id],
        );
        if (start !== b.start || staff !== b.staff) C.moved(b.id, false);
      });
      C.near.delete(c.id);
      return desk(owner);
    },
    'POST mark'({ owner, body }) {
      const c = must(owner),
        m = body.mark === 'came' || body.mark === 'missed' ? body.mark : '';
      run(
        "UPDATE cal_bookings SET mark=? WHERE id=? AND cal=? AND kind<>'' AND status='ok' AND start<?",
        ...[m, own(c, body.id).id, c.id, Date.now()],
      );
      return desk(owner);
    },
    'POST told'({ owner, body }) {
      const c = must(owner);
      run('UPDATE cal_bookings SET told=? WHERE id=?', Date.now(), own(c, body.id).id);
      return desk(owner);
    },
    'POST block'({ owner, body }) {
      const c = must(owner),
        a = Number(body.start),
        b = Number(body.end),
        staff = inTeam(rules(c), body.staff);
      if (
        !Number.isSafeInteger(a) ||
        !Number.isSafeInteger(b) ||
        b <= a ||
        b - a > 31 * DAY ||
        a < Date.now() - DAY ||
        a > Date.now() + 800 * DAY
      )
        throw new No(400, 'Check the start and end time.');
      slow('x' + owner, 200, 60);
      safe(() => {
        if (C.clash(c, a, b, staff)) throw new No(409, 'There is already something at that time.');
        C.write(c, { start: a, end: b, name: text(body.note, 60) || 'Busy', status: 'ok', seen: 1, staff });
      });
      C.near.delete(c.id);
      return desk(owner);
    },
    'POST paid'({ owner, body }) {
      const c = mine(owner),
        n = Math.round(Number(body.sum) * 100) / 100;
      if (!(n >= 0 && n < 1e9)) throw new No(400, 'Write the amount as a number.', 'sum');
      if (c && typeof body.id === 'string')
        run(
          "UPDATE cal_bookings SET paid=? WHERE id=? AND cal=? AND kind<>'' AND status='ok'",
          ...[n, body.id, c.id],
        );
      return desk(owner);
    },
    'POST unwait'({ owner, body }) {
      const c = must(owner);
      run('DELETE FROM cal_wait WHERE id=? AND cal=?', text(body.id, 40), c.id);
      return desk(owner);
    },

    /* ---- clients: nothing to fill in, they come from the bookings ---- */
    'GET people'({ owner }) {
      const c = must(owner),
        t = Date.now();
      return {
        people: all(
          `SELECT b.person,max(b.start) last,min(CASE WHEN b.start>? AND b.status<>'off' THEN b.start END) next,
             sum(b.status<>'off') n,sum(b.mark='missed') missed,sum(b.status='off') off,sum(b.paid) paid,
             (SELECT name FROM cal_bookings x WHERE x.cal=b.cal AND x.person=b.person ORDER BY at DESC,rowid DESC LIMIT 1) name,
             (SELECT reply FROM cal_bookings x WHERE x.cal=b.cal AND x.person=b.person ORDER BY at DESC LIMIT 1) reply,
             coalesce((SELECT note FROM cal_people p WHERE p.cal=b.cal AND p.person=b.person),'') note
           FROM cal_bookings b WHERE b.cal=? AND b.kind<>'' AND b.person<>'' GROUP BY b.person ORDER BY max(b.start) DESC LIMIT 1000`,
          t,
          c.id,
        ),
      };
    },
    'GET person'({ owner, query }) {
      const c = must(owner);
      /* one booking, also one from long ago */
      if (query.id) return { bookings: [C.forDesk(rules(c))(own(c, query.id))] };
      return {
        bookings: all<Booking>(
          "SELECT * FROM cal_bookings WHERE cal=? AND person=? AND kind<>'' ORDER BY start DESC LIMIT 100",
          c.id,
          query.p || '',
        ).map(C.forDesk(rules(c))),
      };
    },
    'POST person'({ owner, body }) {
      const c = must(owner),
        p = text(body.p, 140),
        note = text(body.note, 1000);
      if (!count('SELECT count(*) n FROM cal_bookings WHERE cal=? AND person=?', c.id, p))
        throw new No(404, 'This client was not found.');
      if (note) run('INSERT OR REPLACE INTO cal_people VALUES(?,?,?)', c.id, p, note);
      else run('DELETE FROM cal_people WHERE cal=? AND person=?', c.id, p);
      return { ok: 1 };
    },
    /* somebody asks to be forgotten: the visits stay as numbers, the person goes */
    'POST forget'({ owner, body }) {
      const c = must(owner),
        p = text(body.p, 140);
      if (
        count(
          "SELECT count(*) n FROM cal_bookings WHERE cal=? AND person=? AND status<>'off' AND end>?",
          ...[c.id, p, Date.now()],
        )
      )
        throw new No(400, 'This client still has a visit ahead. Cancel it first.');
      if (p)
        safe(() => {
          run(
            "UPDATE cal_bookings SET name='Removed',reply='',addr='',note='',more='',person='' WHERE cal=? AND person=?",
            c.id,
            p,
          );
          run('DELETE FROM cal_people WHERE cal=? AND person=?', c.id, p);
          run('DELETE FROM cal_wait WHERE cal=? AND person=?', c.id, p);
          run('DELETE FROM cal_half WHERE cal=? AND person=?', c.id, p);
          for (const d of all<{ id: string; reply: string }>(
            "SELECT id,reply FROM cal_deal WHERE cal=? AND reply<>''",
            c.id,
          ))
            if (personOf(d.reply) === p) run("UPDATE cal_deal SET name='Removed',reply='' WHERE id=?", d.id);
          run(
            "UPDATE cal_refund SET name='Removed' WHERE cal=? AND ref IN(SELECT id FROM cal_bookings WHERE cal=? AND name='Removed')",
            ...[c.id, c.id],
          );
          run("UPDATE cal_bookings SET link='' WHERE cal=? AND name='Removed'", c.id);
          forgetGiver(C, c.id, p);
        });
      return { ok: 1 };
    },
    'GET numbers'({ owner, query }) {
      const c = must(owner),
        days = [30, 90, 365].includes(Number(query.days)) ? Number(query.days) : 30;
      return numbers(C, c, days);
    },

    'GET sheet'({ owner }) {
      return { text: sheet(C, must(owner)) };
    },

    /* ---- a link for one person, for one booking ---- */
    'POST once'({ owner, body, base }) {
      const c = must(owner),
        type = kindOf(rules(c), body.type),
        days = [1, 7, 30].includes(Number(body.days)) ? Number(body.days) : 7,
        key = id();
      slow('o' + owner, 100, 60);
      if (count('SELECT count(*) n FROM cal_once WHERE cal=?', c.id) >= 50)
        throw new No(400, 'Fifty open links is the most. Remove one first.');
      run(
        'INSERT INTO cal_once VALUES(?,?,?,?,?,?,?)',
        ...[id(), c.id, sha(key), type.id, text(body.note, 60), Date.now() + days * DAY, Date.now()],
      );
      return { ...desk(owner), made: key, base };
    },
    'POST unonce'({ owner, body }) {
      const c = must(owner);
      run('DELETE FROM cal_once WHERE id=? AND cal=?', text(body.id, 40), c.id);
      return desk(owner);
    },

    /* ---- passes: ten visits with one code. The money is between the owner and the client. ---- */
    'POST pass'({ owner, body }) {
      const c = must(owner),
        name = text(body.name, 60),
        total = Number(body.total),
        until = isDate(body.until) ? body.until : '',
        type = body.type ? kindOf(rules(c), body.type).id : '';
      if (!name) throw new No(400, 'Who is it for?', 'name');
      if (!Number.isInteger(total) || total < 1 || total > 200)
        throw new No(400, 'A pass has between 1 and 200 visits.', 'total');
      slow('o' + owner, 100, 60);
      run(
        'INSERT INTO cal_pass VALUES(?,?,?,?,?,?,?,?,?)',
        ...[id(), c.id, newCode(10), name, type, total, total, until, Date.now()],
      );
      return desk(owner);
    },
    'POST unpass'({ owner, body }) {
      const c = must(owner);
      run('DELETE FROM cal_pass WHERE id=? AND cal=?', text(body.id, 40), c.id);
      return desk(owner);
    },

    /* ---- discount codes: a word anybody may use, until it runs out ---- */
    'POST newcode'({ owner, body }) {
      const c = must(owner),
        code = text(body.code, 30)
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, ''),
        kind = body.kind === '-' ? '-' : '%',
        off = sum(body.sum),
        most = Number(body.most) || 0,
        type = body.type ? kindOf(rules(c), body.type).id : '';
      if (code.length < 4 || code.length > 20)
        throw new No(400, 'Use 4 to 20 letters and numbers, like SPRING10.', 'code');
      if (!off || (kind === '%' && off > 100))
        throw new No(
          400,
          kind === '%' ? 'Take off between 1 and 100 percent.' : 'How much comes off?',
          'sum',
        );
      if (!Number.isInteger(most) || most < 0 || most > 1e5)
        throw new No(400, 'Write how often it works as a whole number.', 'most');
      slow('o' + owner, 100, 60);
      if (count('SELECT count(*) n FROM cal_code WHERE cal=?', c.id) >= 100)
        throw new No(400, 'A hundred codes is the most. Remove one first.');
      if (
        count('SELECT count(*) n FROM cal_code WHERE cal=? AND code=?', c.id, code) ||
        count('SELECT count(*) n FROM cal_pass WHERE cal=? AND code=?', c.id, code) ||
        count('SELECT count(*) n FROM cal_gift WHERE cal=? AND code=?', c.id, code)
      )
        throw new No(400, 'You already have this code.', 'code');
      run(
        'INSERT INTO cal_code VALUES(?,?,?,?,?,?,?,?,0,?,?)',
        ...[id(), c.id, code, kind, off, type, isDate(body.until) ? body.until : '', most],
        ...[body.once === true ? 1 : 0, Date.now()],
      );
      return desk(owner);
    },
    'POST uncode'({ owner, body }) {
      const c = must(owner);
      run('DELETE FROM cal_code WHERE id=? AND cal=?', text(body.id, 40), c.id);
      return desk(owner);
    },

    /* ---- messages that leave by themselves ---- */
    'POST reach'({ owner, body }) {
      const c = must(owner);
      slow('l' + owner, 60, 60);
      C.reach.save(c.id, body);
      return desk(owner);
    },
    async 'POST tryreach'({ owner, body }) {
      const c = must(owner);
      slow('m' + owner, 10, 60);
      await C.reach.test(c, text(body.to, 120));
      return desk(owner);
    },

    /* ---- paying by card, through Invoice Optic ---- */
    async 'POST card'({ owner, body }) {
      const c = must(owner);
      slow('l' + owner, 60, 60);
      const part = [100, 50, 30, 25, 20, 10].includes(Number(body.part)) ? Number(body.part) : 100;
      await C.pay.connect(c.id, text(body.key, 100), body.must === true, part);
      return desk(owner);
    },
    'POST uncard'({ owner }) {
      const c = must(owner);
      if (count('SELECT count(*) n FROM cal_bookings WHERE cal=? AND due>? AND settled=0', c.id, Date.now()))
        throw new No(409, 'Somebody is paying right now. Try again in half an hour.');
      run('DELETE FROM cal_pay WHERE cal=?', c.id);
      return desk(owner);
    },

    /* ---- signals to other software ---- */
    'POST hook'({ owner, body }) {
      const c = must(owner);
      let u: URL;
      try {
        u = new URL(text(body.url, 600));
      } catch {
        throw new No(400, 'Paste the whole address. It starts with https.', 'url');
      }
      if ((u.protocol !== 'https:' && !process.env.CALENDAR_LINK_TEST) || u.username || u.password)
        throw new No(400, 'Paste the whole address. It starts with https.', 'url');
      slow('l' + owner, 20, 60);
      if (count('SELECT count(*) n FROM cal_hook WHERE cal=?', c.id) >= 5)
        throw new No(400, 'Five addresses is the most. Remove one first.');
      if (count('SELECT count(*) n FROM cal_hook WHERE cal=? AND url=?', c.id, u.href))
        throw new No(400, 'This address is already here.', 'url');
      run(
        "INSERT INTO cal_hook VALUES(?,?,?,?,0,'',?)",
        ...[id(), c.id, u.href, C.hooks.secret(), Date.now()],
      );
      return desk(owner);
    },
    async 'POST tryhook'({ owner, body }) {
      const c = must(owner),
        k = text(body.id, 40);
      slow('l' + owner, 20, 60);
      if (count('SELECT count(*) n FROM cal_hook WHERE id=? AND cal=?', k, c.id)) {
        C.tell(c.id, 'test', '', k);
        await C.hooks.flush();
      }
      return desk(owner);
    },
    'POST unhook'({ owner, body }) {
      const c = must(owner),
        k = text(body.id, 40);
      if (count('SELECT count(*) n FROM cal_hook WHERE id=? AND cal=?', k, c.id)) {
        run('DELETE FROM cal_send WHERE hook=?', k);
        run('DELETE FROM cal_hook WHERE id=?', k);
      }
      return desk(owner);
    },

    /* ---- another calendar of the owner. Its address is kept, its events are not: only the busy times. ---- */
    async 'POST link'({ owner, body }) {
      const c = must(owner);
      slow('l' + owner, 20, 60);
      if (count('SELECT count(*) n FROM cal_links WHERE cal=?', c.id) >= 12)
        throw new No(400, 'Twelve calendars is the most. Remove one first.');
      const a = address(text(body.url, 900));
      if (a.error !== undefined) throw new No(400, a.error, 'url');
      const again = () => {
        if (get('SELECT 1 FROM cal_links WHERE cal=? AND url=?', c.id, a.url))
          throw new No(400, 'This calendar is already here.', 'url');
      };
      again();
      let x: ReturnType<typeof read>;
      try {
        x = read(await C.fetch(a.url), { home: rules(c).tz });
        if (!x) throw new Oops('That address does not lead to a calendar.');
      } catch (e) {
        throw new No(400, e instanceof Oops ? e.message : 'That calendar could not be read.', 'url');
      }
      const k = id(),
        t = Date.now(),
        { name, busy } = x;
      safe(() => {
        again();
        run(
          "INSERT INTO cal_links(id,cal,name,url,tried,ok,err,staff) VALUES(?,?,?,?,?,?,'',?)",
          ...[k, c.id, (name && !name.includes('@') ? a.brand + ', ' + name : a.brand).slice(0, 60)],
          ...[a.url, t, t, inTeam(rules(c), body.staff)],
        );
        for (const [p, q] of busy) run('INSERT INTO cal_away VALUES(?,?,?)', k, p, q);
      });
      C.near.delete(c.id);
      return desk(owner);
    },
    'POST unlink'({ owner, body }) {
      const c = mine(owner);
      if (c && typeof body.id === 'string') run('DELETE FROM cal_links WHERE id=? AND cal=?', body.id, c.id);
      if (c) C.near.delete(c.id);
      return desk(owner);
    },
    async 'POST relink'({ owner }) {
      const c = mine(owner);
      slow('l' + owner, 20, 60);
      if (c) await C.refresh(c, 3e4, 12e3);
      return desk(owner);
    },
    'POST feed'({ owner }) {
      const c = mine(owner);
      if (c) run('UPDATE cal_calendars SET feed=? WHERE id=?', id(24), c.id);
      return desk(owner);
    },
  };
  return api;
};
