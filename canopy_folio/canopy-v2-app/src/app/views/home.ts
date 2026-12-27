/* Screens: my account, messages, people, visits and bringing in a page. */
import { mailOk } from '../../rules.ts';

import type { Step } from '../types.ts';
import { BACK, I, LOGO, netIcon, netName, petals, seg, since, svg } from '../icons.ts';
import { IDP } from './publish.ts';
import { J, S, TABLES, tint } from '../state.ts';
import { enc } from '../api.ts';
import { esc, ini } from '../dom.ts';
import { looks, page } from '../page.ts';
import { money, tables, waNo } from '../forms/fields.ts';
import { nudge } from '../tools.ts';

/* how promising a message looks, always with the reason beside it */
const HEAT: Record<string, [word: string, mark: string]> = {
  hot: [
    'Hot',
    svg(
      'M12 21c-3.900 0-6.500-2.600-6.500-6.100 0-3.700 2.900-5 3.600-8.900 2.300 1 3.300 2.800 3.400 4.700.9-.6 1.400-1.600 1.500-2.700 2.500 1.700 4.500 4 4.500 7 0 3.500-2.600 6-6.500 6z',
      17,
      2,
    ),
  ],
  warm: [
    'Warm',
    svg(
      'M12 8a4 4 0 100 8 4 4 0 000-8zM12 3v1.500M12 19.500V21M3 12h1.500M19.500 12H21M5.600 5.600l1 1M17.400 17.400l1 1M18.400 5.600l-1 1M6.600 17.400l-1 1',
      17,
      2,
    ),
  ],
  cool: ['Can wait', svg('M12 4a8 8 0 100 16 8 8 0 000-16zM12 8v4.300l2.700 1.700', 17, 2)],
};
const RANK = { hot: 0, warm: 1, cool: 2 };

