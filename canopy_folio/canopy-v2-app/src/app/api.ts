/* Talking to the server, and saving the draft. */
import { PHOTOS } from '../rules.ts';
import type { Saved, Who } from './types.ts';
import { $, type Trouble } from './dom.ts';
import { FOR, FORKEY, KEY, S, now } from './state.ts';
import { draw } from './draw.ts';
import { eb, redo, viewNote } from './sheet.ts';
import { go, load } from './flow.ts';
import { kind, looks, offers } from './page.ts';
import { note } from './undo.ts';
import { say } from './say.ts';
import { renamed } from './forms/photo.ts';

/** Asks the server. An answer that is not good becomes an error in plain words. */
export const api = async (m: 'GET' | 'POST' | 'PUT', u: string, b?: Blob | object): Promise<any> => {
  let r: Response;
  let o: { at?: string; error?: string } = {};
  try {
    r = await fetch(u, {
      method: m,
      signal: AbortSignal.timeout?.(b instanceof Blob && b.size > 1.5e6 ? 115e3 : 6e4),
      headers: {
        ...(S.user && !/(sign(in|up)|step|passkey\/in)$/.test(u) ? { 'x-canopy-who': S.user.id } : {}),
        ...(FOR ? { 'x-canopy-for': FOR } : {}),
        ...(b instanceof Blob
          ? { 'content-type': b.type || 'image/jpeg' }
          : b
            ? { 'content-type': 'application/json' }
            : {}),
      },
      body: b instanceof Blob ? b : b ? JSON.stringify(b) : undefined,
    });
  } catch {
    throw Object.assign(Error('Canopy cannot be reached. Check your connection.'), { off: 1 });
  }
  try {
    o = await r.json();
  } catch {}
  /* somebody else signed in on this browser: start again as them */
  if (o.at === 'who') {
    location.reload();
  }
  /* somebody took them off this page: back to their own */
  if (o.at === 'gone' && FOR) {
    try {
      sessionStorage.removeItem(FORKEY);
    } catch {}
    location.assign('/?in=pages');
  }
  if (!r.ok) {
    throw Object.assign(Error(o.error || 'Something went wrong. Try again.'), { code: r.status, at: o.at });
  }
  return o;
};

export const enc = (v: string) => encodeURIComponent(v.replace(/[\ud800-\udbff](?![\udc00-\udfff])/g, ''));

export const took = <T extends Who>(o: T): T => {
  S.follows = o.follows || 0;
  S.user = o.user;
  S.page = o.page;
  S.with = o.with || [];
  S.ties = o.ties || [];
  S.mind = !!o.mind;
  S.cards = o.cards || [];
  S.care = o.care || null;
  S.cares = o.cares || 0;
  S.base = o.base || '';
  return o;
};

export const pack = (): Saved => ({
  job: S.job,
  look: looks()[S.look]!,
  about: kind(),
  name: S.name,
  town: S.town,
  photo: S.photo,
  services: S.seen ? offers() || [] : null,
  own: S.own,
  line: S.line,
  hours: S.hours,
  work: S.work,
  msg: S.msg,
  more: S.more_,
  star: S.star,
  tone: S.tone,
  font: S.font,
  stat: S.stat,
  info: S.info,
  story: S.story,
  path: S.path,
  badge: S.badge,
  shade: S.shade,
  round: S.round,
  edge: S.edge,
  room: S.room,
  skin: S.skin,
  top: S.top,
  pics: S.pics,
  order: S.order,
  hand: S.hand,
  clap: S.clap,
  fx: S.fx,
  map: S.map,
  fast: S.fast,
  pace: S.pace,
  mood: S.mood,
  stick: S.stick,
  face: S.face,
  css: S.css,
  foot: S.foot,
  extra: S.extra,
  pin: S.pin,
  bye: S.bye,
  ban: S.ban,
  ai: S.ai,
  shy: S.shy,
  adult: S.adult,
  less: S.less,
  hint: S.hint,
  terms: S.terms,
  mute: S.mute,
  mark: S.mark,
  marked: S.marked,
  markBy: S.markBy,
  links: S.links,
  cc: S.cc,
  phone: S.phone,
  call: S.call,
  wa: S.wa,
  email: S.email,
  mail: S.mail,
  list: S.list,
});

export const keep = (todo?: boolean) => {
  const d = { ...pack(), ...(S.user ? { who: S.user.id, rev: S.page?.rev || 0, todo } : {}) };
  now.kept = d;
  localStorage.setItem(KEY, JSON.stringify(d));
};

