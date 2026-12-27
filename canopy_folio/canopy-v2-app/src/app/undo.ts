/* Step back and forward through changes. */
import { S } from './state.ts';
import { draw } from './draw.ts';
import { fill } from './frame.ts';
import { hb } from './search.ts';
import { load } from './flow.ts';
import { pack, save } from './api.ts';
import { redo } from './sheet.ts';
import { say } from './say.ts';

export const hist: string[] = [];

export let hi = -1;

let hT = 0;

let hold = false;

export const note = () => {
  if (hold || !S.job) {
    return;
  }
  const j = JSON.stringify(pack());
  if (hist[hi] === j) {
    return;
  }
  if (hi >= 0 && JSON.parse(hist[hi]!).job !== S.job) {
    hist.length = 0;
    hi = -1;
  }
  const t = Date.now();
  hist.length = hi + 1;
  if (t - hT < 900 && hi > 0) {
    hist[hi] = j;
  } else {
    hist.push(j);
    if (hist.length > 40) {
      hist.shift();
    }
    hi = hist.length - 1;
  }
  hT = t;
  hb();
};

export const step = (n: number) => {
  if (!hist[hi + n]) {
    return;
  }
  hi += n;
  hT = 0;
  const v = { part: S.part, seen: S.seen, blk: S.blk };
  S.form = null;
  hold = true;
  load(JSON.parse(hist[hi]!));
  Object.assign(S, v);
  if (S.blk && !S.extra.some((b) => b.k === S.blk)) {
    S.blk = '';
  }
  if (S.step === 'publish') {
    draw();
  } else {
    redo();
    fill();
  }
  save();
  hold = false;
  hb();
  say(n < 0 ? 'Undone' : 'Done again');
};
