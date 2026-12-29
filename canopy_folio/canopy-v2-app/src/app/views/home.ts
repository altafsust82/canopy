/* Screens: my account, people, visits, assistants and bringing in a page. */
import type { Numbers, Step } from '../types.ts';
import { BACK, head, I, LOGO, netIcon, netName, petals, seg, soon, svg } from '../icons.ts';
import { IDP } from './publish.ts';
import { J, S, TABLES, tint } from '../state.ts';
import { flowing } from '../flowing.ts';
import { esc, ini, num } from '../dom.ts';
import { looks, page } from '../page.ts';
import { chart } from '../chart.ts';
import { readBars } from '../bits.ts';
import { askHome, careHome } from '../pages.ts';
import { money, tables } from '../forms/fields.ts';
import { nextCard } from '../next.ts';
import { kindOf } from '../bring.ts';
import { crowd } from './crowd.ts';
import { tieRows } from '../ties.ts';
import { locks } from '../locks.ts';

/** What came in through links that an assistant prepared. */
const helped = (h: Numbers['helped']): string =>
  h.msgs || h.books
    ? `<section class="cdx hlp"><h2>With help from assistants</h2><p><b>${[h.msgs && `${h.msgs} ${h.msgs === 1 ? 'message' : 'messages'}`, h.books && `${h.books} ${h.books === 1 ? 'booking' : 'bookings'}`].filter(Boolean).join(' and ')}</b>${h.sum ? `${money(h.sum)} of what you earned came this way.` : 'An assistant prepared them, a person sent them.'}</p></section>`
    : '';

/** A small line of the last days: only its shape, the numbers are in the chart. */
const spark = (l?: number[]): string => {
  if (!l || l.length < 2 || !l.some(Boolean)) return '';
  const m = Math.max(...l);
  const at = l.map((v, i) => `${((i / (l.length - 1)) * 60).toFixed(1)} ${(17 - (v / m) * 14).toFixed(1)}`);
  const [x, y] = at.at(-1)!.split(' ');
  return `<svg class="spk" viewBox="-3 0 66 20" aria-hidden="true"><path d="M${at.join('L')}"/><circle cx="${x}" cy="${y}" r="2.6"/></svg>`;
};
/** Money by service, most first. */
const earned = (l: Numbers['earned']): string => {
  /* with a cost beside it, a service shows what is left of its money */
  const left = (x: { sum: number; n: number; cost: number }): string => {
    const v = x.sum - x.n * x.cost;
    return !x.cost ? '' : v < 0 ? `${money(-v)} lost on it` : `${money(v)} left after costs`;
  };
  if (!l?.length) return '';
  const all = l.reduce((a, x) => a + x.sum, 0);
  return `<section class="cdx"><h2>What brings in the money</h2><div class="brs">${l.map((x) => `<div><span><b>${esc(x.t)}</b><em>${money(x.sum)}</em></span><i><s style="width:${((x.sum / l[0]!.sum) * 100).toFixed(1)}%"></s></i><small>${[x.n + (x.n === 1 ? ' job' : ' jobs'), Math.round((x.sum / all) * 100) + '% of it', left(x)].filter(Boolean).join(', ')}</small><label class="cst"><span>One costs me</span><input inputmode="decimal" maxlength="10" placeholder="0" data-cost="${esc(x.t)}" value="${x.cost || ''}" aria-label="What one ${esc(x.t)} costs you"></label></div>`).join('')}</div><p class="hint">From what you wrote down. Write what one job costs you, such as materials or travel, and see what is left. Only you see this.</p></section>`;
};

/** Which posts, adverts and websites led to a message or a booking. */
const led = (l: Numbers['led']): string => {
  if (!l?.length) return '';
  const most = Math.max(...l.map((x) => x.msgs + x.books));
  const some = (n: number, one: string, many: string) => (n ? `${num(n)} ${n === 1 ? one : many}` : '');
  return `<section class="cdx"><h2>What brings you customers</h2>${flowing(l)}<div class="brs">${l
    .map(
      (x) =>
        `<div><span><b>${esc(x.t)}</b><em>${x.sum ? money(x.sum) : num(x.msgs + x.books)}</em></span><i><s style="width:${(((x.msgs + x.books) / most) * 100).toFixed(1)}%"></s></i><small>${[some(x.books, 'booking', 'bookings'), some(x.msgs, 'message', 'messages'), x.views >= x.msgs + x.books ? 'from ' + some(x.views, 'visit', 'visits') : ''].filter(Boolean).join(', ')}</small></div>`,
    )
    .join(
      '',
    )}</div><p class="hint">Only where it is known. People who typed your address are not in this list.</p></section>`;
};

