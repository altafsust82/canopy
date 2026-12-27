// A video room for two. This part only passes short notes between the two browsers so they can find each other.
// Picture and sound go straight from one to the other and never come through here. Nothing is stored.
export type Role = 'host' | 'guest';
type Seat = { id: string; q: unknown[]; at: number; wake: (() => void) | null };
const rooms = new Map<string, Partial<Record<Role, Seat>>>(),
  LIVE = 35e3,
  WAIT = 20e3;
const seat = (k: string, r: Role): Seat | null => {
    const s = rooms.get(k)?.[r];
    return s && Date.now() - s.at < LIVE ? s : null;
  },
  other = (r: Role): Role => (r === 'host' ? 'guest' : 'host'),
  put = (s: Seat, m: unknown) => {
    if (s.q.length < 200) s.q.push(m);
    s.wake?.();
  };
const tidy = () => {
  if (rooms.size < 200) return;
  for (const [k, v] of rooms) if (!Object.values(v).some((s) => Date.now() - s.at < LIVE)) rooms.delete(k);
};
/* one place for each side. Opening the room somewhere else moves you there. */
export const join = (k: string, r: Role, id: string) => {
  tidy();
  const v = rooms.get(k) || {};
  rooms.set(k, v);
  const had = seat(k, r);
  if (had && had.id !== id) put(had, { moved: 1 });
  v[r] = { id, q: [], at: Date.now(), wake: null };
  const o = seat(k, other(r));
  if (o) put(o, { hi: 1 });
  return { there: !!o };
};
export const pass = (k: string, r: Role, id: string, m: unknown) => {
  const s = seat(k, r);
  if (!s || s.id !== id) return { gone: 1 };
  s.at = Date.now();
  const o = seat(k, other(r));
  if (o) put(o, { m });
  return { ok: !!o };
};
export const leave = (k: string, r: Role, id: string) => {
  const v = rooms.get(k);
  const me = v?.[r];
  if (!v || !me || me.id !== id) return { ok: 1 };
  me.wake?.();
  delete v[r];
  const o = seat(k, other(r));
  if (o) put(o, { bye: 1 });
  if (!Object.keys(v).length) rooms.delete(k);
  return { ok: 1 };
};
export const wait = async (k: string, r: Role, id: string, ms = WAIT) => {
  const s = seat(k, r);
  if (!s || s.id !== id) return { gone: 1 };
  s.at = Date.now();
  if (!s.q.length)
    await new Promise<void>((ok) => {
      const t = setTimeout(ok, ms);
      s.wake = () => {
        clearTimeout(t);
        ok();
      };
    });
  s.wake = null;
  s.at = Date.now();
  return { l: s.q.splice(0) };
};
export const there = (k: string, r: Role): boolean => !!seat(k, r);
