/* Which post, advert or website led here. Kept only in this tab, and never when the visitor asks not to be followed.
   The product around this calendar can leave the same two words for its own page: camp-<who> and came-<who>. */
const hush =
  (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl || navigator.doNotTrack === '1';

export const whence = (who: string): { camp?: string; via?: string } => {
  if (hush) return {};
  const q = new URLSearchParams(location.search),
    met = (q.get('meet') || '').trim().slice(0, 24),
    camp = met
      ? 'Met at ' + met
      : ['utm_source', 'utm_campaign']
          .map((k) => (q.get(k) || '').trim().slice(0, 40))
          .filter(Boolean)
          .join(' / ');
  let via = '';
  try {
    const u = new URL(document.referrer);
    if (u.host !== location.host) via = u.hostname;
  } catch {}
  const keep = (k: string, v: string): string => {
    try {
      if (v) sessionStorage.setItem(k + who, v);
      return v || sessionStorage.getItem(k + who) || '';
    } catch {
      return v;
    }
  };
  return { camp: keep('camp-', camp), via: keep('came-', via) };
};
