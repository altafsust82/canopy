// For the people who run Canopy: who asked for a programme, and what is owed. Run it on the server's own computer.
//   node tools/programs.mjs                       who waits for an answer
//   node tools/programs.mjs yes <number>          says yes. Students and charities get one year, partners no end
//   node tools/programs.mjs no <number>
//   node tools/programs.mjs owed                  what is owed to whom, by currency
//   node tools/programs.mjs out <name>            you paid them everything that is owed
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { open } from '../server/store.ts';

const s = open(
  process.env.CANOPY_DATA || path.join(path.dirname(fileURLToPath(import.meta.url)), '../storage'),
);
const [what = '', a = ''] = process.argv.slice(2);
const wait = [
  ...s.all("SELECT 'prog' t,user,kind,note,at FROM progs WHERE state='wait'"),
  ...s.all("SELECT 'look' t,id user,'look' kind,name note,at FROM looks WHERE state='wait'"),
].sort((x, y) => x.at - y.at);
const slug = (u) => s.get('SELECT slug FROM pages WHERE user=?', u)?.slug || 'no page yet';
if (!what) {
  if (!wait.length) console.log('Nobody waits.');
  wait.forEach((x, i) => {
    const who = x.t === 'look' ? s.get('SELECT user FROM looks WHERE id=?', x.user).user : x.user;
    console.log(`${i + 1}  ${x.kind}  ${slug(who)}  ${x.note.replace(/\s+/g, ' ')}`);
  });
} else if (what === 'yes' || what === 'no') {
  const x = wait[+a - 1];
  if (!x) {
    console.log('There is no such number. Run it without words to see the list.');
    process.exit(1);
  }
  if (x.t === 'look') s.run('UPDATE looks SET state=? WHERE id=?', what, x.user);
  else
    s.run(
      'UPDATE progs SET state=?,until=? WHERE user=? AND kind=?',
      ...[what, what === 'yes' && x.kind !== 'partners' ? Date.now() + 365 * 864e5 : 0, x.user, x.kind],
    );
  console.log('Done.');
} else if (what === 'owed') {
  const l = s.all('SELECT who,money,sum(cents) n FROM earned WHERE out=0 GROUP BY who,money ORDER BY n DESC');
  if (!l.length) console.log('Nothing is owed.');
  for (const x of l) console.log(`${slug(x.who)}  ${(x.n / 100).toFixed(2)} ${x.money}`);
} else if (what === 'out') {
  const u = s.get('SELECT user FROM pages WHERE slug=?', a.replace(/^@/, '').toLowerCase())?.user;
  console.log(
    u
      ? s.run('UPDATE earned SET out=? WHERE who=? AND out=0', Date.now(), u).changes +
          ' lines marked as paid.'
      : 'No page has that name.',
  );
}
s.close?.();
