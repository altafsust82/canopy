/* Sent forms. */
import { $, app, el, type Trouble } from '../dom.ts';
import { KEY, S } from '../state.ts';
import { api, keep, took } from '../api.ts';
import { draw } from '../draw.ts';
import { fetch1 } from '../bring.ts';
import { landed } from '../flow.ts';
import { say } from '../say.ts';
import { signed } from '../ask.ts';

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
    return fetch1({ url: $('#bu')!.value.trim() });
  }
  const f = el(e);
  const b = f.querySelector<HTMLButtonElement>('.btn:not([type=button])');
  const t = b!.textContent;
  const x = f.querySelector<HTMLElement>('.err')!;
  const v = (s: string) => $(s)?.value || '';
  if (b!.disabled) {
    return;
  }
  b!.disabled = true;
  x.textContent = '';
  try {
    if (f.id === 'af') {
      S.login = v('#ae');
      b!.textContent = 'One moment…';
      took(
        await api('POST', S.acc === 'up' ? '/api/signup' : '/api/signin', {
          email: v('#ae'),
          password: v('#ap'),
        }),
      );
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
            password: f.id === 'df' ? '#d1' : f.id === 'pf' ? '#p1' : '#ap',
            old: '#p0',
            slug: '#s1',
          } as Record<string, string>
        )[e.at || ''] || '#none',
      )?.focus();
    }
  } finally {
    b!.disabled = false;
    b!.textContent = t;
  }
});
