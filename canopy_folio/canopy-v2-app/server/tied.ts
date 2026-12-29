/* What the app can ask about connected accounts, and the song a visitor sees. The asking itself is in ties.ts. */
import { bySlug, state, ties } from './kept.ts';
import { Oops, shop, type Found } from './import.ts';
import * as R from './render.ts';
import { need, type Call } from './talk.ts';
import { ip, No, slow } from './web.ts';
import type { User } from './store.ts';

const plain = async <T>(f: () => Promise<T>): Promise<T> => {
  try {
    return await f();
  } catch (e) {
    throw e instanceof Oops ? new No(400, e.message, 'tie') : e;
  }
};
/** One place of a business on Google, in the shape of every page somebody brings over. */
export const fromTie = async (u: User, which: string): Promise<Found> => {
  const o = await plain(() => ties.place(u.id, which));
  return {
    ...shop(o.shop, R.help),
    pics: o.pics,
    ...(o.said.length ? { said: o.said.map((x) => ({ ...x, s: 'Google' })) } : {}),
    ...(o.score ? { score: { s: 'Google', v: String(o.score.v), n: String(o.score.n), u: o.score.u } } : {}),
  };
};
export const TIES: Record<string, Call> = {
  'POST /api/tie'(q, b, u) {
    need(u);
    slow('tx' + u.id, 60, 10);
    const k = typeof b.k === 'string' ? b.k.slice(0, 20) : '';
    if (b.drop === true) ties.drop(u.id, k);
    else ties.show(u.id, k, b.show === true);
    return state(u);
  },
  async 'GET /api/tie/places'(q, _, u) {
    need(u);
    slow('tp' + u.id, 20, 10);
    return { places: await plain(() => ties.places(u.id)) };
  },
  /* the song that plays. A visitor asks Canopy, never Spotify. */
  async 'GET /api/playing'(q) {
    slow('pl' + ip(q), 60, 10);
    const p = bySlug(new URL('http://x' + q.url).searchParams.get('of'));
    return (p?.live && (await ties.playing(p.user))) || {};
  },
};
