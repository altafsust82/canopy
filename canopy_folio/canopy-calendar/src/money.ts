// The owner's side of card payments: what came in, what went back, a practice payment, and proposals.
import { DAY, type Core } from './core.ts';
import { personOf } from './db.ts';
import { askedOf, type Deal } from './pay.ts';
import { sum, text } from './rules.ts';
import { No, type Api, type Booking, type CalendarRow } from './types.ts';

const cents = (n: number) => Math.round(n * 100) / 100;

export const moneyOwner = (C: Core, desk: (owner: string) => object): Api => {
  const own = (c: CalendarRow, k: unknown): Booking => {
    const b =
      typeof k === 'string'
        ? C.get<Booking>('SELECT * FROM cal_bookings WHERE id=? AND cal=?', k, c.id)
        : undefined;
    if (!b) throw new No(404, 'This booking was not found.');
    return b;
  };
  const must = (c: CalendarRow) => {
    const p = C.pay.row(c.id);
    if (!p) throw new No(400, 'Connect card payments first.');
    return p;
  };
  type Part = {
    id: string;
    cal: string;
    deal: string;
    n: number;
    inv: string;
    pay: string;
    sum: number;
    due: number;
    paid: number;
  };
  /** The last card payment of somebody for a visit, when it was not taken off anything yet. */
  const credit = (c: CalendarRow, reply: string) => {
    const who = personOf(reply);
    return (
      (who &&
        C.get<{ id: string; kind: string; start: number; paid: number }>(
          "SELECT id,kind,start,paid FROM cal_bookings WHERE cal=? AND person=? AND settled>0 AND paid>0 AND used=0 AND status='ok' AND start>? ORDER BY start DESC LIMIT 1",
          ...[c.id, who, Date.now() - 180 * DAY],
        )) ||
      null
    );
  };
  const deals = (c: CalendarRow) =>
    C.all<Deal>('SELECT * FROM cal_deal WHERE cal=? ORDER BY at DESC LIMIT 100', c.id).map((d) => ({
      ...{ id: d.id, title: d.title, name: d.name, reply: d.reply, sum: d.sum, part: d.part },
      ...{
        state: d.state,
        note: d.note,
        at: d.at,
        link: d.pay,
        receipt: d.state === 'deposit' ? d.pay + '/pdf' : '',
        until: d.at + d.days * DAY,
        parts: C.all<Part>('SELECT * FROM cal_part WHERE deal=? ORDER BY n', d.id).map((p) => ({
          ...{ n: p.n, sum: p.sum, due: p.due, paid: p.paid, link: p.pay },
        })),
      },
    }));
  return {
    /** What came in by card and what went back, the newest first. */
    'GET payments'({ owner }) {
      const c = C.must(owner);
      return {
        in: [
          ...C.all<Booking>(
            'SELECT * FROM cal_bookings WHERE cal=? AND settled>0 ORDER BY settled DESC LIMIT 200',
            c.id,
          ).map((b) => ({
            ...{ id: b.id, at: b.settled, name: b.name, what: b.kind, start: b.start, part: b.dep > 0 },
            ...{ sum: cents(b.paid + b.back), back: b.back, receipt: b.pay ? b.pay + '/pdf' : '' },
          })),
          ...C.all<{ id: string; settled: number; who: string; total: number; pay: string }>(
            'SELECT id,settled,who,total,pay FROM cal_gift WHERE cal=? AND settled>0 ORDER BY settled DESC LIMIT 100',
            c.id,
          ).map((g) => ({
            ...{ id: '', at: g.settled, name: g.who, what: 'Gift card', start: 0, part: false },
            ...{ sum: g.total, back: 0, receipt: g.pay ? g.pay + '/pdf' : '' },
          })),
        ]
          .sort((a, b) => b.at - a.at)
          .slice(0, 200),
        back: C.all(
          "SELECT id,ref,sum,name,at FROM cal_refund WHERE cal=? AND state='done' ORDER BY at DESC LIMIT 100",
          c.id,
        ),
      };
    },
    /** One booking, asked from Invoice Optic now: how much can go back, and what a bank took back. */
    async 'GET payment'({ owner, query }) {
      const c = C.must(owner),
        b = own(c, query.id);
      must(c);
      if (!b.inv || !b.settled) return { left: 0, lost: 0 };
      C.slow('l' + owner, 60, 60);
      try {
        const { payments: l } = await C.pay.facts(c.id, b.inv),
          free = l.reduce((a, p) => Math.max(a, p.amount - p.refunded - p.lost), 0);
        return {
          left: cents(Math.max(0, Math.min(free, b.paid || free))),
          lost: cents(l.reduce((a, p) => a + p.lost, 0)),
        };
      } catch (e) {
        throw new No(502, (e as Error).message);
      }
    },
    async 'POST refund'({ owner, body }) {
      const c = C.must(owner),
        b = own(c, body.id),
        n = sum(body.sum);
      must(c);
      if (!b.inv || !b.settled) throw new No(400, 'This booking was not paid by card.', 'sum');
      if (!n) throw new No(400, 'Write the amount as a number.', 'sum');
      C.slow('v' + owner, 30, 60);
      await C.pay.refund(b, n);
      return desk(owner);
    },
    /** For somebody who practises: a page with a practice card, for what a client would pay. */
    async 'POST trypay'({ owner, body, base }) {
      const c = C.must(owner),
        r = C.rules(c),
        p = must(c),
        w = C.whoOf(owner),
        n = askedOf(sum(body.sum), p.part),
        back = text(body.back, 300);
      if (!n) throw new No(400, 'Write the amount as a number.', 'sum');
      if (!/^\/[\w-]/.test(back) && back !== '/' && !/^\/\?/.test(back))
        throw new No(400, 'Something went wrong.');
      C.slow('y' + c.id, 60, 60);
      return {
        link: await C.pay.practice(c.id, r, n, text(body.what, 100) || 'Visit', w?.name || '', base + back),
      };
    },

    /* ---- proposals ---- */
    async 'GET deals'({ owner }) {
      const c = C.mine(owner);
      if (!c || !C.pay.row(c.id)) return { deals: c ? deals(c) : [], on: false };
      await Promise.all(
        C.all<Deal>(
          "SELECT * FROM cal_deal WHERE cal=? AND state IN('sent','signed','changes') AND at>? ORDER BY looked LIMIT 5",
          ...[c.id, Date.now() - 60 * 864e5],
        ).map((d) => C.pay.lookDeal(d)),
      );
      return { deals: deals(c), on: true, money: C.rules(c).money };
    },
    /** What this person paid for a visit before, so it can come off a bigger job. */
    'GET credit'({ owner, query }) {
      const x = credit(C.must(owner), text(query.reply, 120));
      return { credit: x && { id: x.id, what: x.kind, at: x.start, sum: x.paid } };
    },
    /** The rest of a signed proposal in monthly parts. */
    async 'POST parts'({ owner, body }) {
      const c = C.must(owner),
        d = C.get<Deal>('SELECT * FROM cal_deal WHERE id=? AND cal=?', text(body.id, 40), c.id),
        n = Math.round(Number(body.n) || 0);
      must(c);
      if (!d || !['signed', 'deposit'].includes(d.state)) throw new No(400, 'They have to sign it first.');
      if (d.state === 'signed' && d.part) throw new No(400, 'The deposit comes first.');
      if (n < 2 || n > 6) throw new No(400, 'Choose 2 to 6 parts.', 'n');
      const had = C.count('SELECT count(*) n FROM cal_part WHERE deal=?', d.id);
      if (d.part >= 100 || had >= n) throw new No(400, 'Nothing is left to split.');
      C.slow('o' + owner, 100, 60);
      await C.pay.split(d, C.rules(c), n);
      return { deals: deals(c), on: true, money: C.rules(c).money };
    },
    async 'POST deal'({ owner, body }) {
      const c = C.must(owner),
        title = text(body.title, 100),
        name = text(body.name, 60),
        part = Math.round(Number(body.part) || 0),
        days = [7, 14, 30, 60].includes(Number(body.days)) ? Number(body.days) : 30,
        off = typeof body.credit === 'string' && body.credit ? credit(c, text(body.reply, 120)) : null,
        lines = (Array.isArray(body.lines) ? (body.lines as unknown[]) : [])
          .slice(0, 20)
          .map((x) => (x && typeof x === 'object' ? (x as Record<string, unknown>) : {}))
          .map((x) => ({ description: text(x.what, 200), quantity: 1, unit_price: sum(x.sum) }))
          .filter((x) => x.description || x.unit_price);
      must(c);
      if (!name) throw new No(400, 'Who is it for?', 'name');
      if (!title) throw new No(400, 'What is it for?', 'title');
      if (!lines.length || lines.some((x) => !x.description || !x.unit_price))
        throw new No(400, 'Give every line some words and an amount.', 'lines');
      if (part < 0 || part > 100) throw new No(400, 'The deposit is between 0 and 100 percent.', 'part');
      C.slow('o' + owner, 100, 60);
      if (off && off.id === body.credit) {
        /* what they paid for the first talk comes off the biggest line, and the line says so */
        const big = lines.reduce((a, x) => (x.unit_price > a.unit_price ? x : a));
        if (big.unit_price <= off.paid)
          throw new No(
            400,
            'What they paid before is more than this. Leave it on, or make the job bigger.',
            'lines',
          );
        big.unit_price = Math.round((big.unit_price - off.paid) * 100) / 100;
        big.description = `${big.description} (${off.paid} paid for ${off.kind} is taken off)`.slice(0, 200);
      }
      const d = await C.pay.propose(c.id, C.rules(c), {
        ...{ title, name, reply: text(body.reply, 120), part, days, lines },
        words: String(typeof body.words === 'string' ? body.words : '')
          .trim()
          .slice(0, 1500),
      });
      if (off && off.id === body.credit) C.run('UPDATE cal_bookings SET used=1 WHERE id=?', off.id);
      return { deals: deals(c), on: true, made: d.pay, money: C.rules(c).money };
    },
    /** Forgets it here. The proposal itself stays in Invoice Optic. */
    'POST undeal'({ owner, body }) {
      const c = C.must(owner);
      C.run('DELETE FROM cal_deal WHERE id=? AND cal=?', text(body.id, 40), c.id);
      return { deals: deals(c), on: !!C.pay.row(c.id), money: C.rules(c).money };
    },
  };
};
