/* Settings about messages, card payments and gift cards. */
import { E, icon } from '../shared/html.ts';
import { opts, toggle, type Desk } from './state.ts';

type Where = 'off' | 'app' | 'own';
/* what each mail service calls its server, and where its password for other programs is made */
export const BOXES: Record<string, { host: string; port: number; how: string }> = {
  Gmail: {
    ...{ host: 'smtp.gmail.com', port: 465 },
    how: 'Your normal password does not work here. Switch on 2-Step Verification in your Google account, then make an “App password” and paste its 16 letters.',
  },
  iCloud: {
    ...{ host: 'smtp.mail.me.com', port: 587 },
    how: 'Your normal password does not work here. On account.apple.com, open Sign-In and Security, then App-Specific Passwords.',
  },
  Yahoo: {
    ...{ host: 'smtp.mail.yahoo.com', port: 465 },
    how: 'Your normal password does not work here. In Yahoo, open Account Security, then “Generate app password”.',
  },
  Other: {
    ...{ host: '', port: 465 },
    how: 'Your mail provider has these under “outgoing mail” or “SMTP”. Outlook.com no longer accepts a password here, and Microsoft 365 is ending it.',
  },
};
/* where the clients have their numbers */
const LANDS: [string, string][] = [
  ['1', 'Canada and USA, +1'],
  ['44', 'United Kingdom, +44'],
  ['353', 'Ireland, +353'],
  ['61', 'Australia, +61'],
  ['64', 'New Zealand, +64'],
  ['33', 'France, +33'],
  ['32', 'Belgium, +32'],
  ['41', 'Switzerland, +41'],
  ['49', 'Germany, +49'],
  ['43', 'Austria, +43'],
  ['31', 'Netherlands, +31'],
  ['34', 'Spain, +34'],
  ['351', 'Portugal, +351'],
  ['39', 'Italy, +39'],
  ['46', 'Sweden, +46'],
  ['47', 'Norway, +47'],
  ['45', 'Denmark, +45'],
  ['358', 'Finland, +358'],
  ['48', 'Poland, +48'],
  ['52', 'Mexico, +52'],
  ['55', 'Brazil, +55'],
  ['54', 'Argentina, +54'],
  ['56', 'Chile, +56'],
  ['57', 'Colombia, +57'],
  ['971', 'United Arab Emirates, +971'],
  ['966', 'Saudi Arabia, +966'],
  ['91', 'India, +91'],
  ['92', 'Pakistan, +92'],
  ['880', 'Bangladesh, +880'],
  ['65', 'Singapore, +65'],
  ['27', 'South Africa, +27'],
  ['234', 'Nigeria, +234'],
];
const field = (n: string, label: string, v: string | number, rest = ''): string =>
  `<label><span>${label}</span><input name="${n}" value="${E(v)}" ${rest}></label>`;
const secret = (n: string, label: string, saved: boolean): string =>
  field(
    n,
    label,
    '',
    `type="password" autocomplete="new-password" maxlength="300"${saved ? ' placeholder="Saved. Type to change it"' : ''}`,
  );
const plain = 'autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="120"';
const HOURS: [number, string][] = [
  [0, 'None'],
  [2, '2 hours before'],
  [4, '4 hours before'],
  [12, '12 hours before'],
  [24, '1 day before'],
  [48, '2 days before'],
  [72, '3 days before'],
];
const SECOND: [number, string][] = [
  [0, 'None'],
  [1, '1 hour before'],
  [2, '2 hours before'],
  [3, '3 hours before'],
];

/** What the owner is choosing right now, before it is saved. */
export type Pen = { mail: Where; text: Where; box: string };
export const pen = (K: Desk): Pen => {
  const r = K.S.D.reach;
  return (K.S.pen ??= {
    ...{ mail: r.mail, text: r.text },
    box: Object.keys(BOXES).find((k) => BOXES[k]!.host === r.host && r.host) || (r.host ? 'Other' : 'Gmail'),
  });
};
const three = (k: 'mail' | 'text', v: Where, app: boolean, home: string, own: string): string =>
  `<div class="cd-tabs" role="group">${(
    [['off', 'Off'], ...(app || v === 'app' ? [['app', home]] : []), ['own', own]] as [Where, string][]
  )
    .map(([x, t]) => `<button type="button" data-pen="${k},${x}" aria-pressed="${v === x}">${t}</button>`)
    .join('')}</div>`;

