/* Accounts somebody connects: the network says that they are theirs, and what it shares keeps itself up to date. */
import { $, esc, type Trouble } from './dom.ts';
import { api, push, took } from './api.ts';
import { draw } from './draw.ts';
import { I, netIcon, svg } from './icons.ts';
import { say } from './say.ts';
import { S } from './state.ts';
import { fetch1 } from './bring.ts';

/** What connecting brings, in one line. */
const WHY: Record<string, string> = {
  instagram: 'Your newest posts, and a tick beside your name',
  tiktok: 'Your newest videos, and a tick beside your name',
  youtube: 'Your newest videos, and a tick beside your channel',
  spotify: 'The song you listen to right now',
  orcid: 'Shows that this ORCID is really yours',
  business: 'Hours, photos and reviews, straight from Google',
};
const icon = (k: string): string =>
  k === 'business' ? svg(I.pin, 23, 1.9) : k === 'orcid' ? svg(I.ok, 23, 2) : netIcon(k, 23);
const brief = (n: number) => n.toLocaleString('en', { notation: 'compact', maximumFractionDigits: 1 });
/** Only when this Canopy has the keys for at least one of them. */
export const tieRows = (): string => {
  const l = S.ties;
  if (!l.length || !S.user) return '';
  return `<h2 id="tih">Accounts elsewhere</h2><p class="hint">Connect one, and visitors see that it is really yours. Canopy only reads, it never posts.</p>${l
    .map(({ id, name }) => {
      const t = S.user!.ties.find((x) => x.k === id);
      if (!t)
        return `<div class="lk1 tie"><i>${icon(id)}</i><b>${esc(name)}<small>${WHY[id] || ''}</small></b><button data-ti="on:${id}">Connect</button></div>`;
      const n =
        t.n && id !== 'business' ? `, ${brief(t.n)} ${id === 'youtube' ? 'subscribers' : 'followers'}` : '';
      const sw = t.again
        ? null
        : id === 'spotify'
          ? ['Show what I listen to', 'A small line on your page, only while a song plays.']
          : t.n
            ? ['Show how many follow', 'The number keeps itself up to date.']
            : null;
      return `<details class="tie2"${S.tieOpen === id ? ' open' : ''}><summary><i>${icon(id)}</i><b>${esc(name)}<small>${t.again ? 'Ended. Connect it again' : esc(t.who) + n}</small></b>${svg(I.go, 18, 2.2)}</summary>${
        t.again ? `<button class="btn w" data-ti="on:${id}">Connect again</button>` : ''
      }${sw ? `<label class="tg ms"><span><b>${sw[0]}</b><small>${sw[1]}</small></span><input type="checkbox" role="switch" data-tis="${id}"${t.show ? ' checked' : ''}></label>` : ''}${
        id === 'business' && !t.again
          ? S.places
            ? `<p class="hint">Which one?</p><div class="ops">${S.places.map((p) => `<button class="op" data-ti="place:${esc(p.id)}"><span><b>${esc(p.t)}</b><small>${esc(p.a)}</small></span>${svg(I.go)}</button>`).join('')}</div>`
            : '<button class="btn" data-ti="places:">Bring my business over</button>'
          : t.again
            ? ''
            : id === 'instagram' || id === 'tiktok' || id === 'youtube'
              ? `<p class="hint">Your page shows the tick when this account is among your links. For your newest posts, add the part “Newest posts” with ${esc(t.u.replace(/^https?:\/\/(www\.)?/, ''))}.</p>`
              : id === 'orcid'
                ? '<p class="hint">Your page shows the tick when your ORCID is among your links.</p>'
                : ''
      }<button class="txt red" data-ti="off:${id}">Disconnect ${esc(name)}</button></details>`;
    })
    .join('')}`;
};
/** Under the box for an address: this network shows posts elsewhere only after connecting. */
export const tieHint = (u: string): string => {
  const k = /(^|\.|\/)instagram\.com/i.test(u)
    ? 'instagram'
    : /(^|\.|\/)tiktok\.com/i.test(u)
      ? 'tiktok'
      : '';
  const v = S.ties.find((x) => x.id === k);
  return v && !S.user?.ties.some((x) => x.k === k && !x.again)
    ? `<button class="adx sol" data-ti="on:${k}">${netIcon(k, 20)}Connect ${esc(v.name)} to show your posts</button>`
    : '';
};
const failed = (e: unknown) => say((e as Trouble).message);
export const tieDo = async (what: string, b?: HTMLElement) => {
  const [a, k = ''] = [what.slice(0, what.indexOf(':')), what.slice(what.indexOf(':') + 1)];
  if (a === 'on') {
    await push().catch(() => {});
    location.href = '/auth/' + k;
    return;
  }
  if (a === 'place') return void fetch1({ tie: k });
  if (b) (b as HTMLButtonElement).disabled = true;
  try {
    if (a === 'places') {
      const l: { id: string; t: string; a: string }[] = (await api('GET', '/api/tie/places')).places;
      if (l.length === 1) return void fetch1({ tie: l[0]!.id });
      S.places = l;
      S.tieOpen = 'business';
    } else {
      took(await api('POST', '/api/tie', { k, drop: true }));
      say('Disconnected');
    }
    draw();
    $('#tih')?.scrollIntoView({ block: 'nearest' });
  } catch (e) {
    if (b) (b as HTMLButtonElement).disabled = false;
    failed(e);
  }
};
export const tieShow = async (k: string, on: boolean, b: HTMLInputElement) => {
  try {
    took(await api('POST', '/api/tie', { k, show: on }));
    say(on ? 'Visitors see it now' : 'Hidden');
  } catch (e) {
    b.checked = !on;
    failed(e);
  }
};
/** What to say when somebody comes back from the network. */
export const tieSaid = (w: string, k: string): string => {
  const n = S.ties.find((x) => x.id === k)?.name || 'This account';
  return w === 'ok'
    ? `${n} is connected`
    : w === 'used'
      ? `${n}: this account is already connected to another Canopy page.`
      : w === 'no'
        ? `${n} was not connected.`
        : w === 'off'
          ? 'Open Canopy on its own address to connect accounts.'
          : `${n} did not connect. Try again in a moment.`;
};
