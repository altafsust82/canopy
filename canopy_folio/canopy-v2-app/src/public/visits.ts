/* Count this visit and what is tapped: a number goes up, nothing about the visitor is kept. */
import { hit } from './dom.ts';
import { rb } from './report.ts';

export const me = rb?.dataset.report;
if (
  me &&
  !(navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl &&
  navigator.doNotTrack !== '1'
) {
  const count = (o: { kind: string; from?: string; label?: string }) => {
    try {
      navigator.sendBeacon(
        '/api/hit',
        new Blob([JSON.stringify({ name: me, ...o })], { type: 'application/json' }),
      );
    } catch {}
  };
  let seen = false;
  try {
    seen = !!sessionStorage.getItem('seen-' + me);
    sessionStorage.setItem('seen-' + me, '1');
  } catch {}
  if (!seen) {
    let h = '';
    try {
      h =
        document.referrer && new URL(document.referrer).host !== location.host
          ? new URL(document.referrer).hostname
          : '';
    } catch {}
    count({ kind: 'view', from: h });
  }
  document.addEventListener(
    'toggle',
    (e) => {
      const t = hit(e) as HTMLDetailsElement;
      const l = t.dataset?.sx;
      if (l && t.open) {
        count({ kind: 'tap', label: l });
      }
    },
    true,
  );
  document.addEventListener(
    'click',
    (e) => {
      const a = hit(e).closest<HTMLElement>('main a,main button');
      if (!a || a.closest('dialog')) {
        return;
      }
      const u = a.getAttribute('href') || '';
      const d = a.dataset;
      let l =
        'share' in d
          ? 'Share'
          : 'vcf' in d
            ? 'Save contact'
            : /^tel:/.test(u)
              ? 'Call'
              : /^mailto:/.test(u)
                ? 'Email'
                : /\/\/wa\.me\//.test(u)
                  ? 'WhatsApp'
                  : /\/book(\?|$)/.test(u)
                    ? 'Book a time'
                    : u === '#message'
                      ? 'Message'
                      : '';
      if (!l && /^https?:/.test(u)) {
        l =
          a.getAttribute('aria-label') ||
          (a.querySelector('b') || a.querySelector('span') || a).firstChild?.textContent ||
          '';
      }
      l = l.trim();
      if (l === 'My website') {
        l = 'Website';
      }
      if (l) {
        count({ kind: 'tap', label: l });
      }
    },
    true,
  );
}