/** `only`: just the mailbox and the text account, for a product around this one that sends letters of its own. */
export const messages = (K: Desk, only?: boolean): string => {
  const r = K.S.D.reach,
    p = pen(K),
    b = BOXES[p.box]!,
    live = (r.mail !== 'off' || r.text !== 'off') && !K.S.penned,
    mail =
      p.mail === 'app'
        ? '<p class="cd-h">Sent from a shared address, with your name on it. Answers go to your own email below.</p>'
        : p.mail === 'own'
          ? `<div class="cd-tabs cd-small" role="group" aria-label="Which mailbox?">${Object.keys(BOXES)
              .map((k) => `<button type="button" data-box="${k}" aria-pressed="${p.box === k}">${k}</button>`)
              .join(
                '',
              )}</div><p class="cd-h">${b.how}</p>${field('from', 'Your email address', r.from, `${plain} type="email"`)}${
              p.box === 'Other'
                ? `<div class="cd-2">${field('host', 'Mail server', b.host || r.host, `${plain} placeholder="smtp.example.com"`)}<label><span>Port</span><select name="port">${opts(
                    [
                      [465, '465'],
                      [587, '587'],
                    ],
                    r.port,
                  )}</select></label></div>${field('user', 'Name you sign in with', r.user, plain)}`
                : ''
            }${secret('pass', p.box === 'Other' ? 'Password of this mailbox' : 'App password', r.pass)}`
          : '',
    text =
      p.text === 'app'
        ? '<p class="cd-h">Sent from a shared number.</p>'
        : p.text === 'own'
          ? `<p class="cd-h">Texts go through your own Twilio account, and Twilio charges you for each one. Both codes are on the first page of its console. In the USA and Canada, Twilio asks you to register before texting.</p>${field('sid', 'Account SID', r.sid, `${plain} placeholder="AC…"`)}${secret('token', 'Auth Token', r.token)}${field('num', 'Your Twilio number', r.num, `${plain} inputmode="tel" placeholder="+1 416 555 0100"`)}`
          : '';
  return `${only ? '<h1 tabindex="-1">Your mailbox</h1><p class="cd-p">Your letters leave from here: automatic answers, news, and messages about bookings.</p>' : '<h2 tabindex="-1">Messages and reminders</h2><p class="cd-p">People hear from you when they book, when something changes, and before the visit. In their own language.</p>'}
  ${r.err ? `<p class="cd-warn">${icon.bell}<span><b>The last message was not sent</b>${E(r.err)}${r.waiting ? ' It is tried again.' : ''}</span></p>` : ''}
  <form data-f="reach" class="cd-form"><h3>Email</h3>${three('mail', p.mail, r.app.mail, 'Shared address', 'My own mailbox')}${mail}
  <h3>Text messages</h3>${three('text', p.text, r.app.text, 'Shared number', 'My own account')}${text}${
    p.text === 'off'
      ? ''
      : `<label><span>Texts go to numbers in</span><select name="cc">${opts([['', 'Choose a country'], ...LANDS], r.cc)}</select></label>${field('most', 'Most texts in a day', r.most, 'inputmode="numeric" maxlength="4"')}`
  }
  ${
    p.mail === 'off' && p.text === 'off'
      ? ''
      : `${only && !K.S.R.on ? '' : `<h3>Reminders</h3>${p.mail === 'off' ? '' : '<p class="cd-h">People who start a booking can also ask for one reminder in case they do not finish. It leaves after an hour, once.</p>'}<div class="cd-2"><label><span>First</span><select name="first">${opts(HOURS, r.first)}</select></label><label><span>Second</span><select name="second">${opts(SECOND, r.second)}</select></label></div>${K.S.D.sample ? `<div class="cd-bubble"><small>They read</small><p>${E(K.S.D.sample)}</p></div>` : ''}`}
  ${p.mail === 'off' ? '' : `<h3>Under every email</h3><p class="cd-h">Your emails follow the colour and lettering of your page by themselves.</p><label><span>Your closing words (optional)</span><textarea name="sign" rows="3" maxlength="240" placeholder="See you soon,&#10;Vera">${E(r.sign)}</textarea></label>`}
  <h3>For you</h3>${field('me', 'Your own email', r.me, `${plain} type="email"`)}${only && !K.S.R.on ? '' : `<label class="cd-tg"><span><b>Tell me about new bookings</b></span><input type="checkbox" role="switch" name="news"${r.news ? ' checked' : ''}></label>`}`
  }<p class="cd-err" role="alert"></p><button class="cd-btn">Save</button></form>
  ${live ? `<form data-f="tryreach" class="cd-form"><h3>Send a test</h3><div class="cd-one"><label><span>${r.mail === 'off' ? 'Phone number' : r.text === 'off' ? 'Email' : 'Email or phone number'}</span><input name="to" value="${E(r.mail === 'off' ? '' : r.me)}" ${plain}></label><button class="cd-btn w">Send</button></div><p class="cd-err" role="alert"></p></form><p class="cd-h">${r.ok ? `Last sent ${K.short(r.ok)}, ${K.clock(r.ok)}.` : 'Nothing sent yet.'}</p>` : ''}`;
};

