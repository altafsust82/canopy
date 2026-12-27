// Paying by card, through the invoice program of the owner (Invoice Optic). It makes the invoice, takes the card and keeps the money side.
// Here we only ask it for a link, and later whether that link was paid.
import type { Store } from './db.ts';
import { Oops, type Heard } from './get.ts';
import { No, type Booking, type Rules } from './types.ts';
import type { Vault } from './vault.ts';

export type PayRow = { cal: string; lock: string; must: number; ok: number; err: string };
type Bill = { id: string; link: string; total: number };
type Gift = { id: string; cal: string; sum: number; inv: string; settled: number };
type Line = { description: string; quantity: number; unit_price: number };
/** Minutes a time is kept for somebody who has to pay first. */
export const HOLD = 30;
const DAY = 864e5,
  AWAY = 'Card payment is not working right now. Please try again later, or contact them.';

export const paying = (
  C: Pick<Store, 'get' | 'all' | 'run' | 'safe'> & {
    vault: Vault;
    call(method: string, url: string, head: Record<string, string>, body?: string): Promise<Heard>;
    site: string;
    invoices: string;
    fits(b: Booking): boolean;
    paid(l: Booking[], back: boolean): void;
    given(id: string): void;
    drop(b: Booking): void;
  },
) => {
  const { get, all, run, safe } = C;
  const row = (cal: string) => get<PayRow>('SELECT * FROM cal_pay WHERE cal=?', cal);
  const ask = async (
    cal: string,
    method: string,
    path: string,
    body?: object,
    key = '',
  ): Promise<Heard['json']> => {
    const x = row(cal),
      token = key || (x ? C.vault.open('pay' + cal, x.lock) : '');
    if (!token) throw new Oops('Connect Invoice Optic again.');
    let r: Heard;
    try {
      r = await C.call(
        method,
        C.invoices + '/api/v1' + path,
        { authorization: 'Bearer ' + token, ...(body ? { 'content-type': 'application/json' } : {}) },
        body && JSON.stringify(body),
      );
    } catch {
      throw new Oops('Invoice Optic did not answer.');
    }
    if (r.code >= 200 && r.code < 300) return (r.json as { data?: unknown } | null)?.data ?? r.json;
    throw new Oops(
      {
        401: 'Invoice Optic does not know this key. Make a new one there.',
        402: 'Invoice Optic answers other programs only with its Pro plan.',
        403: 'This key can only read. Make one that can also write.',
        404: 'This version of Invoice Optic cannot make pay links for other programs yet.',
      }[r.code] || 'Invoice Optic could not do this.',
    );
  };
  const noted = (cal: string, e: unknown) =>
    run('UPDATE cal_pay SET err=? WHERE cal=?', e instanceof Oops ? e.message : 'Something went wrong.', cal);

  const make = async (
    cal: string,
    r: Rules,
    client: { name: string; reply: string },
    lines: Line[],
    more: object,
  ): Promise<Bill> => {
    const mail = client.reply.includes('@'),
      made = (await ask(cal, 'POST', '/invoices', {
        ...{ type: 'invoice', client: { name: client.name, [mail ? 'email' : 'phone']: client.reply } },
        ...{ lines, currency: r.money, due_in_days: 0, ...more },
      })) as { id?: unknown };
    if (typeof made?.id !== 'string' || !/^[\w-]{1,100}$/.test(made.id))
      throw new Oops('Invoice Optic could not do this.');
    const x = (await ask(cal, 'POST', `/invoices/${made.id}/share`, {})) as {
      pay_link?: unknown;
      total?: unknown;
    };
    if (typeof x?.pay_link !== 'string' || !/^\/i\/[\w-]{10,100}$/.test(x.pay_link))
      throw new Oops('Invoice Optic could not do this.');
    run("UPDATE cal_pay SET ok=?,err='' WHERE cal=?", Date.now(), cal);
    return { id: made.id, link: C.invoices + x.pay_link, total: Number(x.total) || 0 };
  };

  /** Makes one invoice for everything booked together. */
  const bill = async (l: Booking[], r: Rules, link: string): Promise<void> => {
    const b = l[0]!,
      day = (t: number) =>
        new Intl.DateTimeFormat('en-GB', { timeZone: r.tz, dateStyle: 'medium', timeStyle: 'short' }).format(
          t,
        );
    try {
      const x = await make(
        b.cal,
        r,
        b,
        l
          .filter((y) => y.price > 0)
          .map((y) => ({ description: `${y.kind}, ${day(y.start)}`, quantity: 1, unit_price: y.price })),
        link ? { notes: 'Your booking: ' + link } : {},
      );
      for (const y of l)
        run('UPDATE cal_bookings SET inv=?,pay=?,total=? WHERE id=?', x.id, x.link, x.total, y.id);
    } catch (e) {
      noted(b.cal, e);
      throw new No(503, AWAY);
    }
  };
  const billGift = async (cal: string, r: Rules, g: Gift & { who: string; reply: string }): Promise<void> => {
    try {
      /* tax belongs to the visit the card is used for, not to the card */
      const x = await make(
        cal,
        r,
        { name: g.who, reply: g.reply },
        [{ description: 'Gift card', quantity: 1, unit_price: g.sum }],
        { tax_rate: 0 },
      );
      run('UPDATE cal_gift SET inv=?,pay=?,total=? WHERE id=?', x.id, x.link, x.total, g.id);
    } catch (e) {
      noted(cal, e);
      throw new No(503, AWAY);
    }
  };

  const isPaid = async (cal: string, inv: string): Promise<boolean> => {
    const x = (await ask(cal, 'GET', '/invoices/' + inv)) as { status?: unknown; balance?: unknown } | null;
    return x?.status === 'paid' && Number(x.balance) <= 0;
  };
  const settle = (cal: string, inv: string): void => {
    const now = Date.now();
    let l: Booking[] = [],
      back = true;
    safe(() => {
      l = all<Booking>(
        'SELECT * FROM cal_bookings WHERE cal=? AND inv=? AND settled=0 ORDER BY start',
        cal,
        inv,
      );
      if (!l.length) return;
      /* paid after the time was let go: they get it back when it is still free */
      const lost = l.filter((b) => b.status === 'off' && b.due);
      back = lost.every((b) => b.start > now && C.fits(b));
      const sum = l.reduce((a, b) => a + b.price, 0);
      for (const b of l) {
        const part = sum ? Math.round(((b.total * b.price) / sum) * 100) / 100 : 0;
        if (b.due && b.status === 'off' && back) {
          /* what was given back when the time was let go is used again */
          if (b.pass) run('UPDATE cal_pass SET left=max(0,left-?) WHERE id=?', b.n, b.pass);
          if (b.gift) run('UPDATE cal_gift SET left=max(0,round(left-?,2)) WHERE id=?', b.gsum, b.gift);
          if (b.code && b === l[0]) run('UPDATE cal_code SET used=used+1 WHERE id=?', b.code);
        }
        run(
          'UPDATE cal_bookings SET settled=?,paid=?,seen=0,due=?,status=? WHERE id=?',
          now,
          part || b.price,
          /* stays set only when the time was gone: then the money has to go back */
          b.status === 'off' && !back ? b.due : 0,
          b.due && b.status === 'off' && back ? 'ok' : b.status,
          b.id,
        );
      }
    });
    if (l.length && l[0]!.due)
      C.paid(
        l.map((b) => ({ ...b, status: b.status === 'off' && !back ? 'off' : 'ok' })),
        back,
      );
  };
  const settleGift = (g: Gift): void => {
    run("UPDATE cal_gift SET settled=?,state='on' WHERE id=? AND settled=0", Date.now(), g.id);
    C.given(g.id);
  };

  /** Looks whether one booking was paid, at most every few seconds. */
  const look = async (b: Booking, every = 4000): Promise<void> => {
    if (!b.inv || b.settled || Date.now() - b.looked < every) return;
    run('UPDATE cal_bookings SET looked=? WHERE cal=? AND inv=?', Date.now(), b.cal, b.inv);
    try {
      if (await isPaid(b.cal, b.inv)) settle(b.cal, b.inv);
    } catch (e) {
      noted(b.cal, e);
    }
  };
  const lookGift = async (g: Gift & { looked: number }, every = 4000): Promise<void> => {
    if (!g.inv || g.settled || Date.now() - g.looked < every) return;
    run('UPDATE cal_gift SET looked=? WHERE id=?', Date.now(), g.id);
    try {
      if (await isPaid(g.cal, g.inv)) settleGift(g);
    } catch (e) {
      noted(g.cal, e);
    }
  };

  /** Once a minute: let go of times nobody paid for, and look at what is still open. A few at a time for each owner. */
  const tick = async (): Promise<void> => {
    const now = Date.now();
    for (const { cal } of all<{ cal: string }>('SELECT cal FROM cal_pay')) {
      const held = all<Booking>(
        "SELECT * FROM cal_bookings WHERE cal=? AND due>0 AND settled=0 AND status<>'off' AND due<? GROUP BY CASE inv WHEN '' THEN id ELSE inv END LIMIT 10",
        ...[cal, now],
      );
      for (const b of held) {
        await look(b, 0);
        const x = get<Booking>('SELECT * FROM cal_bookings WHERE id=?', b.id);
        if (!x || x.settled) continue;
        for (const y of x.inv
          ? all<Booking>('SELECT * FROM cal_bookings WHERE cal=? AND inv=?', cal, x.inv)
          : [x])
          C.drop(y);
      }
      for (const b of all<Booking>(
        `SELECT * FROM cal_bookings WHERE cal=? AND inv<>'' AND settled=0 AND looked<CASE WHEN due>0 AND status='ok' THEN ? ELSE ? END AND
           ((status='ok' AND start>?) OR (status='off' AND due>?)) GROUP BY inv ORDER BY looked LIMIT 6`,
        ...[cal, now - 5e4, now - 6e5, now - DAY, now - DAY],
      ))
        await look(b, 0);
      for (const g of all<Gift & { looked: number }>(
        "SELECT * FROM cal_gift WHERE cal=? AND inv<>'' AND settled=0 AND looked<? AND at>? ORDER BY looked LIMIT 2",
        ...[cal, now - 6e5, now - 7 * DAY],
      ))
        await lookGift(g, 0);
      run("DELETE FROM cal_gift WHERE cal=? AND state='wait' AND at<?", cal, now - 8 * DAY);
    }
  };

  const connect = async (cal: string, key: string, must: boolean): Promise<void> => {
    if (key) {
      if (!/^io_[\w-]{20,80}$/.test(key))
        throw new No(400, 'The key starts with io_. Copy all of it.', 'key');
      try {
        await ask(cal, 'GET', '/me', undefined, key);
      } catch (e) {
        throw new No(400, e instanceof Oops ? e.message : AWAY, 'key');
      }
      run(
        "INSERT INTO cal_pay VALUES(?,?,?,?,'') ON CONFLICT(cal) DO UPDATE SET lock=excluded.lock,must=excluded.must,ok=excluded.ok,err=''",
        ...[cal, C.vault.shut('pay' + cal, key), must ? 1 : 0, Date.now()],
      );
    } else if (!row(cal)) throw new No(400, 'Paste the key from Invoice Optic.', 'key');
    else run('UPDATE cal_pay SET must=? WHERE cal=?', must ? 1 : 0, cal);
  };
  return { row, bill, billGift, look, lookGift, tick, connect };
};
export type Paying = ReturnType<typeof paying>;
