/* What buttons do: the parts somebody adds to their page. */
import { readPrices, readReviews } from '../../lists.ts';
import { type Kind, readList } from '../../csv.ts';
import { amount, BLOCKS, moneyOf } from '../../rules.ts';
import type { Bit, BlockKind } from '../../types.ts';
import { api, save } from '../api.ts';
import { $, type Trouble } from '../dom.ts';
import { blockOf, EXTRA, lacking } from '../extra.ts';
import { money } from '../forms/fields.ts';
import { fill } from '../frame.ts';
import { say } from '../say.ts';
import { eb, endForm, openForm, redo } from '../sheet.ts';
import { S } from '../state.ts';
import { retool } from '../tools.ts';

/** Opens a part. An empty one starts with its form, so there is never an empty screen. */
export const openPart = (k: BlockKind) => {
  S.blk = k;
  if (blockOf(k)) {
    redo('#st');
    $('.ctl')!.scrollTop = 0;
  } else {
    newRow(k);
  }
};
export const newRow = (k: BlockKind) => {
  const g = k === 'price' ? blockOf(k)?.l.at(-1)?.g : '';
  openForm(k, -1, g ? { g } : {});
};

/** "40" and "from 40" get the sign of their money. Anything else stays as it was typed. */
const priced = (p: string): string =>
  p.replace(
    /^((?:from|ab|dès|desde)\s+)?(\d[\d.,]*)$/i,
    (_, from = '', n) => from.charAt(0).toUpperCase() + from.slice(1) + money(amount(n)),
  );

/** Keeps the row that is open, or says what is missing. */
export const saveRow = async (k: BlockKind): Promise<void> => {
  const F = S.form!;
  const v: Bit = {};
  for (const [f, , , , how] of EXTRA[k].f) {
    const x = (F.v[f] || '')
      .split('\n')
      .map((l) => l.replace(/\s+/g, ' ').trim())
      .join('\n')
      .trim();
    if (how && typeof how === 'object' && !x && how[0]![0]) v[f] = how[0]![0];
    if (x) v[f] = how === 1 || how === 'asks' ? x : x.replace(/\n/g, ' ');
  }
  /* in code, the spaces at the start of a line mean something */
  if (k === 'note' && v.c) v.d = (F.v.d || '').replace(/^\n+|\s+$/g, '');
  if (k === 'form' && F.v.k) v.k = F.v.k;
  /* a demo is code: every space may mean something */
  if (k === 'demo' && v.h) v.h = F.v.h!.trim();
  if ((k === 'tip' && v.a) || k === 'give' || k === 'calc') v.m = moneyOf(S.page?.draft.cc || S.cc);
  /* numbers about followers grow old: the page says when they were written down */
  if (k === 'kit') v.m = new Date().toISOString().slice(0, 7);
  if ((k === 'file' || k === 'solid') && F.v.n) v.n = F.v.n;
  if (k === 'file' && F.v.w) v.w = F.v.w;
  if (['price', 'pack', 'home', 'shop'].includes(k) && v.p) v.p = priced(v.p);
  const no = lacking(k, v);
  if (no) {
    $('#fx1')!.textContent = no[1];
    $(`[data-fm=${no[0]}],[data-fmw=${no[0]}],[data-fmc=${no[0]}],[data-fph=${no[0]}]`)?.focus();
    return;
  }
  /* looks at the channel once, so nobody publishes an empty part */
  if (k === 'feed' && S.user) {
    const e = $('#eb') as unknown as HTMLButtonElement;
    e.disabled = true;
    e.textContent = 'Looking for your posts…';
    try {
      const o = await api('POST', '/api/feed', { u: v.u });
      if (S.form !== F) return;
      v.u = o.u as string;
      S.posts[v.u] = o.posts;
      if (!o.posts.length && !o.shut)
        throw Error('That list is empty now. Post something first, then add it here.');
    } catch (x) {
      if (S.form === F) $('#fx1')!.textContent = (x as Trouble).message;
      return;
    } finally {
      e.disabled = false;
      eb();
    }
  }
  /* a newsletter elsewhere: only an address that gives its letters can show the latest */
  if (k === 'news' && v.u && S.user && v.u !== blockOf(k)?.l[0]?.u) {
    try {
      const o = await api('POST', '/api/feed', { u: v.u });
      if (S.form !== F) return;
      v.u = o.u as string;
      if (!o.posts[0]?.b)
        throw Error('Nothing to read was found there. Substack, Ghost, beehiiv and most blogs work.');
      if (S.page?.alive) S.page.alive.issue = o.posts[0];
    } catch (x) {
      if (S.form === F) $('#fx1')!.textContent = (x as Trouble).message;
      return;
    }
  }
  /* somebody to recommend must have a page, and a group may tell how many are in it */
  if ((k === 'pals' || k === 'club') && S.user) {
    try {
      const o = await api('POST', '/api/look', k === 'pals' ? { h: v.h } : { u: v.u });
      if (S.form !== F) return;
      if (k === 'pals') {
        v.h = o.h as string;
        S.recs[v.h] = o.pal;
      } else if (o.club) S.clubs[v.u!] = o.club;
    } catch (x) {
      if (S.form === F) $('#fx1')!.textContent = (x as Trouble).message;
      return;
    }
  }
  let b = blockOf(k);
  if (!b) S.extra.push((b = { k, l: [] }));
  if (k === 'pack' && v.b) b.l.forEach((x) => delete x.b);
  if ((F.i as number) < 0) b.l.push(v);
  else b.l[F.i as number] = v;
  say('Saved');
  endForm();
};

