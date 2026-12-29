/* Bringing in a page from another service. */

import { $, calm, type Trouble } from './dom.ts';
import { J, S } from './state.ts';
import { fromExport } from '../google.ts';
import { zip } from '../zip.ts';
import { fromLinkedIn, WANTED } from '../linkedin.ts';
import type { Cv } from '../cv/read.ts';
import type { Found } from './types.ts';
import { read } from './nets.ts';
import { api } from './api.ts';
import { draw } from './draw.ts';
import { go } from './flow.ts';
import { mark } from './road.ts';
import { say } from './say.ts';

type Ask = {
  url?: string;
  urls?: string[];
  file?: string;
  zip?: boolean;
  paste?: boolean;
  google?: string;
  tie?: string;
};
export const fetch1 = (b: Ask, pics: string[] = []) => {
  if (!b.file && !b.url && !b.urls && b.google === undefined && !b.tie) {
    $('#bx')!.textContent = 'Paste a link first.';
    return $('#bu')!.focus();
  }
  S.bu = b.urls ? '' : b.url || S.bu;
  S.bus = b.urls || [];
  S.bk = b.google === undefined && !b.tie ? '' : 'google';
  return found(async () => {
    const o: Found = await api('POST', '/api/import', b);
    return pics.length ? { ...o, pics } : o;
  }, !!b.paste);
};

/** Takes what is in the box, or several links at once, and puts them in a list above it. false: nothing new. */
export const another = (typed: string): boolean => {
  const l = typed.split(/[\s,]+/).filter((x) => x.length > 3 && x.includes('.'));
  const had = S.bus.length;
  S.bus = [...new Set([...S.bus, ...l])].slice(0, 4);
  return S.bus.length > had;
};
/** Reads every link that is in the list or in the box. */
export const bringAll = () => {
  const typed = $('#bu')!.value.trim();
  if (!S.bus.length && !/\s/.test(typed)) {
    return fetch1({ url: typed });
  }
  another(typed);
  return S.bus.length > 1 ? fetch1({ urls: S.bus }) : fetch1({ url: S.bus[0] || typed });
};

/* a CV is opened on this device by a part of the app that loads only now */
declare global {
  var CanopyCv: ((f: Blob, h: { netOf: (u: string) => string; jobs: string[] }) => Promise<Cv>) | undefined;
}
const netOf = (u: string) => {
  const r = read(u);
  return r.t === 'link' && r.n !== 'web' ? r.n : '';
};
export const cv = (f: Blob) => {
  S.bk = 'cv';
  return found(async () => {
    if (!globalThis.CanopyCv) {
      await new Promise<void>((ok, no) => {
        const s = document.createElement('script');
        s.src = '/build/cv.js';
        s.onload = () => ok();
        s.onerror = () => no(new Error('That did not load. Check your connection and try again.'));
        document.head.append(s);
      });
    }
    const o = await globalThis.CanopyCv!(f, { netOf, jobs: J.map((j) => j.name) });
    return { ...o, feel: '', photo: '', left: 0, cv: true };
  });
};

/* the file somebody downloaded from Google: one part describes the business, the pictures are beside it */
export const archive = async (f: File) => {
  const l = await zip(f);
  /* the data somebody asked LinkedIn for. Only the lists about themselves are opened, here on this device. */
  const own = l.filter((e) => WANTED.test(e.name) && e.size < 3e6);
  if (own.some((e) => /(profile|positions)\.csv$/i.test(e.name))) {
    const files: Record<string, string> = {};
    for (const e of own) files[WANTED.exec(e.name)![1]!.toLowerCase()] ??= await (await e.open()).text();
    const o = fromLinkedIn(files, { netOf, jobs: J.map((j) => j.name) });
    if (o) {
      S.bk = 'cv';
      return () => found(async () => ({ ...o, feel: '', photo: '', left: 0, cv: true }));
    }
  }
  const small = l.filter((e) => /\.json$/i.test(e.name) && e.size < 2e6);
  const maybe = small.filter((e) => /business|my business|location/i.test(e.name));
  for (const e of [...maybe, ...small].slice(0, 80)) {
    const t = await (await e.open()).text();
    let o: unknown;
    try {
      o = JSON.parse(t);
    } catch {
      continue;
    }
    if (fromExport(o)) {
      const pics: string[] = [];
      const near = l.filter((x) => /\.(jpe?g|png|webp)$/i.test(x.name) && x.size > 8000 && x.size < 2e7);
      for (const x of near.slice(0, 7)) {
        const b = await x.open();
        pics.push(
          await new Promise((ok) => {
            const r = new FileReader();
            r.onload = () =>
              ok(
                String(r.result).replace(
                  /^data:[^;,]*/,
                  'data:image/' + (/png$/i.test(x.name) ? 'png' : 'jpeg'),
                ),
              );
            r.readAsDataURL(b);
          }),
        );
      }
      S.bk = 'google';
      return () => fetch1({ file: t }, pics);
    }
  }
  return null;
};

/** What a list that keeps itself up to date is made of. */
export const kindOf = (u: string): string =>
  /orcid/.test(u)
    ? 'published works'
    : /music\.apple/.test(u)
      ? 'releases'
      : /dribbble/.test(u)
        ? 'pieces of work'
        : 'projects';

