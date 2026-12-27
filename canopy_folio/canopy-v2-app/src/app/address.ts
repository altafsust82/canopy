/* The address of the page. */
import { $, esc } from './dom.ts';
import { S, WEB } from './state.ts';
import { api, enc } from './api.ts';
import { fill } from './frame.ts';

export const hlink = () => {
  const n = S.handle || S.idea;
  return n
    ? `Your link: ${esc((S.base || location.origin).replace(/^https?:\/\//, ''))}/${esc(n)}`
    : 'Add your name to see your link.';
};

export const idea = async () => {
  if (!WEB || S.page?.slug || S.step !== 'publish' || !S.name.trim()) {
    return;
  }
  const n = S.name;
  try {
    const o = await api('GET', '/api/name?for=' + enc(n));
    if (n !== S.name) {
      return;
    }
    S.idea = o.name;
    if (!S.handle && $('#hn') && document.activeElement?.id !== 'hn') {
      $('#hn')!.value = o.name;
      $('#hl')!.innerHTML = hlink();
      fill();
    }
  } catch {}
};
