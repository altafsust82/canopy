/* Who a page is about, their accounts, and the best way to reach them. */
import type { OwnLink } from '../types.ts';
import { enc } from './html.ts';
import { job, network, profiles, type Job, type Offer, type Someone } from './library.ts';
import type { Me, Row } from './types.ts';

/** A kind of work we do not know yet still gets a finished page. */
const UNKNOWN: Pick<Job, 'button' | 'line' | 'services' | 'person' | 'face' | 'photo' | 'kind'> = {
  button: 'Get in touch',
  line: 'Say what you do best, in one line.',
  services: [
    ['Your first service', ''],
    ['Your second service', ''],
    ['Your third service', ''],
  ],
};
export const NO_TOWN = 'Your town';
const BLANK: [string, string] = ['blank', ''];

/** `pics`: there are example photos. `mine`: the name is the owner's own. */
export type Subject = { p: Someone; pics: boolean; mine: boolean };

/** With a name typed: their name, and no invented price, day or face. */
export const person = (work: string, me: Me = {}): Subject => {
  const { PEOPLE } = profiles();
  const j = job(work) || UNKNOWN;
  const find = (id?: string): Someone | undefined => (id ? PEOPLE.find((p) => p.id === id) : undefined);
  const sample = find(j.person);
  const typed = (me.name || '').trim();
  const town = (me.town || '').trim();
  const mine = !!typed;

  let photos = sample ? sample.g.filter((x) => x[0]) : [];
  if (sample && j.photo !== null) photos = [photos[j.photo ?? -1] || photos[0]!];
  const pics = photos.length;
  let g = [0, 1, 2].map((i) => (pics ? photos[i % pics]! : BLANK));

  /* live: only what the person gave or agreed to. No example photos, icons, links, line or facts. */
  const own = me.offers?.map((t, i): Offer => ({ t, d: '', p: '', i: g[i % 3]![0] }));
  if (own) while (g.length < own.length) g = [...g, g[g.length % 3]!];
  if (me.live) {
    const facts = Object.fromEntries(me.facts || []);
    const p: Someone = {
      id: 'new',
      reach: { phone: me.call ? facts.Phone : '', email: facts.Email },
      n: typed || 'Your name',
      r: (j as Job).name ?? work,
      p: town,
      l: me.line || '',
      c: j.button,
      face: me.photo ? 'own-face' : '',
      off: own || [],
      g: [BLANK],
      f: [['Based in', town], ...(me.facts || [])],
      real: 1,
    };
    return { p, pics: false, mine: true };
  }

  const theirs = sample && j.photo === null && sample.off.length ? sample.off : null;
  const offers = theirs
    ? theirs.map((o) => ({ ...o, p: mine ? '' : o.p }))
    : j.services.map(([t, d]) => ({ t, d, p: '' }));
  const company = (me.kind || j.kind || 'person') === 'business';
  const p: Someone = {
    ...sample,
    id: sample ? sample.id : 'new',
    n: typed || ((!company && find(j.face)) || sample || { n: 'Your name' }).n,
    r: (j as Job).name ?? work,
    p: town || (sample && !mine ? sample.p : NO_TOWN),
    l: j.line,
    c: j.button,
    face: company && !me.photo ? '' : find(j.face || 'camila-reyemar')?.face || '',
    off: own || offers.map((o, i) => ({ ...o, i: g[i % 3]![0] })),
    g,
    f:
      sample && !mine
        ? sample.f
        : [
            ['Based in', town || NO_TOWN],
            ['Hours', 'Add your hours'],
            ['Reply time', 'Add this later'],
          ],
    real: mine ? 1 : 0,
    audio: undefined,
  };
  return { p, pics: !!pics, mine };
};

const siteName = (url: string): string => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
};
/** The website somebody gave, as a name like shop.example. */
export const website = (me: Me): string => {
  const typed = (me.links?.web || '').trim();
  return siteName(/^https?:/i.test(typed) ? typed : 'https://' + typed);
};

