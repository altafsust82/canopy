/* Canopy Calendar: one object that any Node server can use.
     const cal = calendar({ db, find })
   db    a node:sqlite database. All tables start with cal_, so it can live inside another product's file.
   find  (name, owner) => { owner, slug, name, about, photo, colour, back } or null. Says whose calendar a visitor may see.
     await cal.handle({ method, path, query, body, owner, ip, base })
       => { status, json | text | file, type, head } or null when the address is not ours */
import { core, sha, type Known, type Options } from './core.ts';
import { personOf } from './db.ts';
import { file } from './ics.ts';
import { ownerSide } from './owner.ts';
import { pollByLink } from './polls.ts';
import { crewPage, header, quiet, roomPage, shell, webFile, E, ver } from './pages.ts';
import { addDays, local, mins } from './time.ts';
import {
  No,
  type Ask,
  type Booking,
  type CalendarRow,
  type Owner,
  type Reply,
  type Request,
} from './types.ts';
import { bookings } from './sheet.ts';
import type { Own, Sent } from './reach.ts';
import { visitor } from './visitor.ts';
import { fill, isLang, WORDS } from './words.ts';

export { ver };
export { keyIn } from './vault.ts';
export { appFrom } from './app.ts';
const PLACES: Record<string, string> = {
  here: 'at your place',
  yours: 'at their place',
  phone: 'by phone',
  online: 'online',
};
const DEALS: Record<string, string> = {
  sent: 'sent',
  signed: 'accepted',
  deposit: 'accepted and paid',
  changes: 'asks for changes',
  no: 'not wanted',
};

export type { Booking, Ice, Owner, Reply, Request } from './types.ts';
export type { Own, Sent } from './reach.ts';
type Query = Record<string, string | undefined>;