/** "I am live now", for people with a channel. It ends by itself, so nobody forgets it. */
const onAir = (): string => {
  const p = S.page!;
  const a = p.alive?.air;
  if (!p.live) return '';
  if (a)
    return `<div class="tbl air1"><h2><i></i>Live on ${esc(a.t)}</h2><p class="hint">Your page says so until ${new Date(a.until).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.</p><button class="btn w" data-air="">Stop now</button></div>`;
  const l = ['twitch', 'youtube', 'kick', 'tiktok', 'instagram', 'facebook'].filter(
    (k) => p.draft.links?.[k],
  );
  return l.length &&
    (l.includes('twitch') ||
      l.includes('kick') ||
      /stream|creator|youtub|gamer|music|dj|podcast|influenc|teacher|coach/i.test(S.job))
    ? `<details class="pss air2"><summary>${svg('M12 13.500v6M8.500 9.500a5 5 0 0 1 7 0M5.500 6.500a9.200 9.200 0 0 1 13 0M12 13h.01', 22, 2)}<b>I am live now</b></summary><p class="hint">Tap where. Your page shows it for two hours.</p><div class="opts3">${l.map((k) => `<button class="adx sol" data-air="${k}">${netIcon(k, 20)}${esc(netName(k))}</button>`).join('')}</div></details>`
    : '';
};

