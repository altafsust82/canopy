/* Count this visit and what is tapped: a number goes up, nothing about the visitor is kept. */
import { hit } from './dom.ts';
import { rb } from './report.ts';

export const me = rb?.dataset.report;
const hush =
  (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl || navigator.doNotTrack === '1';
/** Which website led here, so the owner knows what works. Not told when the visitor asks not to be followed. */
export const came = (): string => {
  try {
    const u = new URL(document.referrer);
    return hush || u.host === location.host ? '' : u.hostname;
  } catch {
    return '';
  }
};
/** The event where somebody scanned the code: ?meet=Leeds+Wedding+Fair. */
export const event = (): string =>
  (new URLSearchParams(location.search).get('meet') || '')
    .replace(/[^\p{L}\p{N} ._/+-]/gu, '')
    .trim()
    .slice(0, 24);
/** The advert or post in the address: ?utm_source=instagram&utm_campaign=spring. Kept only in this tab. */
export const camp = (): string => {
  if (hush) return '';
  const q = new URLSearchParams(location.search);
  const v = event()
    ? 'Met at ' + event()
    : ['utm_source', 'utm_campaign']
        .map((k) => (q.get(k) || '').trim().slice(0, 40))
        .filter(Boolean)
        .join(' / ');
  try {
    if (v) sessionStorage.setItem('camp', v);
    return v || sessionStorage.getItem('camp') || '';
  } catch {
    return v;
  }
};
if (me && !hush) {
  const count = (o: { kind: string; from?: string; label?: string; camp?: string }) => {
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
    count({ kind: 'view', from: h, ...(camp() ? { camp: camp() } : {}) });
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
                      : d.form
                        ? d.form
                        : d.list
                          ? 'Waiting list'
                          : d.map
                            ? 'Map'
                            : 'post' in d
                              ? a.closest('.bx-tip')
                                ? 'A tip'
                                : 'A new post'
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
