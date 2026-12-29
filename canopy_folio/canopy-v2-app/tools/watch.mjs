// What changed in the standards Canopy follows, and whether bringing pages over still works.
//   node tools/watch.mjs          says what is new since the last time, and remembers it
//   node tools/watch.mjs look     says it without remembering
// The list is data/watch.txt. Run it by hand, or once a week with the task planner of your computer.
// It ends with 1 when something needs a person, so a planner can tell you.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadLibrary } from '../server/library.ts';
import { get, read } from '../server/import.ts';
import { readFeed } from '../server/feeds.ts';
import { help } from '../server/render.ts';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const data = process.env.CANOPY_DATA || path.join(root, 'storage');
const list = process.env.CANOPY_WATCH || path.join(root, 'data/watch.txt');
const kept = path.join(data, 'watch.json');
const quiet = process.argv[2] === 'look';
loadLibrary(root);

let was = {};
try {
  was = JSON.parse(fs.readFileSync(kept, 'utf8'));
} catch {
  /* the first time */
}
const rows = fs
  .readFileSync(list, 'utf8')
  .split(/\r?\n/)
  .filter((r) => r && r[0] !== '#')
  .map((r) => r.split('|').map((x) => x.trim()))
  .filter((r) => (r[0] === 'feed' || r[0] === 'page') && r[2]);
const day = (t) => (t ? new Date(t).toISOString().slice(0, 10) : 'no date');

let act = 0;
const said = await Promise.all(
  rows.map(async ([kind, name, url, file]) => {
    const old = Object.hasOwn(was, url) ? was[url] : null;
    try {
      const g = await get(
        url,
        kind === 'feed' ? { accept: 'application/atom+xml,application/rss+xml,*/*' } : {},
      );
      const body = g.body.toString('utf8');
      if (kind === 'feed') {
        const posts = readFeed(body, url);
        if (!posts.length) throw Error('nothing in that list could be read');
        const fresh = old ? posts.filter((p) => !old.seen.includes(p.u)) : [];
        const now = { seen: posts.map((p) => p.u) };
        if (!old) return { url, now, t: `first look, newest: ${posts[0].t} (${day(posts[0].at)})` };
        if (!fresh.length) return { url, now, t: 'nothing new' };
        act++;
        return {
          url,
          now,
          t: `${fresh.length === posts.length ? fresh.length + ' or more' : fresh.length} new. Look at ${file || 'what uses it'}`,
          more: fresh.map((p) => `${day(p.at)}  ${p.t}  ${p.u}`),
        };
      }
      const f = read(body, g.url, help);
      const n = Object.keys(f.nets).length + f.more.length;
      const now = { n, name: !!f.name };
      const less = old && (n < old.n / 2 || (old.name && !f.name));
      if (less) {
        act++;
        /* what worked before stays the measure until it works again */
        return {
          url,
          now: old,
          t: `now ${n} links${f.name ? '' : ' and no name'}, before ${old.n}. Their page changed: look at ${file || 'server/import.ts'}`,
        };
      }
      if (!old && !n) {
        act++;
        return { url, now: null, t: 'no links found. Is this a page with links that everybody can see?' };
      }
      return { url, now, t: `still works, ${n} links` };
    } catch (e) {
      act++;
      return { url, now: old, t: `could not be read: ${e.message}` };
    }
  }),
);
said.forEach((x, i) => {
  console.log(`${rows[i][1]}: ${x.t}`);
  for (const m of x.more || []) console.log('   ' + m);
});
if (!rows.length) console.log('The list is empty: ' + list);
if (!quiet) {
  fs.mkdirSync(data, { recursive: true });
  const now = Object.fromEntries(said.filter((x) => x.now).map((x) => [x.url, x.now]));
  fs.writeFileSync(kept + '.new', JSON.stringify(now));
  fs.renameSync(kept + '.new', kept);
}
process.exitCode = act ? 1 : 0;
