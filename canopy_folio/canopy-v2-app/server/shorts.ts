/* Short links of somebody's own: canopy/name/word leads anywhere, and the taps are counted. */
import { PART } from '../src/page/blocks.ts';
import { risky } from '../src/rules.ts';
import { mine, s, safe } from './kept.ts';
import { need, type Call } from './talk.ts';
import { No, slow } from './web.ts';

const WORD = /^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,29}$/;
/** Words that are addresses of Canopy itself. */
const OURS = new Set([
  'book',
  'mcp',
  'llms',
  'canopy',
  'easy',
  'icon',
  'meet',
  'card',
  'json',
  'cv',
  'demo',
  'table',
  'map',
  'print',
  'tables',
  ...Object.values(PART),
]);
const list = (page: string) => ({
  shorts: s.all(
    "SELECT x.code,x.url,coalesce((SELECT sum(n) FROM hits h WHERE h.page=x.page AND h.kind='short' AND h.label=x.code),0) n FROM shorts x WHERE x.page=? ORDER BY x.at DESC",
    page,
  ),
});
export const shortOf = (page: string, code: string): string => {
  const u = s.get<{ url: string }>('SELECT url FROM shorts WHERE page=? AND code=?', page, code)?.url || '';
  return u && !safe.bad(u) ? u : '';
};
const own = (u: Parameters<Call>[2]) => {
  need(u);
  const p = mine(u);
  if (!p?.slug) throw new No(400, 'Publish your page first.');
  return p;
};
export const MORE: Record<string, Call> = {
  'GET /api/shorts': (q, b, u) => list(own(u).id),
  'POST /api/shorts'(q, b, u) {
    const p = own(u);
    slow('sh' + p.id, 60, 10);
    const code = typeof b.code === 'string' ? b.code.trim().toLowerCase().replace(/\s+/g, '-') : '';
    if (!WORD.test(code) || OURS.has(code)) {
      throw new No(
        400,
        OURS.has(code)
          ? 'That word is used by Canopy. Choose another.'
          : 'Use up to 30 letters, numbers or dashes.',
        'code',
      );
    }
    const typed = typeof b.url === 'string' ? b.url.trim().slice(0, 500) : '';
    const url = /^https?:\/\//i.test(typed) ? typed : 'https://' + typed;
    if (!typed.includes('.') || risky(url) || !URL.canParse(url)) {
      throw new No(400, 'Write a web address, such as shop.com/sale.', 'url');
    }
    if (safe.bad(url)) {
      throw new No(400, 'That address is on a list of harmful websites.', 'url');
    }
    if (
      !s.get('SELECT 1 FROM shorts WHERE page=? AND code=?', p.id, code) &&
      s.count('SELECT count(*) n FROM shorts WHERE page=?', p.id) >= 50
    ) {
      throw new No(400, 'You have 50 short links. Remove one first.', 'code');
    }
    s.run(
      'INSERT INTO shorts VALUES(?,?,?,?) ON CONFLICT(page,code) DO UPDATE SET url=excluded.url',
      ...[p.id, code, new URL(url).href, Date.now()],
    );
    return list(p.id);
  },
  'POST /api/shorts/drop'(q, b, u) {
    const p = own(u);
    const code = String(b.code || '').slice(0, 30);
    s.run('DELETE FROM shorts WHERE page=? AND code=?', p.id, code);
    s.run("DELETE FROM hits WHERE page=? AND kind='short' AND label=?", p.id, code);
    return list(p.id);
  },
};
