/* Find anything: Ctrl K (or Cmd K) on a computer, a button on a phone. Screens, parts, looks and people, without a mouse. */
import { KINDS } from '../rules.ts';
import type { BlockKind } from '../types.ts';
import { acts } from './acts/index.ts';
import { openPart } from './acts/extra.ts';
import { app, esc, norm } from './dom.ts';
import { draw } from './draw.ts';
import { EXTRA } from './extra.ts';
import { blockOf } from './extra.ts';
import { go } from './flow.ts';
import { fill } from './frame.ts';
import { I, svg } from './icons.ts';
import { openMessage } from './acts/inbox.ts';
import { looks } from './page.ts';
import { say } from './say.ts';
import { save } from './api.ts';
import { S } from './state.ts';

type Hit = { t: string; d: string; kind: string; icon: string; more?: string; run: () => void };

const act = (a: string) => () => (acts() as unknown as Record<string, () => void>)[a]!();
/* straight to one part of the editor, whatever was open before */
const part = (k: string, then?: () => void) => () => {
  if (S.step !== 'draft') acts().resume();
  S.form = null;
  S.blk = '';
  S.mode = S.box = '';
  S.part = k as typeof S.part;
  draw(0);
  then?.();
};
const look = (id: string) => () => {
  if (S.step !== 'draft') acts().resume();
  S.lk = true;
  const i = looks().indexOf(id);
  if (i < 0) return;
  S.look = i;
  save();
  draw(0);
  fill();
  say('Your page wears it now. Undo brings the old look back.');
};
const named = (id: string) => (id[0]!.toUpperCase() + id.slice(1)).replaceAll('-', ' ');

