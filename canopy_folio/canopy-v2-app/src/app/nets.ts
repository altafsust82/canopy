/* Links and accounts: reading what someone typed or pasted. */
import { mailOk } from '../rules.ts';
import { job } from '../page/library.ts';
import { I, netName, soc, svg } from './icons.ts';
import { S } from './state.ts';
import { esc } from './dom.ts';

/* where people can find you: six that suit the work, the rest behind More */
const NETS: Record<number, string> = {
  6: 'linkedin instagram facebook youtube x',
  7: 'instagram linkedin behance pinterest youtube',
  8: 'instagram youtube spotify tiktok soundcloud',
  12: 'instagram tiktok youtube pinterest threads',
};

const REST_N =
  'instagram facebook tiktok youtube linkedin x threads pinterest snapchat spotify soundcloud twitch telegram etsy behance github substack bluesky discord'.split(
    ' ',
  );

export const nets = (j = S.job) => {
  const f = (NETS[job(j)?.group ?? -1] || REST_N.slice(0, 5).join(' ')).split(' ');
  return [...f, ...REST_N.filter((n) => !f.includes(n))];
};

export const url = (id: string, v?: string): string => {
  v = (v || '').trim();
  if (!v || !globalThis.CanopyProfiles) {
    return '';
  }
  return (
    (id === 'web' ? CanopyProfiles.reachBy('web', v) : soc(id) && CanopyProfiles.address(soc(id)!, v)) || ''
  );
};

export const link = (id: string) => url(id, S.links[id]);

export const linked = () => Object.keys(S.links).filter(link);

