/* What would help a page most: the check before publishing, and one next step at home. */
import { over, pinOk } from '../rules.ts';
import type { BlockKind } from '../types.ts';
import { patch } from '../page/patch.ts';
import { api } from './api.ts';
import { $, esc } from './dom.ts';
import { EXTRA } from './extra.ts';
import { fitting } from './extra2.ts';
import { I, svg } from './icons.ts';
import { host1, link, linked } from './nets.ts';
import { looks, shown } from './page.ts';
import { S, WEB } from './state.ts';

/* ---- the check before publishing ---- */

type Check = { how: 'fix' | 'add'; t: string; s: string; go: string; word: string };

/** Every address of their own on the page: its words, and where to change it. */
const addresses = (): { t: string; u: string; go: string }[] => [
  ...(S.links.web ? [{ t: 'Your website', u: link('web'), go: 'social' }] : []),
  ...S.more_.filter((m) => !over(m.until)).map((m, i) => ({ t: m.t, u: m.u, go: 'link:' + i })),
  ...S.extra.flatMap((b) =>
    b.l
      .filter((x) => x.u)
      .map((x) => ({
        t: x.t || (b.k === 'video' ? 'Your video' : b.k === 'feed' ? 'Your posts' : 'Your tip link'),
        u: /^https?:/i.test(x.u!) ? x.u! : 'https://' + x.u,
        go: 'part:' + b.k,
      })),
  ),
];
const way = (): boolean => {
  const o = shown();
  return o.facts.some((f) => f[0] !== 'Hours') || o.wa || !!linked().length || S.msg;
};
const priced = (): boolean =>
  S.extra.some((b) => b.k === 'price' || b.k === 'pack') || S.on.some((t) => S.info[t]?.p);

const checks = (): { bad: Check[]; good: string[] } => {
  const bad: Check[] = [];
  const good: string[] = [];
  const see = (ok: boolean, words: string, no: Check) => (ok ? good.push(words) : bad.push(no));
  const l = addresses();
  const add = (t: string, s: string, go: string): Check => ({ how: 'add', t, s, go, word: 'Add' });
  const gone = l.filter((x) => ['gone', 'bad'].includes(S.chk[x.u] || ''));
  for (const x of gone)
    bad.push({
      how: 'fix',
      t: `“${x.t}” does not open`,
      s: S.chk[x.u] === 'bad' ? 'It is on a list of harmful websites' : host1(x.u) + ' says the page is gone',
      go: x.go,
      word: 'Fix',
    });
  if (S.extra.some((b) => b.lock) && !pinOk(S.pin))
    bad.push({
      how: 'fix',
      t: 'Your private part has no code',
      s: 'Nobody could open it',
      go: 'part:' + S.extra.find((b) => b.lock)!.k,
      word: 'Fix',
    });
  see(way(), 'a way to reach you', {
    ...add('No way to reach you', 'Add a link, a number, or let people write to you', 'social'),
    how: 'fix',
  });
  see(!!S.photo, 'photo', add('No photo or logo', 'People trust a face or a sign they know', 'about'));
  see(
    !!S.on.length,
    'services',
    add('Nothing you offer yet', 'Say what people can come to you for', 'offer'),
  );
  see(
    !!S.line.trim(),
    'a line about you',
    add('No line about your work', 'It also shows when somebody shares your link', 'about'),
  );
  const ok = l.filter((x) => S.chk[x.u] === 'ok').length;
  if (ok) good.push(ok === 1 ? '1 link that opens' : ok + ' links that open');
  return { bad, good };
};

/** The list on the publish screen. */
export const checkList = (): string => {
  const { bad, good } = checks();
  const l = addresses();
  const wait = WEB && l.some((x) => !S.chk[x.u]);
  const unsure = l.filter((x) => S.chk[x.u] === 'unsure');
  const row = (c: Check) =>
    `<li class="${c.how}"><i>${svg(c.how === 'fix' ? 'M12 7v6M12 16.800h.01' : I.plus, 18, 2.8)}</i><span><b>${esc(c.t)}</b><small>${esc(c.s)}</small></span><button data-fx="${esc(c.go)}">${c.word}</button></li>`;
  return `<ul class="chk" aria-label="Check before you publish">${bad.slice(0, 4).map(row).join('')}${
    good.length
      ? `<li class="ok"><i>${svg(I.ok, 18, 3)}</i><span><b>${bad.length ? 'The rest is ready' : 'Everything is ready'}</b><small>${esc(good.join(', ').replace(/^./, (c) => c.toUpperCase()))}${wait ? '. Looking at your links…' : ''}</small></span></li>`
      : ''
  }</ul>${
    unsure.length
      ? `<p class="hint">${unsure.length === 1 ? `Canopy could not look at “${esc(unsure[0]!.t)}”. Many websites do not let programs in, so tap it yourself once.` : `Canopy could not look at ${unsure.length} of your links. Many websites do not let programs in, so tap them yourself once.`}</p>`
      : ''
  }`;
};