const all = (): Hit[] => {
  const p = S.page;
  const live = !!p?.live;
  const l: (Hit | false | undefined)[] = [
    {
      t: 'Edit my page',
      d: 'Go on where you stopped',
      kind: 'Do',
      icon: I.pen,
      more: 'change draft',
      run: act('resume'),
    },
    !!p?.changed && {
      t: 'Publish',
      d: 'Visitors see your changes',
      kind: 'Do',
      icon: I.go,
      more: 'online live',
      run: act('publish'),
    },
    { t: 'Home', d: 'What needs you today', kind: 'Screen', icon: I.eye, run: act('home') },
    {
      t: 'Messages',
      d: p?.unread ? p.unread + ' new' : 'What people wrote to you',
      kind: 'Screen',
      icon: I.chat,
      more: 'inbox mail requests',
      run: act('inbox'),
    },
    !!p?.cal &&
      live && {
        t: 'Calendar',
        d: 'Bookings and free times',
        kind: 'Screen',
        icon: I.cal,
        more: 'appointments hours',
        run: act('cal'),
      },
    live && {
      t: 'Visitors',
      d: 'Who came, and from where',
      kind: 'Screen',
      icon: I.bars,
      more: 'stats analytics numbers views',
      run: act('stats'),
    },
    {
      t: 'People',
      d: 'Followers, lists and guest book',
      kind: 'Screen',
      icon: I.two,
      more: 'followers',
      run: act('people'),
    },
    live && {
      t: 'AI assistants',
      d: 'What they see and did',
      kind: 'Screen',
      icon: I.spark,
      more: 'chatgpt claude robots',
      run: act('ai'),
    },
    live && {
      t: 'QR code',
      d: 'Print it or show it',
      kind: 'Screen',
      icon: I.qr,
      more: 'poster badge card',
      run: act('code'),
    },
    live && {
      t: 'Share my page',
      d: 'Send the link or a picture',
      kind: 'Do',
      icon: I.share,
      more: 'link copy',
      run: act('share'),
    },
    live && {
      t: 'See my page',
      d: '@' + (p?.slug || ''),
      kind: 'Do',
      icon: I.eye,
      more: 'open view public',
      run: act('seepg'),
    },
    live && {
      t: 'Print my page',
      d: 'As a PDF for a gallery or client',
      kind: 'Do',
      icon: 'M7 9V4h10v5M7 17H4.500v-6.500h15V17H17M7 14h10v6H7z',
      more: 'pdf paper portfolio press kit cv',
      run: () => void open('/' + p!.slug + '/print', '_blank'),
    },
    live &&
      S.map && {
        t: 'See my map',
        d: 'Everything and how it belongs together',
        kind: 'Do',
        icon: I.link,
        more: 'graph 3d world',
        run: () => void open('/' + p!.slug + '/map', '_blank'),
      },
    {
      t: 'New look',
      d: 'Styles, colours and letters',
      kind: 'Do',
      icon: I.pal,
      more: 'design theme style font colour',
      run: act('relook'),
    },
    {
      t: 'Copies and versions',
      d: 'Go back to a page from before',
      kind: 'Screen',
      icon: I.grid,
      more: 'history undo restore backup',
      run: act('copies'),
    },
    {
      t: 'Pages for others',
      d: 'Clients, or a second business',
      kind: 'Screen',
      icon: I.grid,
      more: 'agency client team invite role approve report folder',
      run: act('pages'),
    },
    {
      t: 'Show my draft to someone',
      d: 'A secret link, with notes',
      kind: 'Screen',
      icon: I.two,
      more: 'feedback review comments approve',
      run: act('rooms'),
    },
    {
      t: 'About me',
      d: 'Name, photo and one line',
      kind: 'Edit',
      icon: I.you,
      more: 'bio picture',
      run: part('about'),
    },
    {
      t: 'Links and accounts',
      d: 'Where people can find you',
      kind: 'Edit',
      icon: I.link,
      more: 'social instagram website networks',
      run: part('social'),
    },
    {
      t: 'My account',
      d: 'Password, extra locks, leaving',
      kind: 'Screen',
      icon: I.lock,
      more: 'settings security passkey delete',
      run: act('me'),
    },
    ...KINDS.map((k: BlockKind): Hit => ({
      t: EXTRA[k].name,
      d: blockOf(k) ? 'On your page. Open it' : EXTRA[k].hint,
      kind: 'Part',
      icon: EXTRA[k].icon,
      run: part('extra', () => openPart(k)),
    })),
    ...(S.msgs || []).slice(0, 60).map((m): Hit => ({
      t: m.name,
      d: m.body.slice(0, 70),
      kind: 'Message',
      icon: I.chat,
      run: () => {
        if (S.step !== 'inbox') go('inbox');
        openMessage(m.id);
      },
    })),
    ...everyLook().map((id): Hit => ({
      t: named(id),
      d: 'See your page in this look',
      kind: 'Look',
      icon: I.pal,
      more: 'look style design',
      run: look(id),
    })),
    {
      t: 'What is new',
      d: 'The newest things in Canopy',
      kind: 'Page',
      icon: I.spark,
      run: () => void open('/new', '_blank'),
    },
    {
      t: 'Your privacy',
      d: 'What Canopy keeps',
      kind: 'Page',
      icon: I.lock,
      run: () => void open('/privacy', '_blank'),
    },
  ];
  return l.filter((x): x is Hit => !!x);
};
const everyLook = (): string[] => {
  const was = S.lk;
  S.lk = true;
  const l = looks();
  S.lk = was;
  return l;
};
/* a word that starts the name is best, then a word inside it, then the words around it */
const score = (h: Hit, q: string): number => {
  const t = norm(h.t);
  /* of two names that start the same, the shorter one is meant */
  if (t.startsWith(q)) return 4 + q.length / (t.length + 1);
  if (t.split(' ').some((w) => w.startsWith(q))) return 3;
  const m = norm(h.more || '');
  if (m.split(' ').some((w) => w.startsWith(q))) return 2;
  return q.length > 2 && norm(h.d).includes(q) ? 1 : 0;
};

