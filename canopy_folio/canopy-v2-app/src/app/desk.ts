/* The desk for messages and people, which loads when it is first opened. */
import * as Rules from '../rules.ts';
import { $, esc } from './dom.ts';
import { BACK } from './icons.ts';
import { S, who } from './state.ts';
import { api, took } from './api.ts';
import { money } from './forms/fields.ts';
import { say } from './say.ts';

/* the calendar's own screens, loaded only when they are opened */
export const desk = async () => {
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
  if (e) {
    globalThis.CanopyDesk!(e, {
      who: S.user!.id,
      types: S.on,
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
              const h = $('.s-cal .bar');
              h!.innerHTML =
                BACK +
                (S.page!.cal!.on
                  ? `<a class="txt vb" href="/${esc(S.page!.slug)}/book">See booking page</a>`
                  : '<span></span>');
            }
          })
          .catch(() => {}),
    });
  }
};
