// Paying by card, through the invoice program of the owner (Invoice Optic). It makes the invoice, takes the card and keeps the money side.
// Here we only ask it for a link, and later whether that link was paid.
import { randomBytes } from 'node:crypto';
import type { Store } from './db.ts';
import { Oops, type Heard } from './get.ts';
import { No, type Booking, type Rules } from './types.ts';
import type { Vault } from './vault.ts';

/** part: how many percent is asked before the visit. 100 is all of it. */
export type PayRow = { cal: string; lock: string; must: number; ok: number; err: string; part: number };
/** What happened with one invoice or proposal, as Invoice Optic tells it. */
export type Facts = {
  paid: boolean;
  accepted: { name: string; at: string } | null;
  reply: { kind: string; note: string } | null;
  deposit: { amount: number; paid: boolean } | null;
  payments: { id: string; amount: number; refunded: number; lost: number }[];
};
export type Deal = Record<'id' | 'cal' | 'inv' | 'pay' | 'title' | 'name' | 'reply' | 'note', string> & {
  sum: number;
  part: number;
  days: number;
  /** deposit: signed, and the deposit is paid. */
  state: 'sent' | 'signed' | 'deposit' | 'changes' | 'no';
  at: number;
  looked: number;
};
type Bill = { id: string; link: string; total: number };
type Gift = { id: string; cal: string; sum: number; inv: string; settled: number };
type Line = { description: string; quantity: number; unit_price: number };
const cents = (n: number) => Math.round(n * 100) / 100;
/** What is asked by card for a price, before tax. */
export const askedOf = (price: number, part: number): number =>
  part >= 100 ? price : Math.min(price, Math.max(1, cents((price * part) / 100)));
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
    const said = (r.json as { error?: unknown } | null)?.error;
    if (r.code === 400 && typeof said === 'string' && said.length < 200) throw new Oops(said);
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
    const how = client.reply ? { [client.reply.includes('@') ? 'email' : 'phone']: client.reply } : {},
      made = (await ask(cal, 'POST', '/invoices', {
        ...{ type: 'invoice', client: { name: client.name, ...how } },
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
      part = row(b.cal)?.part ?? 100,
      asked = (y: Booking) => askedOf(y.price, part),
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
          .map((y) => ({
            description: `${part < 100 ? 'Deposit for ' : ''}${y.kind}, ${day(y.start)}`,
            quantity: 1,
            unit_price: asked(y),
          })),
        link ? { notes: 'Your booking: ' + link } : {},
      );
      for (const y of l)
        run(
          'UPDATE cal_bookings SET inv=?,pay=?,total=?,dep=? WHERE id=?',
          ...[x.id, x.link, x.total, part < 100 ? asked(y) : 0, y.id],
        );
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

  type Loose = Record<string, unknown> | null | undefined;
  const facts = async (cal: string, inv: string): Promise<Facts> => {
    const x = (await ask(cal, 'GET', '/invoices/' + inv)) as Loose,
      a = x?.accepted as Loose,
      s = x?.reply as Loose,
      d = x?.deposit as Loose,
      say = (v: unknown, n: number) => (typeof v === 'string' ? v.slice(0, n) : '');
    return {
      paid: x?.status === 'paid' && Number(x.balance) <= 0,
      accepted: a ? { name: say(a.name, 80), at: say(a.at, 40) } : null,
      reply: s ? { kind: say(s.kind, 20), note: say(s.note, 500) } : null,
      deposit: d ? { amount: Number(d.amount) || 0, paid: !!d.paid_at } : null,
      payments: (Array.isArray(x?.payments) ? (x.payments as Loose[]) : []).slice(0, 20).map((p) => ({
        ...{ id: say(p?.id, 120), amount: Number(p?.amount) || 0 },
        ...{ refunded: Number(p?.refunded) || 0, lost: Number(p?.lost) || 0 },
      })),
    };
  };
  const isPaid = async (cal: string, inv: string): Promise<boolean> => (await facts(cal, inv)).paid;

  /** Gives money back for one booking, all of it or a part. The same request twice gives it back once. */
  const refund = async (b: Booking, sum: number): Promise<void> => {
    const left = (p: Facts['payments'][number]) => cents(p.amount - p.refunded - p.lost);
    try {
      const f = await facts(b.cal, b.inv),
        p = f.payments.find((x) => left(x) >= sum) || f.payments.find((x) => left(x) > 0);
      if (!p) throw new No(400, 'There is no card payment left to give back.', 'sum');
      if (left(p) < sum) throw new No(400, `The most you can give back is ${left(p).toFixed(2)}.`, 'sum');
      /* one that got no answer is asked again with the same key, so it can never go back twice */
      const had = get<{ id: string }>(
          "SELECT id FROM cal_refund WHERE ref=? AND sum=? AND state='go' AND at>?",
          ...[b.id, sum, Date.now() - DAY],
        ),
        key = had?.id || randomBytes(16).toString('hex');
      if (!had)
        run(
          "INSERT INTO cal_refund VALUES(?,?,?,?,?,?,'go',?)",
          ...[key, b.cal, b.id, b.inv, sum, b.name, Date.now()],
        );
      try {
        await ask(b.cal, 'POST', `/invoices/${b.inv}/refund`, { payment: p.id, amount: sum, key });
      } catch (e) {
        /* a clear no: nothing went back */
        if (e instanceof Oops && !/did not answer|could not do this/.test(e.message))
          run('DELETE FROM cal_refund WHERE id=?', key);
        throw e;
      }
      safe(() => {
        if (
          !run("UPDATE cal_refund SET state='done',at=? WHERE id=? AND state='go'", Date.now(), key).changes
        )
          return;
        run(
          'UPDATE cal_bookings SET back=round(back+?,2),paid=max(0,round(paid-?,2)) WHERE id=?',
          ...[sum, sum, b.id],
        );
      });
    } catch (e) {
      if (e instanceof No) throw e;
      noted(b.cal, e);
      throw new No(502, e instanceof Oops ? e.message : 'Something went wrong.', 'sum');
    }
  };

  /** A page with a practice card, so the owner sees what paying looks like. Nothing is charged. */
  const practice = async (cal: string, r: Rules, sum: number, title: string, name: string, back: string) => {
    try {
      const x = (await ask(cal, 'POST', '/practice-payment', {
        ...{ amount: sum, currency: r.money, title, name, back },
      })) as { link?: unknown } | null;
      if (typeof x?.link !== 'string' || !/^\/practice-pay\?p=[\w%.~-]{10,4000}$/.test(x.link))
        throw new Oops('Invoice Optic could not do this.');
      return C.invoices + x.link;
    } catch (e) {
      throw new No(502, e instanceof Oops ? e.message : AWAY);
    }
  };

  /* ---- proposals: an estimate the client can sign, with a deposit ---- */
  const propose = async (
    cal: string,
    r: Rules,
    d: Pick<Deal, 'title' | 'name' | 'reply' | 'part' | 'days'> & { lines: Line[]; words: string },
  ): Promise<Deal> => {
    try {
      const x = await make(cal, r, d, d.lines, {
          ...{ type: 'estimate', due_in_days: d.days, deposit_pct: d.part },
          ...(d.words ? { notes: d.words } : {}),
        }),
        k = randomBytes(16).toString('hex');
      run(
        "INSERT INTO cal_deal(id,cal,inv,pay,title,name,reply,sum,part,state,at,days) VALUES(?,?,?,?,?,?,?,?,?,'sent',?,?)",
        ...[k, cal, x.id, x.link, d.title, d.name, d.reply, x.total, d.part, Date.now(), d.days],
      );
      return get<Deal>('SELECT * FROM cal_deal WHERE id=?', k)!;
    } catch (e) {
      noted(cal, e);
      throw new No(502, e instanceof Oops ? e.message : 'Something went wrong.');
    }
  };
  /** What is left of a signed proposal, in 2 to 6 monthly bills. Each has its own link; Invoice Optic can remind people. */
  const split = async (d: Deal, r: Rules, n: number): Promise<void> => {
    const left = cents(d.sum - (d.state === 'deposit' ? (d.sum * d.part) / 100 : 0)),
      had = new Set(all<{ n: number }>('SELECT n FROM cal_part WHERE deal=?', d.id).map((x) => x.n)),
      each = Math.floor((left / n) * 100) / 100;
    try {
      for (let i = 1; i <= n; i++) {
        /* a second try after a break goes on where it stopped */
        if (had.has(i)) continue;
        const sum = i === n ? cents(left - each * (n - 1)) : each,
          /* the total of the proposal has its tax in it already */
          x = await make(
            d.cal,
            r,
            d,
            [{ description: `${d.title}, part ${i} of ${n}`, quantity: 1, unit_price: sum }],
            {
              due_in_days: 30 * i,
              tax_rate: 0,
              notes: 'Tax is in this amount already. The proposal shows it.',
            },
          );
        run(
          'INSERT INTO cal_part(id,cal,deal,n,inv,pay,sum,due) VALUES(?,?,?,?,?,?,?,?)',
          ...[
            randomBytes(16).toString('hex'),
            d.cal,
            d.id,
            i,
            x.id,
            x.link,
            x.total,
            Date.now() + 30 * i * DAY,
          ],
        );
      }
    } catch (e) {
      noted(d.cal, e);
      throw new No(502, e instanceof Oops ? e.message : 'Something went wrong.');
    }
  };
  type Part = { id: string; cal: string; inv: string };
  const lookPart = async (p: Part): Promise<void> => {
    run('UPDATE cal_part SET looked=? WHERE id=?', Date.now(), p.id);
    try {
      if ((await facts(p.cal, p.inv)).paid) run('UPDATE cal_part SET paid=? WHERE id=?', Date.now(), p.id);
    } catch (e) {
      noted(p.cal, e);
    }
  };
  const OPEN = "state IN('sent','signed','changes')";
  const lookDeal = async (d: Deal, every = 2e4): Promise<void> => {
    if (['deposit', 'no'].includes(d.state) || Date.now() - d.looked < every) return;
    run('UPDATE cal_deal SET looked=? WHERE id=?', Date.now(), d.id);
    try {
      const f = await facts(d.cal, d.inv),
        state: Deal['state'] = f.accepted
          ? f.deposit?.paid
            ? 'deposit'
            : 'signed'
          : f.reply
            ? f.reply.kind === 'declined'
              ? 'no'
              : 'changes'
            : 'sent';
      run('UPDATE cal_deal SET state=?,note=? WHERE id=?', state, f.reply?.note || '', d.id);
    } catch (e) {
      noted(d.cal, e);
    }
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
      const of = (b: Booking) => b.dep || b.price,
        sum = l.reduce((a, b) => a + of(b), 0);
      for (const b of l) {
        const part = sum ? cents((b.total * of(b)) / sum) : 0;
        if (b.due && b.status === 'off' && back) {
          /* what was given back when the time was let go is used again */
          if (b.pass) run('UPDATE cal_pass SET left=max(0,left-?) WHERE id=?', b.n, b.pass);
          if (b.gift) run('UPDATE cal_gift SET left=max(0,round(left-?,2)) WHERE id=?', b.gsum, b.gift);
          if (b.code && b === l[0]) run('UPDATE cal_code SET used=used+1 WHERE id=?', b.code);
        }
        run(
          'UPDATE cal_bookings SET settled=?,paid=?,seen=0,due=?,status=? WHERE id=?',
          now,
          part || of(b),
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
      for (const d of all<Deal>(
        `SELECT * FROM cal_deal WHERE cal=? AND ${OPEN} AND looked<? AND at>? ORDER BY looked LIMIT 2`,
        ...[cal, now - 6e5, now - 60 * DAY],
      ))
        await lookDeal(d, 0);
      for (const p of all<Part>(
        'SELECT * FROM cal_part WHERE cal=? AND paid=0 AND looked<? ORDER BY looked LIMIT 2',
        ...[cal, now - 36e5],
      ))
        await lookPart(p);
      run("DELETE FROM cal_gift WHERE cal=? AND state='wait' AND at<?", cal, now - 8 * DAY);
    }
  };

  const connect = async (cal: string, key: string, must: boolean, part: number): Promise<void> => {
    if (key) {
      if (!/^io_[\w-]{20,80}$/.test(key))
        throw new No(400, 'The key starts with io_. Copy all of it.', 'key');
      try {
        await ask(cal, 'GET', '/me', undefined, key);
      } catch (e) {
        throw new No(400, e instanceof Oops ? e.message : AWAY, 'key');
      }
      run(
        "INSERT INTO cal_pay(cal,lock,must,ok,err,part) VALUES(?,?,?,?,'',?) ON CONFLICT(cal) DO UPDATE SET lock=excluded.lock,must=excluded.must,ok=excluded.ok,err='',part=excluded.part",
        ...[cal, C.vault.shut('pay' + cal, key), must ? 1 : 0, Date.now(), part],
      );
    } else if (!row(cal)) throw new No(400, 'Paste the key from Invoice Optic.', 'key');
    else run('UPDATE cal_pay SET must=?,part=? WHERE cal=?', must ? 1 : 0, part, cal);
  };
  return {
    ...{ row, bill, billGift, look, lookGift, tick, connect },
    ...{ facts, refund, practice, propose, lookDeal, split, lookPart },
  };
};
export type Paying = ReturnType<typeof paying>;
