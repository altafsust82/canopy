// Signals to other software: when something happens to a booking, an address of the owner is told about it.
// Only which booking is kept while a signal waits. What is sent is read at the last moment, so a client who was forgotten stays forgotten.
import { LATER } from './half.ts';
import { createHmac, randomBytes } from 'node:crypto';
import type { Store } from './db.ts';
import { Oops } from './get.ts';
import type { Booking, More, Rules } from './types.ts';

export type Event =
  | 'booking.new'
  | 'booking.confirmed'
  | 'booking.moved'
  | 'booking.cancelled'
  | 'booking.soon'
  | 'waiting.new'
  | 'booking.unfinished'
  /* something that happened where the calendar is built in */
  | 'message.new'
  | 'test';
type Row = { id: number; event: Event; ref: string; at: number; tries: number };
type Hook = { id: string; cal: string; url: string; secret: string };
/** What the program around this calendar knows about its own events: the facts, and one line in plain words. */
export type Outside = (owner: string, event: string, ref: string) => { data: object; line: string } | null;
type Post = (url: string, body: string, head: Record<string, string>) => Promise<unknown>;

const teams = (h: string) => /\.(webhook\.office|logic\.azure|api\.powerplatform)\.com$/.test(h);
/** Slack, Discord and Teams show a line of text. Every other program gets the facts, and the same line. */
export const shape = (url: string, all: object, line: string): string => {
  const h = new URL(url).hostname;
  if (h === 'hooks.slack.com')
    return JSON.stringify({
      text: line.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!),
    });
  if (h === 'discord.com' || h === 'discordapp.com')
    return JSON.stringify({ content: line.slice(0, 1900), allowed_mentions: { parse: [] } });
  if (teams(h))
    return JSON.stringify({
      type: 'message',
      attachments: [
        {
          contentType: 'application/vnd.microsoft.card.adaptive',
          content: {
            ...{ type: 'AdaptiveCard', version: '1.4' },
            body: [{ type: 'TextBlock', text: line, wrap: true }],
          },
        },
      ],
    });
  return JSON.stringify({ ...all, text: line });
};

/** Minutes to wait before each new try. After the last one it is given up. */
const AGAIN = [1, 10, 60, 360];
const DAY = 864e5;

