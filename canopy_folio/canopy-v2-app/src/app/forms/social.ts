/* The one box for where people can find you. */
import { CC, over } from '../../rules.ts';

import { I, netIcon, netName, svg } from '../icons.ts';
import { IDP } from '../views/publish.ts';
import {
  MODE,
  canPaste,
  head,
  host1,
  link,
  linked,
  nets,
  read,
  rowOf,
  type Contact,
  url,
  workSite,
} from '../nets.ts';
import { S, WEB } from '../state.ts';
import { esc } from '../dom.ts';
import { full, phoneOk, trade } from '../page.ts';
import { land } from '../search.ts';

const proveUI = () =>
  `<h2 id="st" tabindex="-1">Prove this website is yours</h2>${S.with.some((x) => x.id === 'google') ? `<p class="hint">Use a business email at ${esc(host1(S.links.web || '').replace(/:\d+$/, ''))}? Sign in with it and you are done.</p><div class="idp pvg"><button data-idp="google">${IDP.google}Use my business email</button></div><p class="or"><span>or use a code</span></p>` : ''}<p class="hint">Put this code anywhere on ${esc(host1(S.links.web || ''))}, then tap Check. Your page then says the website is verified.</p><div class="cpy2"><code>${esc(S.code || '…')}</code>${S.code ? `<button data-cp="${esc(S.code)}">Copy</button>` : ''}</div><p class="hint">You can also add it to your domain as a TXT record. You may remove it from the page afterwards.</p><p class="err" id="px1" role="alert"></p>`;

const day = (v: string) =>
  new Date(v + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

const moreForm = () =>
  `<h2 id="st" tabindex="-1">${S.mi < 0 ? 'Add a link' : 'Change this link'}</h2><label class="nf hr"><span>Address</span><input id="mu" inputmode="url" autocapitalize="off" autocomplete="off" spellcheck="false" maxlength="500" value="${esc(S.mu)}" placeholder="shop.com/my-book"></label><label class="nf hr"><span>What should the button say?</span><input id="mt" maxlength="40" autocapitalize="sentences" enterkeyhint="done" value="${esc(S.mt)}" placeholder="My new book"></label><label class="nf hr"><span>Last day it shows (optional)</span><input id="ml" type="date" value="${esc(S.ml)}"></label><p class="err" id="mx" role="alert"></p>`;

export const social = () => {
  if (S.mode === 'phone') {
    return phone();
  }
  if (S.mode === 'more') {
    return moreForm();
  }
  if (S.mode === 'prove') {
    return proveUI();
  }
  const m = MODE[S.mode] || ['', '@yourname', 'text'];
  return `<h2 id="st" tabindex="-1">${head()}</h2><div class="in"><input id="sb" aria-labelledby="st" aria-describedby="res" maxlength="200" autocomplete="${{ email: 'email', web: 'url', city: 'address-level2' }[S.mode] || 'off'}" autocapitalize="${S.mode === 'city' ? 'words' : 'off'}" spellcheck="false" inputmode="${m[2]}" enterkeyhint="done" value="${esc(S.box)}" placeholder="${m[1]}">${S.box ? `<button class="pst" data-a="clear" aria-label="Clear">${svg(I.x, 20)}</button>` : canPaste() ? `<button class="pst" data-a="paste" aria-label="Paste" >${svg(I.paste, 19)}<span>Paste</span></button>` : ''}</div><div id="res">${res()}</div>`;
};

const sees = () => nets().filter((n) => url(n, S.box.trim().startsWith('@') ? S.box : '@' + S.box.trim()));

export const res = () => {
  const r = read(S.box);
  if (r.t === 'name') {
    const l = sees();
    const k = S.nets ? l : [...new Set([...S.picks, ...l.slice(0, 6)])];
    return `<p class="hint">Tap every one that is yours.</p><div class="pks">${k.map((n) => `<button data-pk="${n}" aria-pressed="${S.picks.includes(n)}">${netIcon(n, 21)}${netName(n)}${S.picks.includes(n) ? svg(I.ok, 17, 2.8) : ''}</button>`).join('')}${S.nets ? '' : `<button data-a="nets">${svg(I.dots, 21, 3)}More</button>`}</div>`;
  }
  if (['link', 'email', 'city', 'phone'].includes(r.t)) {
    return `<div class="rws"><div class="rw"><i>${r.t === 'link' ? netIcon(r.n) : svg(I[{ email: 'mail', city: 'pin', phone: 'tel' }[r.t as Contact] as 'tel'], 23, 1.9)}</i><div><small>${r.t === 'link' ? netName(r.n) : { email: 'Email', city: 'City', phone: 'Phone number' }[r.t as Contact]}</small><b>${esc(r.v)}</b></div></div></div>`;
  }
  if (r.say) {
    return `<p class="hint" role="status">${esc(r.say)}</p>`;
  }
  if (S.mode) {
    return '';
  }
  const rows = [
    ...linked().map((n) => [
      n,
      netIcon(n),
      netName(n),
      n === 'web' ? S.links[n]!.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '') : tidy(n),
    ]),
    ...(phoneOk()
      ? [
          [
            'phone',
            svg(I.tel, 23, 1.9),
            S.call || S.wa
              ? [S.call ? 'Calls' : '', S.wa ? 'WhatsApp' : ''].filter(Boolean).join(' and ')
              : 'Phone, private',
            full(),
          ],
        ]
      : []),
    ...(S.email ? [['email', svg(I.mail, 23, 1.9), 'Email', S.email]] : []),
    ...(S.town ? [['city', svg(I.pin, 23, 1.9), 'City', S.town]] : []),
  ];
  const add = [
    ['web', 'Website', S.links.web],
    ['email', 'Email', S.email],
    ['city', 'City', S.town],
    ['phone', 'Phone', phoneOk()],
    ['more', 'Another link', !linked().length || S.more_.length >= 12],
  ].filter((a) => !a[2]);
  return `${rows.length ? `<div class="rws">${rows.map(([k, i, t, v]) => `<div class="rw"><i>${i}</i><div><small>${t}</small><b>${esc(v)}</b></div>${k === 'email' ? `<button class="vis" data-a="mail" aria-pressed="${S.mail}">${svg(S.mail ? I.eye : I.lock, 17)}${S.mail ? 'Shown' : 'Private'}</button>` : k === 'phone' ? '<button class="vis" data-m="phone">Edit</button>' : k === 'web' && S.user && WEB ? (S.page?.sure && S.links.web === S.page.draft.links.web ? `<span class="vis ok1">${svg(I.ok, 16, 3)}Verified</span>` : `<button class="vis" data-a="prove">Verify</button>`) : ''}<button class="x" data-x="${k}" aria-label="Remove ${esc(t)}">${svg(I.x, 20)}</button></div>`).join('')}</div>` : ''}${
    S.more_.length
      ? `<h3>Your links</h3>${rowOf(
          S.more_.map((m, i) => [
            m.t,
            S.page?.bad?.includes(m.t)
              ? 'Hidden: on a list of harmful websites'
              : over(m.until)
                ? 'Hidden: its last day has passed'
                : host1(m.u) + (m.until ? ', until ' + day(m.until) : ''),
            S.star === m.t ? 2 : 1,
            `data-mx="${i}"`,
          ]),
          'more_',
        )}<p class="hint">Drag to change the order. Tap the star to make one stand out.</p>`
      : ''
  }${
    linked().length
      ? ''
      : `<div class="tls">${nets()
          .slice(0, 3)
          .map((n) => `<button data-m="${n}"><i>${netIcon(n, 24)}</i>${netName(n)}</button>`)
          .join(
            '',
          )}${trade() && !phoneOk() ? `<button data-m="phone"><i>${svg(I.tel, 24, 1.9)}</i>Phone</button>` : `<button data-m="web"><i>${svg(I.globe, 24, 1.9)}</i>Website</button>`}</div>`
  }
${
  add.length
    ? `<div class="plus">${workSite() ? `<button data-a="worksite">${svg(I.plus, 17, 2.6)}${esc(workSite())}</button>` : ''}${add
        .filter((a) => linked().length || a[0] !== (trade() && !phoneOk() ? 'phone' : 'web'))
        .map(([k, t]) => `<button data-m="${k}">${svg(I.plus, 17, 2.6)}${t}</button>`)
        .join('')}</div>`
    : ''
}<label class="tg ms"><span><b>Messages on your page</b><small>Visitors write to you here. Your own details stay private.</small></span><input type="checkbox" role="switch" data-c="msg"${S.msg ? ' checked' : ''}></label>${S.msg && S.page ? `<label class="tg"><span><b>Say how fast I answer</b><small>${S.page.quick ? `Visitors see “Usually answers within ${S.page.quick}”` : 'It shows once you answered five messages. It is measured, so it is always true'}</small></span><input type="checkbox" role="switch" data-c="fast"${S.fast ? ' checked' : ''}></label>` : ''}`;
};