/** Asks the server whether the links still open. A link that was looked at is not looked at again. */
export const lookLinks = async () => {
  if (!WEB) return;
  const l = [...new Set(addresses().map((x) => x.u))].filter((u) => u && !S.chk[u]).slice(0, 24);
  if (!l.length) return;
  let o: Record<string, string> = {};
  try {
    o = (await api('POST', '/api/check', { links: l })).links;
  } catch {
    /* without an answer nothing is said about them */
  }
  for (const u of l) S.chk[u] = o[u] || 'unsure';
  const e = $<HTMLElement>('#chk');
  if (e) patch(e, checkList());
};

/* ---- can an assistant recommend this page? ---- */

/** What an assistant needs before it can name somebody, from what the page says. Nothing here asks an assistant. */
const readiness = (): { good: string[]; bad: Check[] } => {
  const good: string[] = [];
  const bad: Check[] = [];
  const p = S.page!;
  const row = (ok: boolean, words: string, t: string, s: string, go: string) =>
    ok ? good.push(words) : bad.push({ how: 'add', t, s, go, word: 'Fix' });
  const n = S.on.length;
  const asks = S.extra.find((b) => b.k === 'ask' && !b.lock)?.l.length || 0;
  const proof =
    S.badge.length > 0 || has('say') || has('rate') || has('seen') || has('num') || !!p.alive?.said?.length;
  row(
    S.list && !S.adult,
    'can be found',
    'You are not in the directory',
    'Assistants search there',
    'publish',
  );
  row(!!S.town.trim(), 'town', 'No town', 'Most people ask for somebody nearby', 'social');
  row(
    n >= 3,
    'services',
    n ? 'Only ' + n + (n === 1 ? ' service' : ' services') : 'No services',
    'Three or more, in the words people use',
    'offer',
  );
  row(
    S.line.trim().length >= 40,
    'about you',
    S.line.trim() ? 'A short line about you' : 'No line about you',
    'Say who it is for and what is different',
    'about',
  );
  row(priced(), 'prices', 'No prices', '“From 40” is enough to be compared', 'part:price');
  row(
    asks >= 3,
    'answers',
    asks ? 'Few answers to questions' : 'No answers to questions',
    'Three that people often ask you',
    'part:ask',
  );
  row(
    !!S.hours.trim() || !!p.cal?.on,
    'when you are open',
    'No hours',
    'Or switch on your calendar',
    p.cal ? 'cal' : 'about',
  );
  row(proof, 'proof', 'Nothing that proves it', 'A certificate, a review or a number', 'about');
  row(way(), 'a way to reach you', 'No way to reach you', 'Then nobody can be sent to you', 'social');
  return { good, bad };
};
export const readyCard = (): string => {
  const { good, bad } = readiness();
  const all = good.length + bad.length;
  return `<section class="rdy"><h2>Can they recommend you?</h2><p>What your page tells an assistant. The more it says, the easier you are to name.</p><div class="rdm" role="img" aria-label="${good.length} of ${all} ready">${Array.from({ length: all }, (_, i) => `<i${i < good.length ? ' class="on"' : ''}></i>`).join('')}<b>${good.length} of ${all}</b></div><ul class="chk">${bad
    .slice(0, 3)
    .map(
      (c) =>
        `<li class="add"><i>${svg(I.plus, 18, 2.8)}</i><span><b>${esc(c.t)}</b><small>${esc(c.s)}</small></span><button data-fx="${c.go}">${c.word}</button></li>`,
    )
    .join(
      '',
    )}${good.length ? `<li class="ok"><i>${svg(I.ok, 18, 3)}</i><span><b>${bad.length ? 'Ready' : 'Everything is ready'}</b><small>${esc(good.join(', ').replace(/^./, (c) => c.toUpperCase()))}</small></span></li>` : ''}</ul><p>${bad.length > 3 ? `${bad.length - 3} more after these. ` : ''}${S.mind ? 'This is about your page only, so it is no promise.' : 'Canopy does not ask ChatGPT or others what they say about you, so this is no promise.'}</p></section>`;
};

/* ---- one next step at home ---- */

const KEY = 'canopy-later';
const REST = 14 * 864e5;
const later = (): Record<string, number> => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}') || {};
  } catch {
    return {};
  }
};
export const notNow = (k: string) => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...later(), [k]: Date.now() }));
  } catch {}
};
type Next = { k: string; t: string; s: string; b: string; go: string; on: boolean };
const has = (k: BlockKind): boolean => S.extra.some((b) => b.k === k);
const TIMED =
  /(therap|doctor|dentist|physio|coach|tutor|teacher|hair|barber|nail|beaut|massage|tattoo|yoga|train|photograph|lawyer|consult|account|clean|vet|groom|music)/i;

