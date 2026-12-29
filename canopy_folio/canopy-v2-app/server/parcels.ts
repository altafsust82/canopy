/* Where an order is: being made, on its way, there. The buyer gets one private link that always shows the newest word.
   Finished files can wait behind the same link until everything is paid. */
import { E } from '../src/page/index.ts';
import { risky } from '../src/rules.ts';
import { id } from './auth.ts';
import { str } from './clean.ts';
import { cal, mine, s, safe } from './kept.ts';
import { need, type Call } from './talk.ts';
import { at, No, slow } from './web.ts';

export type Parcel = {
  state: string;
  url: string;
  note: string;
  code: string;
  at: number;
  file: string;
  free: number;
};
const STEPS: [key: string, words: string][] = [
  ['make', 'Being made'],
  ['way', 'On its way'],
  ['pick', 'Ready to collect'],
  ['done', 'With you'],
];
export const parcels = (page: string): Map<string, Omit<Parcel, 'code'> & { link: string }> =>
  new Map(
    s
      .all<Parcel & { message: string }>(
        'SELECT message,state,url,note,code,at,file,free FROM parcels WHERE page=?',
        page,
      )
      .map(({ message, code, ...x }) => [message, { ...x, link: `${at()}/order/${code}` }]),
  );
export const PARCELS: Record<string, Call> = {
  /* the owner says where it is. The link stays the same, so the buyer can look again later. */
  'POST /api/parcel'(q, b, u) {
    need(u);
    slow('pc' + u.id, 120, 60);
    const p = mine(u);
    const m =
      p && s.get<{ id: string }>('SELECT id FROM messages WHERE id=? AND page=?', str(b.id, 40), p.id);
    if (!p?.live || !m) throw new No(400, 'Publish your page first.');
    if (b.drop === true) {
      s.run('DELETE FROM parcels WHERE message=?', m.id);
      return { parcel: null };
    }
    if (!STEPS.some((x) => x[0] === b.state)) throw new No(400, 'Choose where the order is.');
    const link = (v: unknown, wrong: string): string => {
      let url = str(v, 400);
      if (!url) return '';
      if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
      if (!URL.canParse(url) || risky(url)) throw new No(400, wrong);
      url = new URL(url).href.slice(0, 400);
      if (safe.bad(url)) throw new No(400, 'This link is on a list of harmful websites.');
      return url;
    };
    const url = link(b.url, 'Paste the whole tracking link, not only the number.');
    const file = link(b.file, 'Paste the whole link to the files.');
    s.run(
      `INSERT INTO parcels(message,page,code,state,url,note,at,file,free) VALUES(?,?,?,?,?,?,?,?,?)
       ON CONFLICT(message) DO UPDATE SET state=excluded.state,url=excluded.url,note=excluded.note,at=excluded.at,file=excluded.file,free=excluded.free`,
      ...[
        m.id,
        p.id,
        id(),
        b.state as string,
        url,
        str(b.note, 300),
        Date.now(),
        file,
        b.free === true ? Date.now() : 0,
      ],
    );
    return { parcel: parcels(p.id).get(m.id) };
  },
};
/** What the buyer sees. Nothing here says what was ordered or by whom: a link can end up with somebody else. */
export const parcelPage = (code: string): { name: string; note: string; html: string } | null => {
  const x = s.get<
    Parcel & { live: string | null; slug: string; message: string; reply: string; user: string }
  >(
    'SELECT c.state,c.url,c.note,c.at,c.file,c.free,c.message,m.reply,g.user,g.live,g.slug FROM parcels c JOIN pages g ON g.id=c.page JOIN messages m ON m.id=c.message WHERE c.code=?',
    code,
  );
  if (!x?.live) return null;
  const l = JSON.parse(x.live) as { name: string; photo?: string; msg?: boolean };
  /* once everything is paid the files stay open, also when the calendar is switched off later */
  if (x.file && !x.free && cal?.allPaid?.(x.user, x.reply)) {
    x.free = Date.now();
    s.run('UPDATE parcels SET free=? WHERE message=?', x.free, x.message);
  }
  const now = STEPS.findIndex((y) => y[0] === x.state);
  /* sent or collected: only one of the two is part of the way */
  const way = STEPS.filter((y) => y[0] !== (x.state === 'pick' ? 'way' : 'pick'));
  const day = new Date(x.at).toLocaleDateString('en', { day: 'numeric', month: 'long', timeZone: 'UTC' });
  return {
    name: l.name,
    note: x.note,
    html: `<div class="nws2 prc">${l.photo ? `<img alt="" src="${E(l.photo)}">` : ''}<p>Your order from ${E(l.name)}</p><h1>${STEPS[now]![1]}</h1><ol>${way
      .map((y) => {
        const i = STEPS.indexOf(y);
        return `<li${i < now ? ' class="was"' : i === now ? ' class="on" aria-current="step"' : ''}>${y[1]}</li>`;
      })
      .join('')}</ol>${x.note ? `<p class="prn">${E(x.note)}</p>` : ''}${
      x.url
        ? `<p><a class="b" href="${E(x.url)}" rel="noopener noreferrer" target="_blank">Follow the parcel</a></p>`
        : ''
    }${
      x.file
        ? x.free
          ? `<p><a class="b" href="${E(x.file)}" rel="noopener noreferrer" target="_blank">Open your files</a></p>`
          : '<p class="prn">Your files are ready. They open here once everything is paid.</p>'
        : ''
    }<p><small>Updated ${day}. This page always shows the newest word.${l.msg ? ` <a href="/${E(x.slug)}#message">Write to ${E(l.name)}</a>` : ''}</small></p></div>`,
  };
};