/* signed in, every change also goes to the account. One request at a time, always the newest draft. */
let tP: ReturnType<typeof setTimeout> | undefined;

let going: Promise<void> | null = null;

let again = false;

let badWas = '';

/** The newest numbers for the menu and for home, asked at most every few seconds and never while something is being saved. */
let asked = Date.now();
export const fresh = async (): Promise<boolean> => {
  if (!S.user || !S.page || going || now.kept?.todo || Date.now() - asked < 8000) return false;
  asked = Date.now();
  try {
    const o: Who = await api('GET', '/api/me');
    /* something was saved in the meantime, so this answer is the older one */
    if (going || now.kept?.todo || !o.page || !S.page || o.page.rev < S.page.rev) return false;
    took(o);
    return true;
  } catch {
    return false;
  }
};

export const upload = async (d: string): Promise<string> =>
  (
    await api(
      'POST',
      '/api/photo',
      new Blob([Uint8Array.from(atob(d.split(',')[1]!), (c) => c.charCodeAt(0))], { type: 'image/jpeg' }),
    )
  ).photo;

/** A picture has its own address now. What is known about it goes along. */
const moved = (was: string, now: string) => {
  renamed(was, now);
  for (const x of S.story) if (x.w === was) x.w = now;
  const p = S.pics[was];
  if (p) {
    delete S.pics[was];
    S.pics[now] = p;
  }
};
export const push = async () => {
  if (!S.user || !S.job) {
    return;
  }
  clearTimeout(tP);
  if (going) {
    again = true;
    return going;
  }
  going = (async () => {
    do {
      again = false;
      if (S.photo.startsWith('data:')) {
        const was = S.photo;
        const o = await upload(was);
        if (S.photo === was) {
          S.photo = o;
          moved(was, o);
        }
      }
      for (const was of S.work.filter((w) => w.startsWith('data:'))) {
        const o = await upload(was);
        const i = S.work.indexOf(was);
        if (i >= 0) {
          S.work[i] = o;
          moved(was, o);
        }
      }
      /* photos of single rows: a home, a thing in the shop, before and after */
      for (const b of S.extra) {
        for (const x of b.l) {
          for (const f of PHOTOS[b.k] || []) {
            const was = x[f];
            if (!was?.startsWith('data:')) continue;
            const o = await upload(was);
            if (x[f] === was) x[f] = o;
          }
        }
      }
      took(await api('PUT', '/api/draft', { draft: pack(), rev: S.page?.rev, force: S.force }));
      S.force = false;
    } while (again);
    keep(false);
    if (S.step === 'draft' && $('#vn')) {
      $('#vn')!.innerHTML = viewNote();
      eb();
    }
    /* a link that turned out to be harmful is pointed out where it stands */ const nb = (
      S.page!.bad || []
    ).join('|');
    if (nb !== badWas) {
      badWas = nb;
      if (S.step === 'draft' && S.part === 'social' && !S.mode && !S.box && !S.form) {
        redo();
      }
    }
  })();
  try {
    await going;
  } finally {
    going = null;
  }
};

export const quiet = (): Promise<void> =>
  push().catch((e: Trouble) => {
    if (e.at === 'who') {
      return;
    }
    if (e.code === 409) {
      api('GET', '/api/me')
        .then((o) => {
          took(o);
          load(o.page.draft);
          keep(false);
          if (S.step === 'draft') {
            draw();
          } else {
            go('draft');
          }
          say('This page was changed on another device. You are seeing the newest one.');
        })
        .catch(() => {});
    } else if (e.code === 401) {
      S.user = S.page = null;
      keep();
      say('You were signed out. Your changes are kept on this device.');
    } else if (e.off || e.code! >= 500 || e.code === 429) {
      clearTimeout(tP);
      tP = setTimeout(quiet, e.code === 429 ? 3e4 : 6000);
    } else {
      say(e.message);
    }
  });

export const save = () => {
  note();
  try {
    try {
      keep(true);
    } catch (err) {
      const e = err as Trouble;
      if (!S.user) {
        throw e;
      }
    }
    if (S.user) {
      if (S.page?.live && !S.page.changed) {
        S.page.changed = true;
        if ($('#vn')) {
          $('#vn')!.innerHTML = viewNote();
          eb();
        }
      }
      clearTimeout(tP);
      tP = setTimeout(quiet, 500);
    }
    return true;
  } catch {
    say('This browser blocked saving. Your page is here until you close it.');
    return false;
  }
};
