/* Screen: a draft shown to a few people before it is public, with the notes they left. */
import type { Room1, Step } from '../types.ts';
import { esc } from '../dom.ts';
import { head, I, since, soon, svg } from '../icons.ts';
import { S } from '../state.ts';

const note = (x: Room1['pins'][number], i: number): string =>
  `<li class="${x.done ? 'ok' : ''}" data-key="${x.id}"><i>${i + 1}</i><span><b>${esc(x.at)}</b>${esc(x.body)}<small>${esc(x.name)}, ${since(x.made)}</small></span><button class="rb w" data-rm="${x.done ? 'undo' : 'done'}:${x.id}" aria-label="${x.done ? 'Open again' : 'Done'}: ${esc(x.body.slice(0, 40))}">${x.done ? 'Undo' : 'Done'}</button></li>`;
const one = (x: Room1): string =>
  `<article class="rmc" data-key="${x.code}"><h2>For ${esc(x.name)}</h2><p class="hint">${x.opened ? `Opened ${x.opened === 1 ? 'once' : x.opened + ' times'}, last ${since(x.last)}` : 'Not opened yet'}</p>${x.okay ? `<p class="rok">${svg(I.ok, 19, 2.6)}<span>${esc(x.okay)} says it looks good${x.changed ? '<small>You changed the page after that</small>' : ''}</span></p>` : ''}${x.pins.length ? `<ol>${x.pins.map(note).join('')}</ol>` : x.opened ? '<p class="hint">No notes yet.</p>' : ''}<div class="two2"><button class="rb" data-rm="send:${x.code}">Send link</button><button class="rb w" data-rm="shut:${x.code}">Close it</button></div></article>`;

export const roomViews = {
  rooms: () =>
    `${head()}<main class="pub acc ltq rms"><h1 tabindex="-1">Show it to someone first</h1><p class="sub2">A secret link to the page in your editor. They can leave notes on it and say that it looks good. Nobody else sees it.</p><form id="rmf" novalidate><label class="nf"><span>Who is it for?</span><input id="rmn" maxlength="40" autocomplete="off" enterkeyhint="go" placeholder="Tom at the gallery"></label><p class="err" id="rmx" role="alert"></p><button class="btn">Make a link</button></form>${!S.rooms ? soon('One moment', 2) : S.rooms.map(one).join('')}${S.rooms?.length ? '<p class="hint">The link always shows your newest draft. It stops after 60 days.</p>' : ''}</main>`,
} satisfies Partial<Record<Step, () => string>>;
