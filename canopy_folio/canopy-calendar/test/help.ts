/* A calendar in memory with two owners. No network and no real data. */
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { calendar, type Owner } from '../src/calendar.ts';
import type { Rules, Visit } from '../src/types.ts';

export const P: Record<string, Owner & { owner: string }> = {
  ana: { owner: 'o1', slug: 'ana', name: 'Ana', about: 'Yoga', back: '/ana' },
  bo: { owner: 'o2', slug: 'bo', name: 'Bo' },
};
/* answers are looked at freely here: a wrong shape makes the test fail anyway */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Loose = any;
export type Got = { status: number; json: Loose };

export const make = (o: Partial<Parameters<typeof calendar>[0]> = {}) => {
  const db = new DatabaseSync(':memory:'),
    cal = calendar({
      db,
      find: (n, k) => (n ? P[n] : Object.values(P).find((x) => x.owner === k)),
      limit: 1000,
      ...o,
    });
  const call = async (method: string, p: string, x: object = {}): Promise<Got> => {
    const [path, q] = p.split('?');
    const r = await cal.handle({
      method,
      path: '/api/cal/' + path,
      query: Object.fromEntries(new URLSearchParams(q || '')),
      ip: '1',
      base: 'http://x',
      ...x,
    });
    return r as Got;
  };
  const own = (m: string, p: string, body: object = {}) => call(m, p, { owner: 'o1', body });
  return { db, cal, call, own };
};
/** Ana's calendar, open every day from 9 to 17, with the visits and rules a test needs. */
export const ana = async (
  types: Partial<Visit>[],
  rules: Partial<Rules> = {},
  o: Partial<Parameters<typeof calendar>[0]> = {},
) => {
  const x = make(o);
  await x.own('POST', 'begin', { tz: 'UTC' });
  const hours = Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((i) => [i, [['09:00', '17:00']]]));
  const save = async (more: object) => {
    const r = await x.own('PUT', 'rules', { rules: more });
    assert.equal(r.status, 200, JSON.stringify(r.json));
    return r.json.rules as Rules;
  };
  const r = await save({
    ...{ on: true, notice: 0, hours },
    ...rules,
    types: types.map((t) => ({ name: 'Lesson', mins: 60, place: 'here', ...t })),
  });
  const day = new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10),
    at = (h: number, d = 0) => Date.parse(day + 'T00:00:00Z') + d * 864e5 + h * 36e5,
    book = (type: string, start: number, o: object = {}) =>
      x.call('POST', 'book', { body: { who: 'ana', type, start, name: 'Vera', reply: 'v@v.example', ...o } }),
    times = async (type: string, more = '') =>
      (await x.call('GET', `times?who=ana&type=${type}&from=${day}&days=1${more}`)).json as Loose;
  return { ...x, r, save, day, at, book, times, ids: r.types.map((t) => t.id) };
};