export type Social = {
  /** Networks with an icon, as the older designs want them. */
  links: Record<string, { v: string }>;
  /** Their website and the links they named. */
  site: Row[];
  /** All of it as rows, with the account's own name on each. */
  rows: Row[];
  n: number;
};

/** The accounts someone added, in the order they added them. */
export const social = (
  links: Record<string, string> = {},
  more: OwnLink[] = [],
  sure?: Me['sure'],
): Social => {
  const { SOC, address, reachBy } = profiles();
  const order = Object.keys(links);
  const place = (id: string): number => order.indexOf(id) + 1 || 99;
  const on = [...SOC]
    .sort((a, b) => place(a.id) - place(b.id))
    .map((s) => ({ s, v: (links[s.id] || '').trim() }))
    .filter(({ s, v }) => v && address(s, v));
  const web = reachBy('web', links.web || '');
  const site: Row[] = [
    ...(web ? [{ t: 'My website', k: siteName(web) + (sure === true ? ', verified' : ''), u: web }] : []),
    ...more.map((m) => ({ t: m.t, k: siteName(m.u), u: m.u, own: 1 })),
  ];
  const rows = on.map(({ s, v }): Row => {
    const u = address(s, v);
    const last = new URL(u).pathname.split('/').filter(Boolean).pop() || '';
    const account = decodeURIComponent(last).replace(/^@/, '');
    return { t: s.n, k: s.id === 'whatsapp' ? '+' + account : account.length < 22 ? '@' + account : '', u };
  });
  return {
    links: Object.fromEntries(on.map(({ s, v }) => [s.id, { v }])),
    site,
    rows: [...site, ...rows],
    n: on.length + site.length,
  };
};

/** The network a row belongs to, for its icon. */
export const networkNamed = (name: string) => profiles().SOC.find((s) => s.n === name);
export { network };

/** The best way to reach this person, from what the page shows, to ask about `say`. Empty when there is none. */
export const wayTo = (me: Me, say: string): string => {
  if (me.book && say && (me.bookTypes || []).includes(say)) return me.book + '?type=' + enc(say);
  if (me.book && !say && me.bookMain) return me.book;
  const facts = Object.fromEntries(me.facts || []);
  const calls = me.call && facts.Phone && !say;
  const words = say ? enc('Hello, I found your page. I would like to ask about: ' + say) : '';
  if (me.wa && me.links?.whatsapp) {
    return 'https://wa.me/' + me.links.whatsapp.replace(/\D/g, '') + (words ? '?text=' + words : '');
  }
  if (me.msg && !calls) return '#message';
  if (facts.Email) return 'mailto:' + facts.Email + (say ? `?subject=${enc(say)}&body=${words}` : '');
  if (calls) return 'tel:' + facts.Phone;
  if (say) return '';
  return social(me.links).rows[0]?.u ?? '';
};

/** Call, WhatsApp and "save contact", for the styles that show them as buttons. */
export const direct = (me: Me) => {
  const fact = (name: string) => (me.facts || []).find((f) => f[0] === name);
  const tel = fact('Phone');
  return {
    tel,
    mail: fact('Email'),
    hours: fact('Hours'),
    call: me.call && tel ? 'tel:' + tel[1] : '',
    wa: me.wa ? 'https://wa.me/' + String(me.links?.whatsapp || '').replace(/\D/g, '') : '',
  };
};

/** A contact card for the address book of a phone. */
export const contactCard = (name: string, work: string, me: Me, url?: string): string => {
  const { tel, mail } = direct(me);
  if (!tel && !mail) return '';
  const safe = (s: string): string => String(s).replace(/[\\,;]/g, '\\$&');
  return [
    'BEGIN:VCARD',
    'VERSION:3.0',
    'FN:' + safe(name),
    'N:;' + safe(name) + ';;;',
    'TITLE:' + safe(work),
    ...(tel ? ['TEL:' + tel[1]] : []),
    ...(mail ? ['EMAIL:' + mail[1]] : []),
    ...(url ? ['URL:' + url] : []),
    'END:VCARD',
  ].join('\r\n');
};
