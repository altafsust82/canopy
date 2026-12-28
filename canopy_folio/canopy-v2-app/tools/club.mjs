// For the people who run Canopy: weekly picks and what people wish for. Run it on the server's own computer.
//   node tools/club.mjs pick <name> "why we like it"     puts a page among the picks of this week
//   node tools/club.mjs unpick <name>                    takes it away again
//   node tools/club.mjs picks                            lists them
//   node tools/club.mjs wishes                           what people sent on /ideas, the newest first
//   node tools/club.mjs drop-wish <id>
//   node tools/club.mjs votes
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { open } from '../server/store.ts';

const s = open(
  process.env.CANOPY_DATA || path.join(path.dirname(fileURLToPath(import.meta.url)), '../storage'),
);
const [what, a = '', b = ''] = process.argv.slice(2);
const end = (t) => {
  console.log(t);
  process.exit(1);
};
/** The Monday of this week. */
const week = () => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
};
const page = () => {
  const p = s.get(
    'SELECT p.id,p.slug,p.live,p.listed FROM slugs x JOIN pages p ON p.id=x.page WHERE x.slug=?',
    a.replace(/^@/, '').toLowerCase(),
  );
  return p || end('No page has that name.');
};
const day = (t) => new Date(t).toISOString().slice(0, 10);

if (what === 'pick') {
  const p = page();
  if (!p.live) end('That page is not online.');
  if (!p.listed) end('Its owner does not let people find it, so it cannot be picked.');
  const why = b.replace(/\s+/g, ' ').trim().slice(0, 160);
  if (!why) end('Say in a few words why, in quotes.');
  s.run(
    'INSERT INTO picks VALUES(?,?,?,?) ON CONFLICT(page) DO UPDATE SET why=excluded.why,week=excluded.week,at=excluded.at',
    p.id,
    why,
    week(),
    Date.now(),
  );
  console.log(`${p.slug} is picked for the week of ${week()}.`);
} else if (what === 'unpick') {
  s.run('DELETE FROM picks WHERE page=?', page().id);
  console.log('Taken away.');
} else if (what === 'picks') {
  for (const x of s.all(
    'SELECT k.week,k.why,g.slug FROM picks k JOIN pages g ON g.id=k.page ORDER BY k.week DESC,k.at',
  ))
    console.log(`${x.week}  ${x.slug}  ${x.why}`);
} else if (what === 'wishes') {
  for (const x of s.all('SELECT id,body,at FROM wishes ORDER BY at DESC LIMIT 200'))
    console.log(`${day(x.at)}  ${x.id}  ${x.body}`);
} else if (what === 'drop-wish') {
  console.log(s.run('DELETE FROM wishes WHERE id=?', a).changes ? 'Removed.' : 'There is no such wish.');
} else if (what === 'votes') {
  for (const x of s.all('SELECT idea,count(*) n FROM votes GROUP BY idea ORDER BY n DESC'))
    console.log(`${String(x.n).padStart(5)}  ${x.idea}`);
} else {
  end('Say what to do: pick, unpick, picks, wishes, drop-wish or votes. The top of this file shows how.');
}
