/* Pages somebody looks after: the list, one page with its people, and working on it. */
import type { BlockKind } from '../types.ts';
import { api, push, took } from './api.ts';
import { $, $$, app, el, esc, ini, type Trouble, num } from './dom.ts';
import { draw } from './draw.ts';
import { EXTRA } from './extra.ts';
import { go, load } from './flow.ts';
import { money } from './forms/fields.ts';
import { front } from './frame.ts';
import { head, I, since, soon, svg } from './icons.ts';
import { looks, page } from './page.ts';
import { patch } from '../page/patch.ts';
import { say } from './say.ts';
import { pictureShelf } from './shelf.ts';
import { FOR, FORKEY, S, tint } from './state.ts';
import type { Page1, Pages, Role, Step, Team } from './types.ts';

const ROLE: Record<Role, [name: string, can: string]> = {
  owner: ['Owner', 'Everything, also giving the page away.'],
  admin: ['Manager', 'Everything, except giving it away or deleting it.'],
  editor: ['Editor', 'Changes the page. Somebody says yes before it goes online.'],
  reviewer: ['Approver', 'Looks at changes and says yes. Changes nothing.'],
  reader: ['Reader', 'Sees how the page does. Nothing else.'],
};
const runs = (r?: Role): boolean => r === 'owner' || r === 'admin';
/** What somebody may do on the page that is open. On their own page, everything. */
export const may = {
  run: (): boolean => !S.care || runs(S.care.role),
  edit: (): boolean => !S.care || runs(S.care.role) || S.care.role === 'editor',
  yes: (): boolean => !S.care || runs(S.care.role) || S.care.role === 'reviewer',
};

/** Opens a page to work on it. Everything starts again as that page, so nothing of the one before is left. */
const work = (id: string, to = ''): void => {
  try {
    if (id) sessionStorage.setItem(FORKEY, id);
    else sessionStorage.removeItem(FORKEY);
  } catch {}
  location.assign('/' + to);
};
/** The strip above everything, so nobody forgets whose page this is. */
export const strip = (): void => {
  let e = app.querySelector<HTMLElement>('.forb');
  app.classList.toggle('for', !!S.care);
  if (!S.care) return e?.remove();
  if (!e) {
    e = document.createElement('div');
    e.className = 'forb';
    app.append(e);
  }
  patch(
    e,
    `<p><b>${esc(S.name || S.page?.draft.name || 'This page')}</b><span>${S.care.role === 'owner' ? 'You look after it' : `You are ${/^[aeio]/i.test(ROLE[S.care.role][0]) ? 'an' : 'a'} ${ROLE[S.care.role][0].toLowerCase()} here`}</span></p><button data-pgx="back">Your pages</button>`,
  );
};

/* ---- the list ---- */

const take = (o: Pages): void => {
  S.pages = o;
  S.cares = o.pages.filter((x) => !x.mine).length;
  S.sel = S.sel.filter((id) => o.pages.some((x) => x.id === id));
  if (S.step === 'pages') draw(null);
};
export const pagesIn = (): Promise<void> =>
  api('GET', '/api/care').then(take, (e: Trouble) => say(e.message));
export const teamIn = async (): Promise<void> => {
  try {
    const [o, t] = await Promise.all([
      S.pages ? null : (api('GET', '/api/care') as Promise<Pages>),
      api('GET', '/api/care/one?id=' + S.pgo) as Promise<Team>,
    ]);
    if (o) S.pages = o;
    S.team = t;
    if (S.step === 'page1') draw(null);
  } catch (e) {
    go('pages');
    say((e as Trouble).message);
  }
};
const face = (x: { photo: string; name: string }): string =>
  x.photo
    ? `<img alt="" src="${esc(x.photo)}" loading="lazy">`
    : `<i class="t${tint(x.name)}" aria-hidden="true">${ini(x.name)}</i>`;
const many = (n: number, one: string, more = one + 's'): string => `${num(n)} ${n === 1 ? one : more}`;
const stateOf = (x: Page1): [cls: string, words: string] =>
  x.away
    ? ['of', 'Put away']
    : x.ask
      ? ['wt', 'Waits for a yes']
      : x.until
        ? ['of', `To try, ${many(Math.max(1, Math.ceil((x.until - Date.now()) / 864e5)), 'day')} left`]
        : x.live
          ? x.changed
            ? ['ch', 'Changes not online']
            : ['on', 'Online']
          : ['of', 'Private draft'];