const HOST =
  /^(?:https?:\/\/)?(?:www\.|m\.|mobile\.)?((?:[\p{L}\p{N}-]+\.)+[\p{L}]{2,})(?::\d+)?(\/\S*|[?#]\S*)?$/iu;

const TLD =
  /\.(com|net|org|co|uk|io|me|app|dev|info|biz|shop|store|art|studio|design|photo|photography|example|ca|au|nz|ie|de|fr|es|it|nl|be|ch|at|se|no|dk|fi|pl|pt|gr|ro|cz|tr|br|mx|ar|in|pk|ae|sa|sg|my|ph|id|jp|kr|cn|za|ng|ke|us|eu|tv|link|page|site|online|world|xyz|space|club|cafe|salon|law|health|fitness|garden|gallery|music|band|blog|be)$/i;

const ALT: Record<string, string> = {
  'youtu.be': 'youtube',
  'twitter.com': 'x',
  'fb.com': 'facebook',
  'threads.net': 'threads',
  'open.spotify.com': 'spotify',
  'bsky.app': 'bluesky',
  't.me': 'telegram',
};

const base = (u: string) => {
  try {
    return new URL(u.replace('{}', 'x')).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
};

/* one box: say what was typed. name | link | email | phone | city | more (keep going) | bad */
/** What somebody typed in the one box. `say` is what to tell them. */
export type Read =
  | { t: '' | 'more' | 'bad'; say?: string; n?: undefined; v?: undefined }
  | { t: 'name' | 'email' | 'phone' | 'city'; v: string; wa?: 1; say?: undefined; n?: undefined }
  | { t: 'link'; n: string; v: string; say?: undefined };

export type Contact = 'email' | 'city' | 'phone';

export const read = (v: string): Read => {
  v = v.trim();
  const M = S.mode;
  if (!v) {
    return { t: '' };
  }
  if (M === 'city') {
    return { t: 'city', v };
  }
  if (mailOk(v)) {
    return { t: 'email', v };
  }
  if (M === 'email') {
    return { t: 'more', say: 'An email looks like you@email.com.' };
  }
  if (/^[+(\d][\d\s().-]*$/.test(v)) {
    return v.replace(/\D/g, '').length >= 7
      ? { t: 'phone', v }
      : { t: 'more', say: 'Keep going. A phone number has more digits.' };
  }
  const h = !v.startsWith('@') && v.match(HOST);
  if (h && (/^(https?:|www\.)/i.test(v) || h[2] || TLD.test(h[1]!))) {
    const host = h[1]!.toLowerCase();
    const path = (h[2] || '').replace(/^[/?#]+/, '');
    if (/^(wa\.me|api\.whatsapp\.com)$/.test(host)) {
      const d = path.replace(/\D/g, '');
      return d.length >= 7
        ? { t: 'phone', v: '+' + d, wa: 1 }
        : { t: 'bad', say: 'That WhatsApp link has no number in it.' };
    }
    const n = ALT[host] || REST_N.find((k) => soc(k)?.u && base(soc(k)!.u) === host);
    if (n && !path) {
      return { t: 'more', say: `That is ${netName(n)}, but your name is missing from the link.` };
    }
    if (n && url(n, v)) {
      return { t: 'link', n, v };
    }
    return url('web', v) ? { t: 'link', n: 'web', v } : { t: 'bad', say: 'That link does not look right.' };
  }
  if (M === 'web') {
    return { t: 'more', say: 'A website looks like yourname.com.' };
  }
  if (/^@?[\p{L}\p{N}_.-]{2,60}$/u.test(v)) {
    return { t: 'name', v };
  }
  return {
    t: 'bad',
    say: /\s/.test(v)
      ? 'Use your name there without spaces, or paste the link.'
      : 'Use letters, numbers, dots and dashes, or paste the link.',
  };
};

export const MODE: Record<string, [question: string, example: string, keyboard: string]> = {
  '': ['Where can people find you?', 'Link or @name', 'text'],
  email: ['What is your email?', 'you@email.com', 'email'],
  web: ['What is your website?', 'yourname.com', 'url'],
  city: ['Which town or city?', 'Your town', 'text'],
};

export const head = () =>
  S.box.trim() && read(S.box).t === 'name' && !S.mode
    ? 'Where do you use this name?'
    : soc(S.mode)
      ? `Your ${netName(S.mode)} name`
      : (MODE[S.mode] || MODE[''])![0];

export const canPaste = () =>
  !!navigator.clipboard?.readText &&
  (['', 'web', 'email'].includes(S.mode) || !!soc(S.mode)) &&
  !!navigator.clipboard?.readText;

/** One row to drag: words, smaller words, star (0 none, 1 off, 2 on), attributes for "change", icon. */
export type Row = [string, string, number, string, string?];

export const rowOf = (l: Row[], name: string) =>
  `<div class="rws srt" data-srt="${name}">${l.map(([t, s, star, x, i], k) => `<div class="rw${star === 2 ? ' st1' : ''}" data-i="${k}"><button class="grip" data-grip aria-label="Move ${esc(t)}. Use the up and down keys">${svg(I.grip, 22, 3)}</button>${i ? `<i>${i}</i>` : ''}<div${name === 'more_' ? ` data-edit="${k}"` : ` data-fe2="${name}:${k}" tabindex="0" role="button" aria-label="Change ${esc(t)}"`}>${s ? `<small>${esc(s)}</small>` : ''}<b>${esc(t)}</b></div>${star ? `<button class="sr" data-star="${esc(t)}" aria-pressed="${star === 2}" aria-label="Highlight ${esc(t)}">${svg(I.star, 21, 1.9)}</button>` : ''}${x ? `<button class="x" ${x} aria-label="Remove ${esc(t)}">${svg(I.x, 20)}</button>` : ''}</div>`).join('')}</div>`;

export const host1 = (u: string) => {
  try {
    return new URL(/^https?:/i.test(u) ? u : 'https://' + u).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
};

/* a business email already names the website, so offer it instead of asking for it */
export const workSite = () => {
  const d = (S.user?.email || S.email || '').toLowerCase().split('@')[1] || '';
  return !S.links.web &&
    /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d) &&
    !/^(gmail|googlemail|outlook|hotmail|live|msn|yahoo|ymail|rocketmail|icloud|me|mac|aol|proton|protonmail|pm|gmx|mail|zoho|yandex|hey|fastmail|tutanota|tuta|web|qq|163|126|naver|btinternet|sky|virginmedia|comcast|verizon|att|sbcglobal|cox|rogers|bell|shaw|telus|orange|free|wanadoo|laposte|libero|t-online|rediffmail)\./.test(
      d,
    ) &&
    !/privaterelay|\.(edu|ac\.[a-z]+)$/.test(d)
    ? d
    : '';
};
