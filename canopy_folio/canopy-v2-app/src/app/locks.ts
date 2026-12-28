/* More locks on an account: a code from an app on the phone after the password, and passkeys. */
import type { Who } from './types.ts';
import { CanopyQR } from '../qr.ts';
import { $, esc, type Trouble } from './dom.ts';
import { S } from './state.ts';
import { I, petals, svg } from './icons.ts';
import { api, took } from './api.ts';
import { draw } from './draw.ts';
import { signed } from './ask.ts';
import { say } from './say.ts';

/** Passkeys belong to an address with a name, over a safe connection. A number such as 192.168.1.4 cannot have them. */
export const canKey = (): boolean =>
  typeof PublicKeyCredential === 'function' && isSecureContext && !/^[\d.]+$|:/.test(location.hostname);

const text = (b: ArrayBuffer | null): string => {
  let s = '';
  for (const x of new Uint8Array(b || new ArrayBuffer(0))) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const bytes = (s: string) =>
  Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const question = async () => bytes((await api('POST', '/api/passkey/ask', {})).challenge);
/** Closing the window of the phone is an answer too, not an error. */
const said = (e: unknown, x?: HTMLElement | null) => {
  const t = e as Trouble;
  if (t.name === 'NotAllowedError' || t.name === 'AbortError') return;
  const w = t.name === 'InvalidStateError' ? 'This device has a passkey for Canopy already.' : t.message;
  if (x) x.textContent = w;
  else say(w);
};

export const lockActs = {
  /* a finger or a face instead of the password */
  async keyin() {
    const x = $('#ax');
    try {
      const c = (await navigator.credentials.get({
        publicKey: { challenge: await question(), userVerification: 'required' },
      })) as PublicKeyCredential | null;
      if (!c) return;
      const r = c.response as AuthenticatorAssertionResponse;
      took(
        await api('POST', '/api/passkey/in', {
          id: c.id,
          client: text(r.clientDataJSON),
          auth: text(r.authenticatorData),
          sig: text(r.signature),
        }),
      );
      S.word = '';
      await signed();
    } catch (e) {
      said(e, x);
    }
  },
  spare() {
    S.spare = !S.spare;
    draw();
    $('#tc')?.focus();
  },
  again1() {
    S.ticket = '';
    S.spare = false;
    draw();
  },
  saved8() {
    S.lock = null;
    draw();
    say('The second step is on');
  },
  async copy8() {
    try {
      await navigator.clipboard.writeText(S.lock!.spares!.join('\n'));
      say('Copied. Keep them somewhere that is not this phone');
    } catch {
      say('Press and hold the codes to copy them.');
    }
  },
  nolock() {
    S.lock = null;
    draw();
  },
};

/** Forms about locks. False means that the form is not one of these. */
export const lockForm = async (id: string, by = ''): Promise<boolean> => {
  const v = (s: string) => $(s)?.value || '';
  if (id === 'tf') {
    try {
      const o = took(
        await api('POST', '/api/step', { ticket: S.ticket, code: v('#tc'), trust: !!$('#tt')?.checked }),
      ) as Who & { spare: number };
      const used = S.spare;
      S.ticket = S.word = '';
      S.spare = false;
      await signed();
      if (used) say(o.spare ? `${o.spare} spare codes left` : 'That was your last spare code. Make new ones');
    } catch (e) {
      if ((e as Trouble).at !== 'again') throw e;
      S.ticket = '';
      S.word = (e as Trouble).message;
      draw();
    }
    return true;
  }
  if (id === 'l1') {
    S.lock = await api('POST', '/api/steps/begin', { password: v('#lp') });
    draw();
    $('#lc')?.focus({ preventScroll: true });
    return true;
  }
  if (id === 'l2') {
    const o = took(
      await api('POST', by === 'off' ? '/api/steps/off' : S.lock ? '/api/steps/on' : '/api/steps/spare', {
        code: v('#lc'),
      }),
    ) as Who & { spares?: string[] };
    S.lock = o.spares ? { spares: o.spares } : null;
    draw();
    say(o.spares ? 'Save these codes now' : 'The second step is off');
    return true;
  }
  if (id === 'l3') {
    try {
      const u = S.user!;
      const c = (await navigator.credentials.create({
        publicKey: {
          challenge: await question(),
          rp: { name: 'Canopy' },
          user: { id: new TextEncoder().encode(u.id), name: u.email, displayName: S.name || u.email },
          pubKeyCredParams: [-7, -8, -257].map((alg) => ({ alg, type: 'public-key' as const })),
          excludeCredentials: u.keys.map((k) => ({ id: bytes(k.id), type: 'public-key' as const })),
          authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
        },
      })) as PublicKeyCredential | null;
      if (!c) return true;
      const r = c.response as AuthenticatorAttestationResponse;
      took(
        await api('POST', '/api/passkey/add', {
          password: v('#kp'),
          id: c.id,
          client: text(r.clientDataJSON),
          auth: text(r.getAuthenticatorData()),
          key: text(r.getPublicKey()),
        }),
      );
      draw();
      say('Next time, sign in with this device');
    } catch (e) {
      if ((e as Trouble).code) throw e;
      said(e, $('#kx'));
    }
    return true;
  }
  return false;
};

export const dropKey = async (id: string) => {
  try {
    took(await api('POST', '/api/passkey/drop', { id }));
    draw();
    say('Passkey removed. Delete it on that device too.');
  } catch (e) {
    said(e);
  }
};

/* ---- what they look like ---- */

const KEY = 'M7.500 15.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM11 12h9.500v3M17 12v2.500';

const qr = (t: string): string => {
  const g = CanopyQR(t);
  if (!g) return '';
  const n = g.length;
  const d = g.flatMap((r, y) => r.map((v, x) => (v ? `M${x} ${y}h1v1h-1z` : ''))).join('');
  return `<svg class="tqr" viewBox="-3 -3 ${n + 6} ${n + 6}" role="img" aria-label="Code for your authenticator app" shape-rendering="crispEdges"><path fill="#180b12" d="${d}"/></svg>`;
};
const six = (id: string, words: string) =>
  `<label class="six"><span>${words}</span><input id="${id}" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxlength="6" spellcheck="false"><i aria-hidden="true">${'<b></b>'.repeat(6)}</i></label>`;
const pass = (id: string) =>
  S.user!.password
    ? `<label class="nf"><span>Your password</span><input id="${id}" type="password" autocomplete="current-password" maxlength="200"></label>`
    : '';

/** The second step of signing in. */
export const stepTwo = (): string =>
  `<div class="lkp" aria-hidden="true">${petals('#b3124f')}</div><h1 tabindex="-1">${S.spare ? 'Use a spare code' : 'Now the code from your phone'}</h1><p class="sub2" id="tch">${S.spare ? 'One of the eight you saved. Each works once.' : 'Open your authenticator app and type the six numbers for Canopy.'}</p>
<form id="tf" novalidate>${
    S.spare
      ? `<label class="nf"><span>Spare code</span><input id="tc" autocapitalize="off" autocomplete="off" spellcheck="false" maxlength="12"></label>`
      : six('tc', 'Six numbers')
  }<p class="err" id="ax" role="alert">${esc(S.word)}</p><label class="tru"><input type="checkbox" id="tt"><i>${svg(I.ok, 16, 3)}</i>Trust this device for 30 days</label><button class="btn">Sign in</button></form>
<button class="txt" data-a="spare">${S.spare ? 'Use the code from my phone' : 'Use a spare code instead'}</button>${
    S.spare
      ? ''
      : `<div class="los"><b>${svg(KEY, 22, 2)}Lost your phone?</b><p>The eight spare codes you saved each work once. Nobody at Canopy can see them.</p></div>`
  }<button class="txt" data-a="again1">Start again</button>`;

const opened = (l: { url?: string; secret?: string; spares?: string[] }): string =>
  l.spares
    ? `<div class="lkx"><h3>Your eight spare codes</h3><p>Each works once when your phone is not there. You see them only now, so save them.</p><ul class="cds8">${l.spares.map((c) => `<li>${esc(c.slice(0, 4))} ${esc(c.slice(4))}</li>`).join('')}</ul><div class="two2"><button class="btn w" data-a="copy8">Copy them</button><button class="btn" data-a="saved8">I saved them</button></div></div>`
    : `<form id="l2" class="lkx" novalidate><h3>Scan this with an authenticator app</h3><p>Any of them works: the one in your phone’s passwords, Google Authenticator, Microsoft Authenticator.</p>${qr(l.url!)}<p class="key1">On this phone? <a href="${esc(l.url)}">Open it in the app</a>, or type this key:<br><b>${esc(l.secret!.replace(/(.{4})/g, '$1 ').trim())}</b></p>${six('lc', 'Then type the six numbers it shows')}<p class="err" id="lch" role="alert"></p><button class="btn">Switch it on</button><button type="button" class="txt" data-a="nolock">Not now</button></form>`;

/** The part of My account about locks. */
export const locks = (): string => {
  const u = S.user!;
  const keys = u.keys || [];
  return `<h2>Extra locks</h2>
<details class="lkd"${S.lock ? ' open' : ''}><summary><span>A code from your phone<small>${u.steps ? 'On. Asked after your password' : 'Off. Stops somebody who knows your password'}</small></span></summary>${
    S.lock
      ? opened(S.lock)
      : u.steps
        ? `<form id="l2" novalidate><p class="hint">To change this, type the code your app shows now, or a spare code.</p><label class="nf"><span>Code</span><input id="lc" autocapitalize="off" autocomplete="one-time-code" spellcheck="false" maxlength="12"></label><p class="err" role="alert"></p><button class="btn w" value="new">Make new spare codes</button><button class="txt" value="off">Switch the second step off</button></form>`
        : `<form id="l1" novalidate><p class="hint">After your password, Canopy also asks for six numbers from an app on your phone.</p>${pass('lp')}<p class="err" role="alert"></p><button class="btn w">Set it up</button></form>`
  }</details>
<details class="lkd"><summary><span>Passkeys<small>${keys.length ? (keys.length === 1 ? '1 device' : keys.length + ' devices') : 'Sign in with a finger, a face or your phone’s code'}</small></span></summary>${
    keys.length
      ? `<ul class="pkl">${keys.map((k) => `<li><span><b>${esc(k.name)}</b><small>Added ${new Date(k.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</small></span><button data-pkd="${esc(k.id)}" aria-label="Remove the passkey of ${esc(k.name)}">${svg(I.x, 18, 2.4)}</button></li>`).join('')}</ul>`
      : ''
  }${
    canKey()
      ? `<form id="l3" novalidate>${pass('kp')}<p class="err" id="kx" role="alert"></p><button class="btn w">Add this device</button></form>`
      : '<p class="hint" style="margin-bottom:18px">Passkeys need a safe address with a name. They work here once Canopy is online, or on this computer at localhost.</p>'
  }</details>`;
};
