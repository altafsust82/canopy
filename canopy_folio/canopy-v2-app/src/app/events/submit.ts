/* Sent forms. */
import { NEEDS } from '../../terms.ts';
import { assist } from '../acts/assist.ts';
import { $, app, el, type Trouble } from '../dom.ts';
import { KEY, S } from '../state.ts';
import { api, keep, took } from '../api.ts';
import { draw } from '../draw.ts';
import { bringAll } from '../bring.ts';
import { landed } from '../flow.ts';
import { say } from '../say.ts';
import { signed } from '../ask.ts';
import { lockForm } from '../locks.ts';
import { handForm } from '../hand.ts';

export const FAILED = 'That sign-in did not finish. Please try again.';

export const AUTH: Record<string, string> = {
  ok: '',
  failed: FAILED,
  cancelled: 'You closed the sign-in before it finished.',
  exists:
    'This email already has a Canopy password. Sign in with it, then connect the other account under My account.',
  used: 'That account is already connected to another Canopy account.',
  noemail: 'That account did not share an email, so Canopy cannot use it.',
  off: 'That way to sign in is not switched on.',
};

app.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (el(e).id === 'bf') {
    return bringAll();
  }
  if (el(e).id === 'hf') {
    $('#hx')!.textContent = '';
    return assist({ hint: $('#ht')!.value.trim() });
  }
  if (el(e).id === 'tmf') {
    $('#tmx')!.textContent = '';
    const n = (k: string) => Number($('#tm-' + k)!.value.replace(/[^\d]/g, '')) || 0;
    const terms = {
      money: $('#tm-money')!.value,
      least: n('least'),
      notice: n('notice'),
      holds: n('holds'),
      down: n('down'),
      off: $('#tm-off')!.value.trim(),
      need: NEEDS.filter((k) => $<HTMLInputElement>('#tm-n-' + k)!.checked),
    };
    return assist({ terms });
  }
  const f = el(e);
  const by = (e as SubmitEvent).submitter as HTMLButtonElement | null;
  const b = by?.value ? by : f.querySelector<HTMLButtonElement>('.btn:not([type=button])');
  const t = b!.textContent;
  const x = f.querySelector<HTMLElement>('.err')!;
  const v = (s: string) => $(s)?.value || '';
  if (b!.disabled) {
    return;
  }
  b!.disabled = true;
  x.textContent = '';
  try {
    if ((await lockForm(f.id, by?.value)) || (await handForm(f.id))) return;
    if (f.id === 'af') {
      S.login = v('#ae');
      b!.textContent = 'One moment…';
      const o = await api('POST', S.acc === 'up' ? '/api/signup' : '/api/signin', {
        email: v('#ae'),
        password: v('#ap'),
      });
      if (o.step) {
        S.ticket = o.step;
        S.spare = false;
        S.word = '';
        draw();
        return $('#tc')?.focus();
      }
      took(o);
      S.word = '';
      return await signed();
    }
    if (f.id === 'pf') {
      await api('POST', '/api/password', { old: v('#p0'), password: v('#p1') });
      S.user!.password = true;
      draw();
      return say('Password saved. Other devices were signed out.');
    }
    if (f.id === 'df') {
      await api('POST', '/api/delete', { password: v('#d1'), sure: !!$('#d2')?.checked });
      localStorage.removeItem(KEY);
      location.href = '/';
      return;
    }
    if (f.id === 'sf') {
      took(await api('POST', '/api/slug', { slug: v('#s1') }));
      keep(false);
      return landed({ link: 1 });
    }
  } catch (err) {
    const e = err as Trouble;
    if (e.at === 'signin' && f.id === 'af') {
      S.acc = 'in';
      S.word = e.message;
      draw();
      $('#ap')!.focus();
    } else {
      x.textContent = e.message;
      $(
        (
          {
            email: '#ae',
            password:
              f.id === 'df'
                ? '#d1'
                : ({ pf: '#p1', l1: '#lp', l3: '#kp' } as Record<string, string>)[f.id] || '#ap',
            old: '#p0',
            slug: '#s1',
            code: f.id === 'tf' ? '#tc' : f.id === 'shf' ? '#sc' : '#lc',
            url: '#su',
          } as Record<string, string>
        )[e.at || ''] || '#none',
      )?.focus();
    }
  } finally {
    b!.disabled = false;
    b!.textContent = t;
  }
});