const shown = (): Page1[] => {
  const q = S.pgq.trim().toLowerCase();
  return (S.pages?.pages || []).filter(
    (x) =>
      (S.fold === '*away' ? x.away : !x.away) &&
      (!S.fold || S.fold === '*away' || (S.fold === '*ask' ? !!x.ask : x.folder === S.fold)) &&
      (!q || `${x.name} ${x.job} ${x.town} ${x.folder}`.toLowerCase().includes(q)),
  );
};
const row = (x: Page1): string => {
  const [c, t] = stateOf(x);
  const inner = `${face(x)}<span class="pgn"><b>${esc(x.name)}</b><small>${esc([x.mine ? 'Your own page' : x.job, x.town].filter(Boolean).join(', '))}</small></span><span class="pgv">${many(x.views, 'visit')}</span><span class="pgm${x.unread ? ' hot' : ''}">${x.unread ? many(x.unread, 'new message') : runs(x.role) ? many(x.msgs, 'message') : ''}</span><span class="pgs ${c}">${t}</span>`;
  return S.many
    ? `<label class="pgr" data-key="${x.id}"><input type="checkbox" data-sl="${x.id}"${S.sel.includes(x.id) ? ' checked' : ''}${x.mine ? ' disabled' : ''} aria-label="${esc(x.name)}">${inner}</label>`
    : `<button class="pgr" data-key="${x.id}" data-pgx="open:${x.id}">${inner}</button>`;
};
const names = (): string[] =>
  [...new Set((S.pages?.pages || []).map((x) => x.folder).filter(Boolean))].sort();