export const dropRow = (k: BlockKind, i: number) => {
  const b = blockOf(k);
  b?.l.splice(i, 1);
  if (!b?.l.length) S.extra = S.extra.filter((x) => x.k !== k);
};

/** The shape of a sound in 48 bars, so the page can draw it without loading the sound. */
const wave = async (f: File): Promise<string> => {
  try {
    const c = new OfflineAudioContext(1, 1, 8000);
    const d = (await c.decodeAudioData(await f.arrayBuffer())).getChannelData(0);
    const n = 48;
    const step = Math.max(1, Math.floor(d.length / n));
    const l = Array.from({ length: n }, (_, i) => {
      let s = 0;
      const hop = Math.max(1, Math.floor(step / 400));
      for (let j = i * step; j < (i + 1) * step && j < d.length; j += hop) s += d[j]! * d[j]!;
      return Math.sqrt(s / (step / hop));
    });
    const top = Math.max(...l);
    return top ? l.map((x) => Math.round((x / top) * 35).toString(36)).join('') : '';
  } catch {
    return '';
  }
};
/** A PDF or a sound. The server looks at what it really is. */
export const upload1 = async (f?: File) => {
  if (!f) return;
  const x = $('#fx1');
  const solid = S.form?.k === 'solid';
  const types: Record<string, string> = solid
    ? { glb: 'model/gltf-binary' }
    : { pdf: 'application/pdf', mp3: 'audio/mpeg', m4a: 'audio/mp4' };
  const type = types[f.name.toLowerCase().split('.').pop() || ''];
  if (!type) {
    x!.textContent = solid
      ? 'Choose a GLB file. Blender, SketchUp and most 3D apps can save one.'
      : 'Choose a PDF, an MP3 or an M4A file.';
    return;
  }
  if (f.size > 1e7) {
    x!.textContent = 'That file is over 10 MB. Make it smaller first.';
    return;
  }
  const b = $('#eb') as unknown as HTMLButtonElement;
  const F = S.form;
  b.disabled = true;
  b.textContent = 'Saving the file…';
  x!.textContent = '';
  try {
    const [o, w] = await Promise.all([
      api('POST', '/api/file', new Blob([f], { type })),
      type.startsWith('audio/') ? wave(f) : '',
    ]);
    if (S.form !== F || !F) return;
    if (!solid) F.v.w = w;
    F.v.f = o.file;
    F.v.n = String(o.size);
    F.v.t ||= f.name
      .replace(/\.[^.]+$/, '')
      .replace(/[_-]+/g, ' ')
      .slice(0, 60);
    redo('[data-fm=t]');
  } catch (e) {
    if (x?.isConnected) x.textContent = (e as Trouble).message;
  } finally {
    b.disabled = false;
    eb();
  }
};

