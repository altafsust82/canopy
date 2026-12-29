/* The copy of their own data that somebody asked LinkedIn for. It is a ZIP with one list for each part of the profile.
   It also holds messages and contacts of other people: those are never opened, and the file never leaves the device. */
import type { Cv, Help } from './cv/read.ts';
import { cells } from './csv.ts';

/** The only parts that are opened. */
export const WANTED =
  /(?:^|\/)(profile|positions|education|skills|certifications|honors|projects|email addresses)\.csv$/i;
type Row = Record<string, string>;
const table = (raw = ''): Row[] => {
  const [head = [], ...l] = cells(raw);
  const names = head.map((x) => x.trim().toLowerCase());
  return l.map((r) => Object.fromEntries(names.map((n, i) => [n, (r[i] || '').trim()])));
};
const cut = (s: string, n: number): string => {
  const t = s.replace(/\s+/g, ' ').trim();
  return t.length <= n ? t : t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…';
};
const year = (s = ''): string => /\b(19|20)\d{2}\b/.exec(s)?.[0] || '';
const time = (from = '', to = '', open = false): string => {
  const [a, b] = [year(from), year(to)];
  return !a ? b : b ? (a === b ? a : `${a}–${b}`) : open ? `${a}–now` : a;
};
/** `files`: what is in each part, by its name without the ending. */
export const fromLinkedIn = (files: Record<string, string>, h: Help): Cv | null => {
  const get = (k: string) => table(files[k]);
  const p = get('profile')[0] || {};
  const jobs = get('positions').filter((x) => x.title || x['company name']);
  if (!p['first name'] && !p.headline && !jobs.length) return null;
  const low = (s: string) => ' ' + s.toLowerCase().replace(/[^\p{L}]+/gu, ' ') + ' ';
  const fits = (t: string) =>
    h.jobs.filter((j) => low(t).includes(low(j))).sort((a, b) => b.length - a.length)[0] || '';
  const title = jobs.find((x) => !x['finished on'])?.title || jobs[0]?.title || '';
  /* the first sentences of what they wrote about themselves, or else the headline */
  let line = '';
  for (const s of (p.summary || '').replace(/\s+/g, ' ').match(/[^.!?]+[.!?]+(?=\s|$)/g) || []) {
    if ((line + s).length > 140) break;
    line += s;
  }
  const nets: Cv['nets'] = {};
  const more: Cv['more'] = [];
  const add = (u: string) => {
    if (!/^https?:\/\//i.test(u) || !URL.canParse(u)) return;
    const n = h.netOf(u);
    if (n) nets[n] ??= u;
    else if (!nets.web) nets.web = u;
    else if (nets.web !== u && !more.some((x) => x.u === u))
      more.push({ t: new URL(u).hostname.replace(/^www\./, '').slice(0, 40), u });
  };
  for (const u of (p.websites || '').match(/https?:\/\/[^,\]\s]+/gi) || []) add(u);
  const x = /[\w]{2,15}/.exec((p['twitter handles'] || '').replace(/^\[|\]$/g, ''))?.[0];
  if (x) nets.x ??= 'https://x.com/' + x;
  const learnt = get('education').map((e) => ({
    y: time(e['start date'], e['end date']),
    t: cut([e['degree name'], e['school name']].filter(Boolean).join(', '), 90),
  }));
  const uniq = (l: string[]) => [...new Map(l.filter(Boolean).map((t) => [t.toLowerCase(), t])).values()];
  return {
    name: cut([p['first name'], p['last name']].filter(Boolean).join(' '), 40),
    line: line.trim() || cut(p.headline || '', 140),
    job: fits(title) || fits(p.headline || '') || cut(title, 40),
    town: (p['geo location'] || jobs[0]?.location || '')
      .split(',')[0]!
      .replace(/^(greater|metro)\s+|\s+(metropolitan area|area|metropolitan region)$/gi, '')
      .trim()
      .slice(0, 60),
    mail:
      get('email addresses')
        .sort((a, b) => +(b.primary === 'Yes') - +(a.primary === 'Yes'))
        .map((e) => e['email address'] || '')[0] || '',
    tel: '',
    nets,
    more: more.slice(0, 8),
    path: [
      ...jobs.slice(0, 7).map((j) => ({
        y: time(j['started on'], j['finished on'], true),
        t: cut([j.title, j['company name']].filter(Boolean).join(', '), 90),
      })),
      ...learnt,
    ]
      .filter((r) => r.t)
      .slice(0, 10),
    own: uniq(get('skills').map((s) => cut(s.name || '', 40)))
      .slice(0, 8)
      .map((t) => ({ t: t[0]!.toUpperCase() + t.slice(1) })),
    badge: uniq([
      ...get('certifications').map((c) => cut(c.name || '', 30)),
      ...get('honors').map((c) => cut(c.title || '', 30)),
    ]).slice(0, 6),
    story: get('projects')
      .filter((s) => s.title)
      .slice(0, 6)
      .map((s) => ({ t: cut(s.title!, 60), b: cut(s.description || '', 300) })),
  };
};
