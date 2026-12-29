// Somebody started a booking and asked for one reminder in case they do not finish. One email, an hour later, never a second.
import { id, isMail, type Core } from './core.ts';
import { personOf } from './db.ts';
import { text } from './rules.ts';
import { No, type Api } from './types.ts';
import { isLang } from './words.ts';

/** Minutes until the reminder leaves, and days until the same person can ask for another. */
export const LATER = 60,
  REST = 7;
export type Half = { id: string; cal: string; person: string } & Record<
  'reply' | 'name' | 'type' | 'lang',
  string
> & { at: number; sent: number };

export const halfVisitor = (C: Core): Api => ({
  'POST half'({ body, ip }) {
    C.slow('f' + ip, 12, 60);
    const { c, r } = C.open(body.who),
      reply = text(body.reply, 120),
      type = r.types.find((t) => t.id === body.type),
      who = personOf(reply),
      had = C.get<Half>('SELECT * FROM cal_half WHERE cal=? AND person=?', c.id, who);
    if (!isMail(reply)) throw new No(400, 'Add your email first.', 'reply');
    /* unticked, or finished: nothing leaves */
    if (body.off === true) {
      if (had && !had.sent) C.run('DELETE FROM cal_half WHERE id=?', had.id);
      return { ok: 1 };
    }
    const now = Date.now();
    C.run('DELETE FROM cal_half WHERE cal=? AND at<?', c.id, now - REST * 864e5);
    if (
      !type ||
      (C.reach.on(c.id)?.mail || 'off') === 'off' ||
      (had?.sent && now - had.at < REST * 864e5) ||
      C.count('SELECT count(*) n FROM cal_half WHERE cal=?', c.id) >= 300
    )
      return { ok: 1 };
    C.run(
      'INSERT INTO cal_half(id,cal,person,reply,name,type,lang,at,sent) VALUES(?,?,?,?,?,?,?,?,0) ON CONFLICT(cal,person) DO UPDATE SET reply=excluded.reply,name=excluded.name,type=excluded.type,lang=excluded.lang,at=excluded.at,sent=0,hinted=0',
      ...[id(), c.id, who, reply, text(body.name, 60), type.id, isLang(body.lang) ? body.lang : 'en', now],
    );
    return { ok: 1 };
  },
});
