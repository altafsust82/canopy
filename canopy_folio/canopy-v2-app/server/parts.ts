/* Every service and every part of a page has an address of its own, and its own picture for when that address is shared.
   The owner's browser draws the pictures after publishing, because only a browser can. What is missing or out of date
   falls back to the picture of the whole page. */
import { createHash } from 'node:crypto';
import { PART, TITLE } from '../src/page/blocks.ts';
import { id } from './auth.ts';
import type { Public } from './clean.ts';
import { mine, s } from './kept.ts';
import { need, type Call } from './talk.ts';
import { No, slow } from './web.ts';

export type Part = {
  /** The word in the address: ?for=bridal-course */
  key: string;
  t: string;
  /** Under the title: a price, or how many. */
  small: string;
  d: string;
  /** A photo of its own. */
  w?: string;
  /** Where it is on the page. Services are found by their name. */
  id?: string;
  /** Changes when the picture has to be drawn again. */
  sign: string;
};
export const word = (t: string): string =>
  t
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .slice(0, 40)
    .replace(/^-|-$/g, '');

export const partsOf = (l: Public): Part[] => {
  const used = new Set(Object.values(PART));
  const sign = (...a: unknown[]) =>
    createHash('sha256')
      .update(JSON.stringify([2, l.name, l.job, l.tone, l.photo || l.work?.[0], ...a]))
      .digest('hex')
      .slice(0, 16);
  const services = l.services.flatMap((t): Part[] => {
    const base = word(t);
    if (!base) return [];
    let key = base;
    for (let i = 2; used.has(key); i++) key = `${base}-${i}`;
    used.add(key);
    const { p = '', d = '' } = l.info?.[t] || {};
    return [{ key, t, small: p, d, sign: sign(t, p) }];
  });
  /* a locked part is not shown to anybody by its address */
  const more = (l.extra || [])
    .filter((b) => !b.lock && b.l.length)
    .map((b): Part => {
      const one = b.k === 'form' && b.l.length === 1 ? b.l[0] : undefined;
      const t = one?.t || TITLE[b.k];
      const names = ['price', 'pack', 'high', 'file', 'home', 'shop', 'gig', 'week', 'cred'].includes(b.k)
        ? b.l
            .map((x) => x.t)
            .filter(Boolean)
            .slice(0, 3)
            .join(', ')
        : '';
      const w = ['high', 'home', 'shop'].includes(b.k)
        ? b.l.find((x) => x.w)?.w
        : b.k === 'swap'
          ? b.l[0]!.b
          : undefined;
      return {
        key: PART[b.k],
        id: PART[b.k],
        t,
        small: names,
        d: one?.i || names,
        w,
        sign: sign(t, names, w),
      };
    });
  return [...services, ...more];
};

/** What a shared address is about, with its picture when that is still right. */
export const partFor = (page: string, l: Public, key: string | null) => {
  const p = key && key.length < 60 ? partsOf(l).find((x) => x.key === key.toLowerCase()) : undefined;
  if (!p) return undefined;
  const c = s.get<{ id: string }>(
    'SELECT id FROM cards WHERE page=? AND part=? AND sign=?',
    page,
    p.key,
    p.sign,
  );
  return { ...p, card: c && !l.adult ? `/c/${c.id}.jpg` : '' };
};

const live = (u: Parameters<Call>[2]) => {
  need(u);
  const p = mine(u);
  if (!p?.live) throw new No(400, 'Publish your page first.');
  return { p, l: JSON.parse(p.live) as Public };
};
export const PARTS: Record<string, Call> = {
  'GET /api/parts'(q, b, u) {
    const { p, l } = live(u);
    const had = new Map(
      s
        .all<{ id: string; k: string }>("SELECT id,part||' '||sign k FROM cards WHERE page=?", p.id)
        .map((x) => [x.k, x.id]),
    );
    return {
      parts: partsOf(l).map((x) => {
        const c = had.get(x.key + ' ' + x.sign);
        return { ...x, had: !!l.adult || !!c, card: c && !l.adult ? `/c/${c}.jpg` : '' };
      }),
    };
  },
  /* one picture, drawn by the owner's own browser */
  'POST /api/partcard'(q, b, u) {
    const { p, l } = live(u);
    slow('pc' + p.id, 200, 60);
    const g = new URL('http://x' + q.url).searchParams;
    const list = partsOf(l);
    const x = list.find((y) => y.key === g.get('key') && y.sign === g.get('sign'));
    if (!x) throw new No(409, 'This part has changed.');
    if (b.length < 200 || b.length > 4e5 || b[0] !== 255 || b[1] !== 216 || b[2] !== 255) {
      throw new No(400, 'That file is not a picture Canopy can use.');
    }
    s.run(
      'INSERT INTO cards VALUES(?,?,?,?,?,?) ON CONFLICT(page,part) DO UPDATE SET id=excluded.id,sign=excluded.sign,bytes=excluded.bytes,at=excluded.at',
      ...[id(), p.id, x.key, x.sign, b, Date.now()],
    );
    const keys = new Set(list.map((y) => y.key));
    for (const c of s.all<{ part: string }>('SELECT part FROM cards WHERE page=?', p.id)) {
      if (!keys.has(c.part)) s.run('DELETE FROM cards WHERE page=? AND part=?', p.id, c.part);
    }
    return { ok: 1 };
  },
};