export const card = (K: Desk): string => {
  const p = K.S.D.pay,
    part = `<label><span>How much do they pay by card?</span><select name="part">${opts(
      [
        [100, 'All of it'],
        [50, 'Half as a deposit'],
        [30, '30% as a deposit'],
        [25, '25% as a deposit'],
        [20, '20% as a deposit'],
        [10, '10% as a deposit'],
      ],
      p?.part ?? 100,
    )}</select></label>`,
    must = `<label class="cd-tg"><span><b>They pay before the visit counts</b><small>A time is kept for 30 minutes. Off: they can pay by card or at the visit.</small></span><input type="checkbox" role="switch" name="must"${p?.must ? ' checked' : ''}></label>`;
  return `<h2 tabindex="-1">Card payments</h2><p class="cd-p">Invoice Optic makes the invoice and takes the card. The money goes to your own account there.</p>
  ${p?.err ? `<p class="cd-warn">${icon.card}<span><b>The last payment page was not made</b>${E(p.err)}</span></p>` : ''}
  ${p ? `<p class="cd-good">${icon.ok}<span>Connected to Invoice Optic</span></p>` : '<ol class="cd-ol"><li>In Invoice Optic, connect Stripe, Square or PayPal, so it can take cards.</li><li>Open Settings, then the API keys, and make a key that can also write.</li><li>Paste it here. It is kept locked, and never shown again.</li></ol>'}
  <form data-f="card" class="cd-form">${p ? '' : `<label><span>Key from Invoice Optic</span><input name="key" type="password" autocomplete="off" maxlength="100" placeholder="io_…"></label>`}${part}${must}<p class="cd-err" role="alert"></p><button class="cd-btn${p ? ' w' : ''}">${p ? 'Save' : 'Connect'}</button></form>
  <p class="cd-h">Only visits with a price ask for money. Your tax settings in Invoice Optic are added on top. With a deposit, the rest is paid at the visit. Say under “What people read and accept” when it is given back.</p>
  ${p ? '<button class="cd-add" data-a="uncard">' + icon.x + 'Stop card payments</button>' : ''}`;
};

export const gifts = (K: Desk): string => {
  const { D, R } = K.S,
    made = D.made?.includes('/cal/gift/') ? D.made : '';
  return `<h2 tabindex="-1">Gift cards</h2><p class="cd-p">A code with money on it. It works for any visit until it is empty.</p>
  ${made ? `<div class="cd-feed"><code>${E(made)}</code><button data-a="copy">Copy</button></div><p class="cd-h">This is the page of the new card. Send it, or open and print it.</p>` : ''}
  ${
    D.pay
      ? `${toggle('gifts.on', 'Sell them on my booking page', 'People pay by card and get the code right away.', R.gifts.on, 'data-draw')}${R.gifts.on ? `<label class="cd-f"><span>Amounts, with a comma between</span><input data-r="gifts.sums" data-as="nums" inputmode="text" maxlength="60" value="${R.gifts.sums.join(', ')}"></label>` : ''}`
      : '<div class="cd-rows cd-menu cd-lead2"><button data-sub="card"><i class="t1" aria-hidden="true">' +
        icon.card +
        '</i><span><b>Sell them on your booking page</b><small>Connect card payments first</small></span>' +
        icon.next +
        '</button></div>'
  }
  ${D.gifts
    .map((g) => {
      const off = g.state === 'stop' || !g.left || (g.until && g.until < K.ymd(Date.now()));
      return `<div class="cd-pass cd-gc${off ? ' done' : ''}"><span><b>${E(g.name || g.who || 'Gift card')}</b><small>${[g.state === 'stop' ? 'stopped' : '', g.bought ? 'bought' + (g.who ? ' by ' + E(g.who) : '') : 'made by you', g.until ? 'until ' + K.dateText(g.until) : ''].filter(Boolean).join(', ')}</small><code>${g.code.replace(/(.{4})(?=.)/g, '$1 ')}</code></span><em aria-label="${E(K.price(g.left))} left">${E(K.price(g.left))}<small>of ${E(K.price(g.sum))}</small></em><div class="cd-ac cd-soft"><a href="/cal/gift/${E(g.link)}" target="_blank">Open</a><button data-stopgift="${g.id}">${g.state === 'stop' ? 'Switch on again' : 'Stop'}</button></div></div>`;
    })
    .join('')}
  <form data-f="newgift" class="cd-form"><h3>Make one yourself</h3><p class="cd-h">For a present, or when somebody paid you in person.</p><div class="cd-2">${field('sum', 'Amount in ' + R.money, '', 'inputmode="decimal" maxlength="9" autocomplete="off" placeholder="50"')}<label><span>Use before (optional)</span><input name="until" type="date" min="${K.ymd(Date.now())}"></label></div>${field('name', 'Who is it for? (optional)', '', 'maxlength="60" autocomplete="off"')}${field('words', 'A few words on it (optional)', '', 'maxlength="200" autocomplete="off"')}<p class="cd-err" role="alert"></p><button class="cd-btn w">Make the card</button></form><p class="cd-h">Rules for how long a gift card must work differ by country and province. Check yours before you set a date.</p>`;
};