/** A font of their own. Its name comes from the file. */
export const face1 = async (f?: File) => {
  if (!f) return;
  if (!/\.woff2$/i.test(f.name)) return say('Choose a WOFF2 file.');
  if (f.size > 6e5) return say('That font is over 600 KB. Use one with fewer letters.');
  try {
    const o = await api('POST', '/api/file', new Blob([f], { type: 'font/woff2' }));
    S.face =
      o.file +
      ' ' +
      (f.name
        .replace(/\.[^.]+$/, '')
        .replace(/[^\p{L}\p{N}]+/gu, ' ')
        .trim()
        .slice(0, 40) || 'My font');
    save();
    fill();
    retool();
    say('Your font is on the page');
  } catch (e) {
    say((e as Trouble).message);
  }
};

const small = async (f: Blob, most: number): Promise<string> => {
  const b = await createImageBitmap(f);
  const z = Math.min(1, most / Math.max(b.width, b.height));
  const c = document.createElement('canvas');
  c.width = Math.round(b.width * z);
  c.height = Math.round(b.height * z);
  const x = c.getContext('2d')!;
  x.fillStyle = '#fff';
  x.fillRect(0, 0, c.width, c.height);
  x.drawImage(b, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.8);
};
/** A photo for one row. It is made smaller here, and saved with the page. */
export const photo1 = async (f: File | undefined, key: string) => {
  const F = S.form;
  if (!f || !F) return;
  try {
    const o = await small(f, F.k === 'swap' ? 1200 : 900);
    if (S.form !== F) return;
    (F.v as Bit)[key] = o;
    redo(`[data-fph=${key}]`);
  } catch {
    if ($('#fx1')) $('#fx1')!.textContent = 'That file did not open as a picture. Try a JPG or PNG.';
  }
};

/** Rows from a list join the part. Photos come afterwards, a few at a time, and never stop the words. */
const bring = async (k: Kind, l: (Bit & { pic?: string })[]) => {
  let b = blockOf(k);
  if (!b) S.extra.push((b = { k, l: [] }));
  const had = new Set(b.l.map((x) => x.t + (x.at || '')));
  const add = l.filter((x) => !had.has(x.t! + (x.at || ''))).slice(0, BLOCKS[k].max - b.l.length);
  /* the same thing at another price: they say whether the list or the page is right */
  const once = (rows: Bit[], t?: string): Bit | undefined => {
    const same = rows.filter((x) => x.t === t);
    return same.length === 1 ? same[0] : undefined;
  };
  const other =
    k === 'gig'
      ? []
      : b.l.flatMap((x) => {
          const p = once(b.l, x.t) && once(l, x.t)?.p;
          return p && x.p && priced(p) !== x.p ? [[x, priced(p)] as const] : [];
        });
  const newer =
    other.length > 0 &&
    confirm(
      `Another price in your list:\n${other
        .slice(0, 6)
        .map(([x, p]) => `${x.t}: ${x.p} on your page, ${p} in the list`)
        .join(
          '\n',
        )}${other.length > 6 ? `\nand ${other.length - 6} more` : ''}\n\nUse the prices from the list?`,
    );
  if (newer) for (const [x, p] of other) x.p = p;
  const pics: [Bit, string][] = [];
  for (const { pic, ...x } of add) {
    const row: Bit = x;
    if (row.p && k !== 'gig') row.p = priced(row.p);
    b.l.push(row);
    if (pic && pics.length < 24) pics.push([row, pic]);
  }
  if (!b.l.length) S.extra = S.extra.filter((x) => x !== b);
  redo('#st');
  fill();
  save();
  const n = add.length;
  const what = k === 'gig' ? ['date', 'dates'] : k === 'shop' ? ['product', 'products'] : ['price', 'prices'];
  say(
    n
      ? `${n} ${what[n === 1 ? 0 : 1]} added${pics.length ? '. Now the photos' : ''}`
      : newer
        ? 'The prices are changed'
        : 'They are all here already',
  );
  let got = 0;
  for (let i = 0; i < pics.length; i += 4) {
    const part = pics.slice(i, i + 4);
    try {
      const o = await api('POST', '/api/goods', { pics: part.map((x) => x[1]) });
      for (const [j, u] of (o.pics as string[]).entries()) {
        if (!u || !b.l.includes(part[j]![0])) continue;
        part[j]![0].w = await small(await (await fetch(u)).blob(), 900);
        got++;
      }
    } catch {
      break;
    }
    fill();
    save();
  }
  if (pics.length) say(got === 1 ? 'One photo added' : got + ' photos added');
};
const NOTHING =
  'Nothing was found in that file. The first line should have names, such as Name, Price, Description.';