const addForm = (): string => {
  const l = (S.pages?.pages || []).filter((x) => ['owner', 'admin', 'editor'].includes(x.role) && !x.away);
  return `<form id="pgf" class="pgf" novalidate><h2>A page for somebody else</h2><label class="nf"><span>Name of the person or business</span><input id="pga" maxlength="40" autocomplete="off" placeholder="Kiln & Co"></label><label class="nf"><span>What do they do?</span><input id="pgj" maxlength="60" autocomplete="off" placeholder="Potter"></label><div class="two2"><label class="nf"><span>Folder (optional)</span><input id="pgd" maxlength="40" autocomplete="off" list="pgl" placeholder="Leeds"></label><label class="nf"><span>Start with</span><select id="pgs"><option value="">An empty page</option>${l.map((x) => `<option value="${x.id}">A copy of ${esc(x.name)}</option>`).join('')}</select></label></div><datalist id="pgl">${names()
    .map((x) => `<option value="${esc(x)}">`)
    .join(
      '',
    )}</datalist><label class="tg ms"><span><b>Only to try something</b><small>For a pitch. It stays private and goes away after 30 days, unless you keep it.</small></span><input type="checkbox" role="switch" id="pgt"></label><p class="err" id="pgx1" role="alert"></p><div class="pgb"><button class="rb">Make the page</button><button type="button" class="rb w" data-pgx="noadd">Cancel</button></div></form>`;
};
/** What happens to the ones that are chosen. */
const bar = (): string => {
  const n = S.sel.length;
  const l = (S.pages?.pages || []).filter((x) => !x.away && ['owner', 'admin', 'editor'].includes(x.role));
  const parts = [...new Set(S.extra.map((b) => b.k))];
  return `<section class="pgc" aria-label="With the chosen pages"><h2>${n ? many(n, 'page') + ' chosen' : 'Choose pages in the list'}</h2>${
    !n
      ? '<p class="hint">Then move them, make them look alike, invite somebody, or put them away.</p><div class="pgb"><button class="rb w" data-pgx="none">Done</button></div>'
      : `<div class="pgb"><button class="rb w" data-pgx="style" aria-expanded="${S.pgp === 'style'}">Make them alike</button><button class="rb w" data-pgx="fold" aria-expanded="${S.pgp === 'fold'}">Folder</button><button class="rb w" data-pgx="team" aria-expanded="${S.pgp === 'team'}">Invite somebody</button><button class="rb w" data-pgx="${S.fold === '*away' ? 'back1' : 'away'}">${S.fold === '*away' ? 'Bring back' : 'Put away'}</button><button class="rb w" data-pgx="none">Done</button></div>${
          S.pgp === 'fold'
            ? `<form id="pfo" class="pgi" novalidate><label class="nf"><span>Folder</span><input id="pfn" maxlength="40" autocomplete="off" list="pfl" placeholder="Leave empty for none"></label><datalist id="pfl">${names()
                .map((x) => `<option value="${esc(x)}">`)
                .join('')}</datalist><button class="rb">Move them</button></form>`
            : S.pgp === 'team'
              ? invite('many')
              : S.pgp === 'style'
                ? `<form id="pst" class="pgi" novalidate><label class="nf"><span>Take it from</span><select id="psf">${l.map((x) => `<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select></label><label class="tg ms"><span><b>Look, colours and letters</b></span><input type="checkbox" role="switch" id="ps1" checked></label><label class="tg ms"><span><b>Words at the foot</b><small>Company, licence, terms.</small></span><input type="checkbox" role="switch" id="ps2"></label>${parts.length && !S.care ? `<label class="nf"><span>One part as well (optional)</span><select id="ps3"><option value="">None</option>${parts.map((k) => `<option value="${k}">${EXTRA[k].name}</option>`).join('')}</select></label><p class="hint">Parts come from your own page only.</p>` : ''}<label class="tg ms"><span><b>Online at once</b><small>Only pages where nothing else waits. The others keep it as a change.</small></span><input type="checkbox" role="switch" id="ps4" checked></label><p class="err" id="psx" role="alert"></p><button class="rb">Copy to ${many(n, 'page')}</button></form>`
                : ''
        }`
  }</section>`;
};
const invite = (how: string, roles: Role[] = ['admin', 'editor', 'reviewer', 'reader']): string =>
  `<form id="pgk" class="pgi" data-how="${how}" novalidate><fieldset><legend class="vh">What they may do</legend>${roles
    .map(
      (r, i) =>
        `<label class="rop"><input type="radio" name="role" value="${r}"${(roles.includes('editor') ? r === 'editor' : !i) ? ' checked' : ''}><span><b>${ROLE[r][0]}</b><small>${ROLE[r][1]}</small></span></label>`,
    )
    .join(
      '',
    )}</fieldset><p class="err" id="pgkx" role="alert"></p><button class="rb">Make a link</button></form>`;
const feed = (l: { who: string; what: string; at: number; page?: string }[], n: number): string =>
  l.length
    ? `<ol class="pgh">${l
        .slice(0, n)
        .map((x) => {
          const p = x.page && S.pages?.pages.find((y) => y.id === x.page);
          return `<li><span><b>${esc(x.who)}</b> ${esc(x.what)}${p ? ` <em>${esc(p.name)}</em>` : ''}</span><small>${since(x.at)}</small></li>`;
        })
        .join('')}</ol>`
    : '';

const list = (): string => {
  const d = S.pages;
  if (!d)
    return `${head()}<main class="pub acc pgx"><h1 tabindex="-1">Your pages</h1>${soon('Your pages', 4)}</main>`;
  const on = d.pages.filter((x) => !x.away);
  const sum = (f: (x: Page1) => number) => on.reduce((a, x) => a + f(x), 0);
  const asks = on.filter((x) => x.ask).length;
  const won = sum((x) => x.won);
  const l = shown();
  const f = names();
  const away = d.pages.length - on.length;
  const chip = (k: string, t: string, n: number) =>
    `<button data-pgx="in:${esc(k)}" aria-pressed="${S.fold === k}">${esc(t)}<b>${n || ''}</b></button>`;
  const tile = (n: number, t: string, hot = false) =>
    `<p${hot ? ' class="hot"' : ''}><b>${num(n)}</b><span>${t}</span></p>`;
  const only = !d.pages.some((x) => !x.mine);
  return `${head()}<main class="pub acc pgx"><div class="pgt"><h1 tabindex="-1">Your pages</h1>${S.pgadd || only ? '' : `<button class="rb" data-pgx="add">Add a page</button>`}</div>${
    only && !S.pgadd
      ? `<div class="none"><i>${svg(I.two, 34, 1.7)}</i><b>Look after pages for others</b><p>Make a page for a client, a friend or your second business. Each has its own messages, bookings and numbers, and you can give it to them later.</p><button class="btn" data-pgx="add">Add a page</button></div>`
      : ''
  }${S.pgadd ? addForm() : ''}${
    only
      ? ''
      : `<div class="pgk">${tile(on.length, on.length === 1 ? 'page' : 'pages')}${tile(
          sum((x) => x.views),
          'visits in 7 days',
        )}${tile(
          sum((x) => x.unread),
          sum((x) => x.unread) === 1 ? 'new message' : 'new messages',
        )}${
          asks
            ? tile(asks, asks === 1 ? 'draft waits for a yes' : 'drafts wait for a yes', true)
            : tile(
                sum((x) => x.books),
                'bookings in 7 days',
              )
        }</div>${
          won
            ? `<p class="hint pgw">${money(won)} brought in over the last 30 days${
                sum((x) => x.calls)
                  ? `, and ${many(
                      sum((x) => x.calls),
                      'question',
                    )} from AI assistants this week`
                  : ''
              }.</p>`
            : ''
        }<div class="pgo">${
          f.length || away || asks
            ? `<div class="pls1" role="group" aria-label="Show">${chip('', 'All', on.length)}${asks ? chip('*ask', 'Waits for a yes', asks) : ''}${f.map((x) => chip(x, x, on.filter((y) => y.folder === x).length)).join('')}${away ? chip('*away', 'Put away', away) : ''}</div>`
            : ''
        }${d.pages.length > 8 ? `<label class="pgq">${svg('M10.500 4.500a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM15 15l5 5', 20, 2)}<input id="pgq" type="search" value="${esc(S.pgq)}" placeholder="Find a page" aria-label="Find a page"></label>` : ''}</div><div class="pgl">${l.map(row).join('') || '<p class="hint">Nothing here.</p>'}</div>${S.many ? bar() : `<div class="pgb"><button class="rb w" data-pgx="many">Choose several</button><a class="rb w" href="/api/care/all.zip" download>Download all</a></div>`}${d.pages.length > 1 ? `${pictureShelf()}<h2>For your bills</h2><a class="lk2 nx2" href="/api/care/used.csv" download>${svg(I.card, 22, 1.9)}<span><b>What every page used</b><small>Visits, messages, bookings, emails, texts and assistants, month by month, as a spreadsheet</small></span></a>` : ''}${d.feed.length ? `<h2>What happened</h2>${feed(d.feed, S.pgall ? 40 : 6)}${d.feed.length > 6 && !S.pgall ? '<button class="txt" data-pgx="all">Show more</button>' : ''}` : ''}`
  }</main>`;
};

/* ---- one page ---- */

const link = (t: string, u: string, k = ''): string =>
  `<div class="cpy2"><code>${t ? `<b>${t}</b>` : ''}${esc(u.replace(/^https?:\/\//, ''))}</code><button data-cp="${esc(u)}">Copy</button>${k ? `<button data-pgx="unkey:${k}" aria-label="Close this link">Close</button>` : ''}</div>`;
const askCard = (x: { ask?: string; id: string }, yes: boolean, extra = ''): string =>
  x.ask
    ? `<section class="pga"><h2>${x.ask === 'You' ? 'You asked for a yes' : `${esc(x.ask)} asks for a yes`}</h2><p>The page has changes that are not online yet.</p><div class="pgb"><button class="rb" data-pgx="see:${x.id}">See them</button>${extra}</div>${yes ? `<form id="pgn" data-id="${x.id}" novalidate><label class="nf"><span>Not yet? Say why (optional)</span><input id="pgy" maxlength="200" autocomplete="off" placeholder="The town is wrong"></label><button class="rb w">Not yet</button></form>` : ''}</section>`
    : '';
const oneView = (): string => {
  const x = S.pages?.pages.find((p) => p.id === S.pgo);
  const t = S.team?.id === S.pgo ? S.team : null;
  if (!x)
    return `${head()}<main class="pub acc pgx"><h1 tabindex="-1">One page</h1>${soon('One moment', 3)}</main>`;
  const [c, words] = stateOf(x);
  const run = runs(x.role);
  const own = x.role === 'owner' && x.held;
  const fact = (n: number, w: string) => `<p><b>${num(n)}</b><span>${w}</span></p>`;
  const people = t
    ? `<section class="pgz"><h2>Who helps</h2><ul class="pgu">${t.people
        .map((p) => {
          const can = !p.me && p.role !== 'owner' && (x.role === 'owner' || (run && p.role !== 'admin'));
          return `<li><span><b>${esc(p.name)}${p.me ? ' (you)' : ''}</b>${x.role === 'owner' && can ? `<select data-rl="${p.id}" aria-label="What ${esc(p.name)} may do">${(['admin', 'editor', 'reviewer', 'reader'] as Role[]).map((r) => `<option value="${r}"${p.role === r ? ' selected' : ''}>${ROLE[r][0]}</option>`).join('')}</select>` : `<small>${ROLE[p.role][0]}</small>`}</span>${can ? `<button class="ico" data-pgx="drop:${p.id}" aria-label="Take ${esc(p.name)} off this page">${svg(I.x, 18, 2.4)}</button>` : ''}</li>`;
        })
        .join('')}</ul>${t.keys
        .map((k) =>
          link(
            k.role === 'owner'
              ? 'Gives the page away'
              : k.role === 'start'
                ? 'First form for the client'
                : `Invites ${/^[aeio]/i.test(ROLE[k.role as Role][0]) ? 'an' : 'a'} ${ROLE[k.role as Role][0].toLowerCase()}`,
            k.url,
            k.code,
          ),
        )
        .join(
          '',
        )}${run ? `<details class="pss"><summary>${svg(I.two, 22, 1.9)}<b>Invite somebody</b></summary>${invite('one', x.role === 'owner' ? undefined : ['editor', 'reviewer', 'reader'])}</details>` : ''}</section>`
    : soon('Who helps', 2);
  return `${head()}<main class="pub acc pgx"><div class="pg1">${face(x)}<div><p class="pgs ${c}">${words}</p><h1 tabindex="-1">${esc(x.name)}</h1><p class="sub2">${esc([x.job, x.town].filter(Boolean).join(', '))}</p></div></div>${
    x.away
      ? `<p class="hint">Offline for now. Its messages, bookings and numbers are all still here.</p>${run ? `<div class="pgb"><button class="rb" data-pgx="back2:${x.id}">Bring it back</button></div>` : ''}`
      : `<div class="pgb"><button class="rb" data-pgx="work:${x.id}">${x.mine || run || x.role === 'editor' ? 'Work on it' : 'Open it'}</button>${x.live && x.slug ? `<a class="rb w" href="/${esc(x.slug)}" target="_blank">See it online</a>` : ''}${x.until && x.role === 'owner' ? `<button class="rb w" data-pgx="keep:${x.id}">Keep it</button>` : ''}</div>${askCard(x, ['owner', 'admin', 'reviewer'].includes(x.role))}`
  }<div class="pgk">${fact(x.views, 'visits in 7 days')}${fact(x.taps, 'taps')}${run ? fact(x.msgs, 'messages') + fact(x.books, 'bookings') : ''}</div>${people}${
    own && t && !x.away
      ? `<section class="pgz"><h2>For the client</h2><details class="pss"><summary>${svg(I.pen, 22, 1.9)}<b>Let them begin</b></summary><p class="hint">They give their name and website on one short form. Canopy reads what is public there and fills in the page.</p><button class="rb" data-pgx="start:${x.id}">Make the link</button></details><details class="pss"><summary>${svg(I.ok, 22, 2.2)}<b>Give them the page</b></summary><p class="hint">They open a link and make an account. The page, its messages, bookings and numbers are theirs then. You stay as manager until they decide otherwise.</p><button class="rb" data-pgx="give:${x.id}">Make the link</button></details></section>`
      : ''
  }${
    run && t && !x.away
      ? `<section class="pgz"><h2>Report</h2>${t.report ? link('', t.report) : ''}<form id="pgr" novalidate><label class="nf"><span>Send it every month to (optional)</span><input id="pgm" type="email" maxlength="120" autocomplete="off" value="${esc(t.mail)}" placeholder="owner@kiln.example"></label><p class="hint">Visits, messages, bookings and money of each month, ready to print. It leaves from the mailbox in that page’s calendar settings, on the first of the month.</p><p class="err" id="pgmx" role="alert"></p><div class="pgb"><button class="rb">${t.report ? 'Save' : 'Make a report'}</button>${t.report ? `<button type="button" class="rb w" data-pgx="norep:${x.id}">Close the report</button>` : ''}</div></form></section><section class="pgz"><details class="pss"><summary>${svg(I.pen, 22, 1.9)}<b>Words at the foot</b></summary><form id="pgw" novalidate><label class="nf"><span>Company, licence or a notice</span><textarea id="pgt1" rows="3" maxlength="600" placeholder="Kiln & Co Ltd, company 1234567">${esc(t.foot?.t || '')}</textarea></label><label class="nf"><span>Link to terms and privacy (optional)</span><input id="pgu1" maxlength="300" inputmode="url" autocapitalize="off" value="${esc(t.foot?.u || '')}" placeholder="kiln.example/terms"></label><p class="hint">Editors cannot change these. They show once the page is published again.</p><button class="rb">Save</button></form></details></section>`
      : ''
  }${t?.feed.length ? `<h2>What happened</h2>${feed(t.feed, S.pgall ? 60 : 6)}${t.feed.length > 6 && !S.pgall ? '<button class="txt" data-pgx="all">Show more</button>' : ''}` : ''}${
    x.mine
      ? ''
      : `<h2>More</h2>${run && !x.away ? `<button class="lk2 nx2" data-pgx="away1:${x.id}">${svg(I.lock, 22, 1.9)}<span><b>Put it away</b><small>Offline, and nothing is lost</small></span></button>` : ''}${run ? `<a class="lk2 nx2" href="/api/export?for=${x.id}" download>${svg('M12 4v11M7.500 10.500L12 15l4.500-4.500M5 19.500h14', 22, 1.9)}<span><b>Download everything</b><small>Page, photos, messages and bookings</small></span></a>` : ''}${
          own
            ? `<details class="pss"><summary>${svg(I.x, 22, 2)}<b>Delete this page</b></summary><form id="pge" novalidate><p class="hint">With its messages, photos and bookings. This cannot be undone.</p><label class="nf"><span>Type “${esc(x.name)}” to delete it</span><input id="pgen" maxlength="40" autocomplete="off"></label><p class="err" id="pgex" role="alert"></p><button class="rb w">Delete it</button></form></details>`
            : x.role !== 'owner'
              ? `<button class="lk2 nx2" data-pgx="leave:${x.id}">${svg(I.x, 22, 2)}<span><b>Stop looking after it</b><small>You need a new link to come back</small></span></button>`
              : ''
        }`
  }</main>`;
};
/** Home of somebody who only edits, approves or reads. */
export const careHome = (): string => {
  const p = S.page!;
  const c = S.care!;
  const thumb = page(looks()[S.look]!, S.job, 'thumb', S.look, 'div', '').replace(
    'data-look',
    'data-live="1" data-look',
  );
  const [cls, words] = c.ask
    ? ['wt', 'Waits for a yes']
    : p.live
      ? p.changed
        ? ['ch', 'Changes not online']
        : ['on', 'Online']
      : ['of', 'Private draft'];
  const views = p.week.reduce((a, b) => a + b, 0);
  return `<main class="pub acc pgx pgho">${thumb}<div><p class="pgs ${cls}">${words}</p><h1 tabindex="-1">${esc(S.name || S.job)}</h1><p class="sub2">${ROLE[c.role][1]}</p>${c.role === 'editor' ? `<div class="pgb"><button class="rb" data-a="resume">Edit the page</button>${p.changed || !p.live ? (c.ask ? `<button class="rb w" data-pgx="unask">Take the question back</button>` : `<button class="rb w" data-pgx="ask">Ask for a yes</button>`) : ''}</div>` : c.role === 'reviewer' && !c.ask ? `<div class="pgb"><button class="rb" data-pgx="see:${c.id}">See the draft</button></div>` : ''}${c.role === 'reviewer' && c.ask ? askCard({ ask: c.ask, id: c.id }, true, `<button class="rb w" data-pgx="yes">Put it online</button>`) : ''}${p.live ? `<button class="pgnum" data-a="stats"><b>${num(views)}</b><span>${views === 1 ? 'visit' : 'visits'} in 7 days</span><em>See the numbers</em></button>` : ''}</div></main>`;
};
/** For a manager, the question is on the usual home screen. */
export const askHome = (): string =>
  S.care?.ask && runs(S.care.role)
    ? askCard(
        { ask: S.care.ask, id: S.care.id },
        true,
        '<button class="rb w" data-pgx="yes">Put it online</button>',
      )
    : '';

/** An editor is done: saved, and the others are asked. */
export const askYes = async (off = false): Promise<void> => {
  try {
    if (!off) await push();
    await api('POST', '/api/care/ask', { id: S.care!.id, off });
    took(await api('GET', '/api/me'));
    go('home');
    say(off ? 'Taken back' : 'Asked. It goes online when somebody says yes.');
  } catch (e) {
    say((e as Trouble).message);
  }
};
const share = async (url: string, title: string): Promise<void> => {
  try {
    if (navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({ title, url });
    else {
      await navigator.clipboard.writeText(url);
      say('Link copied');
    }
  } catch (e) {
    if ((e as Error).name !== 'AbortError') prompt('Copy this link', url);
  }
};
const post = (what: string, b: object): Promise<any> => api('POST', '/api/care/' + what, b);
const fail = (x: Trouble): void => say(x.message);
const team = (o: Team): void => {
  S.team = { ...S.team, ...o };
  if (S.step === 'page1') draw(null);
};
const keep = (o: Pages): Pages => {
  take(o);
  if (S.step === 'page1') draw(null);
  return o;
};
/** What a button on these screens does. */
const DO: Record<string, (id: string) => unknown> = {
  back: () => work('', '?in=pages'),
  add() {
    S.pgadd = true;
    draw(null);
    $('#pga')?.focus();
  },
  noadd() {
    S.pgadd = false;
    draw(null);
  },
  open(id) {
    S.pgo = id;
    S.pgall = false;
    S.team = null;
    go('page1');
  },
  work: (id) => work(S.pages!.pages.find((x) => x.id === id)!.mine ? '' : id),
  see(id) {
    if (S.care?.id !== id) {
      try {
        sessionStorage.setItem('canopy-see', '1');
      } catch {}
      return work(S.pages?.pages.find((x) => x.id === id)?.mine ? '' : id);
    }
    look();
  },
  in(k) {
    S.fold = S.fold === k ? '' : k;
    S.sel = [];
    draw(null);
  },
  many() {
    S.many = true;
    S.sel = [];
    S.pgp = '';
    draw(null);
  },
  none() {
    S.many = false;
    S.sel = [];
    S.pgp = '';
    draw(null);
  },
  all() {
    S.pgall = true;
    draw(null);
  },
  style: () => panel('style'),
  fold: () => panel('fold'),
  team: () => panel('team'),
  away: () => shelf(S.sel, true),
  back1: () => shelf(S.sel, false),
  away1: (id) => shelf([id], true),
  back2: (id) => shelf([id], false),
  keep: (id) => post('keep', { id }).then((o) => (keep(o), say('Kept. It can go online now.'))),
  start: (id) => post('key', { id, role: 'start' }).then((o) => (team(o), share(o.url, 'Start your page'))),
  give(id) {
    const x = S.pages!.pages.find((p) => p.id === id)!;
    if (confirm(`Whoever opens this link first owns ${x.name}. Make the link?`))
      return post('key', { id, role: 'owner' }).then((o) => (team(o), share(o.url, x.name + ' is yours')));
    return null;
  },
  unkey: (code) => post('unkey', { id: S.pgo, code }).then((o) => (team(o), say('Closed'))),
  drop(user) {
    const p = S.team!.people.find((x) => x.id === user)!;
    if (!confirm(`Take ${p.name} off this page?`)) return null;
    return post('leave', { id: S.pgo, user }).then(team);
  },
  leave(id) {
    if (!confirm('Stop looking after this page?')) return null;
    return post('leave', { id }).then((o) => (go('pages'), take(o)));
  },
  norep: (id) => post('report', { id, off: true }).then((o) => (team(o), say('The report is closed'))),
  ask: () => askYes(),
  unask: () => askYes(true),
  async yes() {
    if ((S.page!.draft.extra || []).some((b) => b.lock) && !S.page!.draft.pin)
      throw Error('A private part has no code yet. Ask the editor to add one.');
    took(await api('POST', '/api/publish', { rev: S.page!.rev }));
    draw(null);
    say('The page is online');
  },
};
const panel = (k: 'style' | 'fold' | 'team'): void => {
  S.pgp = S.pgp === k ? '' : k;
  draw(null);
};
const shelf = async (ids: string[], away: boolean): Promise<void> => {
  if (
    away &&
    !confirm(`${ids.length === 1 ? 'This page goes' : 'These pages go'} offline. Nothing is lost. Go on?`)
  )
    return;
  const o = await post('shelf', { ids, away });
  S.fold = '';
  S.many = false;
  S.sel = [];
  keep(o);
  say(away ? 'Put away' : 'Back online as before');
};
/** The draft as visitors would see it, for somebody who only looks. */
export const look = (): void => {
  load(S.page!.draft);
  go('draft');
  S.pub = true;
  front();
};

app.addEventListener('click', (e) => {
  const b = el(e).closest<HTMLElement>('[data-pgx]');
  if (!b) return;
  const v = b.dataset.pgx!;
  const i = v.indexOf(':');
  void (async () => {
    try {
      await DO[i < 0 ? v : v.slice(0, i)]?.(i < 0 ? '' : v.slice(i + 1));
    } catch (x) {
      fail(x as Trouble);
    }
  })();
});
app.addEventListener('input', (e) => {
  const i = el(e) as HTMLInputElement;
  if (i.id === 'pgq') {
    S.pgq = i.value;
    patch($('.pgl')!, shown().map(row).join('') || '<p class="hint">Nothing here.</p>');
  }
});
app.addEventListener('change', (e) => {
  const i = el(e) as HTMLInputElement;
  if (i.dataset.sl) {
    S.sel = $$('[data-sl]:checked').map((x) => x.dataset.sl!);
    draw(null);
  } else if (i.dataset.rl) {
    post('role', { id: S.pgo, user: i.dataset.rl, role: i.value }).then(
      (o) => (team(o), say('Changed')),
      fail,
    );
  }
});
const val = (s: string): string => $<HTMLInputElement>(s)?.value.trim() || '';
const on = (s: string): boolean => !!$<HTMLInputElement>(s)?.checked;
const FORM: Record<string, [err: string, run: (f: HTMLElement) => Promise<unknown>]> = {
  pgf: [
    '#pgx1',
    async () => {
      const o = await post('new', {
        name: val('#pga'),
        job: val('#pgj'),
        folder: val('#pgd'),
        from: val('#pgs'),
        demo: on('#pgt'),
      });
      S.pgadd = false;
      take(o);
      DO.open!(o.made);
    },
  ],
  pfo: ['', async () => (take(await post('folder', { ids: S.sel, folder: val('#pfn') })), DO.none!(''))],
  pst: [
    '#psx',
    async () => {
      const from = val('#psf');
      const part = val('#ps3') as BlockKind | '';
      const own = S.pages!.pages.find((x) => x.mine)?.id;
      if (!on('#ps1') && !on('#ps2') && !part) throw Error('Choose what to copy.');
      let o: any = null;
      if (on('#ps1') || on('#ps2'))
        o = await post('push', { from, ids: S.sel, style: on('#ps1'), foot: on('#ps2'), live: on('#ps4') });
      if (part && own) o = await post('push', { from: own, ids: S.sel, part, live: on('#ps4') });
      take(o);
      DO.none!('');
      say(
        [
          o.now && `${many(o.now, 'page')} changed online`,
          o.wait && `${many(o.wait, 'page')} kept it as a change`,
        ]
          .filter(Boolean)
          .join(', ') + '.',
      );
    },
  ],
  pgk: [
    '#pgkx',
    async (f) => {
      const role = $<HTMLInputElement>('#pgk [name=role]:checked')!.value;
      const o = await post('key', f.dataset.how === 'one' ? { id: S.pgo, role } : { ids: S.sel, role });
      if (f.dataset.how === 'one') team(o);
      await share(o.url, 'Help with a page');
    },
  ],
  pgn: [
    '',
    async (f) => {
      const o = await post('no', { id: f.dataset.id, why: val('#pgy') });
      if (S.care) took(await api('GET', '/api/me'));
      S.pages = o;
      if (S.step === 'page1') void teamIn();
      draw(null);
      say('They see it under “What happened”');
    },
  ],
  pgr: ['#pgmx', async () => (team(await post('report', { id: S.pgo, mail: val('#pgm') })), say('Saved'))],
  pgw: [
    '',
    async () => (
      await post('foot', { id: S.pgo, t: val('#pgt1'), u: val('#pgu1') }),
      say('Saved. Publish the page to show it.')
    ),
  ],
  pge: [
    '#pgex',
    async () => {
      const o = await post('end', { id: S.pgo, name: val('#pgen') });
      go('pages');
      take(o);
      say('Deleted');
    },
  ],
};
app.addEventListener(
  'submit',
  (e) => {
    const f = el(e);
    const x = FORM[f.id];
    if (!x) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const b = f.querySelector<HTMLButtonElement>('button:not([type=button])');
    if (b?.disabled) return;
    if (b) b.disabled = true;
    void x[1](f)
      .catch((t: Trouble) => {
        const at = x[0] && $(x[0]);
        if (at) at.textContent = t.message;
        else say(t.message);
      })
      .finally(() => {
        if (b) b.disabled = false;
      });
  },
  true,
);
export const pageViews = { pages: list, page1: oneView } satisfies Partial<Record<Step, () => string>>;
export const pageActs = {
  pages() {
    if (FOR) return work('', '?in=pages');
    go('pages');
  },
};
