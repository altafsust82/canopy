/* Notes in the guest book, reviews by customers and waiting lists: what others wrote, and what the owner decides. */
import { esc } from '../dom.ts';
import { mailOk } from '../../rules.ts';
import { I, since, soon, svg } from '../icons.ts';
import { S } from '../state.ts';
import { replyHelp } from '../mind.ts';

const none = (icon: string, title: string, words: string, go = '', button = ''): string =>
  `<div class="none"><i>${svg(icon, 34, 1.7)}</i><b>${title}</b><p>${words}</p>${button ? `<button class="btn w" data-fx="${go}">${button}</button>` : ''}</div>`;
const has = (k: string): boolean =>
  S.extra.some((b) => b.k === k) || !!S.page?.draft.extra?.some((b) => b.k === k);
const act = (what: string, id: string, words: string, cls = ''): string =>
  `<button class="rb ${cls}" data-cw="${what}:${id}">${words}</button>`;
const stars = (n: number): string =>
  `<span class="str" role="img" aria-label="${n} out of 5">${svg(I.star, 19, 1.6).repeat(n)}</span>`;

const notes = (): string => {
  const l = S.crowd!.notes;
  if (!l.length)
    return has('wall')
      ? none(I.pen, 'No notes yet', 'When somebody writes in your guest book, you read it here first.')
      : none(
          I.pen,
          'You have no guest book yet',
          'Visitors can leave a short note, and you choose what shows.',
          'part:wall',
          'Add a guest book',
        );
  return `<ul class="crw">${l
    .map(
      (n) =>
        `<li class="${n.shown ? '' : 'new'}" data-key="${n.id}"><p>${esc(n.body)}</p><small>${esc(n.name)}, ${since(n.at).toLowerCase()}${n.shown ? '' : ', not on your page'}</small>${n.answer ? `<p class="an"><b>You</b>${esc(n.answer)}</p>` : ''}<div>${n.shown ? act('nhide', n.id, 'Take it off', 'w') : act('nshow', n.id, 'Show it')}<details class="anw"><summary class="rb w">${n.answer ? 'Change answer' : 'Answer'}</summary><label class="nf"><span>Everybody can read this</span><textarea data-na="${n.id}" rows="2" maxlength="280">${esc(n.answer)}</textarea></label>${replyHelp(n.id, true)}${act('nans', n.id, 'Save answer')}</details>${act('ndrop', n.id, 'Delete', 'w')}</div></li>`,
    )
    .join('')}</ul>`;
};
const reviews = (): string => {
  const l = S.crowd!.reviews;
  if (!l.length)
    return none(
      I.star,
      'No reviews yet',
      'Open a finished message and tap “Ask for a review”. Only that person can use the link.',
      'inbox',
      'Open messages',
    );
  return `<ul class="crw">${l
    .map((r) =>
      r.at
        ? `<li class="${r.shown ? '' : 'new'}" data-key="${r.id}">${stars(r.stars)}<p>${esc(r.body)}</p><small>${esc(r.name)}, ${since(r.at).toLowerCase()}${r.shown ? '' : ', not on your page'}</small><div>${r.shown ? act('rhide', r.id, 'Take it off', 'w') : act('rshow', r.id, 'Show it')}${act('rdrop', r.id, 'Delete', 'w')}</div></li>`
        : `<li data-key="${r.id}"><small>${esc(r.name)} has your link since ${since(r.asked).toLowerCase()}, and has not written yet.</small></li>`,
    )
    .join(
      '',
    )}</ul><p class="hint">You choose which ones show. Nobody can change the words, not even you.</p>`;
};
const lists = (): string => {
  const l = S.crowd!.joins;
  if (!l.length)
    return none(
      I.two,
      'Nobody is on a list yet',
      'Mark a package “Full for now”, or add a countdown, and people can leave their name.',
      'part:pack',
      'Open packages',
    );
  const by = new Map<string, typeof l>();
  for (const x of l) by.set(x.what, [...(by.get(x.what) || []), x]);
  return `${[...by]
    .map(
      ([what, x]) =>
        `<section class="lsx"><h2>${esc(what)}<small>${x.length === 1 ? '1 person' : x.length + ' people'}</small></h2><ul>${x
          .map((p, i) => {
            const mail = mailOk(p.reply);
            const say = encodeURIComponent(
              `Hi ${p.name.split(' ')[0]}, ${what} is ready for you. ${S.page?.url || ''}`,
            );
            return `<li data-key="${p.id}"><b>${i + 1}</b><span>${esc(p.name)}<small>${esc(p.reply)}${p.told ? ', told ' + since(p.told).toLowerCase() : ''}</small></span><a class="rb${p.told ? ' w' : ''}" data-tell="${p.id}" href="${mail ? `mailto:${encodeURIComponent(p.reply).replace(/%40/g, '@')}?subject=${encodeURIComponent(what)}&body=${say}` : `sms:${p.reply.replace(/[^+\d]/g, '')}?&body=${say}`}">${p.told ? 'Tell again' : 'Tell them'}</a><button class="ico" data-cw="jdrop:${p.id}" aria-label="Remove ${esc(p.name)}">${svg(I.x, 18, 2.4)}</button></li>`;
          })
          .join('')}</ul></section>`,
    )
    .join('')}<a class="txt" href="/api/lists.csv" download>Download as a table</a>`;
};
export const crowd = (): string =>
  !S.crowd ? soon('One moment', 3) : S.tab === 'notes' ? notes() : S.tab === 'reviews' ? reviews() : lists();