export const csv = async (k: Kind, f?: File) => {
  if (!f) return;
  const x = $('#gox');
  if (/\.(xlsx?|numbers|ods)$/i.test(f.name)) {
    x!.textContent = 'Save it as CSV first: in Excel or Google Sheets, File, then Download or Save as.';
    return;
  }
  const l = f.size < 5e6 ? readList(await f.text(), k) : [];
  if (!l.length) {
    if (x)
      x.textContent =
        k === 'gig'
          ? 'No dates were found in that file. It needs names on top, such as Event, Date, Place.'
          : NOTHING;
    return;
  }
  await bring(k, l);
};

/** A price list on paper: read by Claude, checked by the owner. */
export const paperList = async (i: HTMLInputElement): Promise<void> => {
  const f = i.files![0];
  if (!f) return;
  const x = $('#mpx');
  if (x) x.textContent = '';
  const b = i.parentElement!.querySelector('b')!;
  const was = b.textContent;
  b.textContent = 'Claude is reading…';
  i.disabled = true;
  try {
    if (f.size > 5.5e6 && f.type === 'application/pdf')
      throw Error('That file is too big. Up to 5 MB works.');
    const body =
      f.type === 'application/pdf'
        ? new Blob([f], { type: 'application/pdf' })
        : await (await fetch(await small(f, 1800))).blob();
    const { l } = await api('POST', '/api/mind/prices', body);
    if (S.blk === 'price') await bring('price', l);
    say('Look through every price before you publish.');
  } catch (e) {
    if (x) x.textContent = (e as Trouble).message;
  } finally {
    i.value = '';
    i.disabled = false;
    b.textContent = was;
  }
};

