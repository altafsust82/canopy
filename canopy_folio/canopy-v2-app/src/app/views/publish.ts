/* Screens: publish, account and what comes right after. */
import type { Step } from '../types.ts';
import { BACK, head, I, petals, svg } from '../icons.ts';
import { QS } from '../share/poster.ts';
import { S, WEB } from '../state.ts';
import { esc } from '../dom.ts';
import { hlink } from '../address.ts';
import { kind, looks, page } from '../page.ts';
import { checkList } from '../next.ts';
import { nameBox, pic } from '../frame.ts';
import { shell } from '../sheet.ts';
import { canKey, stepTwo } from '../locks.ts';
import { handy, meet } from '../hand.ts';

export const publishViews = {
  publish() {
    return shell(
      `<div class="pbl"><h1 tabindex="-1">${S.page?.live ? (S.page.changed ? 'Publish your changes?' : 'Who can see your page') : 'Ready to publish?'}</h1>${S.page?.live ? `<p class="lnk"><a href="${esc(S.page.url)}">${esc(S.page.url.replace(/^https?:\/\//, ''))}</a></p>` : ''}
<div class="two${S.photo ? '' : ' nologo'}">${pic(true)}${nameBox()}</div><p class="err" id="en" role="alert"></p>${WEB && !S.page?.slug ? `<label class="nf at"><span>Your @name and link</span><i>@</i><input id="hn" maxlength="40" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" value="${esc(S.handle || S.idea)}"></label><p class="hint" id="hl">${hlink()}</p>` : ''}
<div id="chk">${checkList()}</div><label class="tg${S.adult ? ' dim' : ''}"><span><b>List me in the directory</b><small>${S.adult ? 'Pages for adults are not listed.' : 'People and AI assistants can find you there.'}</small></span><input type="checkbox" role="switch" data-c="list"${S.list && !S.adult ? ' checked' : ''}${S.adult ? ' disabled' : ''}></label><label class="tg"><span><b>Only for adults</b><small>Visitors say they are 18 or older first.</small></span><input type="checkbox" role="switch" data-c="adult"${S.adult ? ' checked' : ''}></label>${S.page?.live ? `<button class="txt off" data-a="off">Take my page offline</button>` : ''}</div>`,
      `<button class="btn" data-a="send">${S.page?.live ? 'Publish changes' : 'Publish'}</button><p class="note">${S.page?.live ? 'Then you see your page as visitors do.' : `${svg(I.lock, 17)}Private until you tap Publish`}</p>${S.page && (!S.page.live || S.page.changed) ? '<button class="txt" data-a="rooms">Show it to someone first</button>' : ''}`,
    );
  },
  done() {
    return `<div class="fan" aria-hidden="true">${petals('#ffffff')}</div><header class="bar">${BACK}<span></span></header><main class="pub fin"><h1 tabindex="-1">${S.page?.live ? 'You’re live' : 'Ready to go live'}</h1><div class="fc">${page(looks()[S.look]!, S.job, 'cardy', 0, 'div', '', looks()[S.look] === 'photo' ? '1' : '').replace('data-look', 'data-live="1" data-look')}</div>${S.page?.live ? `<div class="url on"><a href="${esc(S.page.url)}" target="_blank" rel="noopener">${esc(S.page.url.replace(/^https?:\/\//, ''))}</a><button data-a="copy">Copy</button></div><div class="u2"><button data-a="share">${svg(I.share, 21, 1.9)}Share</button><button data-a="code">${svg(I.qr, 21, 1.9)}QR code</button><button data-a="rename">${svg(I.link, 21, 1.9)}Change link</button></div>${/\/\/(localhost|127\.)/.test(S.base) ? '<p>This Canopy runs on your computer, so the link opens only here for now.</p>' : /^http:\/\/\d/.test(S.base) ? '<p>This link works on your own network for now.</p>' : ''}${/(^|[/.])start\.page(\/|$)/i.test(S.bu || '') ? `<p class="lst"><b>One last step.</b> Open your Start Page in Buffer. If its moving tool lets you set a new address, paste this link. Then change it in your profiles too.</p>` : ''}` : '<p>This copy was opened as a file, so it cannot publish. Your page is saved on this device. Start Canopy and open it at localhost:4321 to publish.</p>'}</main>
<div class="end"><button class="btn w" data-a="${S.line || S.work.length ? 'home' : 'next'}">${S.line || S.work.length ? 'Done' : kind() === 'business' ? 'Next: about your business' : 'Next: a line about you'}</button></div>`;
  },
  account() {
    const up = S.acc === 'up';
    const pub = S.after === 'publish';
    const fo = S.after === 'follow' && S.follow;
    const vote = S.after === 'ideas';
    const x = S.ticket
      ? stepTwo()
      : `<h1 tabindex="-1">${fo ? 'Follow @' + esc(fo) : vote && up ? 'Vote for an idea' : up ? (pub ? 'Save it and go live' : 'Make an account') : 'Welcome back'}</h1><p class="sub2">${fo ? 'Following needs a free Canopy account.' : vote ? 'Voting needs a free Canopy account, so everybody has one vote.' : up ? 'So you can change your page from any device.' : 'Sign in to open your page.'}</p>
${S.with.length ? `<div class="idp">${S.with.map((x) => `<button data-idp="${esc(x.id)}">${IDP[x.id] || ''}Continue with ${esc(x.name)}</button>`).join('')}</div><p class="or"><span>or use email</span></p>` : ''}
<form id="af" novalidate><label class="nf"><span>Email</span><input id="ae" type="email" name="email" autocomplete="username" inputmode="email" autocapitalize="off" spellcheck="false" maxlength="200" value="${esc(S.login ?? S.email)}"></label><label class="nf pw"><span>Password${up ? ', 8 characters or more' : ''}</span><input id="ap" type="password" name="password" autocomplete="${up ? 'new' : 'current'}-password" maxlength="200"><button type="button" data-a="peek" aria-pressed="false">Show</button></label><p class="err" id="ax" role="alert">${esc(S.word)}</p><button class="btn">${up ? (pub ? 'Create account and publish' : 'Create account') : pub ? 'Sign in and publish' : 'Sign in'}</button></form>
${!up && canKey() ? `<button class="pkb" data-a="keyin">${svg(I.lock, 20, 2)}Use a passkey</button>` : ''}<button class="txt" data-a="flip">${up ? 'I already have an account' : 'I am new here'}</button>`;
    return pub && S.job
      ? shell(`<div class="pbl acc">${x}</div>`, '')
      : `<header class="bar">${BACK}<span></span></header><main class="pub acc">${x}</main>`;
  },
  which() {
    const d = S.page!.draft;
    return `<header class="bar"><span></span></header><main class="pub acc"><h1 tabindex="-1">You already have a page</h1><p class="sub2">Your account has one page. Which one do you want to keep working on?</p><div class="ops"><button class="op" data-a="old"><span><b>${esc(d.name || d.job)}</b><small>${esc(d.job)}, ${S.page!.live ? 'online now' : 'saved in your account'}</small></span>${svg(I.go)}</button><button class="op" data-a="new"><span><b>${esc(S.name || S.job)}</b><small>${esc(S.job)}, just made on this device</small></span>${svg(I.go)}</button></div><p class="hint">${S.page!.live ? 'The page that is online does not change until you publish.' : 'The one you do not choose is replaced.'}</p></main>`;
  },
  meet,
  rename() {
    return `<header class="bar">${BACK}<span></span></header><main class="pub acc"><h1 tabindex="-1">Change your @name</h1><p class="sub2">It is also your link. The old link will still lead here.</p><form id="sf" novalidate><label class="nf"><span>${esc(S.base.replace(/^https?:\/\//, ''))}/</span><input id="s1" autocapitalize="off" autocomplete="off" spellcheck="false" maxlength="40" value="${esc(S.page!.slug)}"></label><p class="err" id="sx" role="alert"></p><button class="btn">Save link</button></form></main>`;
  },
  code() {
    const l = /\/\/(localhost|127\.|10\.|192\.168\.|172\.)/.test(S.page!.url);
    return `${head()}<main class="pub cod"><h1 tabindex="-1">Your code</h1><div class="qrw"><div class="flp"><img id="qi" data-hold alt="QR code for ${esc(S.page!.url)}"><div class="bk" aria-hidden="true">${page(looks()[S.look]!, S.job, 'cardy', 0, 'div', '', looks()[S.look] === 'photo' ? '1' : '').replace('data-look', 'data-live="1" data-look')}</div></div></div><button class="txt trn" data-a="flip2" aria-pressed="false">${svg('M4.500 12a7.500 7.500 0 0 1 13-5.100L20 9.500M20 4.500v5h-5M19.500 12a7.500 7.500 0 0 1-13 5.100L4 14.500M4 19.500v-5h5', 19, 2)}Turn over</button><div class="sw" role="group" aria-label="Colour">${QS.map((q, i) => `<button data-q="${i}" aria-pressed="${S.qs === i}" aria-label="${q[0]}" style="--a:${q[1]()[0]};--b:${q[1]()[1]}"><i></i></button>`).join('')}</div>${l ? '<p class="loc">This code opens only on your own network for now. Make a new one once Canopy is online, before you print.</p>' : ''}<details class="nfc hdd"><summary>Use a tap card or sticker</summary><p>A blank NFC tag opens your page when somebody taps it with a phone.</p>${'NDEFReader' in window ? `<button class="btn w" data-a="nfc">Write my link to a tag</button>` : `<p>On iPhone, copy your link, then write it to the tag with a free NFC writer app from the App Store.</p><button class="btn w" data-a="copy">Copy my link</button>`}</details>${handy()}</main><div class="end"><button class="btn w" data-a="saveqr">Save picture</button></div>`;
  },
} satisfies Partial<Record<Step, () => string>>;

export const IDP: Record<string, string> = {
  google:
    '<svg viewBox="0 0 48 48" width="22" height="22" aria-hidden="true"><path fill="#EA4335" d="M24 9.500c3.540 0 6.710 1.220 9.210 3.600l6.850-6.850C35.900 2.380 30.470 0 24 0 14.620 0 6.510 5.380 2.560 13.220l7.980 6.190C12.430 13.720 17.740 9.500 24 9.500z"/><path fill="#4285F4" d="M46.980 24.550c0-1.570-.15-3.090-.38-4.550H24v9.020h12.940c-.58 2.960-2.260 5.480-4.780 7.180l7.730 6c4.510-4.180 7.090-10.360 7.090-17.650z"/><path fill="#FBBC05" d="M10.530 28.590c-.48-1.450-.76-2.990-.76-4.590s.27-3.140.76-4.590l-7.980-6.190C.92 16.460 0 20.120 0 24c0 3.880.92 7.540 2.560 10.780l7.970-6.190z"/><path fill="#34A853" d="M24 48c6.480 0 11.930-2.130 15.890-5.810l-7.730-6c-2.150 1.450-4.920 2.300-8.160 2.300-6.260 0-11.570-4.220-13.470-9.910l-7.980 6.190C6.510 42.620 14.620 48 24 48z"/></svg>',
  microsoft:
    '<svg viewBox="0 0 21 21" width="20" height="20" aria-hidden="true"><path fill="#f25022" d="M0 0h10v10H0z"/><path fill="#7fba00" d="M11 0h10v10H11z"/><path fill="#00a4ef" d="M0 11h10v10H0z"/><path fill="#ffb900" d="M11 11h10v10H11z"/></svg>',
};
