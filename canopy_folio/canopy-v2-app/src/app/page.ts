/* The page being made: which looks fit it, what it offers, and whether it is ready. */
import { IDS, first } from '../page/index.ts';
import { job } from '../page/library.ts';
import * as Rules from '../rules.ts';
import type { Me } from '../page/types.ts';
import { S } from './state.ts';
import { esc } from './dom.ts';
import { nets } from './nets.ts';

export const looks = () => {
  const three = first(S.job, job(S.job), S.feel);
  const f = S.five
    ? [...new Set([...three, 'photo', 'wall', 'linen', 'cinema', 'cubist'])].slice(0, 5)
    : three;
  return S.lk ? [...new Set([...f, 'photo', ...IDS])] : f;
};

export const kind = () => S.kind || job(S.job)?.kind || 'person';

export const trade = () => {
  const j = job(S.job);
  return !!j && (j.group < 2 || j.opening === 'call');
};

/* services: the three most likely are on from the start, the rest wait behind More */
export const all = () => [...(job(S.job)?.offers || []), ...S.own];

export const offers = () =>
  S.for !== S.job || !S.seen
    ? undefined
    : S.on.length || job(S.job)
      ? S.on.filter((t) => all().includes(t))
      : undefined;

export const ready = () => {
  if (S.for === S.job) {
    return;
  }
  S.for = S.job;
  const b = S.brought;
  S.brought = null;
  S.on = b?.map((x) => x.t) || [];
  S.own = b?.map((x) => x.t).filter((t) => !job(S.job)?.offers.includes(t)) || [];
  S.info = Object.fromEntries((b || []).filter((x) => x.p).map((x) => [x.t, { p: x.p }]));
  S.more = !job(S.job);
  S.part = 'social';
  S.seen = !!b;
  S.nets = false;
  S.mode = trade() && !S.phone ? 'phone' : '';
  if (S.mode) {
    S.call = true;
  }
};

export const full = () => Rules.full(S);

export const phoneOk = () => Rules.phoneOk(S);

/* what the page is allowed to show: only what somebody chose to show */
export const shown = () => ({
  ...Rules.shown({ ...S, more: S.more_.filter((m) => !Rules.over(m.until)) }),
  open: S.page?.cal?.open || null,
});

/* pages */
export const page = (id: string, j: string, cls: string, n: number, tag = 'div', extra = '', card = '') =>
  `<${tag} class="page ${cls}" style="--n:${n}" ${extra}><div class="z"><div data-look="" data-n="${n}" data-card="${card}" data-p="${esc(id + '|' + j)}"></div></div></${tag}>`;

export const about1 = (j: string, live: boolean): Me => ({
  name: S.name,
  town: S.town,
  photo: S.photo,
  kind: S.step === 'ask' ? '' : S.kind,
  ...shown(),
  posts: { ...S.page?.alive?.posts, ...S.posts },
  clubs: { ...S.page?.alive?.clubs, ...S.clubs },
  pals: { ...S.page?.alive?.pals, ...S.recs },
  going: S.page?.alive?.going,
  issue: S.page?.alive?.issue,
  claps: S.page?.alive?.claps,
  tied: S.page?.alive?.tied,
  counts: S.page?.alive?.counts,
  ...(live
    ? {
        un: S.page?.slug || S.idea,
        ...(S.page?.cal?.on
          ? { book: '/' + S.page.slug + '/book', bookTypes: S.page.cal.types, next: S.page.cal.soon }
          : {}),
        notes: S.page?.alive?.notes,
        said: S.page?.alive?.said,
        sure: S.links.web === S.page?.draft.links.web && S.page?.sure,
      }
    : { work: [] }),
  demo: ['ask', 'look'].includes(S.step)
    ? nets(j)
        .filter((n) => n !== 'web')
        .slice(0, 4)
    : [],
  offers: live ? offers() || [] : offers(),
  live,
});
