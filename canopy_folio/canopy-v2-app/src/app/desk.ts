/* The desk for messages and people, which loads when it is first opened. */
import * as Rules from '../rules.ts';
import { $ } from './dom.ts';
import { draw } from './draw.ts';
import { nav } from './nav.ts';
import { FOR, S, who } from './state.ts';
import { api, took } from './api.ts';
import { money } from './forms/fields.ts';
import { keep1 } from './acts/inbox.ts';
import { say } from './say.ts';
import type { Message } from './types.ts';

let warmed = false;
/** Fetches the calendar's screens while nothing else happens, so opening it does not start with an empty page. */
export const warm = () => {
  if (warmed || globalThis.CanopyDesk || !S.page?.live || !S.page.cal) return;
  warmed = true;
  for (const [as, u] of [
    ['style', '/cal/web/calendar.css' + (who?.calv ? '?v=' + who.calv.css : '')],
    ['script', '/cal/web/desk.js' + (who?.calv ? '?v=' + who.calv.js : '')],
  ]) {
    const l = document.createElement('link');
    l.rel = 'prefetch';
    l.as = as!;
    l.href = u!;
    document.head.append(l);
  }
};

/** A proposal was made for somebody who wrote: their message moves on to "Quoted". */
const dealt = (m: Message) => () => void keep1(m, { stage: 'quote' }).catch(() => {});

/* the calendar's own screens, loaded only when they are opened */
export const desk = async (only?: 'reach') => {
  if (!globalThis.CanopyDesk) {
    try {
      const l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = '/cal/web/calendar.css' + (who?.calv ? '?v=' + who.calv.css : '');
      const s = document.createElement('script');
      s.src = '/cal/web/desk.js' + (who?.calv ? '?v=' + who.calv.js : '');
      await Promise.all(
        [l, s].map(
          (x) =>
            new Promise<unknown>((ok, no) => {
              x.onload = ok;
              x.onerror = no;
              document.head.append(x);
            }),
        ),
      );
    } catch {
      return say('The calendar did not open. Try again.');
    }
  }
  const e = $('#cd');
  const to = S.dealTo;
  S.dealTo = null;
  if (e) {
    globalThis.CanopyDesk!(e, {
      ...(only ? { only } : {}),
      ...(to
        ? {
            deal: { name: to.name, reply: to.reply, title: to.about },
            dealt: dealt(to),
          }
        : {}),
      who: S.user!.id,
      ...(FOR ? { head: { 'x-canopy-for': FOR } } : {}),
      types: S.on,
      review: async (booking) => (await api('POST', '/api/reviews/ask', { booking })).link,
      link: S.page!.url + '/book',
      cash: money,
      money: Rules.moneyOf(S.page!.draft.cc || S.cc),
      amount: Rules.amount,
      changed: () =>
        api('GET', '/api/me')
          .then((o) => {
            const was = S.page?.cal?.on;
            took(o);
            if (S.step === 'cal' && was !== S.page?.cal?.on) {
              draw(null);
            }
            nav();
          })
          .catch(() => {}),
    });
  }
};
/** Only the owner's mailbox and text account. A calendar is made quietly the first time. Online booking stays off. */
export const mailbox = async () => {
  try {
    await api('POST', '/api/cal/begin', { tz: Intl.DateTimeFormat().resolvedOptions().timeZone });
  } catch (e) {
    return say((e as Error).message);
  }
  await desk('reach');
};
