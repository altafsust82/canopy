/* Putting the page online. */
import { $, type Trouble } from './dom.ts';
import { S } from './state.ts';
import { api, keep, push, took, upload } from './api.ts';
import { draw } from './draw.ts';
import { go, landed } from './flow.ts';
import { marks } from './forms/photo.ts';
import { say } from './say.ts';
import { shareCard } from './share/card.ts';
import { partCards } from './share/parts.ts';

/* publish: save the newest draft first, then put exactly that online */
let live1 = false;

export const publish = async () => {
  if (live1) {
    return;
  }
  live1 = true;
  const was = !!S.page?.live;
  const b = $('#af .btn,.end .btn');
  if (b) {
    b.disabled = true;
    b.textContent = 'Publishing…';
  }
  let perk = '';
  let seat = '';
  try {
    perk = localStorage.getItem('canopy-perk') || '';
    seat = localStorage.getItem('canopy-seat') || '';
  } catch {}
  try {
    await push();
    if (S.mark) {
      await marks();
    }
    let card = '';
    try {
      card = await upload((await shareCard()).toDataURL('image/jpeg', 0.86));
    } catch {}
    try {
      took(
        await api('POST', '/api/publish', {
          rev: S.page!.rev,
          card,
          ...(perk ? { perk } : {}),
          ...(seat ? { seat } : {}),
          ...(S.handle && !S.page!.slug ? { handle: S.handle } : {}),
        }),
      );
      S.handle = '';
      if (perk) {
        localStorage.removeItem('canopy-perk');
      }
      if (seat) {
        localStorage.removeItem('canopy-seat');
      }
    } catch (err) {
      const e = err as Trouble;
      if (e.code !== 409) {
        throw e;
      }
      took(await api('GET', '/api/me'));
      throw e;
    }
    /* pictures for the single parts: a moment now, the rest when Canopy opens again */
    await Promise.race([partCards(1500), new Promise((ok) => setTimeout(ok, 2000))]);
    keep(false);
    S.after = '';
    landed({
      first: !was,
      more: !S.line && !S.work.length,
      pro: !!perk && !!S.user?.pro,
      moved: /(^|[/.])start\.page(\/|$)/i.test(S.bu || ''),
    });
  } catch (err) {
    const e = err as Trouble;
    if (e.code === 401) {
      S.user = S.page = null;
      S.after = 'publish';
      S.acc = 'in';
      S.word = 'Please sign in again.';
      return go('account');
    }
    S.after = '';
    if (S.step !== 'publish') {
      go('publish');
    } else {
      draw();
    }
    if (['link', 'mark', 'pin'].includes(e.at || '') && $('#en')) {
      $('#en')!.textContent = e.message;
    } else if (e.at === 'slug' && $('#hn')) {
      $('#en')!.textContent = e.message;
      $('#hn')!.focus();
    } else {
      say(e.message);
    }
  } finally {
    live1 = false;
  }
};
