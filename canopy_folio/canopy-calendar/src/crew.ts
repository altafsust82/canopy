// People in the team see their own day. The owner sends an invitation that works once; after that the phone or computer is remembered.
import { DAY, id, sha, type Core } from './core.ts';
import { text } from './rules.ts';
import { No, type Api, type Booking, type CalendarRow, type Person } from './types.ts';

const STAY = 90 * DAY;
type In = { id: string; cal: string; person: string; until: number };

export const crewOf = (C: Core, c: CalendarRow) =>
  C.all<{ person: string; kind: string; n: number }>(
    'SELECT person,kind,count(*) n FROM cal_crew WHERE cal=? AND until>? GROUP BY person,kind',
    c.id,
    Date.now(),
  );

export const crewVisitor = (C: Core): Api => {
  const { get, all, run } = C;
  /** Who is this? Everything below only ever touches this one person's own visits. */
  const me = (key: unknown, ip: string): { c: CalendarRow; p: Person; x: In } => {
    C.slow('w' + ip, 400, 10);
    const x =
        typeof key === 'string' && /^[0-9a-f]{48}$/.test(key)
          ? get<In>("SELECT * FROM cal_crew WHERE secret=? AND kind='in' AND until>?", sha(key), Date.now())
          : undefined,
      c = x && get<CalendarRow>('SELECT * FROM cal_calendars WHERE id=?', x.cal),
      p = c && C.personIn(C.rules(c), x!.person);
    if (!x || !c || !p) throw new No(401, 'You are signed out. Ask for a new invitation.');
    if (x.until - Date.now() < STAY / 2)
      run('UPDATE cal_crew SET until=? WHERE id=?', Date.now() + STAY, x.id);
    return { c, p, x };
  };
  const day = (c: CalendarRow, p: Person) => {
    const r = C.rules(c),
      t = Date.now();
    return {
      name: p.name,
      with: C.whoOf(c.owner)?.name || '',
      tz: r.tz,
      money: r.money,
      where: r.where,
      visits: all<Booking>(
        `SELECT * FROM cal_bookings WHERE cal=? AND status<>'off' AND (staff=? OR (staff='' AND kind='')) AND end>? AND start<?
         ORDER BY start LIMIT 400`,
        ...[c.id, p.id, t - 14 * DAY, t + 90 * DAY],
      ).map((b) => ({ ...C.forDesk(r)(b), paid: 0, own: b.staff === p.id })),
    };
  };
  return {
    'POST crewin'({ body, ip }) {
      C.slow('w' + ip, 400, 10);
      const x =
        typeof body.invite === 'string' && /^[0-9a-f]{48}$/.test(body.invite)
          ? get<In>(
              "SELECT * FROM cal_crew WHERE secret=? AND kind='invite' AND until>?",
              sha(body.invite),
              Date.now(),
            )
          : undefined;
      if (!x) throw new No(404, 'This invitation has been used or is too old. Ask for a new one.');
      const key = id(24);
      run(
        "UPDATE cal_crew SET kind='in',secret=?,until=?,at=? WHERE id=?",
        ...[sha(key), Date.now() + STAY, Date.now(), x.id],
      );
      return { key };
    },
    'POST crew'({ body, ip }) {
      const { c, p } = me(body.key, ip);
      return day(c, p);
    },
    'POST crewout'({ body, ip }) {
      run('DELETE FROM cal_crew WHERE id=?', me(body.key, ip).x.id);
      return { ok: 1 };
    },
    'POST crewmark'({ body, ip }) {
      const { c, p } = me(body.key, ip);
      run(
        "UPDATE cal_bookings SET mark=? WHERE id=? AND cal=? AND staff=? AND kind<>'' AND status='ok' AND start<?",
        ...[body.mark === 'came' || body.mark === 'missed' ? body.mark : '', text(body.id, 40)],
        ...[c.id, p.id, Date.now()],
      );
      return day(c, p);
    },
    'POST crewblock'({ body, ip }) {
      const { c, p } = me(body.key, ip),
        a = Number(body.start),
        b = Number(body.end);
      if (
        !Number.isSafeInteger(a) ||
        !Number.isSafeInteger(b) ||
        b <= a ||
        b - a > 31 * DAY ||
        a < Date.now() - DAY ||
        a > Date.now() + 400 * DAY
      )
        throw new No(400, 'Check the start and the end.');
      C.slow('x' + c.owner + p.id, 60, 60);
      C.safe(() => {
        if (C.clash(c, a, b, p.id))
          throw new No(409, 'You already have something then. Ask for that visit to be moved first.');
        C.write(c, {
          ...{ start: a, end: b, name: text(body.note, 60) || 'Busy', status: 'ok', seen: 1, staff: p.id },
        });
      });
      C.near.delete(c.id);
      return day(c, p);
    },
    'POST crewfree'({ body, ip }) {
      const { c, p } = me(body.key, ip);
      run(
        "UPDATE cal_bookings SET status='off' WHERE id=? AND cal=? AND staff=? AND kind=''",
        ...[text(body.id, 40), c.id, p.id],
      );
      C.near.delete(c.id);
      return day(c, p);
    },
  };
};

export const crewOwner = (C: Core, desk: (owner: string) => object): Api => ({
  'POST invite'({ owner, body, base }) {
    const c = C.must(owner),
      p = C.personIn(C.rules(c), text(body.staff, 12)),
      key = id(24);
    if (!p) throw new No(400, 'Choose somebody in the team.');
    C.slow('o' + owner, 100, 60);
    C.run("DELETE FROM cal_crew WHERE cal=? AND person=? AND kind='invite'", c.id, p.id);
    C.run(
      "INSERT INTO cal_crew VALUES(?,?,?,?,'invite',?,?)",
      ...[id(), c.id, p.id, sha(key), Date.now() + 7 * DAY, Date.now()],
    );
    /* after the # nothing travels to a server or into its log */
    return { ...desk(owner), made: base + '/cal/team#' + key };
  },
  'POST signout'({ owner, body }) {
    const c = C.must(owner);
    C.run('DELETE FROM cal_crew WHERE cal=? AND person=?', c.id, text(body.staff, 12));
    return desk(owner);
  },
});