let box: HTMLDialogElement | null = null;
let list: Hit[] = [];
let hits: Hit[] = [];
let at = 0;
const show = () => {
  const q = norm(box!.querySelector('input')!.value);
  hits = (
    q
      ? list
          .map((h) => [score(h, q), h] as const)
          .filter((x) => x[0])
          .sort((a, b) => b[0] - a[0])
          .map((x) => x[1])
      : list.filter((h) => h.kind === 'Do' || h.kind === 'Screen')
  ).slice(0, 24);
  at = 0;
  box!.querySelector('ul')!.innerHTML = hits
    .map(
      (h, i) =>
        `<li role="option" id="fd${i}" data-fd="${i}" aria-selected="${i === 0}"><i>${svg(h.icon, 21, 1.9)}</i><span><b>${esc(h.t)}</b><small>${esc(h.d)}</small></span><em>${h.kind}</em></li>`,
    )
    .join('');
  box!.querySelector<HTMLElement>('.fd0')!.hidden = !!hits.length;
  mark(0);
};
const mark = (i: number) => {
  at = hits.length ? (i + hits.length) % hits.length : 0;
  box!.querySelectorAll('li').forEach((e, k) => {
    e.setAttribute('aria-selected', String(k === at));
    if (k === at) e.scrollIntoView({ block: 'nearest' });
  });
  const f = box!.querySelector('input')!;
  if (hits.length) f.setAttribute('aria-activedescendant', 'fd' + at);
  else f.removeAttribute('aria-activedescendant');
};
const run = (i: number) => {
  const h = hits[i];
  if (!h) return;
  box!.close();
  h.run();
};
export const finder = () => {
  if (!S.user || !S.page) return;
  if (box?.open) return box.close();
  if (!box) {
    box = document.createElement('dialog');
    box.className = 'fdx';
    box.setAttribute('aria-label', 'Find anything');
    box.innerHTML = `<label>${svg('M10.500 4.500a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM15 15l5 5', 24, 2)}<input role="combobox" aria-expanded="true" aria-controls="fdl" aria-label="Find a screen, a part or a look" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" maxlength="60" placeholder="Find anything"></label><ul id="fdl" role="listbox" aria-label="Results"></ul><p class="fd0" role="status" hidden>Nothing with that name. Try another word.</p><footer><span>↑ ↓ to move</span><span>↵ to open</span><span>Esc to close</span></footer>`;
    document.body.append(box);
    box.addEventListener('input', show);
    box.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') mark(at + 1);
      else if (e.key === 'ArrowUp') mark(at - 1);
      else if (e.key === 'Enter') run(at);
      else return;
      e.preventDefault();
    });
    box.addEventListener('click', (e) => {
      const li = (e.target as HTMLElement).closest<HTMLElement>('[data-fd]');
      if (li) run(+li.dataset.fd!);
      else if (e.target === box) box!.close();
      e.stopPropagation();
    });
    box.addEventListener('pointermove', (e) => {
      const li = (e.target as HTMLElement).closest<HTMLElement>('[data-fd]');
      if (li && +li.dataset.fd! !== at && e.movementY) {
        at = +li.dataset.fd!;
        box!.querySelectorAll('li').forEach((x, k) => x.setAttribute('aria-selected', String(k === at)));
      }
    });
  }
  list = all();
  box.querySelector('input')!.value = '';
  box.showModal();
  show();
  box.querySelector('input')!.focus();
};
document.addEventListener('keydown', (e) => {
  if (
    e.key.toLowerCase() !== 'k' ||
    !(e.ctrlKey || e.metaKey) ||
    e.altKey ||
    e.shiftKey ||
    !S.user ||
    !S.page
  )
    return;
  /* another box that is open keeps the keys */
  if (document.querySelector('dialog[open]:not(.fdx)')) return;
  e.preventDefault();
  finder();
});
void app;
