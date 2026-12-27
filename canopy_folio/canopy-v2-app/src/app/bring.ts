/* Bringing in a page from another service. */

import { $, calm, type Trouble } from './dom.ts';
import { S } from './state.ts';
import { api } from './api.ts';
import { draw } from './draw.ts';
import { go } from './flow.ts';
import { say } from './say.ts';

export const fetch1 = async (b: { url?: string; file?: string; zip?: boolean; paste?: boolean }) => {
  if (!b.file && !b.url) {
    $('#bx')!.textContent = 'Paste a link first.';
    return $('#bu')!.focus();
  }
  S.bu = b.url || S.bu;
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
    const o = await api('POST', '/api/import', b);
    if (S.step !== 'bringing') {
      return;
    }
    const n = Object.keys(o.nets).length + o.more.length;
    for (const t of [
      o.name && 'Found your name',
      o.photo && 'Found your photo',
      o.line && 'Found a line about you',
      n && `Found ${n} link${n === 1 ? '' : 's'}`,
    ].filter(Boolean)) {
      line(t);
      await w(420);
    }
    await w(350);
    if (S.step !== 'bringing') {
      return;
    }
    S.got = o;
    S.feel = S.tapb ? 'tap' : o.feel || '';
    S.drop = { mail: 1, tel: 1 };
    o.more.slice(12).forEach((m: any, i: number) => (S.drop['m:' + (i + 12)] = 1));
    S.step = 'keep';
    history.replaceState({ step: 'keep' }, '', '#keep');
    draw();
  } catch (err) {
    const e = err as Trouble;
    if (S.step !== 'bringing') {
      return;
    }
    S.word = e.message;
    S.pastes = e.at === 'paste' || !!b.paste;
    if (e.at === 'paste') {
      S.tapb = 1;
    }
    S.step = 'bring';
    history.replaceState({ step: 'bring' }, '', '#bring');
    draw();
    $(S.pastes ? '#bp' : '#bu')!.focus();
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