export const hooks = (S: Store, rules: (c: { rules: string }) => Rules, post: Post, outside?: Outside) => {
  const { get, all, run, count } = S;

  const about = (h: Hook, r: Row): { data: object; line: string } | null => {
    if (r.event === 'test')
      return { data: { hello: 'It works.' }, line: 'It works. Bookings will show here.' };
    const c = get<{ rules: string; owner: string }>(
      'SELECT rules,owner FROM cal_calendars WHERE id=?',
      h.cal,
    );
    if (!c) return null;
    if (r.event === 'message.new') return outside?.(c.owner, r.event, r.ref) || null;
    const R = rules(c),
      person = (k: string) => R.staff.find((p) => p.id === k)?.name || '';
    if (r.event === 'booking.unfinished') {
      /* somebody who finished after all is not in this list any more */
      const w = get<Record<string, string | number>>(
        'SELECT * FROM cal_half WHERE id=? AND cal=?',
        r.ref,
        h.cal,
      );
      const visit = w && (R.types.find((t) => t.id === w.type)?.name || 'a visit');
      return w
        ? {
            line: `${w.name || 'Somebody'} wanted ${visit}, but did not finish booking. ${w.reply}`,
            data: {
              unfinished: {
                ...{ visit: R.types.find((t) => t.id === w.type)?.name || '', name: w.name },
                ...{ contact: w.reply, language: w.lang, since: new Date(Number(w.at)).toISOString() },
              },
            },
          }
        : null;
    }
    if (r.event === 'waiting.new') {
      const w = get<Record<string, string | number>>(
        'SELECT * FROM cal_wait WHERE id=? AND cal=?',
        r.ref,
        h.cal,
      );
      return w
        ? {
            line: `${w.name} is waiting for a place: ${R.types.find((t) => t.id === w.type)?.name || 'a visit'}. ${w.reply}`,
            data: {
              waiting: {
                ...{ id: w.id, visit: R.types.find((t) => t.id === w.type)?.name || '', name: w.name },
                ...{ contact: w.reply, note: w.note, from: w.a, until: w.b, people: w.n },
              },
            },
          }
        : null;
    }
    const b = get<Booking>('SELECT * FROM cal_bookings WHERE id=? AND cal=?', r.ref, h.cal);
    /* a reminder for something that was cancelled or is over would only confuse */
    if (!b || (r.event === 'booking.soon' && (b.status !== 'ok' || b.start < Date.now()))) return null;
    const m = b.more ? (JSON.parse(b.more) as More) : { answers: [], extras: [] };
    const what = {
      ...{ 'booking.new': b.status === 'ask' ? 'Asks for' : 'New booking', 'booking.confirmed': 'Confirmed' },
      ...{ 'booking.moved': 'Moved', 'booking.cancelled': 'Cancelled', 'booking.soon': 'Tomorrow or sooner' },
    }[r.event as 'booking.new'];
    const day = new Intl.DateTimeFormat('en-GB', {
      ...{ weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' },
      timeZone: R.tz,
    }).format(b.start);
    return {
      line: `${what}: ${b.kind}, ${day}, ${b.name}${b.n > 1 ? `, ${b.n} people` : ''}. ${b.reply}`,
      data: {
        booking: {
          ...{ id: b.id, visit: b.kind, start: new Date(b.start).toISOString() },
          ...{ end: new Date(b.end).toISOString(), timeZone: R.tz, place: b.place },
          status: { ok: 'confirmed', ask: 'waiting for an answer', off: 'cancelled' }[b.status],
          ...{ name: b.name, contact: b.reply, address: b.addr, note: b.note, people: b.n },
          ...{ with: person(b.staff), price: b.price, currency: R.money, extras: m.extras },
          answers: m.answers.map(([question, answer]) => ({ question, answer })),
        },
      },
    };
  };

  let going = false,
    soon = false;
  const send = async (h: Hook, l: Row[]): Promise<void> => {
    for (const r of l) {
      const data = about(h, r);
      if (!data) {
        run('DELETE FROM cal_send WHERE id=?', r.id);
        continue;
      }
      const body = shape(h.url, { id: `${h.id}-${r.id}`, event: r.event, at: r.at, ...data.data }, data.line),
        t = String(Date.now());
      let err = '';
      try {
        await post(h.url, body, {
          'content-type': 'application/json',
          'x-canopy-time': t,
          'x-canopy-signature':
            'sha256=' + createHmac('sha256', h.secret).update(`${t}.${body}`).digest('hex'),
        });
      } catch (e) {
        err = e instanceof Oops ? e.message : 'It did not answer.';
      }
      run('UPDATE cal_hook SET err=?,ok=CASE WHEN ?=? THEN ? ELSE ok END WHERE id=?', err, err, '', +t, h.id);
      const wait = AGAIN[r.tries];
      if (!err || !wait || r.event === 'test') run('DELETE FROM cal_send WHERE id=?', r.id);
      else run('UPDATE cal_send SET tries=tries+1,next=? WHERE id=?', Date.now() + wait * 6e4, r.id);
      if (err) return; // the others wait for the same address, so they wait too
    }
  };
  /** Sends what is due. Every address on its own, so a slow one holds up nobody else. */
  const flush = async (): Promise<void> => {
    if (going) {
      soon = true;
      return;
    }
    going = true;
    try {
      do {
        soon = false;
        const l = all<Hook>(
          'SELECT * FROM cal_hook h WHERE EXISTS(SELECT 1 FROM cal_send s WHERE s.hook=h.id AND s.next<=?)',
          Date.now(),
        );
        await Promise.all(
          l.map((h) =>
            send(
              h,
              all<Row>(
                'SELECT * FROM cal_send WHERE hook=? AND next<=? ORDER BY id LIMIT 20',
                h.id,
                Date.now(),
              ),
            ),
          ),
        );
      } while (soon);
    } finally {
      going = false;
    }
  };
  const start = () => {
    setTimeout(() => void flush().catch(() => {}), 5).unref();
  };

  /** Something happened. Costs one look when nobody listens. */
  const tell = (cal: string, event: Event, ref: string, only = ''): void => {
    const l = all<{ id: string }>('SELECT id FROM cal_hook WHERE cal=?', cal).filter(
      (h) => !only || h.id === only,
    );
    for (const h of l) {
      if (count('SELECT count(*) n FROM cal_send WHERE hook=?', h.id) >= 1000) continue;
      run(
        'INSERT INTO cal_send(hook,event,ref,at,tries,next) VALUES(?,?,?,?,0,0)',
        h.id,
        event,
        ref,
        Date.now(),
      );
    }
    if (l.length) start();
  };
  /** Once a minute: visits that begin within a day, and signals that did not get through. */
  const tick = async (): Promise<void> => {
    const t = Date.now();
    for (const w of all<{ id: string; cal: string }>(
      'SELECT id,cal FROM cal_half WHERE hinted=0 AND at<? AND cal IN(SELECT cal FROM cal_hook) LIMIT 200',
      t - LATER * 6e4,
    )) {
      run('UPDATE cal_half SET hinted=1 WHERE id=?', w.id);
      tell(w.cal, 'booking.unfinished', w.id);
    }
    for (const b of all<{ id: string; cal: string }>(
      `SELECT b.id,b.cal FROM cal_bookings b WHERE b.cal IN(SELECT cal FROM cal_hook) AND b.status='ok' AND b.kind<>''
         AND b.hinted=0 AND b.start>? AND b.start<=? AND b.at<b.start-? LIMIT 200`,
      t,
      t + DAY,
      DAY,
    )) {
      run('UPDATE cal_bookings SET hinted=1 WHERE id=?', b.id);
      tell(b.cal, 'booking.soon', b.id);
    }
    await flush();
  };
  return { tell, tick, flush, secret: () => randomBytes(24).toString('hex') };
};
export type Hooks = ReturnType<typeof hooks>;
