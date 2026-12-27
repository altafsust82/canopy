// Gift cards: a code with money on it. The owner makes one, or somebody buys one by card.
import { id, isMail, isPhone, sha, type Core } from './core.ts';
import { personOf } from './db.ts';
import { sum, text } from './rules.ts';
import { isDate, local } from './time.ts';
import { No, type Api, type CalendarRow, type Rules } from './types.ts';
import { isLang } from './words.ts';

export type Gift = {
  id: string;
  cal: string;
  code: string;
  secret: string;
  link: string;
  sum: number;
  left: number;
  /** Who gave it, and how to reach them. */
  who: string;
  reply: string;
  /** Who it is for, and a few words. */
  name: string;
  words: string;
  lang: string;
  until: string;
  at: number;
  /** wait: not paid yet. on: works. stop: taken back by the owner. */
  state: 'wait' | 'on' | 'stop';
  inv: string;
  pay: string;
  total: number;
  looked: number;
  settled: number;
};
/* letters and digits nobody mixes up when reading a code out loud */
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const newCode = (n: number): string => {
  let c = '';
  while (c.length < n) {
    const b = parseInt(id(1), 16);
    if (b < 248) c += LETTERS[b % 31];
  }
  return c;
};
export const plainCode = (v: string): string => v.toUpperCase().replace(/[^A-Z0-9]/g, '');

/** A gift card that can be used now, or null when there is no such code. */
export const giftOf = (C: Core, cal: string, code: string, day: string): Gift | null => {
  const g = C.get<Gift>(
    "SELECT * FROM cal_gift WHERE cal=? AND code=? AND state<>'wait'",
    cal,
    plainCode(code),
  );
  if (!g) return null;
  if (g.state === 'stop') throw new No(400, 'This gift card no longer works. Please contact them.', 'pass');
  if (g.until && g.until < day) throw new No(400, 'This gift card has run out.', 'pass');
  if (!g.left) throw new No(400, 'There is nothing left on this gift card.', 'pass');
  return g;
};