export const nextStep = (): Next | null => {
  const p = S.page;
  if (!p?.live || p.changed || p.bad?.length) return null;
  const off = later();
  /* what brings work in this kind of work, and is not on the page yet */
  const lead = fitting(S.job).find(
    (k) => ['form', 'calc', 'area', 'pack', 'home', 'gig', 'shop'].includes(k) && !has(k),
  );
  const seen = (p.week || []).reduce((a, b) => a + b, 0);
  const quiet = seen >= 15 && !p.msgs;
  const all: Next[] = [
    {
      k: 'wait',
      t: p.wait === 1 ? 'Somebody wrote about you' : p.wait + ' people wrote about you',
      s: 'Read it, then choose if it shows on your page.',
      b: 'Read it',
      go: 'notes',
      on: p.wait > 0,
    },
    {
      k: 'stuck',
      t: 'Your newest posts stopped coming in',
      s: 'The address does not answer any more. Visitors still see the last list.',
      b: 'Check the address',
      go: 'part:feed',
      on: !!p.alive?.stuck?.length,
    },
    {
      k: 'photo',
      t: 'Add your photo or logo',
      s: 'So people know they found the right page.',
      b: 'Add it',
      go: 'about',
      on: !S.photo,
    },
    {
      k: 'offer',
      t: 'Say what you offer',
      s: 'Tap what you do. It takes a moment.',
      b: 'Choose services',
      go: 'offer',
      on: !S.on.length,
    },
    {
      k: 'price',
      t: 'Add your prices',
      s: 'So people know before they write. “From 40” is enough.',
      b: 'Add prices',
      go: 'part:price',
      on: !priced(),
    },
    {
      k: 'cal',
      t: 'Let people book a time',
      s: 'You choose the hours. They pick one that is free.',
      b: 'Open the calendar',
      go: 'cal',
      on: !!p.cal && !p.cal.on && TIMED.test(S.job),
    },
    {
      k: 'line',
      t: 'Add a line about your work',
      s: 'It is the first thing people read when you share your link.',
      b: 'Write it',
      go: 'about',
      on: !S.line.trim(),
    },
    {
      k: 'lead',
      t: quiet ? `${seen} visits in 7 days, and nobody wrote` : `Add “${lead ? EXTRA[lead].name : ''}”`,
      s: lead
        ? (quiet ? `In your work, “${EXTRA[lead].name}” makes the first step easier. ` : '') +
          EXTRA[lead].hint.split('. ')[0]!.replace(/\.?$/, '.')
        : '',
      b: quiet ? `Add “${lead ? EXTRA[lead].name : ''}”` : 'Add it',
      go: 'part:' + lead,
      on: !!lead,
    },
    {
      k: 'ask',
      t: 'Answer the usual questions',
      s: 'Then people do not have to write to ask.',
      b: 'Add questions',
      go: 'part:ask',
      on: !has('ask'),
    },
    {
      k: 'work',
      t: 'Show your work',
      s: 'Up to six photos.',
      b: 'Add photos',
      go: 'about',
      on: !S.work.length && looks()[S.look] !== 'cards',
    },
    {
      k: 'say',
      t: 'Add what people say about you',
      s: 'Open a finished message and tap “Ask for a review”.',
      b: 'Open messages',
      go: 'inbox',
      on: !has('say') && !p.alive?.said?.length && p.won > 0,
    },
    {
      k: 'code',
      t: 'Put your code where people are',
      s: 'On the door, the van or the counter.',
      b: 'Show my QR code',
      go: 'code',
      on: !(p.week || []).some(Boolean),
    },
  ];
  return all.find((x) => x.on && Date.now() - (off[x.k] || 0) > REST) || null;
};
export const nextCard = (): string => {
  const n = nextStep();
  return n
    ? `<section class="nx" aria-label="Next best step"><svg viewBox="0 0 120 110" aria-hidden="true"><g transform="translate(60 104)"><path transform="rotate(-38) scale(.36)" fill="#ff5c8a" d="M-7 -52C-33.6 -106 -56 -150 -56 -206A56 56 0 0 1 56 -206C56 -150 33.600 -106 7 -52A8 8 0 0 1 -7 -52Z"/><path transform="rotate(38) scale(.36)" fill="#ffb26b" d="M-7 -52C-33.6 -106 -56 -150 -56 -206A56 56 0 0 1 56 -206C56 -150 33.600 -106 7 -52A8 8 0 0 1 -7 -52Z"/><path transform="scale(.36)" fill="#fff" d="M-7 -52C-33.6 -106 -56 -150 -56 -206A56 56 0 0 1 56 -206C56 -150 33.600 -106 7 -52A8 8 0 0 1 -7 -52Z"/></g></svg><small>Next best step</small><h2>${esc(n.t)}</h2><p>${esc(n.s)}</p><div><button class="btn w" data-fx="${n.go}">${esc(n.b)}</button><button class="txt" data-nn="${n.k}">Not now</button></div></section>`
    : '';
};
