/* What buttons do: the parts somebody adds to their page. */
import { readPrices, readReviews } from '../../lists.ts';
import { amount, moneyOf } from '../../rules.ts';
import type { Bit, BlockKind } from '../../types.ts';
import { api, save } from '../api.ts';
import { $, type Trouble } from '../dom.ts';
import { blockOf, EXTRA, lacking } from '../extra.ts';
import { money } from '../forms/fields.ts';
import { fill } from '../frame.ts';
import { say } from '../say.ts';
import { eb, endForm, openForm, redo } from '../sheet.ts';
import { S } from '../state.ts';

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
    if (x) v[f] = how === 1 || how === 'asks' ? x : x.replace(/\n/g, ' ');
  }
  /* in code, the spaces at the start of a line mean something */
  if (k === 'note' && v.c) v.d = (F.v.d || '').replace(/^\n+|\s+$/g, '');
  if (k === 'form' && F.v.k) v.k = F.v.k;
  if ((k === 'tip' && v.a) || k === 'give') v.m = moneyOf(S.page?.draft.cc || S.cc);
  /* numbers about followers grow old: the page says when they were written down */
  if (k === 'kit') v.m = new Date().toISOString().slice(0, 7);
  if (k === 'file' && F.v.n) v.n = F.v.n;
  if (k === 'file' && F.v.w) v.w = F.v.w;
  if (['price', 'pack'].includes(k) && v.p) v.p = priced(v.p);
  const no = lacking(k, v);
  if (no) {
    $('#fx1')!.textContent = no[1];
    $(`[data-fm=${no[0]}],[data-fmw=${no[0]}]`)?.focus();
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
      if (!o.posts.length) throw Error('That list is empty now. Post something first, then add it here.');
    } catch (x) {
      if (S.form === F) $('#fx1')!.textContent = (x as Trouble).message;
      return;
    } finally {
      e.disabled = false;
      eb();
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
  const type = { pdf: 'application/pdf', mp3: 'audio/mpeg', m4a: 'audio/mp4' }[
    f.name.toLowerCase().split('.').pop() || ''
  ];
  if (!type) {
    x!.textContent = 'Choose a PDF, an MP3 or an M4A file.';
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
      type === 'application/pdf' ? '' : wave(f),
    ]);
    if (S.form !== F || !F) return;
    F.v.w = w;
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

export const extraActs = {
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