const write = (
  C: Core,
  c: CalendarRow,
  g: Partial<Gift> & Pick<Gift, 'sum' | 'state'>,
): { key: string; id: string } => {
  const key = id(24),
    k = id();
  C.run(
    `INSERT INTO cal_gift(id,cal,code,secret,link,sum,left,who,reply,name,words,lang,until,at,state) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    ...[k, c.id, newCode(12), sha(key), C.vault.shut('link', key), g.sum, g.sum, g.who || '', g.reply || ''],
    ...[g.name || '', g.words || '', g.lang || '', g.until || '', Date.now(), g.state],
  );
  return { key, id: k };
};
const full = (C: Core, c: CalendarRow) => {
  if (C.count('SELECT count(*) n FROM cal_gift WHERE cal=?', c.id) >= 2000)
    throw new No(409, 'There are too many gift cards. Remove used ones first.');
};
export const giftsOf = (C: Core, c: CalendarRow) =>
  C.all<Gift>(
    "SELECT * FROM cal_gift WHERE cal=? AND state<>'wait' ORDER BY left>0 DESC,at DESC LIMIT 200",
    c.id,
  ).map((g) => ({
    ...{ id: g.id, code: g.code, sum: g.sum, left: g.left, who: g.who, reply: g.reply, name: g.name },
    ...{ until: g.until, state: g.state, bought: !!g.settled, at: g.at },
    link: C.vault.open('link', g.link),
  }));

export const giftOwner = (C: Core, desk: (owner: string) => object): Api => ({
  'POST newgift'({ owner, body, base }) {
    const c = C.must(owner),
      n = sum(body.sum);
    if (!n || n > 1e5) throw new No(400, 'How much is on it?', 'sum');
    C.slow('o' + owner, 100, 60);
    full(C, c);
    const { key } = write(C, c, {
      ...{ sum: n, state: 'on', name: text(body.name, 60), words: text(body.words, 200) },
      until: isDate(body.until) ? body.until : '',
    });
    return { ...desk(owner), made: base + '/cal/gift/' + key };
  },
  'POST stopgift'({ owner, body }) {
    const c = C.must(owner);
    C.run(
      "UPDATE cal_gift SET state=CASE state WHEN 'stop' THEN 'on' ELSE 'stop' END WHERE id=? AND cal=? AND state<>'wait'",
      text(body.id, 40),
      c.id,
    );
    return desk(owner);
  },
});

const byKey = (C: Core, k: unknown): Gift & { owner: string; rules: string } => {
  const g =
    typeof k === 'string' && /^[0-9a-f]{48}$/.test(k)
      ? C.get<Gift & { owner: string; rules: string }>(
          'SELECT g.*,c.owner,c.rules FROM cal_gift g JOIN cal_calendars c ON c.id=g.cal WHERE g.secret=?',
          sha(k),
        )
      : undefined;
  if (!g) throw new No(404, 'This gift card was not found.');
  return g;
};
export const canGive = (C: Core, c: CalendarRow, r: Rules): boolean => r.gifts.on && !!C.pay.row(c.id);

export const giftVisitor = (C: Core): Api => {
  const seen = (g: ReturnType<typeof byKey>) => {
    const r = C.rules(g),
      w = C.whoOf(g.owner),
      day = local(r.tz, Date.now()).date;
    return {
      ...{
        sum: g.sum,
        left: g.left,
        name: g.name,
        who: g.who,
        words: g.words,
        until: g.until,
        money: r.money,
      },
      ...{ with: w?.name || '', book: w?.book || '', on: r.on },
      state: g.state === 'on' && g.until && g.until < day ? 'over' : g.state,
      /* the code is only told once it is paid */
      ...(g.state === 'wait' ? { pay: g.pay, total: g.total } : { code: g.code }),
    };
  };
  return {
    'GET gift': async ({ query, ip }) => {
      C.slow('k' + ip, 400, 10);
      await C.pay.lookGift(byKey(C, query.k));
      return seen(byKey(C, query.k));
    },
    'POST buygift': async ({ body, ip }) => {
      if (body.site) return { key: '' };
      const { c, r } = C.open(body.who);
      if (!canGive(C, c, r)) throw new No(404, 'Gift cards are not sold here.');
      const n = sum(body.sum),
        who = text(body.name, 60),
        reply = text(body.reply, 120),
        [least, top] = [Math.min(...r.gifts.sums), Math.max(...r.gifts.sums)];
      if (!n || n < least || n > top) throw new No(400, 'Choose one of the amounts.', 'sum');
      if (!who) throw new No(400, 'Add your name.', 'name');
      if (!isMail(reply) && !isPhone(reply))
        throw new No(400, 'Add an email or phone number, so they can reach you.', 'reply');
      C.slow('b' + ip, 10, 60);
      C.slow('c' + c.id, 120, 60);
      full(C, c);
      const made = write(C, c, {
        ...{ sum: n, state: 'wait', who, reply, name: text(body.to, 60), words: text(body.words, 200) },
        ...{ lang: isLang(body.lang) ? body.lang : 'en' },
      });
      try {
        await C.pay.billGift(c.id, r, { id: made.id, cal: c.id, sum: n, inv: '', settled: 0, who, reply });
      } catch (e) {
        C.run('DELETE FROM cal_gift WHERE id=?', made.id);
        throw e;
      }
      return { key: made.key };
    },
  };
};
/** Somebody asked to be forgotten. The money on the card stays. */
export const forgetGiver = (C: Core, cal: string, person: string): void => {
  for (const g of C.all<Gift>("SELECT * FROM cal_gift WHERE cal=? AND reply<>''", cal))
    if (personOf(g.reply) === person) C.run("UPDATE cal_gift SET who='',reply='' WHERE id=?", g.id);
};