export const calendar = (o: Options) => {
  const C = core(o),
    { get, all, run, count, rules, mine } = C,
    guest = visitor(C),
    desk = ownerSide(C);
  /* once a minute, and only for owners whose other software listens */
  const tick = async () => {
    await Promise.allSettled([C.hooks.tick(), C.reach.tick(), C.pay.tick()]);
  };
  setInterval(() => void tick(), 6e4).unref();
  type Times = { times: number[]; first?: number };

  /* before times are shown or taken, look at the other calendars once more: at most every ten minutes for looking, every minute for booking */
  const before = async (k: string, { query, body, owner: me }: Ask): Promise<void> => {
    if (!['GET times', 'GET again', 'POST book', 'POST move'].includes(k)) return;
    let c: CalendarRow | undefined;
    try {
      c =
        k === 'POST move'
          ? mine(C.byKey(body.t).owner)
          : C.open(k.startsWith('GET') ? query.who : body.who, me).c;
    } catch {
      return; // the answer itself will say what is wrong
    }
    if (c) await (k.startsWith('GET') ? C.refresh(c, 6e5, 2500) : C.refresh(c, 6e4, 4000));
  };
  const answer = async (q: Request, what: string): Promise<Reply> => {
    const k = `${q.method === 'HEAD' ? 'GET' : q.method} ${what}`,
      mustSignIn = Object.keys(desk).some((x) => x.endsWith(' ' + what)),
      f = mustSignIn ? desk[k] : guest.api[k];
    try {
      if (mustSignIn && !q.owner) throw new No(401, 'Please sign in again.');
      if (!f) throw new No(404, 'Nothing here.');
      const a: Ask = {
        query: q.query || {},
        body: q.body && typeof q.body === 'object' ? (q.body as Record<string, unknown>) : {},
        owner: q.owner || '',
        ip: q.ip || '',
        name: q.name || '',
        base: q.base || '',
        quiet: !!q.quiet,
      };
      await before(k, a);
      return { status: 200, json: await f(a) };
    } catch (e) {
      if (!(e instanceof No)) throw e;
      return { status: e.status, json: { error: e.message, at: e.at } };
    }
  };

  /** What can be booked travels inside the page, so the first screen needs no second trip. */
  const info = (w: Owner, q: Query, owner = ''): string => {
    try {
      const x = guest.api['GET open']!({
        query: { who: w.slug, v: q.v, o: q.o },
        ...{ body: {}, owner, ip: 'page', name: '', base: '' },
      });
      return `<script type="application/json" id="cc-info">${JSON.stringify(x).replace(/</g, '\\u003c')}</script>`;
    } catch {
      return '';
    }
  };
  const bookingPage = (t: string, ics: boolean, base: string): Reply | null => {
    let b: Known;
    try {
      b = C.byKey(t);
    } catch (e) {
      if (!(e instanceof No)) throw e;
      return null;
    }
    const w = C.whoOf(b.owner) || { name: 'Your booking', slug: '' },
      T = WORDS[isLang(b.lang) ? b.lang : 'en'];
    if (!ics)
      return shell(
        'Your booking',
        `${header(w)}<main id="cc-book" data-key="${t}" data-who="${E(w.slug || '')}"></main>`,
        w,
      );
    const l = b.series
      ? all<Booking>("SELECT * FROM cal_bookings WHERE series=? AND cal=? AND status<>'off'", b.series, b.cal)
      : [b];
    return {
      status: 200,
      type: 'text/calendar; charset=utf-8',
      text: file(
        w.name,
        (l.length ? l : [b]).map((x) => {
          const v = guest.seenBy({ ...x, owner: b.owner, rules: b.rules }, w, base);
          return {
            ...x,
            title: fill(T.event, { what: x.kind, who: (v.staff ? v.staff + ', ' : '') + w.name }),
            where: v.room || v.where,
            text: fill(T.sOpen, { link: base + '/cal/b/' + t }),
            /* the visitor's own phone reminds them, a day and two hours before */
            alarms: [1440, 120],
          };
        }),
      ),
      head: { ...quiet, 'content-disposition': 'attachment; filename="booking.ics"' },
    };
  };
  const pollPage = (k: string, ics: boolean): Reply | null => {
    const p = pollByLink(C, k),
      c = p && get<CalendarRow>('SELECT * FROM cal_calendars WHERE id=?', p.cal);
    if (!p || !c || (ics && !p.done)) return null;
    const w = C.whoOf(c.owner) || { name: p.title, slug: '' };
    if (!ics) return shell(p.title, `${header(w)}<main id="cc-book" data-poll="${k}"></main>`, w);
    return {
      status: 200,
      type: 'text/calendar; charset=utf-8',
      text: file(w.name, [
        {
          ...{ id: p.id, at: p.at, start: p.done, end: p.done + p.mins * 6e4, status: 'ok' },
          ...{ title: p.title + ' with ' + w.name, text: p.note, alarms: [1440, 120] },
        },
      ]),
      head: { ...quiet, 'content-disposition': 'attachment; filename="meeting.ics"' },
    };
  };
  const giftPage = (k: string): Reply | null => {
    const g = get<{ owner: string }>(
        'SELECT c.owner FROM cal_gift g JOIN cal_calendars c ON c.id=g.cal WHERE g.secret=?',
        sha(k),
      ),
      w = g && C.whoOf(g.owner);
    return w ? shell('Gift card', `${header(w)}<main id="cc-book" data-gift="${k}"></main>`, w) : null;
  };
  const feed = (k: string, base: string): Reply | null => {
    const c = get<CalendarRow>('SELECT * FROM cal_calendars WHERE feed=?', k);
    if (!c) return null;
    const r = rules(c);
    return {
      status: 200,
      type: 'text/calendar; charset=utf-8',
      text: file(
        (c.name || C.home) + ' bookings',
        all<Booking>(
          "SELECT * FROM cal_bookings WHERE cal=? AND end>? AND status<>'off' ORDER BY start LIMIT 1000",
          c.id,
          Date.now() - 90 * 864e5,
        ).map((b) => {
          const who = C.personIn(r, b.staff)?.name;
          return {
            ...b,
            title:
              (b.kind ? b.kind + ': ' + b.name : b.name) +
              (b.n > 1 ? ` (${b.n})` : '') +
              (who ? ', ' + who : ''),
            where: C.video(r, b)
              ? base + '/cal/room/' + C.roomOf(b) + '#' + C.hostKey(b)
              : b.place === 'yours'
                ? b.addr
                : b.kind
                  ? r.where
                  : '',
            text: [b.reply, b.note].filter(Boolean).join('\n'),
          };
        }),
      ),
      head: quiet,
    };
  };

  /** When the next visit is, short enough for a small box: "Today 10:00", "Tue 10:00" or "12 Jan". */
  const upNext = (cal: string, tz: string): string => {
    const t = Date.now(),
      b = get<{ start: number }>(
        "SELECT start FROM cal_bookings WHERE cal=? AND start>? AND status<>'off' AND kind<>'' AND due=0 ORDER BY start LIMIT 1",
        cal,
        t,
      );
    if (!b) return '';
    const day = local(tz, t).date,
      at = local(tz, b.start).date,
      say = (f: Intl.DateTimeFormatOptions) =>
        new Intl.DateTimeFormat('en-GB', { timeZone: tz, ...f }).format(b.start),
      hour = say({ hour: '2-digit', minute: '2-digit' });
    return at === day
      ? 'Today ' + hour
      : at < addDays(day, 7)
        ? say({ weekday: 'short' }) + ' ' + hour
        : say({ day: 'numeric', month: 'short' });
  };

  return {
    /** For the host: is booking on, what can be booked, how much is new. */
    about(owner: string) {
      const c = mine(owner),
        r = c && rules(c),
        w = r && local(r.tz, Date.now()),
        today = r && w ? (r.special.find((s) => s.date === w.date)?.spans ?? r.hours[w.day] ?? []) : [];
      return {
        on: !!r?.on,
        open:
          r && w
            ? {
                now:
                  !r.off.some((x) => w.date >= x.from && w.date <= x.to) &&
                  today.some(([a, b]) => w.min >= mins(a) && w.min < mins(b)),
              }
            : null,
        types: r?.on ? r.types.filter((t) => !t.hidden).map((t) => t.name) : [],
        news: c
          ? count("SELECT count(*) n FROM cal_bookings WHERE cal=? AND seen=0 AND kind<>'' AND due=0", c.id) +
            count('SELECT count(*) n FROM cal_wait WHERE cal=? AND seen=0', c.id)
          : 0,
        next: c
          ? count(
              "SELECT count(*) n FROM cal_bookings WHERE cal=? AND end>? AND status<>'off' AND kind<>''",
              c.id,
              Date.now(),
            )
          : 0,
        first: c && r ? upNext(c.id, r.tz) : '',
      };
    },
    /** Deletes everything about somebody. */
    remove(owner: string): void {
      const c = mine(owner);
      if (!c) return;
      C.near.delete(c.id);
      run('DELETE FROM cal_away WHERE link IN(SELECT id FROM cal_links WHERE cal=?)', c.id);
      run('DELETE FROM cal_send WHERE hook IN(SELECT id FROM cal_hook WHERE cal=?)', c.id);
      run('DELETE FROM cal_vote WHERE poll IN(SELECT id FROM cal_poll WHERE cal=?)', c.id);
      for (const t of [
        'links',
        'bookings',
        'people',
        'wait',
        'once',
        'pass',
        'code',
        'poll',
        'crew',
        'hook',
        'reach',
        'out',
        'sent',
        'pay',
        'gift',
        'refund',
        'half',
        'deal',
      ])
        run(`DELETE FROM cal_${t} WHERE cal=?`, c.id);
      run('DELETE FROM cal_calendars WHERE id=?', c.id);
    },
    /** For assistants: the kinds of visit and the free times, by owner. */
    visits(owner: string) {
      const c = mine(owner),
        r = c && rules(c),
        w = C.find(null, owner);
      return r?.on && w
        ? {
            tz: r.tz,
            money: r.money,
            types: r.types
              .filter((t) => !t.hidden)
              .map((t) => ({ id: t.id, name: t.name, mins: t.mins, about: t.about, price: t.price })),
            times: (type: string, from: string, days: number) =>
              guest.api['GET times']!({
                query: { who: w.slug, type, from, days: String(days) },
                ip: 'assistant' + owner,
                ...{ body: {}, owner: '', name: '', base: '' },
              }) as Times,
          }
        : null;
    },
    /** Where the owner's days begin and end, also while online booking is off. */
    zone(owner: string): string {
      const c = mine(owner);
      return c ? rules(c).tz : '';
    },
    /** The mailbox and text account the owner chose, for letters of your own. null before there is a calendar. */
    ways(owner: string) {
      const c = mine(owner);
      return c ? C.reach.ways(c.id) : null;
    },
    /** Sends one letter through that account, as the owner. The limits for each address count here too. */
    async send(owner: string, m: Own): Promise<Sent> {
      const c = mine(owner);
      return c ? C.reach.send(c, m) : { ok: false, why: 'No mailbox is chosen yet.', again: false };
    },
    /** Every booking with what was told, for the owner's own copy. */
    list(owner: string) {
      const c = mine(owner);
      return c ? bookings(C, c) : [];
    },
    count(owner: string, since: number): number {
      const c = mine(owner);
      return c
        ? count("SELECT count(*) n FROM cal_bookings WHERE cal=? AND kind<>'' AND at>=?", c.id, since)
        : 0;
    },
    /** Did somebody with this email or phone number book before? */
    knows(owner: string, reply: string): boolean {
      const c = mine(owner),
        who = personOf(reply);
      return (
        !!c && !!who && count('SELECT count(*) n FROM cal_bookings WHERE cal=? AND person=?', c.id, who) > 0
      );
    },
    /** Tells the programs that listen about something outside the calendar. */
    tell(owner: string, event: 'message.new', ref: string): void {
      const c = mine(owner);
      if (c) C.tell(c.id, event, ref);
    },
    /** A visit that really took place: for a review that only this guest can write. */
    visited(owner: string, id: string): { name: string; reply: string; kind: string } | null {
      const c = mine(owner);
      return (
        (c &&
          get<{ name: string; reply: string; kind: string }>(
            "SELECT name,reply,kind FROM cal_bookings WHERE id=? AND cal=? AND status='ok' AND mark<>'missed' AND end<? AND name<>''",
            ...[id, c.id, Date.now()],
          )) ||
        null
      );
    },
    /** Visits and proposals of one person, for a list of everything with them. */
    history(owner: string, reply: string): { at: number; k: 'visit' | 'quote'; t: string; s?: string }[] {
      const c = mine(owner),
        who = personOf(reply),
        /* a phone number is the same with and without the country */
        same = (v: string) =>
          v === who ||
          (!who.includes('@') && who.length > 8 && !v.includes('@') && v.slice(-9) === who.slice(-9));
      if (!c || !who) return [];
      const money = (n: number) => n.toLocaleString('en-GB', { maximumFractionDigits: 2 }),
        now = Date.now();
      return [
        ...all<{
          start: number;
          type: string;
          place: string;
          status: string;
          mark: string;
          paid: number;
          person: string;
        }>(
          "SELECT start,type,place,status,mark,paid,person FROM cal_bookings WHERE cal=? AND kind<>'' AND person<>'' ORDER BY start DESC LIMIT 2000",
          c.id,
        )
          .filter((b) => same(b.person))
          .map((b) => ({
            at: b.start,
            k: 'visit' as const,
            t:
              (b.status === 'off'
                ? 'Cancelled: '
                : b.status === 'ask'
                  ? 'Asks for: '
                  : b.start > now
                    ? 'Booked: '
                    : b.mark === 'missed'
                      ? 'Did not come: '
                      : 'Visit: ') + b.type,
            s:
              [PLACES[b.place] || '', b.paid ? 'paid ' + money(b.paid) : ''].filter(Boolean).join(', ') ||
              undefined,
          })),
        ...all<{ at: number; title: string; sum: number; state: string; reply: string }>(
          "SELECT at,title,sum,state,reply FROM cal_deal WHERE cal=? AND reply<>'' ORDER BY at DESC LIMIT 1000",
          c.id,
        )
          .filter((d) => same(personOf(d.reply)))
          .map((d) => ({
            at: d.at,
            k: 'quote' as const,
            t: 'Proposal: ' + d.title,
            s: money(d.sum) + (DEALS[d.state] ? ', ' + DEALS[d.state] : ''),
          })),
      ];
    },
    /** Money written down since a moment, by the day of the visit. */
    paid(owner: string, since: number): { n: number; sum: number } {
      const c = mine(owner),
        x =
          c &&
          get<{ n: number; sum: number }>(
            'SELECT count(*) n,coalesce(sum(paid),0) sum FROM cal_bookings WHERE cal=? AND paid>0 AND start>=?',
            c.id,
            since,
          );
      return { n: x?.n || 0, sum: x?.sum || 0 };
    },
    /** Money by the kind of visit, since a moment. */
    paidBy(owner: string, since: number): { t: string; sum: number; n: number }[] {
      const c = mine(owner);
      return c
        ? all<{ t: string; sum: number; n: number }>(
            'SELECT kind t,sum(paid) sum,count(*) n FROM cal_bookings WHERE cal=? AND paid>0 AND start>=? GROUP BY kind',
            c.id,
            since,
          )
        : [];
    },
    /** Bookings by the post, advert or website that led to them, and what they brought in. */
    sources(owner: string, since: number): { t: string; n: number; sum: number }[] {
      const c = mine(owner);
      return c
        ? all<{ t: string; n: number; sum: number }>(
            "SELECT CASE WHEN camp<>'' THEN camp ELSE via END t,count(*) n,sum(paid) sum FROM cal_bookings WHERE cal=? AND at>=? AND kind<>'' AND due=0 GROUP BY 1",
            c.id,
            since,
          )
        : [];
    },
    /** Bookings that an assistant prepared, and the money they brought in. */
    helped(owner: string, since: number): { n: number; paid: number; sum: number } {
      const c = mine(owner),
        x =
          c &&
          get<{ n: number; paid: number; sum: number }>(
            `SELECT count(*) n,coalesce(sum(paid>0),0) paid,coalesce(sum(paid),0) sum FROM cal_bookings WHERE cal=? AND at>=? AND more LIKE '%"by":"%'`,
            c.id,
            since,
          );
      return { n: x?.n || 0, paid: x?.paid || 0, sum: x?.sum || 0 };
    },
    /** Visits that took place and were paid, and that an assistant prepared or the directory sent. Refunds are taken off already. */
    brought(
      owner: string,
      since: number,
      directory: string,
    ): { money: string; l: { at: number; kind: string; sum: number; by: 'assistant' | 'directory' }[] } {
      const c = mine(owner);
      const l = c
        ? all<{ at: number; kind: string; sum: number; by: 'assistant' | 'directory' }>(
            `SELECT start at,kind,paid sum,CASE WHEN more LIKE '%"by":"%' THEN 'assistant' ELSE 'directory' END by FROM cal_bookings
             WHERE cal=? AND start>=? AND end<? AND status='ok' AND mark<>'missed' AND paid>0 AND (more LIKE '%"by":"%' OR camp=?) ORDER BY start DESC LIMIT 2000`,
            c.id,
            since,
            Date.now(),
            directory,
          )
        : [];
      return { money: c ? rules(c).money : 'USD', l };
    },
    /** Whether the newest proposal of this person is accepted and every part of it is paid. */
    allPaid(owner: string, reply: string): boolean {
      const c = mine(owner),
        who = personOf(reply);
      if (!c || !who) return false;
      const d = all<{ id: string; reply: string; state: string; part: number }>(
        "SELECT id,reply,state,part FROM cal_deal WHERE cal=? AND reply<>'' ORDER BY at DESC LIMIT 1000",
        c.id,
      ).find((x) => personOf(x.reply) === who);
      if (d?.state !== 'deposit') return false;
      const parts = all<{ paid: number }>('SELECT paid FROM cal_part WHERE deal=?', d.id);
      return parts.length ? parts.every((x) => x.paid > 0) : d.part >= 100;
    },
    /** The next free moment for the first kind of visit, in words, by the owner's own clock. Kept for a minute. */
    soon(owner: string): string {
      const c = mine(owner),
        r = c && rules(c),
        type = r?.types.find((x) => !x.hidden);
      if (!c || !r?.on || !type) return '';
      const t = Date.now(),
        had = C.near.get(c.id);
      if (had && t - had.t < 6e4 && had.r === c.rules) return had.v;
      const day = local(r.tz, t).date,
        say = (x: number, f: Intl.DateTimeFormatOptions) =>
          new Intl.DateTimeFormat('en-GB', { timeZone: r.tz, ...f }).format(x);
      let v = '';
      for (let i = 0; i < 4 && !v; i++) {
        const x = C.times(c, r, { type }, addDays(day, i * 14), 14, t)[0]?.t;
        if (!x) continue;
        const d = local(r.tz, x).date;
        v =
          (d === day
            ? 'Today'
            : d === addDays(day, 1)
              ? 'Tomorrow'
              : say(x, { weekday: 'short', day: 'numeric', month: 'short' })) +
          ', ' +
          say(x, { hour: '2-digit', minute: '2-digit' });
      }
      if (C.near.size > 3000) C.near.clear();
      C.near.set(c.id, { t, v, r: c.rules });
      return v;
    },
    /** The booking page, to serve at any address. query: v shows a hidden visit, o is a link for one booking,
        embed is for inside another website. Then the reply says frame: true, and your server must allow framing. */
    /** me: who is signed in. The owner can practise with ?try=1, also before booking is on. */
    page(w: Owner & { owner?: string }, query: Query = {}, me = ''): Reply {
      const inside = query.embed !== undefined,
        trial = !inside && query.try !== undefined && !!me && C.find(w.slug)?.owner === me,
        p = shell(
          'Book with ' + w.name,
          `${header(w, inside)}${trial ? '<p class="cc-try"><b>Practice</b>Nothing is saved or sent.</p>' : ''}<main id="cc-book" data-who="${E(w.slug)}"${trial ? ' data-try' : ''}></main>${info(w, query, trial ? me : '')}`,
          w,
          inside,
        );
      return inside ? { ...p, frame: true } : p;
    },
    /** What happens by itself once a minute. For tests, and for servers that sleep in between. */
    tick,
    async handle(q: Request): Promise<Reply | null> {
      const api = q.path.match(/^\/api\/cal\/([a-z]+)$/)?.[1];
      if (api) return answer(q, api);
      if (!['GET', 'HEAD'].includes(q.method) || !q.path.startsWith('/cal/')) return null;
      const web = webFile(q.path, q.query?.v);
      if (web) return web;
      const b = q.path.match(/^\/cal\/b\/([0-9a-f]{48})(\.ics)?$/);
      if (b) return bookingPage(b[1]!, !!b[2], q.base || '');
      const gift = q.path.match(/^\/cal\/gift\/([0-9a-f]{48})$/)?.[1];
      if (gift) return giftPage(gift);
      const poll = q.path.match(/^\/cal\/poll\/([0-9a-f]{32})(\.ics)?$/);
      if (poll) return pollPage(poll[1]!, !!poll[2]);
      if (q.path === '/cal/team') return crewPage();
      const room = q.path.match(/^\/cal\/room\/([0-9a-f]{32})$/);
      if (room) return roomPage(room[1]!);
      const f = q.path.match(/^\/cal\/feed\/([0-9a-f]{48})\.ics$/);
      return f ? feed(f[1]!, q.base || '') : null;
    },
  };
};
export type Calendar = ReturnType<typeof calendar>;