const tidy = (n: string) => {
  const v = S.links[n]!.trim();
  if (!/[/]/.test(v)) {
    return '@' + v.replace(/^@/, '');
  }
  try {
    const p =
      decodeURIComponent(new URL(link(n)).pathname)
        .split('/')
        .filter(Boolean)
        .pop() || '';
    return p ? '@' + p.replace(/^@/, '') : v;
  } catch {
    return v;
  }
};

/* the phone question: how, not just what */
const phone = () => {
  const none = !S.call && !S.wa;
  const op = (k: string, i: string, t: string, s: string, on: boolean) =>
    `<button class="op" data-o="${k}" aria-pressed="${on}"><i>${i}</i><span><b>${t}</b><small>${s}</small></span><u>${on ? svg(I.ok, 17, 3) : ''}</u></button>`;
  return `<h2 id="st" tabindex="-1">How should ${trade() ? 'customers' : 'people'} reach you?</h2><div class="in"><label class="cc"><b>+${CC[S.cc]}</b><select id="cc" aria-label="Country code">${Object.keys(
    CC,
  )
    .sort((a, b) => land(a).localeCompare(land(b)))
    .map((c) => `<option value="${c}"${c === S.cc ? ' selected' : ''}>${esc(land(c))} +${CC[c]}</option>`)
    .join(
      '',
    )}</select></label><input id="tel" type="tel" autocomplete="tel" inputmode="tel" enterkeyhint="done" maxlength="24" aria-label="Phone number" value="${esc(S.phone)}" placeholder="Phone number"></div><p class="err" id="te" role="alert"></p><div class="ops">${op('call', svg(I.tel, 23, 1.9), 'Calls', 'Your number shows on your page', S.call)}${op('wa', netIcon('whatsapp'), 'WhatsApp', 'Visitors see this number too', S.wa)}${op('none', svg(I.lock, 23, 1.9), 'Keep it private', 'Saved here, never on your page', none)}</div>`;
};
