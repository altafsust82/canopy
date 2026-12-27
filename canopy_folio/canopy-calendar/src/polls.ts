// A meeting poll: the owner offers some times, everybody says which ones suit, and the owner decides.
import { id, sha, soonish, type Core } from './core.ts';
import { text } from './rules.ts';
import { No, type Api, type CalendarRow } from './types.ts';

export type Poll = {
  id: string;
  cal: string;
  link: string;
  title: string;
  mins: number;
  note: string;
  times: string;
  done: number;
  at: number;
};
type Vote = { id: string; name: string; picks: string };
const listOf = (t: string): number[] => JSON.parse(t) as number[];

export const pollByLink = (C: Core, k: unknown): Poll | undefined =>
  typeof k === 'string' && /^[0-9a-f]{32}$/.test(k)
    ? C.get<Poll>('SELECT * FROM cal_poll WHERE link=?', k)
    : undefined;
const votes = (C: Core, p: string) =>
  C.all<Vote>('SELECT id,name,picks FROM cal_vote WHERE poll=? ORDER BY at', p);

/** For the desk: every poll with who said yes to what. */
export const pollsOf = (C: Core, c: CalendarRow) =>
  C.all<Poll>('SELECT * FROM cal_poll WHERE cal=? ORDER BY at DESC LIMIT 30', c.id).map((p) => {
    const v = votes(C, p.id).map((x) => ({ name: x.name, picks: listOf(x.picks) }));
    return {
      ...{ id: p.id, link: p.link, title: p.title, mins: p.mins, note: p.note, done: p.done },
      people: v.map((x) => x.name),
      times: listOf(p.times).map((t) => ({
        start: t,
        who: v.filter((x) => x.picks.includes(t)).map((x) => x.name),
        busy: !p.done && t > Date.now() && C.clash(c, t, t + p.mins * 6e4, ''),
      })),
    };
  });

export const pollVisitor = (C: Core): Api => {
  const show = (k: unknown, key: unknown) => {
    const p = pollByLink(C, k);
    if (!p) throw new No(404, 'This poll was not found.');
    const c = C.get<CalendarRow>('SELECT * FROM cal_calendars WHERE id=?', p.cal)!,
      v = votes(C, p.id),
      me =
        typeof key === 'string' && key
          ? C.get<Vote>('SELECT id,name,picks FROM cal_vote WHERE poll=? AND secret=?', p.id, sha(key))
          : undefined;
    return {
      p,
      me,
      json: {
        ...{ title: p.title, mins: p.mins, note: p.note, done: p.done, people: v.length },
        with: C.whoOf(c.owner)?.name || '',
        tz: C.rules(c).tz,
        /* how many, never who: that is for the owner */
        times: listOf(p.times).map((t) => ({
          start: t,
          n: v.filter((x) => listOf(x.picks).includes(t)).length,
          past: t < Date.now(),
        })),
        name: me?.name || '',
        mine: me ? listOf(me.picks) : [],
      },
    };
  };
  return {
    'GET poll'({ query, ip }) {
      C.slow('k' + ip, 200, 10);
      return show(query.p, query.key).json;
    },
    'POST vote'({ body, ip }) {
      if (body.site) return { ok: 1 };
      C.slow('v' + ip, 30, 60);
      const { p, me } = show(body.p, body.key),
        name = text(body.name, 60),
        picks = Array.isArray(body.picks)
          ? listOf(p.times).filter((t) => (body.picks as unknown[]).includes(t) && t > Date.now())
          : [];
      if (p.done) throw new No(409, 'The time has already been decided.');
      if (!name) throw new No(400, 'Add your name.', 'name');
      let key = String(body.key || '');
      if (me) C.run('UPDATE cal_vote SET name=?,picks=? WHERE id=?', name, JSON.stringify(picks), me.id);
      else {
        if (C.count('SELECT count(*) n FROM cal_vote WHERE poll=?', p.id) >= 100)
          throw new No(409, 'This poll is full.');
        key = id(24);
        C.run(
          'INSERT INTO cal_vote VALUES(?,?,?,?,?,?)',
          ...[id(), p.id, sha(key), name, JSON.stringify(picks), Date.now()],
        );
      }
      return { ...show(body.p, key).json, key };
    },
  };
};

export const pollOwner = (C: Core, desk: (owner: string) => object): Api => {
  const own = (c: CalendarRow, k: unknown): Poll => {
    const p = C.get<Poll>('SELECT * FROM cal_poll WHERE id=? AND cal=?', text(k, 40), c.id);
    if (!p) throw new No(404, 'This poll was not found.');
    return p;
  };
  return {
    'POST newpoll'({ owner, body }) {
      const c = C.must(owner),
        title = text(body.title, 80),
        mins = Number(body.mins),
        times = Array.isArray(body.times)
          ? [...new Set((body.times as unknown[]).slice(0, 20).map(Number))]
              .filter((t) => soonish(t) && t > Date.now())
              .sort((a, b) => a - b)
          : [];
      if (!title) throw new No(400, 'What is it about?', 'title');
      if (!Number.isInteger(mins) || mins < 5 || mins > 1440)
        throw new No(400, 'Check how long it takes.', 'mins');
      if (times.length < 2) throw new No(400, 'Offer at least two times that are still ahead.', 'd');
      C.slow('o' + owner, 100, 60);
      if (C.count('SELECT count(*) n FROM cal_poll WHERE cal=?', c.id) >= 30)
        throw new No(400, 'Thirty polls is the most. Remove one first.');
      C.run(
        'INSERT INTO cal_poll VALUES(?,?,?,?,?,?,?,0,?)',
        ...[id(), c.id, id(), title, mins, text(body.note, 200), JSON.stringify(times), Date.now()],
      );
      return desk(owner);
    },
    'POST endpoll'({ owner, body }) {
      const c = C.must(owner),
        p = own(c, body.id),
        start = Number(body.start);
      if (p.done) throw new No(400, 'This poll is already decided.');
      if (!listOf(p.times).includes(start) || start < Date.now())
        throw new No(400, 'Choose one of the times that are still ahead.');
      C.safe(() => {
        const end = start + p.mins * 6e4,
          who = votes(C, p.id).filter((v) => listOf(v.picks).includes(start));
        if (C.clash(c, start, end, ''))
          throw new No(409, 'There is already something in your calendar at that time.');
        const b = C.write(c, {
          ...{ start, end, name: p.title, kind: 'Meeting', place: 'here', status: 'ok', seen: 1 },
          note: [who.map((v) => v.name).join(', '), p.note].filter(Boolean).join('. ').slice(0, 500),
          n: Math.max(1, who.length),
        });
        /* a meeting is not a client */
        C.run("UPDATE cal_bookings SET person='' WHERE id=?", b.id);
        C.run('UPDATE cal_poll SET done=? WHERE id=?', start, p.id);
      });
      C.near.delete(c.id);
      return desk(owner);
    },
    'POST unpoll'({ owner, body }) {
      const p = own(C.must(owner), body.id);
      C.run('DELETE FROM cal_vote WHERE poll=?', p.id);
      C.run('DELETE FROM cal_poll WHERE id=?', p.id);
      return desk(owner);
    },
  };
};
