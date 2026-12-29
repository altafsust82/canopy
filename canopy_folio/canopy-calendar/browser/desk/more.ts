/* Settings that came later: shared rooms, discount codes, meeting polls, signals to other software. */
import { E, icon } from '../shared/html.ts';
import { len, opts, type Desk } from './state.ts';

export const rooms = (K: Desk): string => {
  const { R } = K.S,
    users = (id: string) => R.types.filter((t) => t.needs.includes(id)).map((t) => t.name);
  return `<h2 tabindex="-1">Rooms and equipment</h2><p class="cd-p">Things your visits share. When all of one are in use, that time is not offered.</p>${R.things
    .map((x, i) => {
      const u = users(x.id);
      return `<div class="cd-k cd-thing"><label><span>Name</span><input data-r="things.${i}.name" maxlength="40" value="${E(x.name)}" placeholder="Treatment room"></label><button data-cut="things.${i}" aria-label="Remove ${E(x.name || 'this')}">${icon.x}</button><div class="cd-step"><span>How many</span><button data-step="things.${i}.count,-1"${x.count < 2 ? ' disabled' : ''} aria-label="One less">${icon.minus}</button><b>${x.count}</b><button data-step="things.${i}.count,1"${x.count > 98 ? ' disabled' : ''} aria-label="One more">${icon.plus}</button></div><p class="cd-h">${u.length ? 'Used by ' + E(u.join(', ')) : 'No visit uses it yet. Tick it on the visit, under More options.'}</p></div>`;
    })
    .join(
      '',
    )}${R.things.length < 20 ? `<button class="cd-add" data-new="things">${icon.plus}Add a room or a thing</button>` : ''}${R.staff.length ? '' : '<p class="cd-h">This matters once there is a team. Alone, you only ever have one visit at a time.</p>'}`;
};

export const codes = (K: Desk): string => {
  const { D, R } = K.S,
    kind = (t: string) => R.types.find((x) => x.id === t)?.name || 'Any visit';
  return `<h2 tabindex="-1">Discount codes</h2><p class="cd-p">A word anybody can type while booking. The price they see goes down, and you see which code they used.</p>${D.codes
    .map((x) => {
      const over = (x.most && x.used >= x.most) || (x.until && x.until < K.ymd(Date.now()));
      return `<div class="cd-pass cd-code${over ? ' done' : ''}"><span><code>${x.code}</code><small>${E(kind(x.type))}${x.once ? ', once each' : ''}${x.until ? ', until ' + K.dateText(x.until) : ''}</small><small>${x.most ? `Used ${x.used} of ${x.most}` : `Used ${x.used} ${x.used === 1 ? 'time' : 'times'}`}</small></span><em>${x.kind === '%' ? x.sum + '%' : E(K.price(x.sum))}<small>off</small></em><button data-uncode="${x.id}" aria-label="Remove ${x.code}">${icon.x}</button></div>`;
    })
    .join(
      '',
    )}<form data-f="newcode" class="cd-form"><h3>New code</h3><label><span>Code</span><input name="code" maxlength="20" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="SPRING10"></label><div class="cd-2"><label><span>Takes off</span><input name="sum" inputmode="decimal" maxlength="9" value="10"></label><label><span>In</span><select name="kind">${opts(
    [
      ['%', 'Percent'],
      ['-', R.money],
    ],
    '%',
  )}</select></label></div><label><span>For</span><select name="type">${opts([['', 'Any visit'], ...R.types.map((t): [string, string] => [t.id, t.name])], '')}</select></label><div class="cd-2"><label><span>Works how often?</span><input name="most" inputmode="numeric" maxlength="6" placeholder="No limit"></label><label><span>Until (optional)</span><input name="until" type="date" min="${K.ymd(Date.now())}"></label></div><label class="cd-tg"><span><b>Once for each person</b></span><input type="checkbox" role="switch" name="once"></label><p class="cd-err" role="alert"></p><button class="cd-btn w">Make the code</button></form>`;
};

/** The times picked for a new poll, as small buttons that take them away again. */
export const offered = (K: Desk): string =>
  K.S.offer.length
    ? K.S.offer
        .map(
          (t) =>
            `<button type="button" data-untime="${t}" aria-label="Remove ${K.short(t)}, ${K.clock(t)}">${K.short(t)}, ${K.clock(t)}${icon.x}</button>`,
        )
        .join('')
    : '<p class="cd-h">No times yet. Two or more are needed.</p>';