export const extraActs = {
  noface() {
    S.face = '';
    save();
    fill();
    retool();
  },
  async goods() {
    const k = S.blk as Kind;
    const e = $('[data-a=goods]') as unknown as HTMLButtonElement;
    const was = e.textContent;
    e.disabled = true;
    e.textContent = 'Looking…';
    $('#gox')!.textContent = '';
    try {
      const o = await api('POST', '/api/goods', { u: $('#gou')!.value, k });
      if (S.blk === k) await bring(k, o.l);
    } catch (x) {
      if ($('#gox')) $('#gox')!.textContent = (x as Trouble).message;
    } finally {
      e.disabled = false;
      e.textContent = was;
    }
  },
  /** Projects from their own website: first a list to tick. */
  async sitelook() {
    const e = $('[data-a=sitelook]') as unknown as HTMLButtonElement;
    e.disabled = true;
    e.textContent = 'Looking…';
    $('#six')!.textContent = '';
    try {
      const o = await api('POST', '/api/goods', { u: $('#siu')!.value.trim(), k: 'story' });
      if (S.form?.k !== 'story') return;
      const had = new Set(S.story.map((x) => x.t));
      const room = 6 - S.story.length;
      const l = (o.l as { t: string; b: string; u: string; pic: string }[]).filter((x) => !had.has(x.t));
      if (!l.length) throw Error('Those projects are on your page already.');
      S.sites = l.map((x, i) => ({ ...x, on: i < room }));
      redo();
    } catch (x) {
      if ($('#six')) $('#six')!.textContent = (x as Trouble).message;
      e.disabled = false;
      e.textContent = 'Look for projects';
    }
  },
  /** The ticked ones join the page at once. Their pictures follow, as far as there is room for photos. */
  async sitein() {
    const l = (S.sites || []).filter((x) => x.on);
    const room = 6 - S.story.length;
    if (!l.length || l.length > room) {
      $('#six')!.textContent = l.length
        ? `There is room for ${room === 1 ? 'one more project' : room + ' more projects'}. Take some ticks away.`
        : 'Tick the projects you want.';
      return;
    }
    const rows = l.map((x) => ({ t: x.t, b: x.b, w: '', u: x.u }));
    S.story.push(...rows);
    S.sites = null;
    endForm();
    const pics = l.flatMap((x, i) => (x.pic ? [[rows[i]!, x.pic] as const] : []));
    say(
      `${l.length === 1 ? 'One project' : l.length + ' projects'} added${pics.length ? '. Now the pictures' : ''}`,
    );
    let got = 0;
    for (let i = 0; i < pics.length && S.work.length < 6; i += 4) {
      const part = pics.slice(i, i + 4);
      try {
        const o = await api('POST', '/api/goods', { pics: part.map((x) => x[1]) });
        for (const [j, u] of (o.pics as string[]).entries()) {
          if (!u || S.work.length > 5 || !S.story.includes(part[j]![0])) continue;
          const w = await small(await (await fetch(u)).blob(), 1200);
          S.work.push(w);
          part[j]![0].w = w;
          got++;
        }
      } catch {
        break;
      }
      redo();
      fill();
      save();
    }
    if (pics.length) say(got === 1 ? 'One picture added' : got + ' pictures added');
  },
  xdone() {
    S.blk = '';
    redo('#st');
    fill();
  },
  pastep() {
    const l = readPrices($('#pp')!.value);
    if (!l.some((x) => x.p)) {
      $('#ppx')!.textContent = 'There are no prices in that yet. Put each price at the end of its line.';
      return;
    }
    let b = blockOf('price');
    if (!b) S.extra.push((b = { k: 'price', l: [] }));
    const n = Math.min(l.length, 40 - b.l.length);
    b.l.push(...l.slice(0, n).map((x) => (x.p ? { ...x, p: priced(x.p) } : x)));
    redo('#st');
    fill();
    save();
    say(n === 1 ? 'One price added' : n + ' prices added');
  },
  pasterev() {
    const from = $('#rps')!.value.trim();
    const l = readReviews($('#rp')!.value, from);
    if (!l.length) {
      $('#rpx')!.textContent =
        'No review was found in that. Put the name, then the words, and an empty line between two.';
      return;
    }
    if (!from) {
      $('#rpx')!.textContent = 'Say where they are from. The page shows it beside each one.';
      return $('#rps')!.focus();
    }
    let b = blockOf('say');
    if (!b) S.extra.push((b = { k: 'say', l: [] }));
    const had = new Set(b.l.map((x) => x.d));
    const add = l.filter((x) => !had.has(x.d)).slice(0, 8 - b.l.length);
    b.l.push(...add);
    endForm();
    say(add.length === 1 ? 'One review added' : add.length + ' reviews added');
  },
};
