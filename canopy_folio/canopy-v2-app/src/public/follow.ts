/* Follow: only people with a Canopy account can, so others are taken to sign in first. */
import { post, say } from './dom.ts';
import type { Refused } from './dom.ts';
import { door } from './back.ts';
import { owner } from './owner.ts';

const fb = document.querySelector<HTMLAnchorElement>('[data-follow]');
if (fb) {
  const name = fb.dataset.follow!;
  let on = false;
  let signed = false;
  const show = () => {
    fb.textContent = on ? 'Following' : 'Follow';
    fb.setAttribute('aria-pressed', String(on));
  };
  fb.setAttribute('role', 'button');
  fetch('/api/visit?name=' + name)
    .then(
      (r) => r.json() as Promise<{ signed: boolean; following: boolean; mine?: boolean; changed?: boolean }>,
    )
    .then((o) => {
      signed = o.signed;
      on = o.following;
      if (o.mine) {
        fb.dataset.follow = '';
        owner(fb, o);
      } else {
        show();
        if (signed) door();
      }
    })
    .catch(() => {});
  fb.addEventListener('click', async (e) => {
    if (!fb.dataset.follow || !signed) {
      return;
    }
    e.preventDefault();
    try {
      const o = await post<{ following: boolean; fans: string | number }>('/api/follow', { name, on: !on });
      on = o.following;
      show();
      const c = document.querySelector('[data-fans]');
      if (c) {
        c.textContent = String(o.fans);
      }
      say(on ? 'You follow @' + name : 'You no longer follow @' + name);
    } catch (e) {
      const x = e as Refused;
      if (x.code === 401) {
        location.href = fb.href;
      } else {
        say(x.message);
      }
    }
  });
  fb.addEventListener('keydown', (e) => {
    if (e.key === ' ') {
      e.preventDefault();
      fb.click();
    }
  });
}
