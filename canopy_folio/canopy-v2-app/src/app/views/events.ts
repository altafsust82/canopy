/* Screens for somebody who runs an event: every guest gets a badge that leads to a page. */
import type { Event1, Seat1, Step } from '../types.ts';
import { esc, ini } from '../dom.ts';
import { head, I, soon, svg } from '../icons.ts';
import { S, tint } from '../state.ts';

const day = (d: string): string =>
  new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', {
    ...{ weekday: 'short', day: 'numeric', month: 'long', timeZone: 'UTC' },
    ...(d.slice(0, 4) === String(new Date().getFullYear()) ? {} : { year: 'numeric' }),
  });
const where = (e: Event1) => esc([day(e.day), e.place].filter(Boolean).join(', '));
const PASTE =
  '<textarea id="evg" rows="5" maxlength="80000" spellcheck="false" placeholder="Maya Chen, Florist, Wild Stem&#10;Tom Reed, Baker"></textarea>';
const HOW = 'One guest on each line: name, work, company. You can paste straight from a spreadsheet.';
const row = (e: Event1): string =>
  `<li data-key="${e.id}"><button class="evr" data-ev="open:${e.id}"><i>${svg(I.cal, 23, 1.9)}</i><span><b>${esc(e.name)}</b><small>${where(e)}</small></span><em>${e.claimed} of ${e.n}</em>${svg(I.go, 22, 2)}</button></li>`;
const seat = (s: Seat1): string =>
  `<li data-key="${s.code}" data-f="${esc((s.name + ' ' + s.job + ' ' + s.firm).toLowerCase())}"><i class="t${tint(s.name)}">${ini(s.name)}</i><span><b>${esc(s.name)}</b><small>${esc([s.job, s.firm].filter(Boolean).join(', ')) || 'Guest'}</small></span>${
    s.claimed
      ? `${s.slug ? `<a class="rb evy" href="/${esc(s.slug)}" target="_blank" rel="noopener">Page</a>` : '<em>Taken</em>'}<button class="ico" data-ev="free:${s.code}" aria-label="Free the badge of ${esc(s.name)}">${svg(I.x, 20, 2)}</button>`
      : `<button class="rb" data-ev="link:${s.code}" aria-label="Copy the private link of ${esc(s.name)}">${svg(I.link, 19, 2)}<span>Copy link</span></button><button class="ico" data-ev="drop:${s.code}" aria-label="Remove ${esc(s.name)}">${svg(I.x, 20, 2)}</button>`
  }</li>`;

export const eventViews = {
  events() {
    const l = S.evs;
    return `${head()}<main class="pub acc ltq evp"><h1 tabindex="-1">Badges for an event</h1><p class="sub2">Every guest gets a badge with a code. Once they make a page, the code leads to it, and others can write to them.</p>${
      !l
        ? soon('One moment', 2)
        : `${l.length ? `<ul class="evl">${l.map(row).join('')}</ul>` : ''}<details class="evn"${l.length ? '' : ' open'}><summary>${svg(I.plus, 20, 2.2)}New event</summary><form id="evn" novalidate><label class="nf"><span>Name of the event</span><input id="evt" maxlength="40" autocomplete="off" placeholder="Leeds Makers Fair"></label><div class="ev2"><label class="nf"><span>Day</span><input id="evd" type="date"></label><label class="nf"><span>Place, if you like</span><input id="evw" maxlength="60" autocomplete="off" placeholder="Town Hall"></label></div><label class="nf"><span>Guests</span>${PASTE}</label><p class="hint">${HOW}</p><p class="err" id="evx" role="alert"></p><button class="btn">Make the badges</button></form></details>`
    }</main>`;
  },
  event() {
    const o = S.evt;
    if (!o)
      return `${head()}<main class="pub acc ltq evp"><h1 tabindex="-1">Event</h1>${soon('One moment', 3)}</main>`;
    const e = o.event;
    const n = o.seats.length;
    const c = o.seats.filter((x) => x.claimed).length;
    return `${head()}<main class="pub acc ltq evp"><h1 tabindex="-1">${esc(e.name)}</h1><p class="sub2">${where(e)}</p><div class="nwh evh"><p><b>${c}</b> of ${n} ${n === 1 ? 'badge leads' : 'badges lead'} to a page</p><i><u style="width:${n ? Math.round((c / n) * 100) : 0}%"></u></i><small>The others show the name and the event, nothing more.</small></div><div class="evb"><button class="hdr" data-ev="badges"${n ? '' : ' disabled'}><i>${svg(I.card, 23, 1.9)}</i><span><b>Badges</b><small>A PDF to print and cut, 8 on a sheet</small></span>${svg(I.down, 22, 1.9)}</button><button class="hdr" data-ev="slips"${n > c ? '' : ' disabled'}><i>${svg(I.lock, 23, 1.9)}</i><span><b>Private slips</b><small>Give each guest their own, not to others</small></span>${svg(I.down, 22, 1.9)}</button><button class="hdr" data-ev="csv"${n ? '' : ' disabled'}><i>${svg(I.link, 23, 1.9)}</i><span><b>List of links</b><small>For writing to guests before the day</small></span>${svg(I.down, 22, 1.9)}</button></div><h2>Guests</h2>${n > 10 ? '<label class="nf evs"><span>Find a guest</span><input id="evq" type="search" autocomplete="off" maxlength="60"></label>' : ''}<ul class="cpl evg">${o.seats.map(seat).join('')}</ul><details class="evn"><summary>${svg(I.plus, 20, 2.2)}Add guests</summary><form id="eva" novalidate><label class="nf"><span>Guests</span>${PASTE}</label><p class="hint">${HOW}</p><p class="err" id="evx" role="alert"></p><button class="btn">Add them</button></form></details><p class="hint">Guests are forgotten 60 days after the event. Pages they made stay theirs.</p><button class="txt" data-ev="gone">Remove this event</button></main>`;
  },
} satisfies Partial<Record<Step, () => string>>;