export const homeViews = {
  bring() {
    return `<header class="bar">${BACK}<span></span></header><main class="pub bri"><h1 tabindex="-1">Bring your page over</h1><p class="sub2">Paste a link to a page you already have.</p><form id="bf" class="field" novalidate><input id="bu" aria-label="Link to your page" inputmode="url" autocapitalize="off" autocomplete="off" spellcheck="false" enterkeyhint="go" maxlength="500" placeholder="linktr.ee/you" value="${esc(S.bu || '')}"><button class="go btn1" aria-label="Read this page">${svg(I.go, 26, 2.2)}</button></form><p class="err" id="bx" role="alert">${S.bk === 'google' ? '' : esc(S.word || '')}</p><div class="tap">${[
      ['linktr.ee/', 'Linktree'],
      ['', 'Carrd'],
      ['', 'Your website'],
    ]
      .map(([u, t]) => `<button data-bu="${u}">${t}</button>`)
      .join(
        '',
      )}</div><div class="way"><details${S.bk === 'google' ? ' open' : ''}><summary><i class="w0">${svg(I.pin, 24, 1.9)}</i><span><b>Your old Google site</b><small>Google closed them in 2024. We look for a saved copy</small></span></summary><label class="nf"><span>Its address, or the name of your business</span><input id="bg" autocapitalize="off" autocomplete="off" spellcheck="false" maxlength="120" placeholder="yourname.business.site" value="${esc(S.bg)}"></label><p class="err" id="bx2" role="alert">${S.bk === 'google' ? esc(S.word || '') : ''}</p><button class="btn" data-a="oldg">Find my old site</button><h3>Or use the file from Google</h3><ol><li>Open <a href="https://takeout.google.com" target="_blank" rel="noopener">takeout.google.com</a> with the account of your business.</li><li>Tap Deselect all, then tick only Google Business Profile.</li><li>Download the file and choose it here.</li></ol><label class="fil">${svg('M12 4v11M7.500 10.500L12 15l4.500-4.500M5 19.500h14', 22, 1.9)}<b>Choose the file from Google</b><input type="file" accept=".zip,.json" data-f7 aria-label="Choose the file you downloaded from Google"></label></details><label class="wy"><i class="w1">${svg('M7 3.500h7l4 4v13H7zM14 3.500v4h4M9.500 12h5M9.500 15.500h5', 24, 1.9)}</i><span><b>Your CV</b><small>PDF or Word. The file stays on this device</small></span>${svg(I.go, 20, 2.2)}<input type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" data-f7 aria-label="Choose your CV, a PDF or Word file"></label><label class="wy"><i class="w2">${svg('M7 3.500h7l4 4v13H7zM14 3.500v4h4', 24, 1.9)}</i><span><b>A saved file</b><small>A page or an export from another service</small></span>${svg(I.go, 20, 2.2)}<input type="file" accept=".html,.htm,.json,.zip,.txt" data-f7 aria-label="Open a saved page or export file"></label></div><details class="pss"${S.pastes ? ' open' : ''}><summary>${svg(I.paste, 22, 1.9)}<b>Paste your links</b></summary><p class="hint">From a note, a message or an old page. One on each line is best.</p><textarea id="bp" rows="5" maxlength="20000" aria-label="Your links and words" placeholder="My shop: shop.com&#10;Instagram: @me">${esc(S.bp)}</textarea><button class="btn w" data-a="sort">Sort them for me</button></details><p class="hint">For a page that has closed, find it on web.archive.org and paste that address. Only bring over a page that is yours.</p></main>`;
  },
  bringing() {
    return `<header class="bar">${BACK}<span></span></header><main class="pub bri mid2"><h1 tabindex="-1">${S.bk === 'cv' ? 'Reading your CV' : S.bk === 'google' ? 'Looking for your business' : 'Reading your page'}</h1><div class="brg" aria-hidden="true">${petals('#b3124f')}</div><ul class="fnd2" id="fl" role="status"><li class="on">${S.bk === 'cv' ? 'Opening the file on this device' : S.bk === 'google' ? 'This can take half a minute' : 'Opening the page'}</li></ul></main>`;
  },
  keep() {
    const g = S.got;
    const ph = (v: string) => (v.length > 46 ? v.slice(0, 44) + '…' : v);
    const row = (k: string, t: string, v: string, i?: string) =>
      `<label class="kp"><i>${i || ''}</i><span><b>${esc(t)}</b>${v ? `<small>${esc(ph(v))}</small>` : ''}</span><input type="checkbox" data-kp="${esc(k)}"${S.drop[k] ? '' : ' checked'}><u>${svg(I.ok, 17, 3)}</u></label>`;
    const group = (t: string, l: string) =>
      l ? `<h2 class="fh">${t}</h2>${l.startsWith('<div') ? l : `<div class="kps">${l}</div>`}` : '';
    const short = (u: string) => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
    return `<header class="bar">${BACK}<span></span></header><main class="pub bri"><h1 tabindex="-1">${g!.saved ? 'We found your old site' : g!.hours || g!.pics ? 'We found your business' : 'What should we keep?'}</h1>${g!.saved ? `<div class="win"><i aria-hidden="true"></i>${g!.pics?.[0] ? `<img alt="" src="${g!.pics[0]}">` : ''}<p><b>${esc(g!.name)}</b><small>Saved ${new Date(g!.saved).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}. Check what has changed since then.</small></p></div>` : ''}<div class="kh">${g!.photo ? `<img alt="" src="${g!.photo}">` : `<i>${ini(g!.name || '?')}</i>`}<label class="nf"><span>What do you do?</span><input id="kj" list="kjl" autocomplete="off" maxlength="40" value="${esc(g!.job)}" placeholder="Baker, plumber"></label></div><datalist id="kjl">${J.map((j) => `<option value="${esc(j.name)}">`).join('')}</datalist><p class="err" id="kx" role="alert"></p><h2 class="fh">How should it feel?</h2><div class="chips fe" role="group" aria-label="How should it feel?">${[
      ['', 'You choose'],
      ['art', 'Artistic'],
      ['care', 'Clinical'],
      ['tech', 'Technical'],
      ['lux', 'Luxury'],
      ['tap', 'Swipe cards'],
    ]
      .map(([k, t]) => `<button data-fe="${k}" aria-pressed="${S.feel === k}"><span>${t}</span></button>`)
      .join(
        '',
      )}</div>${g!.feel ? `<p class="hint">Chosen from the words on your page. Change it if it is wrong.</p>` : ''}${g!.more.length > 12 ? `<p class="hint">A Canopy page holds 12 links of your own. The first 12 are ticked.</p>` : ''}${g!.left ? `<p class="hint">${g!.left === 1 ? 'One link was' : g!.left + ' links were'} left out: on a list of harmful websites.</p>` : ''}<div class="kps">${g!.name ? row('name', 'Name', g!.name) : ''}${g!.photo ? row('photo', 'Photo', '') : ''}${g!.line ? row('line', 'Line about you', g!.line) : ''}${g!.town ? row('town', 'Town', g!.town) : ''}${g!.hours ? row('hours', 'Opening hours', g!.hours) : ''}${Object.entries(
      g!.nets,
    )
      .map(([n, u]) => row('n:' + n, netName(n), short(u), netIcon(n, 22)))
      .join(
        '',
      )}${g!.more.map((m, i) => row('m:' + i, m.t, short(m.u), svg(I.link, 22, 1.9))).join('')}${g!.mail ? row('mail', 'Email, kept private', g!.mail, svg(I.lock, 22, 1.9)) : ''}${g!.tel ? row('tel', 'Phone, kept private', g!.tel, svg(I.lock, 22, 1.9)) : ''}</div>${group('Photos', g!.pics?.length ? `<div class="kpi">${g!.pics.map((u, i) => `<label><img alt="" src="${u}"><input type="checkbox" data-kp="i:${i}" aria-label="Photo ${i + 1}"${S.drop['i:' + i] ? '' : ' checked'}><u>${svg(I.ok, 15, 3)}</u></label>`).join('')}</div>` : '')}${group(g!.cv ? 'What you do' : 'Services', (g!.own || []).map((x, i) => row('s:' + i, x.t, x.p || '')).join(''))}${group('Timeline', (g!.path || []).map((x, i) => row('p:' + i, x.t, x.y)).join(''))}${group('Projects', (g!.story || []).map((x, i) => row('y:' + i, x.t, x.b)).join(''))}${group('Certificates and awards', (g!.badge || []).map((x, i) => row('b:' + i, x, '')).join(''))}</main><div class="end"><button class="btn" data-a="made">Make my page</button></div>`;
  },
  stats() {
    const d = S.num;
    const pairs = (...l: [string, number][]) => l;
    const bar = (l: { label: string; n: number }[], t: string) => {
      const m = Math.max(...l.map((x) => x.n), 1);
      return l.length
        ? `<section class="cdx"><h2>${t}</h2><div class="brs">${l.map((x) => `<div><span><b>${esc(x.label)}</b><em>${x.n.toLocaleString()}</em></span><i><s style="width:${((x.n / m) * 100).toFixed(1)}%"></s></i></div>`).join('')}</div></section>`
        : '';
    };
    return `<header class="bar">${BACK}<span></span></header><main class="pub sta"><h1 tabindex="-1">Visitors</h1>${seg(
      'Period',
      [
        [7, '7 days'],
        [30, '30 days'],
      ],
      S.days,
      'dy',
    )}${
      !d
        ? `<p class="sub2">Counting…</p>`
        : !d.views && !d.touch
          ? `<div class="none"><i>${svg(I.eye, 34, 1.7)}</i><b>No visits yet</b><p>Share your link and the first visits show here. Your own visits are not counted.</p><button class="btn" data-a="share">Share my page</button></div>`
          : `<div class="vs"><section><div class="ptl3">${pairs(
              ['Visits', d.views],
              ['Taps', d.taps],
              ['Got in touch', d.touch],
            )
              .map(
                ([t, n], i) =>
                  `<p class="q${i}" style="--i:${i}"><svg viewBox="0 0 120 216" preserveAspectRatio="none" aria-hidden="true"><path d="M60 214C22 154 2 112 2 60a58 58 0 0 1 116 0c0 52-20 94-58 154z"/></svg><span>${t}</span><b class="${n > 9999 ? 'xs' : n > 999 ? 'sm' : ''}">${n.toLocaleString()}</b></p>`,
              )
              .join(
                '',
              )}</div><p class="hint">Got in touch: ${[d.msgs + (d.msgs === 1 ? ' message' : ' messages'), d.books + (d.books === 1 ? ' booking' : ' bookings'), d.direct + ' taps on call, WhatsApp or email'].join(', ')}.</p></section><section class="cds"><section class="cdx"><h2>Visits each day</h2><div class="dys" role="img" aria-label="Visits each day, ${d.views} in all">${d.each.map(([x, n]) => `<i style="--h:${((n / Math.max(...d.each.map((e) => e[1]), 1)) * 100).toFixed(1)}%" title="${x}: ${n}"></i>`).join('')}</div><div class="dyl"><span>${new Date(d.each[0]![0] + 'T12:00').toLocaleDateString('en', { day: 'numeric', month: 'short' })}</span><span>Today</span></div></section><section class="cdx"><h2>From visit to money</h2><div class="brs fnl">${pairs(
              ['Visits', d.views],
              ['Taps', d.taps],
              ['Got in touch', d.touch],
              ['Booked', d.books],
              ['Brought in money', d.paid.n],
            )
              .map(
                ([t, n], i, l) =>
                  `<div><span><b>${t}</b><em>${n.toLocaleString()}</em></span><i><s style="width:${Math.min(100, (n / Math.max(...l.map((x) => x[1]), 1)) * 100).toFixed(1)}%"></s></i></div>`,
              )
              .join(
                '',
              )}</div><p class="erd"><b>${money(d.paid.sum)}</b>${d.paid.n ? `earned from ${d.paid.n} ${d.paid.n === 1 ? 'job' : 'jobs'} you wrote down` : 'Write down what a message or visit brought in, and it adds up here.'}</p></section>${bar(d.top, 'What people tapped')}${bar(d.from, 'Where they came from')}</section></div>`
    }<p class="hint cen">Numbers only. Canopy does not track or recognise anyone.</p></main>`;
  },
  ai() {
    const p = S.page;
    const n = (S.name || 'you').split(' ')[0];
    const on = p!.draft.ai !== false;
    const c = p!.cal?.on;
    return `<header class="bar">${BACK}<span></span></header><main class="pub aip"><h1 tabindex="-1">Let assistants help people find you</h1><p class="sub3">ChatGPT, Claude and others can read your page and prepare a message or booking. A person always confirms it.</p>${on ? `<div class="cht" id="ch" role="log">${S.chat.length ? S.chat.map(([w, t]) => `<p class="${w}">${esc(t)}</p>`).join('') : `<p class="hint2">Try it. The answers come from your real page.</p>`}</div><div class="asks"><button data-ask1="get_tree_summary">What does ${esc(n)} do?</button>${c ? `<button data-ask1="get_available_slots">When is ${esc(n)} free?</button>` : ''}<button data-ask1="draft_message">Send ${esc(n)} a message</button></div>` : ''}<div class="gls"><p>${svg(I.ok, 20, 2.6)}They can read what visitors see</p><p>${svg(c ? I.ok : I.x, 20, 2.6)}${c ? 'They can see your free times' : 'Free times: turn on your calendar first'}</p><p>${svg(I.lock, 20, 2)}They can never send or book by themselves</p></div><label class="tg"><span><b>Assistants can use my page</b><small>Off means they get no answer from Canopy.</small></span><input type="checkbox" role="switch" data-as="ai"${on ? ' checked' : ''}></label><label class="tg"><span><b>Keep AI training robots out</b><small>Robots that say who they are get no page and no pictures. Your pictures carry a “not for AI training” label. One that hides its name can still slip in.</small></span><input type="checkbox" role="switch" data-as="shy"${p!.draft.shy ? ' checked' : ''}></label>${on ? `<details><summary>For technical people</summary><p>Tools address (MCP)</p><div class="cpy"><code>${esc(p!.url)}/mcp</code><button data-cp="${esc(p!.url)}/mcp">Copy</button></div><p>Text for assistants</p><div class="cpy"><code>${esc(p!.url)}/llms.txt</code><button data-cp="${esc(p!.url)}/llms.txt">Copy</button></div></details>` : ''}</main>`;
  },
  home() {
    const p = S.page;
    const wk = (p!.week || []).reduce((a, b) => a + b, 0);
    const n = S.name || S.job;
    const st = p!.live
      ? p!.changed
        ? ['ch', 'Changes not published']
        : ['on', 'Online']
      : ['dr', 'Private draft'];
    const tile = (a: string, i: string, t: string, s: string, b?: number) =>
      `<button class="tl" data-a="${a}">${svg(i, 26, 1.8)}${b ? `<em>${b > 99 ? '99+' : b}</em>` : ''}<span><b>${t}</b><small>${s}</small></span></button>`;
    return `<header class="bar">${LOGO()}<button class="txt" data-a="me">Account</button></header><main class="pub hom"><div class="hmt">${page(looks()[S.look]!, S.job, 'thumb', S.look).replace('data-look', 'data-live="1" data-look')}<div><p class="st ${st[0]}"><i></i>${st[1]}</p><h1 tabindex="-1" class="${n.length > 14 ? 'lg' : ''}">${esc(n)}</h1>${p!.live ? `<a class="vw" href="/${esc(p!.slug)}">@${esc(p!.slug)}${svg('M7 17L17 7M9 7h8v8', 18, 2.2)}</a>` : `<p class="vw">${esc(S.job)}</p>`}</div></div>${p!.bad?.length ? `<button class="wait warn2" data-a="resume"><span><b>“${esc(p!.bad[0])}” is hidden</b>It leads to an address on a list of harmful websites. Tap to change it.</span>${svg(I.go)}</button>` : ''}${p!.live && p!.changed ? `<button class="wait" data-a="publish"><span><b>Publish your changes</b>Visitors still see the old version</span>${svg(I.go)}</button>` : ''}<div class="duo"><button class="btn" data-a="resume">${p!.live ? 'Edit my page' : 'Finish my page'}</button>${p!.live ? `<button class="btn w" data-a="share">${svg(I.share, 21, 2)}Share</button>` : ''}</div><div class="tg4${p!.live && p!.cal ? ' five' : ''}">${p!.live && p!.cal ? tile('cal', I.cal, 'Calendar', p!.cal.next ? p!.cal.next + ' coming up' : p!.cal.on ? 'Open for bookings' : 'Let people book a time', p!.cal.news) : ''}${tile('inbox', I.chat, 'Messages', p!.unread ? p!.unread + ' new' : p!.late ? p!.late + ' waiting for an answer' : p!.poke ? p!.poke + ' to follow up' : p!.msgs ? p!.msgs + ' in your inbox' : 'None yet', p!.unread)}${tile('people', I.two, 'People', p!.fans ? p!.fans + (p!.fans === 1 ? ' follower' : ' followers') : S.follows ? 'You follow ' + S.follows : 'Nobody yet')}${p!.live ? tile('stats', I.bars, 'Visitors', wk ? wk + (wk === 1 ? ' visit' : ' visits') + ' in 7 days' : 'No visits this week').replace('<span>', () => (wk ? `<i class="spk" aria-hidden="true">${p!.week.map((n) => `<s style="--h:${Math.max(9, (n / Math.max(...p!.week)) * 100).toFixed(0)}%"></s>`).join('')}</i><span>` : '<span>')) + tile('ai', I.spark, 'AI assistants', p!.draft.ai === false ? 'Switched off' : 'Can read your page') + tile('code', I.qr, 'QR code', 'Print or show it') + tile('share', I.share, 'Share', 'Send your link') : ''}</div>${
      p!.live && tables()
        ? `<div class="tbl"><h2>Tables right now</h2><div class="seg" role="group" aria-label="Tables right now">${[
            ['tables', 'Free'],
            ['few', 'Few left'],
            ['full', 'Full'],
            ['', 'Hide'],
          ]
            .map(
              ([k, t]) =>
                `<button data-tb="${k}" aria-pressed="${k ? p!.draft.stat === k : !TABLES.includes(p!.draft.stat)}">${t}</button>`,
            )
            .join('')}</div><p class="hint">Visitors see this straight away.</p></div>`
        : ''
    }</main>`;
  },
  cal() {
    return `<header class="bar">${BACK}${S.page!.cal?.on ? `<a class="txt vb" href="/${esc(S.page!.slug)}/book">See booking page</a>` : '<span></span>'}</header><main class="pub calp"><div id="cd"></div></main>`;
  },
  me() {
    const u = S.user;
    const p = S.page;
    return `<header class="bar">${BACK}<span></span></header><main class="pub acc"><h1 tabindex="-1">My account</h1><p class="sub2 em">${esc(u!.email)}</p>
${p ? '' : `<div class="ops"><button class="op" data-a="people"><i>${svg(I.two, 23, 1.9)}</i><span><b>People</b><small>${S.follows ? 'You follow ' + S.follows : 'Nobody yet'}</small></span>${svg(I.go)}</button></div>`}
${S.with.length ? `<h2>Ways to sign in</h2>${S.with.map((x) => `<div class="lk1">${IDP[x.id] || ''}<b>${esc(x.name)}</b>${u!.linked.includes(x.id) ? '<span>Connected</span>' : `<button data-idp="${esc(x.id)}">Connect</button>`}</div>`).join('')}` : ''}
<details><summary>${u!.password ? 'Change password' : 'Add a password'}</summary><form id="pf" novalidate>${u!.password ? '<label class="nf"><span>Old password</span><input id="p0" type="password" autocomplete="current-password" maxlength="200"></label>' : ''}<label class="nf"><span>New password, 8 characters or more</span><input id="p1" type="password" autocomplete="new-password" maxlength="200"></label><p class="err" id="px" role="alert"></p><button class="btn w">Save password</button></form></details>
${u!.seats > 1 ? `<details><summary>Signed in on ${u!.seats} devices or browsers</summary><p class="hint" style="margin-bottom:14px">Lost a phone, or used a shared computer? This one stays signed in.</p><button class="btn w" style="margin-bottom:18px" data-a="others">Sign out the others</button></details>` : ''}
<details><summary>Delete my account</summary><form id="df" novalidate><p class="hint">This deletes your page, photo and account now. It cannot be undone.</p>${u!.password ? '<label class="nf"><span>Password</span><input id="d1" type="password" autocomplete="current-password" maxlength="200"></label>' : '<label class="ck"><input type="checkbox" id="d2"> Yes, delete everything</label>'}<p class="err" id="dx" role="alert"></p><button class="btn w">Delete my account</button></form></details>
${p ? `<a class="lk2" href="/api/export" download>${svg('M12 4v11M7.500 10.500L12 15l4.500-4.500M5 19.500h14', 22, 1.9)}<span><b>Download everything</b><small>Your page, photos, messages and bookings</small></span></a>` : ''}<p class="lks2"><a href="/new">What is new</a><a href="/privacy">Your privacy</a></p><button class="txt" data-a="out">Sign out</button></main>`;
  },
  inbox() {
    const l =
      S.hot && S.msgs
        ? [...S.msgs].sort((a, b) => (RANK[a.heat!] ?? 3) - (RANK[b.heat!] ?? 3) || b.at - a.at)
        : S.msgs;
    const D = 864e5;
    const ago = (x: number) => {
      const d = Math.floor((Date.now() - x) / D);
      return d < 1 ? 'today' : d === 1 ? 'yesterday' : d + ' days ago';
    };
    return `<header class="bar">${BACK}<span></span></header><main class="pub acc ibx"><h1 tabindex="-1">Messages</h1>${
      l && l.filter((m) => m.heat).length > 1
        ? seg(
            'Order',
            [
              [0, 'Newest'],
              [1, 'Best chances'],
            ],
            S.hot ? 1 : 0,
            'hot',
          )
        : ''
    }${
      !l
        ? `<p class="sub2">Opening your inbox…</p>`
        : l.length
          ? l
              .map((m, i) => {
                const mail = mailOk(m.reply);
                const [word, mark] = HEAT[m.heat!] || [];
                const t = m.reply.replace(/[^+\d]/g, '');
                const wa = mail ? '' : waNo(m.reply);
                const old = !m.done && !m.sent && Date.now() - m.at > 2 * D;
                const due = !m.done && m.sent && Date.now() - m.sent > 2 * D;
                const id = esc(m.id);
                return `<article class="msg${m.read ? '' : ' new'}" style="--n:${Math.min(i, 8)}"><i class="av t${tint(m.name)}" aria-hidden="true">${ini(m.name)}</i><div><h2>${esc(m.name)}${m.read ? '' : '<em>New</em>'}</h2><small${old ? ' class="lt"' : ''}>${old ? `Waiting ${Math.floor((Date.now() - m.at) / D)} days` : m.done ? 'Finished' : m.sent ? (m.nudged ? 'You followed up ' : 'You answered ') + ago(m.sent) : since(m.at)}${m.about ? ', about ' + esc(m.about) : ''}</small></div><p>${esc(m.body)}</p>${word ? `<div class="ht ${m.heat}"><b>${mark}${word}</b>${m.why!.length ? `<span>${esc(m.why!.join('. '))}</span>` : ''}</div>` : ''}${
                  due && m.nudged < 2
                    ? `<section class="ndg" aria-label="Follow up"><h3>No answer yet? Send a friendly reminder</h3><textarea data-nt="${id}" rows="4" maxlength="600" aria-label="Your reminder">${esc(m.txt ?? nudge(m))}</textarea><div>${(mail
                        ? [['mail', 'Email']]
                        : [['sms', 'Text'], ...(wa ? [['wa', 'WhatsApp']] : [])]
                      )
                        .concat([['copy', 'Copy']])
                        .map(
                          ([k, n], j) =>
                            `<button class="rb${j ? ' w' : ''}" data-nd="${k}:${id}">${n}</button>`,
                        )
                        .join('')}</div></section>`
                    : `${due ? '<p class="hint gv">You have reminded them twice. It is fine to leave it here.</p>' : ''}<div class="ma2">${mail ? `<a class="rb" href="mailto:${esc(encodeURIComponent(m.reply).replace(/%40/g, '@'))}?subject=${encodeURIComponent('Your message on my page')}&body=${enc('\n\n> ' + m.body.slice(0, 500).replace(/\n/g, '\n> '))}">Reply by email</a>` : `<a class="rb" href="tel:${esc(t)}">Call</a><a class="rb" href="sms:${esc(t)}">Text</a>`}<button data-del="${id}" aria-label="Delete message from ${esc(m.name)}">${svg(I.bin, 21, 1.9)}</button></div>`
                }<div class="oks2">${m.done ? '' : `<button class="okd" data-sn="${id}" aria-pressed="${!!m.sent}">${svg(I.ok, 17, 3)}${m.sent ? 'Answered' : 'I answered'}</button>`}<button class="okd" data-ok1="${id}" aria-pressed="${!!m.done}">${svg(I.ok, 17, 3)}${m.done ? 'Finished' : 'Finish'}</button>${due && m.nudged < 2 ? `<button class="okd" data-del="${id}">Delete</button>` : ''}</div>${m.done ? `<label class="nf wn"><span>What did it bring in? Only you see this</span><input data-won="${id}" inputmode="decimal" maxlength="14" placeholder="0" value="${m.won ? esc(money(m.won)) : ''}"></label>` : ''}<small class="rt">${esc(m.reply)}</small></article>`;
              })
              .join('')
          : `<div class="none"><i>${svg(I.chat, 34, 1.7)}</i><b>No messages yet</b><p>${S.page?.live ? 'Share your page so people can write to you.' : 'Publish your page so people can write to you.'}</p><button class="btn" data-a="${S.page?.live ? 'code' : 'resume'}">${S.page?.live ? 'Show my QR code' : 'Open my page'}</button></div>`
    }</main>`;
  },
  people() {
    const o = S.people;
    const l = o?.[S.tab];
    return `<header class="bar">${BACK}<span></span></header><main class="pub acc ppl"><h1 tabindex="-1">People</h1><div class="pt">${seg(
      'Show',
      [
        ['following', 'Following'],
        ['followers', 'Followers'],
      ],
      S.tab,
      'pt',
    )}<a class="fnd" href="/directory">Find someone</a></div>${!o ? `<p class="sub2">One moment…</p>` : l!.length ? `<ul class="pgd">${l!.map((x, i) => `<li style="--n:${Math.min(i, 8)}"><a href="/${esc(x.un)}" class="pc t${tint(x.un)}">${x.photo ? `<img alt="" src="${esc(x.photo)}">` : `<i aria-hidden="true">${ini(x.name)}</i>`}<span><b>${esc(x.name)}</b><small>@${esc(x.un)}</small><small>${esc(x.job)}</small></span></a><button data-un="${esc(x.un)}" aria-label="${S.tab === 'following' ? 'Stop following' : 'Remove follower'} ${esc(x.name)}">${svg(I.x, 18, 2.4)}</button></li>`).join('')}</ul>` : `<div class="none"><i>${svg(I.two, 34, 1.7)}</i><b>${S.tab === 'following' ? 'You follow nobody yet' : 'No followers to show yet'}</b><p>${S.tab === 'following' ? 'Tap Follow on any Canopy page and it lands here.' : 'People who follow your page and have a page of their own show here.'}</p></div>`}${o && S.tab === 'followers' && o.all > l!.length ? `<p class="hint">${o.all - l!.length} more ${o.all - l!.length === 1 ? 'follower has' : 'followers have'} no page online.</p>` : ''}</main>`;
  },
} satisfies Partial<Record<Step, () => string>>;