/* old sites often hold one photo twice, as the cover and in the album. Keep the first of each. */
const once = async (l: string[]) => {
  const seen: Uint8ClampedArray[] = [];
  const out: string[] = [];
  for (const u of l) {
    try {
      const i = new Image();
      i.src = u;
      await i.decode();
      const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
      c.canvas.width = c.canvas.height = 12;
      c.drawImage(i, 0, 0, 12, 12);
      const d = c.getImageData(0, 0, 12, 12).data;
      if (seen.some((x) => x.reduce((a, v, j) => a + Math.abs(v - d[j]!), 0) / d.length < 7)) {
        continue;
      }
      seen.push(d);
      out.push(u);
    } catch {} /* not a picture this browser can open */
  }
  return out;
};

/* pictures of the cards somebody had at Tap Bio: each one becomes a card again, with the links they typed beside them */
export const cards = (l: File[]) => {
  S.bk = 'cards';
  S.tapb = 1;
  const t = S.bp.trim();
  return found(async () => {
    const o: Found =
      t.length > 3
        ? await api('POST', '/api/import', { file: t, paste: true })
        : {
            feel: '',
            name: '',
            line: '',
            job: '',
            nets: {},
            more: [],
            mail: '',
            tel: '',
            photo: '',
            left: 0,
          };
    const pics: string[] = [];
    for (const f of l.slice(0, 6)) {
      try {
        const b = await createImageBitmap(f);
        const z = Math.min(1, 1200 / Math.max(b.width, b.height));
        const c = document.createElement('canvas');
        c.width = Math.round(b.width * z);
        c.height = Math.round(b.height * z);
        c.getContext('2d')!.drawImage(b, 0, 0, c.width, c.height);
        pics.push(c.toDataURL('image/jpeg', 0.86));
      } catch {} /* not a picture */
    }
    if (!pics.length) {
      throw new Error('Those files did not open as pictures. Try JPG or PNG.');
    }
    return { ...o, pics };
  });
};

export const found = async (get: () => Promise<Found>, paste = false) => {
  S.word = '';
  go('bringing');
  const w = (t: number | undefined) => new Promise((r) => setTimeout(r, calm() ? 0 : t));
  const line = (t: string, on?: boolean) => {
    const l = $('#fl');
    if (!l) {
      return;
    }
    l.querySelector<HTMLElement>('.on')?.classList.replace('on', 'ok');
    const e = document.createElement('li');
    e.textContent = t;
    e.className = on ? 'on' : 'ok';
    l.append(e);
  };
  try {
    const o = await get();
    if (o.perk) {
      try {
        localStorage.setItem('canopy-perk', o.perk);
      } catch {}
    }
    if (o.pics && S.bk !== 'cards') {
      const n = new Map(o.pics.map((x, i) => [x, o.names?.[i] || '']));
      o.pics = await once(o.pics);
      o.names = o.pics.map((x) => n.get(x)!);
    }
    if (S.step !== 'bringing') {
      return;
    }
    const n = Object.keys(o.nets).length + o.more.length;
    for (const t of [
      o.name && 'Found your name',
      o.photo && 'Found your photo',
      o.line && 'Found a line about you',
      o.feeds?.length &&
        `Found ${o.feeds.map((x) => x.posts.length).reduce((a, x) => a + x, 0)} ${kindOf(o.feeds[0]!.u)}`,
      o.path?.length && `Found ${o.path.length} moment${o.path.length === 1 ? '' : 's'} for your timeline`,
      o.own?.length && `Found ${o.own.length} ${o.cv ? 'skill' : 'service'}${o.own.length === 1 ? '' : 's'}`,
      o.hours && 'Found your opening hours',
      o.pics?.length &&
        `Found ${o.pics.length} ${S.bk === 'cards' ? 'card' : 'photo'}${o.pics.length === 1 ? '' : 's'}`,
      o.nums?.length && 'Found how often your work is cited',
      o.said?.length && `Found ${o.said.length} review${o.said.length === 1 ? '' : 's'}`,
      n && `Found ${n} link${n === 1 ? '' : 's'}`,
    ].filter((x) => typeof x === 'string' && x)) {
      line(t as string);
      await w(420);
    }
    await w(350);
    if (S.step !== 'bringing') {
      return;
    }
    S.got = o;
    S.feel = S.tapb ? 'tap' : o.feel || '';
    S.drop = { mail: 1, tel: 1, mates: 1 };
    /* the same work as photos and as a list is once too often. The list waits for a tick. */
    o.feeds?.forEach((x, i) => /dribbble/.test(x.u) && o.pics?.length && (S.drop['f:' + i] = 1));
    o.more.slice(12).forEach((m: any, i: number) => (S.drop['m:' + (i + 12)] = 1));
    S.step = 'keep';
    mark('replace', 'keep');
    draw();
  } catch (err) {
    const e = err as Trouble;
    if (S.step !== 'bringing') {
      return;
    }
    S.word = e.message;
    S.pastes = e.at === 'paste' || paste;
    if (e.at === 'tap') {
      S.tapb = 1;
      S.bk = 'cards';
    }
    if (S.bk === 'cards' && e.at === 'paste') {
      S.pastes = false;
    }
    S.step = 'bring';
    mark('replace', 'bring');
    draw();
    $(S.bk === 'cards' ? '#bt2' : S.pastes ? '#bp' : S.bk === 'google' ? '#bg' : '#bu')?.focus();
  }
};

export const count = async () => {
  try {
    const n = S.days;
    const o = await api('GET', '/api/stats?days=' + n);
    if (S.days !== n) {
      return;
    }
    S.num = o;
    if (S.step === 'stats') {
      draw();
    }
  } catch (err) {
    const e = err as Trouble;
    say(e.message);
  }
};