export const polls = (K: Desk): string => {
  const { D } = K.S,
    now = Date.now(),
    tomorrow = K.ymd(now + 864e5);
  return `<h2 tabindex="-1">Meeting polls</h2><p class="cd-p">Offer a few times to a group. Everybody ticks what suits, and you decide.</p>${D.polls
    .map((p) => {
      const most = Math.max(1, ...p.times.map((t) => t.who.length));
      return `<article class="cd-poll"><header><span><b>${E(p.title)}</b><small>${len(p.mins)}, ${p.people.length ? p.people.length + (p.people.length === 1 ? ' answer' : ' answers') : 'no answers yet'}</small></span><button data-unpoll="${p.id}" aria-label="Remove this poll">${icon.x}</button></header>${
        p.done
          ? `<p class="cd-won">${icon.ok}${E(K.title(p.done))}, ${K.clock(p.done)}</p>`
          : `<ul>${p.times
              .map(
                (t) =>
                  `<li${t.who.length === most ? ' class="top"' : ''}><span><b>${K.short(t.start)}, ${K.clock(t.start)}</b><i><s style="width:${p.people.length ? Math.round((t.who.length / p.people.length) * 100) : 0}%"></s></i><small>${t.who.length ? E(t.who.join(', ')) : 'Nobody yet'}${t.busy ? '. You are busy then' : ''}</small></span>${t.start > now && !t.busy ? `<button data-pick="${p.id},${t.start}">Choose</button>` : ''}</li>`,
              )
              .join('')}</ul>`
      }<div class="cd-feed"><code>${E(location.origin)}/cal/poll/${p.link}</code><button data-a="copy">Copy</button></div></article>`;
    })
    .join(
      '',
    )}<form data-f="newpoll" class="cd-form"><h3>New poll</h3><label><span>What is it about?</span><input name="title" maxlength="80" autocomplete="off" placeholder="Team planning"></label><div class="cd-2"><label><span>Takes</span><select name="mins">${opts(
    [15, 30, 45, 60, 90, 120, 180].map((m): [number, string] => [m, len(m)]),
    60,
  )}</select></label><label><span>Where, or a link</span><input name="note" maxlength="200" autocomplete="off"></label></div><div class="cd-3 cd-offer"><label><span>Day</span><input type="date" name="d" min="${K.ymd(now)}" value="${tomorrow}"></label><label><span>Time</span><input type="time" name="a" value="10:00"></label><button type="button" class="cd-btn w" data-a="offer">${icon.plus}Add time</button></div><div class="cd-times">${offered(K)}</div><p class="cd-err" role="alert"></p><button class="cd-btn">Make the poll</button></form>`;
};

export const signals = (K: Desk): string => {
  const { D } = K.S;
  return `<h2 tabindex="-1">Signals to other software</h2><p class="cd-p">Tells another program when somebody books, moves, cancels, stops halfway or joins the waiting list, and a day before each visit. Slack, Discord and Microsoft Teams show it as a line of text. With Zapier or Make you can turn it into an email or a row in a sheet. What does not arrive is sent again.</p>${D.hooks
    .map(
      (h) =>
        `<div class="cd-hook"><div class="cd-lk${h.err ? ' bad' : ''}"><i aria-hidden="true"></i><span><b>${E(new URL(h.url).host)}</b><small>${h.err ? E(h.err) + ' We try again.' : h.ok ? 'Last sent ' + K.short(h.ok) + ', ' + K.clock(h.ok) : 'Nothing sent yet'}</small></span><button data-unhook="${h.id}" aria-label="Remove ${E(new URL(h.url).host)}">${icon.x}</button></div><div class="cd-ac cd-soft"><button data-tryhook="${h.id}">Send a test</button></div><details><summary>For a developer</summary><p class="cd-h">Each signal is signed. X-Canopy-Signature is sha256= and the HMAC of the time, a dot and the body, with this secret:</p><div class="cd-feed"><code>${h.secret}</code><button data-a="copy">Copy</button></div></details></div>`,
    )
    .join(
      '',
    )}${D.hooks.length < 5 ? `<form data-f="hook" class="cd-form"><label><span>Address of the other program</span><input name="url" inputmode="url" autocapitalize="off" autocomplete="off" spellcheck="false" maxlength="600" placeholder="https://hooks.slack.com/…"></label><p class="cd-h">It receives names and contact details of people who book. Only use a program you trust.</p><p class="cd-err" role="alert"></p><button class="cd-btn w">Add this address</button></form>` : ''}`;
};

/** On the page of one person: their own desk. */
export const signIn = (K: Desk, id: string, name: string): string => {
  const { D } = K.S,
    n = (k: string) => D.crew.find((x) => x.person === id && x.kind === k)?.n || 0,
    who = E(name || 'this person'),
    link = D.made?.includes('/cal/team#') ? D.made : '';
  return `<h2>Their own desk</h2><p class="cd-p">${who} sees only their own visits, can block their own time and mark who came. Not your numbers, clients or settings.</p>${
    link
      ? `<div class="cd-feed"><code>${E(link)}</code><button data-a="copy">Copy</button></div><p class="cd-h">Send it only to ${who}. It works once, within 7 days, and is shown only now.</p>`
      : `<p class="cd-h">${n('in') ? `Signed in on ${n('in')} ${n('in') === 1 ? 'device' : 'devices'}.` : n('invite') ? 'Invited, not opened yet.' : 'Not invited yet.'}</p>`
  }<div class="cd-ac cd-soft"><button data-invite="${id}">${n('in') ? 'Invite another device' : 'Make an invitation'}</button>${n('in') || n('invite') ? `<button data-signout="${id}">Sign them out</button>` : ''}</div>`;
};
