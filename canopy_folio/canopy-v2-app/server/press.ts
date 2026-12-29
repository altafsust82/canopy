/* The press kit: photos and facts of a page in one ZIP, for somebody who writes about its owner. Only what every visitor already sees. */
import type { Public } from './clean.ts';
import { bySlug, kind, s } from './kept.ts';
import { accounts, badge, open } from './render.ts';
import { at } from './web.ts';

const list = (t: string, l: (string | undefined | false)[]): string => {
  const x = l.filter(Boolean);
  return x.length ? `\n${t.toUpperCase()}\n${x.map((y) => '- ' + y).join('\n')}\n` : '';
};
const clean = (t: string): string =>
  t
    .normalize('NFKD')
    .replace(/[^\w -]+/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 40)
    .toLowerCase();

/** Nothing when the page has neither a media kit nor an "As seen in" part: then nobody asked for one. */
export const pressKit = (slug: string): { name: string; files: [string, string | Buffer][] } | null => {
  const x = bySlug(slug);
  const l: Public | null = x?.live ? kind<Public>(JSON.parse(x.live)) : null;
  if (!x || !l || l.adult || (!open(l, 'kit').length && !open(l, 'seen').length)) return null;
  const url = `${at()}/${x.slug}`;
  const day = new Date(x.live_at || Date.now()).toISOString().slice(0, 10);
  const photos: { n: string; b: Buffer; about: string }[] = [];
  const add = (u: string, n: string, about: string) => {
    const k = /^\/p\/([0-9a-f]{32})/.exec(u)?.[1];
    const f = k && s.get<{ bytes: Uint8Array }>('SELECT bytes FROM photos WHERE id=? AND user=?', k, x.user);
    if (f)
      photos.push({ n: `photos/${n}${/\.\w+$/.exec(u)?.[0] || '.jpg'}`, b: Buffer.from(f.bytes), about });
  };
  const me = clean(l.name) || x.slug!;
  if (l.photo) add(l.photo, l.about === 'business' ? me + '-logo' : me, l.pics?.[l.photo]?.d || l.name);
  l.work.forEach((u, i) => add(u, `${me}-work-${i + 1}`, l.pics?.[u]?.d || 'Work by ' + l.name));
  const long = [
    l.line,
    ...open(l, 'note')
      .filter((n) => !n.c)
      .map((n) => n.d),
    ...l.story.map((p) => [p.t, p.a, p.b, p.c].filter(Boolean).join('. ').replace(/\.\./g, '.')),
  ].filter(Boolean);
  const text = `${l.name}
${[l.job, l.town].filter(Boolean).join(', ')}
${url}

This text and these photos come from the page above, as it was on ${day}.

IN ONE SENTENCE
${l.line || `${l.name}, ${[l.job, l.town].filter(Boolean).join(', ')}.`}
${long.length > 1 ? `\nIN MORE WORDS\n${long.join('\n\n')}\n` : ''}${list(
    'Path',
    l.path.map((m) => [m.y, m.t].filter(Boolean).join(': ')),
  )}${list(
    'In numbers',
    open(l, 'num').map((n) => `${n.v} ${n.t}`),
  )}${list(
    'Followers, written down by the owner',
    open(l, 'kit').map((k) =>
      [k.s + ': ' + k.f, k.v && k.v + ' usual views', k.m && 'from ' + k.m].filter(Boolean).join(', '),
    ),
  )}${list(
    'Seen in',
    open(l, 'seen').map((k) => [k.t, k.u].filter(Boolean).join(': ')),
  )}${list('Awards and certificates', l.badge)}${list('Contact', [...l.facts.filter((f) => f[0] !== 'Hours').map((f) => `${f[0]}: ${f[1]}`), l.msg && 'Write a message: ' + url])}${list(
    'Accounts',
    accounts(l).map((a) => `${a.name}: ${a.url}`),
  )}${list(
    'Photos',
    photos.map((p) => `${p.n}: ${p.about}`),
  )}
The photos belong to ${l.name} or to the people who took them. Ask before you print them.
`;
  return {
    name: `${x.slug}-press-kit.zip`,
    files: [
      ['ABOUT.txt', text.replace(/\n/g, '\r\n')],
      ['icon.svg', badge(l)],
      ...photos.map((p): [string, Buffer] => [p.n, p.b]),
    ],
  };
};