export const homeViews = {
  bring() {
    return `<header class="bar">${BACK}<span></span></header><main class="pub bri"><h1 tabindex="-1">Bring your page over</h1><p class="sub2">Paste a link to a page you already have. Up to 4 at once.</p>${S.bus.length ? `<ul class="bus">${S.bus.map((u, i) => `<li>${svg(I.link, 18, 2)}<span>${esc(u.replace(/^https?:\/\/(www\.)?/, ''))}</span><button data-bd="${i}" aria-label="Remove ${esc(u)}">${svg(I.x, 18, 2.2)}</button></li>`).join('')}</ul>` : ''}<form id="bf" class="field" novalidate><input id="bu" aria-label="Link to your page" inputmode="url" autocapitalize="off" autocomplete="off" spellcheck="false" enterkeyhint="go" maxlength="500" placeholder="${S.bus.length ? 'Another page' : 'linktr.ee/you'}" value="${esc(S.bu || '')}"><button class="go btn1" aria-label="Read this page">${svg(I.go, 26, 2.2)}</button></form><p class="err" id="bx" role="alert">${['google', 'cards'].includes(S.bk || '') ? '' : esc(S.word || '')}</p>${S.bus.length < 3 ? `<button class="txt pl1" data-a="plusone">${svg(I.plus, 18, 2.4)}Add another page</button>` : ''}<div class="tap">${[
      ['linktr.ee/', 'Linktree'],
      ['', 'Your website'],
      ['github.com/', 'GitHub'],
      ['orcid.org/', 'ORCID'],
      ['music.apple.com/', 'Apple Music'],
      ['dribbble.com/', 'Dribbble'],
    ]
      .map(([u, t]) => `<button data-bu="${u}">${t}</button>`)
      .join(
        '',
      )}</div>${S.user && S.ties.some((x) => x.id === 'business') ? `<button class="op gbz" data-ti="${S.user.ties.some((x) => x.k === 'business' && !x.again) ? 'places:' : 'on:business'}"><i>${svg(I.pin, 23, 1.9)}</i><span><b>From Google Business</b><small>Hours, photos and reviews of your place</small></span>${svg(I.go)}</button>` : ''}<div class="way"><details${S.bk === 'google' ? ' open' : ''}><summary><i class="w0">${svg(I.pin, 24, 1.9)}</i><span><b>Your old Google site</b><small>Google closed them in 2024. We look for a saved copy</small></span></summary><label class="nf"><span>Its address, or the name of your business</span><input id="bg" autocapitalize="off" autocomplete="off" spellcheck="false" maxlength="120" placeholder="yourname.business.site" value="${esc(S.bg)}"></label><p class="err" id="bx2" role="alert">${S.bk === 'google' ? esc(S.word || '') : ''}</p><button class="btn" data-a="oldg">Find my old site</button><h3>Or use the file from Google</h3><ol><li>Open <a href="https://takeout.google.com" target="_blank" rel="noopener">takeout.google.com</a> with the account of your business.</li><li>Tap Deselect all, then tick only Google Business Profile.</li><li>Download the file and choose it here.</li></ol><label class="fil">${svg('M12 4v11M7.500 10.500L12 15l4.500-4.500M5 19.500h14', 22, 1.9)}<b>Choose the file from Google</b><input type="file" accept=".zip,.json" data-f7 aria-label="Choose the file you downloaded from Google"></label></details><details${S.tapb ? ' open' : ''}><summary><i class="w1">${svg('M8 4.500h11v13H8zM5 7.500v12.500h10.500', 24, 1.9)}</i><span><b>Your Tap Bio cards</b><small>Tap Bio has closed. Pictures of your cards work</small></span></summary><label class="nf"><span>Links from your cards, if you have them</span><textarea id="bt2" rows="3" maxlength="20000" placeholder="My shop: shop.com">${esc(S.bp)}</textarea></label><p class="err" id="bx3" role="alert">${S.bk === 'cards' ? esc(S.word || '') : ''}</p><label class="fil">${svg('M12 15V4M7.500 8.500L12 4l4.500 4.500M5 19.500h14', 22, 1.9)}<b>Choose pictures of your cards</b><input type="file" accept="image/*" multiple data-f8 aria-label="Choose pictures of your cards, 6 at most"></label><p class="hint">Up to 6 screenshots. Each one becomes a card people swipe. Cut off the clock and the buttons first.</p></details><label class="wy"><i class="w2">${svg('M7 3.500h7l4 4v13H7zM14 3.500v4h4M9.500 12h5M9.500 15.500h5', 24, 1.9)}</i><span><b>Your CV</b><small>PDF or Word. The file stays on this device</small></span>${svg(I.go, 20, 2.2)}<input type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" data-f7 aria-label="Choose your CV, a PDF or Word file"></label><details><summary><i class="w1">${netIcon('linkedin', 24)}</i><span><b>Your LinkedIn</b><small>Work, studies, skills and certificates</small></span></summary><ol><li>Open <a href="https://www.linkedin.com/mypreferences/d/download-my-data" target="_blank" rel="noopener">Get a copy of your data</a> at LinkedIn.</li><li>Ask for Profile, Positions, Education, Skills and Certifications. LinkedIn sends you an email when it is ready.</li><li>Choose the ZIP file here.</li></ol><label class="fil">${svg('M12 15V4M7.500 8.500L12 4l4.500 4.500M5 19.500h14', 22, 1.9)}<b>Choose the file</b><input type="file" accept=".zip" data-f7 aria-label="Choose the file you got from LinkedIn"></label><p class="hint">It is read on this device. Messages and contacts inside it are never opened.</p></details><label class="wy"><i class="w2">${svg('M7 3.500h7l4 4v13H7zM14 3.500v4h4', 24, 1.9)}</i><span><b>A saved file</b><small>A page you saved in your browser, or an export</small></span>${svg(I.go, 20, 2.2)}<input type="file" accept=".html,.htm,.json,.zip,.txt" data-f7 aria-label="Open a saved page or export file"></label></div><details class="pss"${S.pastes ? ' open' : ''}><summary>${svg(I.paste, 22, 1.9)}<b>Paste your links</b></summary><p class="hint">From a note, a message or an old page. One on each line is best.</p><textarea id="bp" rows="5" maxlength="20000" aria-label="Your links and words" placeholder="My shop: shop.com&#10;Instagram: @me">${esc(S.bp)}</textarea><button class="btn w" data-a="sort">Sort them for me</button></details><p class="hint">For a page that has closed, find it on web.archive.org and paste that address. Only bring over a page that is yours.</p></main>`;
  },
  bringing() {
    return `<header class="bar">${BACK}<span></span></header><main class="pub bri mid2"><h1 tabindex="-1">${S.bk === 'told' ? 'Listening to your words' : S.bk === 'cv' ? 'Reading your CV' : S.bk === 'cards' ? 'Getting your cards' : S.bk === 'google' ? 'Looking for your business' : 'Reading your page'}</h1><div class="brg" aria-hidden="true">${petals('#b3124f')}</div><ul class="fnd2" id="fl" role="status"><li class="on">${S.bk === 'told' ? 'Reading what you said' : S.bk === 'cv' ? 'Opening the file on this device' : S.bk === 'cards' ? 'Opening your pictures' : S.bk === 'google' ? 'This can take half a minute' : 'Opening the page'}</li></ul></main>`;
  },
  keep() {
    const g = S.got;
    const ph = (v: string) => (v.length > 46 ? v.slice(0, 44) + '…' : v);
    const row = (k: string, t: string, v: string, i?: string) =>
      `<label class="kp"><i>${i || ''}</i><span><b>${esc(t)}</b>${v ? `<small>${esc(ph(v))}</small>` : ''}${
        (g!.src?.length || 0) > 1 && g!.from?.[k] !== undefined
          ? `<small class="whc" data-sr="${g!.from[k]}">From ${esc(
              g!
                .src![g!.from[k]]!.replace(/^https?:\/\/(www\.)?/, '')
                .split('/')
                .slice(0, 2)
                .join('/')
                .slice(0, 40),
            )}</small>`
          : ''
      }</span><input type="checkbox" data-kp="${esc(k)}"${S.drop[k] ? '' : ' checked'}><u>${svg(I.ok, 17, 3)}</u></label>${(
        g!.alts?.[k as 'name'] || []
      )
        .map(
          (x, i) =>
            `<button class="kpo" data-alt="${k}:${i}">Use “${esc(ph(x.v))}” instead<small>From ${esc(
              host(g!.src?.[x.i] || '')
                .split('/')
                .slice(0, 2)
                .join('/')
                .slice(0, 40),
            )}</small></button>`,
        )
        .join('')}`;
    /* where it was read. One page: said once, on top. More: beside every item. */
    const host = (u: string) => u.replace(/^https?:\/\/(www\.)?/, '').replace(/[/?#]+$/, '');
    const link = (u: string) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(ph(host(u)))}</a>`;
    const src = g!.src || [];
    const where =
      g!.said || g!.score
        ? '<p class="src">Everything here was read from Google Business just now.</p>'
        : src.length === 1
          ? `<p class="src">Everything here was read from ${link(src[0]!)} just now.</p>`
          : src.length
            ? `<p class="src">Read just now from ${src.map(link).join(', ')}. Each item says where it came from.</p>`
            : '';
    const miss = (g!.missed || [])
      .map(
        (m) =>
          `<p class="hint">${esc(host(m.u))} could not be read.${m.link ? ' It is in the list as a link.' : ''}</p>`,
      )
      .join('');
    const group = (t: string, l: string) =>
      l ? `<h2 class="fh">${t}</h2>${l.startsWith('<div') ? l : `<div class="kps">${l}</div>`}` : '';
    const short = (u: string) => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
    return `<header class="bar">${BACK}<span></span></header><main class="pub bri"><h1 tabindex="-1">${g!.saved ? 'We found your old site' : S.bk === 'cards' ? 'We have your cards' : g!.hours || g!.pics ? 'We found your business' : 'What should we keep?'}</h1>${g!.saved ? `<div class="win"><i aria-hidden="true"></i>${g!.pics?.[0] ? `<img alt="" src="${g!.pics[0]}">` : ''}<p><b>${esc(g!.name)}</b><small>Saved ${new Date(g!.saved).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}. Check what has changed since then.</small></p></div>` : ''}${g!.perk ? `<div class="win yr"><p><b>Your first year of Canopy Pro is free</b><small>Because you are moving from Buffer. Publish to save it. Pro has not started yet, and your year begins when it does.</small></p></div>` : ''}<div class="kh">${g!.photo ? `<img alt="" src="${g!.photo}">` : `<i>${ini(g!.name || '?')}</i>`}<label class="nf"><span>What do you do?</span><input id="kj" list="kjl" autocomplete="off" maxlength="40" value="${esc(g!.job)}" placeholder="Baker, plumber"></label></div><datalist id="kjl">${J.map((j) => `<option value="${esc(j.name)}">`).join('')}</datalist><p class="err" id="kx" role="alert"></p><h2 class="fh">How should it feel?</h2><div class="chips fe" role="group" aria-label="How should it feel?">${[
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
      )}</div>${g!.feel ? `<p class="hint">Chosen from the words on your page. Change it if it is wrong.</p>` : ''}${g!.more.length > 12 ? `<p class="hint">A Canopy page holds 12 links of your own. The first 12 are ticked.</p>` : ''}${g!.left ? `<p class="hint">${g!.left === 1 ? 'One link was' : g!.left + ' links were'} left out: on a list of harmful websites.</p>` : ''}${where}${miss}<div class="kps">${g!.name ? row('name', 'Name', g!.name) : ''}${g!.photo ? row('photo', 'Photo', '') : ''}${g!.line ? row('line', 'Line about you', g!.line) : ''}${g!.town ? row('town', 'Town', g!.town) : ''}${g!.hours ? row('hours', 'Opening hours', g!.hours) : ''}${Object.entries(
      g!.nets,
    )
      .map(([n, u]) => row('n:' + n, netName(n), short(u), netIcon(n, 22)))
      .join(
        '',
      )}${g!.more.map((m, i) => row('m:' + i, m.t, short(m.u), svg(I.link, 22, 1.9))).join('')}${g!.mail ? row('mail', 'Email, kept private', g!.mail, svg(I.lock, 22, 1.9)) : ''}${g!.tel ? row('tel', 'Phone, kept private', g!.tel, svg(I.lock, 22, 1.9)) : ''}</div>${group(S.bk === 'cards' ? 'Your cards' : 'Photos', g!.pics?.length ? `<div class="kpi">${g!.pics.map((u, i) => `<label><img alt="" src="${u}"><input type="checkbox" data-kp="i:${i}" aria-label="Photo ${i + 1}"${S.drop['i:' + i] ? '' : ' checked'}><u>${svg(I.ok, 15, 3)}</u></label>`).join('')}</div>` : '')}${group('Keeps itself up to date', (g!.feeds || []).map((x, i) => row('f:' + i, x.t, `${x.posts.length} ${kindOf(x.u)}, checked every hour`)).join(''))}${group('What customers said', (g!.said || []).map((x, i) => row('v:' + i, x.t, x.d, svg(I.star, 20, 1.9))).join('') + (g!.score ? row('v:s', `${g!.score.v} stars on Google`, `${num(Number(g!.score.n))} reviews`, svg(I.star, 20, 1.9)) : ''))}${group('How often your work is cited', (g!.nums || []).map((x, i) => row('q:' + i, x.v, x.t)).join('') + (g!.mates ? row('mates', 'You often write with', g!.mates) : ''))}${group(g!.cv || g!.feeds || S.bk === 'told' ? 'What you do' : 'Services', (g!.own || []).map((x, i) => row('s:' + i, x.t, x.p || '')).join(''))}${group('Timeline', (g!.path || []).map((x, i) => row('p:' + i, x.t, x.y)).join(''))}${group('Projects', (g!.story || []).map((x, i) => row('y:' + i, x.t, x.b)).join(''))}${group('Certificates and awards', (g!.badge || []).map((x, i) => row('b:' + i, x, '')).join(''))}</main><div class="end"><button class="btn" data-a="made">Make my page</button></div>`;
  },
  stats() {
    const d = S.num;
    const pairs = (...l: [string, number][]) => l;
    const bar = (l: { label: string; n: number }[], t: string) => {
      const m = Math.max(...l.map((x) => x.n), 1);
      return l.length
        ? `<section class="cdx"><h2>${t}</h2><div class="brs">${l.map((x) => `<div><span><b>${esc(x.label)}</b><em>${num(x.n)}</em></span><i><s style="width:${((x.n / m) * 100).toFixed(1)}%"></s></i></div>`).join('')}</div></section>`
        : '';
    };
    return `${head()}<main class="pub sta"><h1 tabindex="-1">Visitors</h1>${seg(
      'Period',
      [
        [7, '7 days'],
        [30, '30 days'],
      ],
      S.days,
      'dy',
    )}${
      !d
        ? soon('Counting', 3, 'sk3')
        : !d.views && !d.touch && !d.bots
          ? `<div class="none"><i>${svg(I.eye, 34, 1.7)}</i><b>No visits yet</b><p>Share your link and the first visits show here. Your own visits are not counted.</p><button class="btn" data-a="share">Share my page</button></div>`
          : `<div class="vs"><section><div class="ptl3">${pairs(
              ['Visits', d.views],
              ['Taps', d.taps],
              ['Got in touch', d.touch],
            )
              .map(
                ([t, n], i) =>
                  `<p class="q${i}" style="--i:${i}"><svg viewBox="0 0 120 216" preserveAspectRatio="none" aria-hidden="true"><path d="M60 214C22 154 2 112 2 60a58 58 0 0 1 116 0c0 52-20 94-58 154z"/></svg><span>${t}</span><b class="${n > 9999 ? 'xs' : n > 999 ? 'sm' : ''}">${num(n)}</b>${spark(d.lines?.[(['views', 'taps', 'touch'] as const)[i]!])}</p>`,
              )
              .join(
                '',
              )}</div><p class="hint">Got in touch: ${[d.msgs + (d.msgs === 1 ? ' message' : ' messages'), d.books + (d.books === 1 ? ' booking' : ' bookings'), d.direct + ' taps on call, WhatsApp or email'].join(', ')}.</p></section><section class="cds">${chart(d)}<section class="cdx"><h2>From visit to money</h2><div class="brs fnl">${pairs(
              ['Visits', d.views],
              ['Taps', d.taps],
              ['Got in touch', d.touch],
              ['Booked', d.books],
              ['Brought in money', d.paid.n],
            )
              .map(
                ([t, n], i, l) =>
                  `<div><span><b>${t}</b><em>${num(n)}</em></span><i><s style="width:${Math.min(100, (n / Math.max(...l.map((x) => x[1]), 1)) * 100).toFixed(1)}%"></s></i></div>`,
              )
              .join(
                '',
              )}</div><p class="erd"><b>${money(d.paid.sum)}</b>${d.paid.n ? `earned from ${d.paid.n} ${d.paid.n === 1 ? 'job' : 'jobs'} you wrote down` : 'Write down what a message or visit brought in, and it adds up here.'}</p></section>${led(d.led)}${earned(d.earned)}${helped(d.helped)}${readBars(d.read)}${bar(d.top, 'What people tapped')}${bar(d.from, 'Where they came from')}${bar(d.camps, 'Which post or advert')}</section></div>`
    }${d?.views ? `<button class="yrb" data-a="year">${svg(I.spark, 24, 1.8)}<span><b>Your ${new Date().getFullYear()} as a picture</b><small>Ready for your story</small></span>${svg(I.go)}</button>` : ''}<p class="hint cen">Numbers only. Canopy does not track or recognise anyone.</p></main>`;
  },
  home() {
    if (S.care && !['owner', 'admin'].includes(S.care.role)) return careHome();
    const p = S.page;
    const wk = (p!.week || []).reduce((a, b) => a + b, 0);
    const n = S.name || S.job;
    const st = p!.live
      ? p!.changed
        ? ['ch', 'Changes not published']
        : ['on', 'Online']
      : ['dr', 'Private draft'];
    const c = p!.live ? p!.cal : null;
    const tile = (a: string, i: string, t: string, s: string, cls = '') =>
      `<button class="tl${cls}" data-a="${a}">${svg(i, 26, 1.8)}<span><b>${t}</b><small>${s}</small></span></button>`;
    /* the three numbers somebody opens the app for */
    const cell = (a: string, n: string | number, t: string, hot = false) =>
      `<button data-a="${a}"${hot ? ' class="hot"' : ''}><b class="${String(n).length > 5 ? 'wd' : ''}">${n}</b><span>${t}</span></button>`;
    const mail = p!.unread
      ? cell('inbox', p!.unread, p!.unread === 1 ? 'new message' : 'new messages', true)
      : p!.late
        ? cell('inbox', p!.late, 'waiting for an answer', true)
        : p!.poke
          ? cell('inbox', p!.poke, 'to follow up', true)
          : cell('inbox', p!.msgs, p!.msgs === 1 ? 'message' : 'messages');
    const next = c
      ? cell(
          'cal',
          c.first || (c.on ? 'None' : 'Off'),
          c.on || c.first ? 'next booking' : 'online booking',
          c.news > 0,
        )
      : cell('people', p!.fans, p!.fans === 1 ? 'follower' : 'followers');
    return `<header class="bar hb">${LOGO()}<button class="ico fdi" data-a="find" aria-label="Find anything">${svg('M10.500 4.500a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM15 15l5 5', 23, 1.9)}</button><button class="ico" data-a="me" aria-label="My account">${svg(I.you, 23, 1.9)}</button></header><main class="pub hom${p!.live ? '' : ' dft'}"><div class="hmt">${page(looks()[S.look]!, S.job, 'thumb', S.look, 'button', 'data-a="resume" aria-label="Edit my page"').replace('data-look', 'data-live="1" data-look')}<div><p class="st ${st[0]}"><i></i>${st[1]}</p><h1 tabindex="-1" class="${n.length > 14 ? 'lg' : ''}">${esc(n)}</h1>${p!.live ? `<a class="vw" href="/${esc(p!.slug)}">@${esc(p!.slug)}${svg('M7 17L17 7M9 7h8v8', 18, 2.2)}</a><button class="shr" data-a="share">${svg(I.share, 20, 2)}Share</button>` : `<p class="vw">${esc(S.job)}</p>`}</div></div>${askHome()}${p!.bad?.length ? `<button class="wait warn2" data-a="resume"><span><b>“${esc(p!.bad[0])}” is hidden</b>It leads to an address on a list of harmful websites. Tap to change it.</span>${svg(I.go)}</button>` : ''}${p!.live && p!.changed ? `<button class="wait" data-a="publish"><span><b>Publish your changes</b>Visitors still see the old version</span>${svg(I.go)}</button>` : ''}${p!.odd ? `<button class="wait" data-a="ai"><span><b>Assistants act unusually</b>${num(p!.odd.n)} ${p!.odd.why === 'many' ? 'questions' : 'failed tries'} in an hour. See what they do</span>${svg(I.go)}</button>` : ''}${p!.talked ? `<button class="wait" data-a="rooms"><span><b>${p!.talked === 1 ? 'One new note' : p!.talked + ' new notes'} on your draft</b>From the people you showed it to</span>${svg(I.go)}</button>` : ''}${p!.live ? `<section class="tdy" aria-label="Today">${mail}${next}${cell('stats', num(wk), wk === 1 ? 'visit in 7 days' : 'visits in 7 days')}</section>` : '<button class="btn" data-a="resume">Finish my page</button>'}${nextCard()}<div class="tg4">${tile('people', I.two, 'People', p!.fans ? p!.fans + (p!.fans === 1 ? ' follower' : ' followers') : S.follows ? 'You follow ' + S.follows : 'Find someone')}${p!.live ? tile('ai', I.spark, 'AI assistants', p!.draft.ai === false ? 'Switched off' : p!.draft.less ? 'Only hours and forms' : p!.bots ? p!.bots + (p!.bots === 1 ? ' visit' : ' visits') + ' in 7 days' : 'Switched on', ' nt') : ''}${p!.live ? tile('code', I.qr, 'QR code', 'Print or show it') : ''}${tile('relook', I.pal, 'New look', 'Try another style')}</div>${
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
    }${onAir()}</main>`;
  },
  cal() {
    return `${head()}<main class="pub calp">${S.page!.cal?.on ? `<a class="txt vb seb" href="/${esc(S.page!.slug)}/book">See booking page</a>` : ''}<div id="cd" data-hold></div></main>`;
  },
  me() {
    const u = S.user;
    const p = S.page;
    return `${head()}<main class="pub acc"><h1 tabindex="-1">My account</h1><p class="sub2 em">${esc(u!.email)}</p>${u!.pro ? `<div class="win yr"><p><b>Your first year of Canopy Pro is free</b><small>It begins when Pro starts. Nothing to pay and nothing to do now.</small></p></div>` : ''}
${p ? '' : `<div class="ops"><button class="op" data-a="people"><i>${svg(I.two, 23, 1.9)}</i><span><b>People</b><small>${S.follows ? 'You follow ' + S.follows : 'Nobody yet'}</small></span>${svg(I.go)}</button></div>`}
${S.with.length ? `<h2>Ways to sign in</h2>${S.with.map((x) => `<div class="lk1">${IDP[x.id] || ''}<b>${esc(x.name)}</b>${u!.linked.includes(x.id) ? '<span>Connected</span>' : `<button data-idp="${esc(x.id)}">Connect</button>`}</div>`).join('')}` : ''}
${tieRows()}
<details><summary>${u!.password ? 'Change password' : 'Add a password'}</summary><form id="pf" novalidate>${u!.password ? '<label class="nf"><span>Old password</span><input id="p0" type="password" autocomplete="current-password" maxlength="200"></label>' : ''}<label class="nf"><span>New password, 8 characters or more</span><input id="p1" type="password" autocomplete="new-password" maxlength="200"></label><p class="err" id="px" role="alert"></p><button class="btn w">Save password</button></form></details>
${u!.seats > 1 ? `<details><summary>Signed in on ${u!.seats} devices or browsers</summary><p class="hint" style="margin-bottom:14px">Lost a phone, or used a shared computer? This one stays signed in.</p><button class="btn w" style="margin-bottom:18px" data-a="others">Sign out the others</button></details>` : ''}
${locks()}
<button class="lk2" data-a="pages">${svg(I.grid, 22, 1.9)}<span><b>Pages for others</b><small>${S.cares ? (S.cares === 1 ? 'You look after one' : 'You look after ' + S.cares) : 'For clients, or a second business'}</small></span></button>
${p ? `<button class="lk2 nx2" data-a="copies">${svg('M8.500 8.500h11v11h-11zM5 15.500h-.5v-11h11V5', 22, 1.9)}<span><b>Copies and versions</b><small>One for each season, and every page you published</small></span></button><button class="lk2 nx2" data-a="rooms">${svg(I.two, 22, 1.9)}<span><b>Show my draft to someone</b><small>A secret link, with notes</small></span></button><a class="lk2 nx2" href="/api/export" download>${svg('M12 4v11M7.500 10.500L12 15l4.500-4.500M5 19.500h14', 22, 1.9)}<span><b>Download everything</b><small>Your page, photos, messages and bookings</small></span></a>${p.live ? `<a class="lk2 nx2" href="/api/site.zip" download>${svg('M3.500 12h17M12 3.500c5 5.500 5 11.500 0 17M12 3.500c-5 5.500-5 11.500 0 17M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17z', 22, 1.7)}<span><b>Your page as a website</b><small>Only the public page, ready for GitHub Pages or your own web space</small></span></a>` : ''}` : ''}<p class="lks2"><a href="/ideas">Vote for ideas</a><a href="/new">What is new</a><a href="/privacy">Your privacy</a></p><h2>Leaving</h2><button class="lvo" data-a="out">Sign out</button><details><summary>Delete my account</summary><form id="df" novalidate><p class="hint">This deletes your page, photo and account now. It cannot be undone.</p>${u!.password ? '<label class="nf"><span>Password</span><input id="d1" type="password" autocomplete="current-password" maxlength="200"></label>' : '<label class="ck"><input type="checkbox" id="d2"> Yes, delete everything</label>'}<p class="err" id="dx" role="alert"></p><button class="btn w">Delete my account</button></form></details></main>`;
  },
  people() {
    const o = S.people;
    const mine = S.tab === 'following' || S.tab === 'followers';
    const l = o?.[mine ? (S.tab as 'following') : 'following'];
    const w = S.page?.wait || 0;
    return `${head()}<main class="pub acc ppl"><h1 tabindex="-1">People</h1>${
      S.page
        ? `<div class="pls1" role="group" aria-label="Show">${(
            [
              ['following', 'Following', S.follows || 0],
              ['followers', 'Followers', S.page.fans],
              ['reviews', 'Reviews', 0],
              ['notes', 'Notes', 0],
              ['lists', 'Waiting lists', S.page.joined || 0],
            ] as const
          )
            .map(
              ([k, t, n]) =>
                `<button data-pt="${k}" aria-pressed="${S.tab === k}">${t}<b>${n || ''}</b></button>`,
            )
            .join(
              '',
            )}</div>${w && mine ? `<button class="best" data-pt="notes">${svg(I.star, 18, 2)}${w === 1 ? 'One note or review waits' : w + ' notes and reviews wait'} for you</button>` : ''}`
        : ''
    }${mine ? `<p class="fnp"><a class="fnd" href="/directory">${svg('M10.500 4.500a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM15 15l5 5', 20, 2)}Find someone</a><a class="fnd" href="/picks">${svg(I.star, 20, 1.9)}Picked this week</a></p>` : ''}${!mine ? crowd() : !o ? soon('One moment', 3) : l!.length ? `<ul class="pgd">${l!.map((x, i) => `<li style="--n:${Math.min(i, 8)}"><a href="/${esc(x.un)}" class="pc t${tint(x.un)}">${x.photo ? `<img alt="" src="${esc(x.photo)}" decoding="async"${i > 5 ? ' loading="lazy"' : ''}>` : `<i aria-hidden="true">${ini(x.name)}</i>`}<span><b>${esc(x.name)}</b><small>@${esc(x.un)}</small><small>${esc(x.job)}</small></span></a><button data-un="${esc(x.un)}" aria-label="${S.tab === 'following' ? 'Stop following' : 'Remove follower'} ${esc(x.name)}">${svg(I.x, 18, 2.4)}</button></li>`).join('')}</ul>` : `<div class="none"><i>${svg(I.two, 34, 1.7)}</i><b>${S.tab === 'following' ? 'You follow nobody yet' : 'No followers to show yet'}</b><p>${S.tab === 'following' ? 'Tap Follow on any Canopy page and it lands here.' : 'People who follow your page and have a page of their own show here.'}</p></div>`}${o && S.tab === 'followers' && o.all > l!.length ? `<p class="hint">${o.all - l!.length} more ${o.all - l!.length === 1 ? 'follower has' : 'followers have'} no page online.</p>` : ''}</main>`;
  },
} satisfies Partial<Record<Step, () => string>>;
