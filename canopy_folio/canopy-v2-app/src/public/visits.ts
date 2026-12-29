/* Count this visit and what is tapped: a number goes up, nothing about the visitor is kept. */
import { hit } from './dom.ts';
import { rb } from './report.ts';

export const me = rb?.dataset.report;
const hush =
  (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl || navigator.doNotTrack === '1';
/** Kept only in this tab and only for this page. The booking page reads the same two words. */
const keep = (k: 'camp-' | 'came-', v: string): string => {
  try {
    if (v) sessionStorage.setItem(k + me, v);
    return v || sessionStorage.getItem(k + me) || '';
  } catch {
    return v;
  }
};
/** Which website led here, so the owner knows what works. Not told when the visitor asks not to be followed. */
export const came = (): string => {
  if (hush) return '';
  let v = '';
  try {
    const u = new URL(document.referrer);
    if (u.host !== location.host) v = u.hostname;
  } catch {}
  return keep('came-', v);
};
/** The event where somebody scanned the code: ?meet=Leeds+Wedding+Fair. */
export const event = (): string =>
  (new URLSearchParams(location.search).get('meet') || '')
    .replace(/[^\p{L}\p{N} ._/+-]/gu, '')
    .trim()
    .slice(0, 24);
/** The advert or post in the address: ?utm_source=instagram&utm_campaign=spring. */
export const camp = (): string => {
  if (hush) return '';
  const q = new URLSearchParams(location.search);
  const v = event()
    ? 'Met at ' + event()
    : ['utm_source', 'utm_campaign']
        .map((k) => (q.get(k) || '').trim().slice(0, 40))
        .filter(Boolean)
        .join(' / ');
  return keep('camp-', v);
};
if (me && !hush) {
  /* remembered from the first page on, also when somebody books before they write */
  came();
  camp();
  const count = (o: {
    kind: string;
    from?: string;
    label?: string;
    camp?: string;
    part?: string;
    parts?: string[];
  }) => {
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
  /* Which parts were really looked at: half of it, or half the screen, for a moment. Told once, when they leave. */
  const spot = (e: Element | null): string => {
    const x = e?.closest<HTMLElement>('[data-k],.sx,.pj,.tml,#message');
    return !x
      ? ''
      : x.dataset.k ||
          (x.id === 'message'
            ? 'msg'
            : x.classList.contains('sx')
              ? 'svc'
              : x.classList.contains('pj')
                ? 'pj'
                : 'tml');
  };
  const read = new Set<string>();
  const told = new Set<string>();
  const KEEP = 'read-' + me;
  try {
    for (const k of (sessionStorage.getItem(KEEP) || '').split(',')) if (k) told.add(k);
  } catch {}
  const tell = () => {
    const l = [...read].filter((k) => !told.has(k)).slice(0, 40);
    if (!l.length) return;
    l.forEach((k) => told.add(k));
    try {
      sessionStorage.setItem(KEEP, [...told].join());
    } catch {}
    count({ kind: 'read', parts: l });
  };
  if (typeof IntersectionObserver === 'function') {
    const wait = new Map<Element, ReturnType<typeof setTimeout>>();
    const io = new IntersectionObserver(
      (l) =>
        l.forEach((x) => {
          const on = x.intersectionRatio >= 0.5 || x.intersectionRect.height >= innerHeight * 0.45;
          clearTimeout(wait.get(x.target));
          if (on) {
            wait.set(
              x.target,
              setTimeout(() => {
                read.add(spot(x.target));
                io.unobserve(x.target);
              }, 1200),
            );
          }
        }),
      { threshold: [0, 0.15, 0.3, 0.5, 0.75, 1] },
    );
    document
      .querySelectorAll('main [data-k],main .sx,main .pj,main .tml,#message')
      .forEach((e) => io.observe(e));
    setTimeout(() => read.add('in'), 1500);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') tell();
    });
    addEventListener('pagehide', tell);
  }
  document.addEventListener(
    'toggle',
    (e) => {
      const t = hit(e) as HTMLDetailsElement;
      const l = t.dataset?.sx;
      if (l && t.open) {
        count({ kind: 'tap', label: l, part: spot(t) });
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
        d.tap ||
        ('share' in d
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
                                : a.closest('.bx-give')
                                  ? 'A donation'
                                  : 'A new post'
                              : '');
      if (!l && /^https?:/.test(u)) {
        l =
          d.en ||
          a.querySelector<HTMLElement>('[data-en]')?.dataset.en ||
          a.getAttribute('aria-label') ||
          (a.querySelector('b') || a.querySelector('span') || a).firstChild?.textContent ||
          '';
      }
      l = l.trim();
      if (l === 'My website') {
        l = 'Website';
      }
      if (l) {
        count({ kind: 'tap', label: l, part: spot(a) });
      }
    },
    true,
  );
}
