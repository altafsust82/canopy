/* Screen: messages. A list with piles, one message with everything about it, and a board. */
import { dayWords, mailOk } from '../../rules.ts';
import type { Message, Stage, Step } from '../types.ts';
import { esc, ini, norm } from '../dom.ts';
import { money, waNo } from '../forms/fields.ts';
import { head as top, I, seg, since, soon, svg } from '../icons.ts';
import { S, tint } from '../state.ts';
import { replyHelp } from '../mind.ts';
import { nudge } from '../tools.ts';

const MAIL = 'M4 6.500h16v11H4zM4.500 7l7.500 6 7.500-6';
const DAY = 864e5;
const CLOCK = 'M12 4a8 8 0 100 16 8 8 0 000-16zM12 8v4.300l2.700 1.700';
const FIND = 'M11 4.500a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zM16 16l4 4';
const BOX = 'M4 8l8-4 8 4v8.500l-8 4-8-4zM4 8l8 4 8-4M12 12v8.500M8 6l8 4';
/* how promising a message looks, always with the reason beside it */
const HEAT: Record<string, [word: string, mark: string]> = {
  hot: [
    'Hot',
    svg(
      'M12 21c-3.900 0-6.500-2.600-6.500-6.100 0-3.700 2.900-5 3.600-8.900 2.300 1 3.300 2.800 3.400 4.700.9-.6 1.400-1.600 1.500-2.700 2.500 1.700 4.500 4 4.500 7 0 3.500-2.600 6-6.500 6z',
      16,
      2,
    ),
  ],
  warm: [
    'Warm',
    svg(
      'M12 8a4 4 0 100 8 4 4 0 000-8zM12 3v1.500M12 19.500V21M3 12h1.500M19.500 12H21M5.600 5.600l1 1M17.400 17.400l1 1M18.400 5.600l-1 1M6.600 17.400l-1 1',
      16,
      2,
    ),
  ],
  cool: ['Can wait', svg(CLOCK, 16, 2)],
};
const RANK = { hot: 0, warm: 1, cool: 2 };

export type Pile = 'ask' | 'wait' | 'later' | 'done';
const PILES: [Pile, string][] = [
  ['ask', 'To answer'],
  ['wait', 'Waiting'],
  ['later', 'Later'],
  ['done', 'Finished'],
];
/** They went quiet: answered over two days ago, and not reminded twice yet. */
const quiet = (m: Message): boolean => !m.done && m.sent > 0 && Date.now() - m.sent > 2 * DAY && m.nudged < 2;
/** Its day to come back has arrived. */
const back = (m: Message): boolean => !m.done && m.later > 0 && m.later <= Date.now();
export const pile = (m: Message): Pile =>
  m.done ? 'done' : m.later > Date.now() ? 'later' : back(m) || !m.sent || quiet(m) ? 'ask' : 'wait';
export const stage = (m: Message): Exclude<Stage, ''> => m.stage || (m.won ? 'won' : m.sent ? 'talk' : 'new');
export const STAGES: [Exclude<Stage, ''>, string][] = [
  ['new', 'New'],
  ['talk', 'Talking'],
  ['quote', 'Quoted'],
  ['won', 'Won'],
];

const days = (x: number): string => {
  const d = Math.floor((Date.now() - x) / DAY);
  return d < 1 ? 'today' : d === 1 ? 'yesterday' : d + ' days ago';
};
const when = (t: number): string =>
  new Date(t).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' });
/** The one thing to know about it, in a few words. */
const status = (m: Message): [words: string, late?: 1] =>
  back(m)
    ? ['Back today, as you asked', 1]
    : m.done
      ? [m.won ? 'Won, ' + money(m.won) : stage(m) === 'won' ? 'Won' : 'Finished']
      : m.later > Date.now()
        ? ['Comes back ' + when(m.later)]
        : quiet(m)
          ? ['No answer since ' + days(m.sent), 1]
          : m.sent
            ? [(m.nudged ? 'You followed up ' : 'You answered ') + days(m.sent)]
            : Date.now() - m.at > 2 * DAY
              ? [`Waiting ${Math.floor((Date.now() - m.at) / DAY)} days`, 1]
              : [since(m.at)];

const face = (m: Message): string => `<i class="av t${tint(m.name)}" aria-hidden="true">${ini(m.name)}</i>`;
const tag = (m: Message): string => {
  const [word, mark] = HEAT[m.heat!] || [];
  return word ? `<em class="hx ${m.heat}">${mark}${word}</em>` : '';
};

const tagsOf = (m: Message): string[] => m.tags.split('\n').filter(Boolean);
/** The messages in the pile that is open, or everything that matches what is searched. */
const chosen = (): Message[] => {
  const q = norm(S.mq);
  const l = q
    ? S.msgs!.filter((m) =>
        q
          .split(' ')
          .every((w) =>
            norm([m.name, m.reply, m.body, m.about, m.via, m.note, m.tags, m.camp].join(' ')).includes(w),
          ),
      )
    : S.msgs!.filter((m) => pile(m) === S.mf && (!S.mt1 || tagsOf(m).includes(S.mt1)));
  return S.hot && (q || S.mf === 'ask')
    ? [...l].sort((a, b) => (RANK[a.heat!] ?? 3) - (RANK[b.heat!] ?? 3) || b.at - a.at)
    : l;
};
const NONE: Record<Pile, string> = {
  ask: 'Nothing to answer. Well done.',
  wait: 'You are not waiting for anybody.',
  later: 'Nothing put away for later.',
  done: 'Nothing finished yet.',
};
/** The rows, on their own, so typing in the search does not draw the whole screen again. */
export const rows = (): string => {
  const l = chosen();
  return l.length
    ? l
        .map((m, i) => {
          const [s, late] = status(m);
          return `<button class="mr${m.read ? '' : ' new'}" data-mo="${esc(m.id)}"${S.mo === m.id ? ' aria-current="true"' : ''} style="--n:${Math.min(i, 8)}">${face(m)}<span><span class="mn"><b>${esc(m.name)}</b>${tag(m)}</span><small class="bd1">${esc(m.body.replace(/\s+/g, ' ').slice(0, 90))}</small><small class="${late ? 'lt' : ''}">${esc(s)}${m.note ? ', with a note' : ''}</small></span></button>`;
        })
        .join('')
    : `<p class="hint nun">${S.mq.trim() ? 'No message has those words.' : NONE[S.mf]}</p>`;
};

const readyBox = (m: Message): string =>
  `<div class="rdy" role="group" aria-label="Your ready answers">${S.ready
    .map((r) =>
      S.rx
        ? `<button class="gone" data-rd="x:${esc(r.id)}" aria-label="Remove ${esc(r.name)}">${esc(r.name)}${svg(I.x, 16, 2.6)}</button>`
        : `<button data-rd="${esc(r.id)}">${esc(r.name)}</button>`,
    )
    .join('')}${
    S.rn === null
      ? `<button class="q" data-a="rnew">${svg(I.plus, 16, 2.6)}${S.ready.length ? 'Save this one' : 'Keep an answer to use again'}</button>${S.ready.length ? `<button class="q" data-a="rcut" aria-pressed="${S.rx}">${S.rx ? 'Done' : 'Remove'}</button>` : ''}`
      : ''
  }</div>${
    S.rn === null
      ? ''
      : `<div class="rnm"><label class="nf"><span>A short name for this answer</span><input id="rn" maxlength="40" value="${esc(S.rn)}" placeholder="My prices"></label><button class="btn w" data-rd="save:${esc(m.id)}">Save</button><p class="err" id="rnx" role="alert"></p><p class="hint">{name} becomes the name of the person you write to.</p></div>`
  }`;

const LATER: [string, number][] = [
  ['Tomorrow', 1],
  ['Next week', 7],
  ['In a month', 30],
];
/** What they wrote, or what they answered in a request form, with the day they ask for and their files. */
const asked = (m: Message): string => {
  const cal = S.page?.cal;
  const past = m.day && m.day < new Date().toISOString().slice(0, 10);
  const body = m.answers.length
    ? `<dl class="ansd">${m.answers.map(([q, a]) => `<div><dt>${esc(q)}</dt><dd>${esc(a)}</dd></div>`).join('')}</dl>`
    : `<p class="bb">${esc(m.body)}</p>`;
  return `${m.warn ? `<p class="wrn">${svg('M12 8v5M12 16.500h.01M12 3.500l9 16.500H3z', 21, 2)}<span><b>Careful with this one</b>It has words that try to tell an AI assistant what to do. Do not paste it into one.</span></p>` : ''}${body}${
    m.files?.length
      ? `<div class="flt">${m.files.map((f, i) => (f.kind === 'pdf' ? `<a href="/a/${f.id}" target="_blank" rel="noopener" class="pdf">${svg('M7 3.500h7l4 4v13H7zM14 3.500v4h4M9.500 12h5M9.500 15.500h5', 26, 1.8)}<span>PDF, ${(f.size / 1e6).toFixed(1)} MB</span></a>` : `<a href="/a/${f.id}" target="_blank" rel="noopener"><img src="/a/${f.id}" alt="Picture ${i + 1} from ${esc(m.name)}" loading="lazy"></a>`)).join('')}</div>`
      : ''
  }<p class="ok2">${since(m.at)}. ${m.okay.includes('news') ? 'They want an answer, and also your news and offers.' : 'They agreed to an answer about this.'}</p>${
    m.day && cal && !past
      ? `<div class="dyc${m.busy ? ' bz' : ''}">${svg(I.cal, 25, 1.9)}<span><b>${esc(dayWords(m.day))}</b><small>${m.held ? 'Held for them in your calendar' : m.busy ? 'You already have something on this day' : 'Nothing in your calendar yet'}</small></span>${m.busy ? '' : `<button data-hold="${m.id}">Hold it</button>`}</div>`
      : ''
  }<div class="tgs" role="group" aria-label="Tags">${tagsOf(m)
    .map(
      (t) =>
        `<button data-tag="x:${esc(t)}" aria-label="Remove tag ${esc(t)}">${esc(t)}${svg(I.x, 15, 2.6)}</button>`,
    )
    .join(
      '',
    )}${tagsOf(m).length < 6 ? '<input id="tgn" maxlength="24" placeholder="Add a tag" aria-label="Add a tag, then press Enter" enterkeyhint="done">' : ''}</div>`;
};
const day = (t: number): string => {
  const d = new Date(t);
  return d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: '2-digit' }),
  });
};
/** Everything with this person: messages, answers, visits, proposals and reviews. */
const story = (m: Message): string => {
  const o = S.one;
  if (o?.id !== m.id || (o.list.length < 2 && !o.maybe.length)) return '';
  const l = o.all ? o.list : o.list.slice(-6);
  const first = esc(m.name.trim().split(/\s+/)[0]);
  return `<section class="tln"><h3 id="tlh" tabindex="-1">Everything with ${first}</h3><p>Known since ${esc(new Date(o.since).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }))}${o.ways.length > 1 ? `. ${o.ways.length} addresses joined` : ''}</p>${o.maybe
    .map(
      (x) =>
        `<div class="smp"><span><b>Is this ${first} too?</b><small>${esc(x.reply)}, ${x.n === 1 ? '1 message' : x.n + ' messages'}</small></span><button class="rb" data-same="yes:${esc(x.reply)}">Yes, join</button><button class="txt" data-same="no:${esc(x.reply)}">No</button></div>`,
    )
    .join(
      '',
    )}${l.length < o.list.length ? `<button class="txt" data-a="tlall">Show ${o.list.length - l.length} earlier</button>` : ''}<ol>${l
    .map((x) => {
      const w = `<b>${esc(x.t)}</b>${x.s ? `<small>${esc(x.s)}</small>` : ''}`;
      return `<li class="k-${x.k}"><i aria-hidden="true"></i>${x.id && x.id !== m.id && x.k === 'wrote' ? `<button data-mo="${esc(x.id)}">${w}</button>` : `<span>${w}</span>`}<time datetime="${new Date(x.at).toISOString()}">${day(x.at)}</time></li>`;
    })
    .join('')}</ol></section>`;
};
const WAY: [string, string][] = [
  ['make', 'Being made'],
  ['way', 'On its way'],
  ['pick', 'Ready to collect'],
  ['done', 'Delivered'],
];
/** Where an order is. The buyer gets one link that keeps showing the newest word. */
const parcel = (m: Message): string => {
  if (!S.page?.live || !(m.parcel || stage(m) === 'won' || /^an order/i.test(m.about || ''))) return '';
  const x = m.parcel;
  const id = esc(m.id);
  return `<details class="pss prcl" data-key="prc"${x ? ' open' : ''}><summary>${svg(BOX, 22, 1.9)}<b>${x ? 'Their order: ' + WAY.find((y) => y[0] === x.state)![1].toLowerCase() : 'Their order and files'}</b></summary><div class="chips" role="group" aria-label="Where is it?">${WAY.map(([k, t]) => `<button data-pcl="${k}:${id}" aria-pressed="${x?.state === k}"><span>${t}</span></button>`).join('')}</div><label class="nf"><span>Tracking link (optional)</span><input id="pcu" inputmode="url" autocapitalize="off" autocomplete="off" spellcheck="false" maxlength="400" placeholder="Paste it from the post or courier" value="${esc(x?.url || '')}"></label><label class="nf"><span>A few words (optional)</span><input id="pcn" maxlength="300" placeholder="Packed in two boxes" value="${esc(x?.note || '')}"></label><label class="nf"><span>Link to their finished files (optional)</span><input id="pcf" inputmode="url" autocapitalize="off" autocomplete="off" spellcheck="false" maxlength="400" placeholder="Drive, Dropbox or your gallery" value="${esc(x?.file || '')}"></label><p class="err" id="pcx" role="alert"></p>${
    x?.file
      ? x.free
        ? `<p class="ltr">${svg(I.ok, 19, 2.4)}<span>Their files are open</span><button data-pcl="shut:${id}">Close them</button></p>`
        : `<p class="ltr">${svg(CLOCK, 19, 2)}<span>Their files wait until everything is paid</span><button data-pcl="free:${id}">They paid</button></p>`
      : ''
  }${
    x
      ? `<button class="btn w" data-pcl="say:${id}">Write to them with the link</button><p class="hint"><a href="${esc(x.link)}" target="_blank">See what they see</a></p>`
      : `<p class="hint">Tap where it is. They get one link that always shows the newest word. Files open there once everything is paid: by itself with Invoice Optic, or when you say so.</p>`
  }</details>`;
};
/** One message, with everything somebody may want to do about it. */
const detail = (m: Message): string => {
  const id = esc(m.id);
  const mail = mailOk(m.reply);
  const t = esc(m.reply.replace(/[^+\d]/g, ''));
  const wa = mail ? '' : waNo(m.reply);
  const g = stage(m);
  const again = quiet(m);
  const send = (
    mail ? [['mail', 'Send by email']] : [['sms', 'Text'], ...(wa ? [['wa', 'WhatsApp']] : [])]
  ).concat([['copy', 'Copy']]);
  const info = [
    m.about && (m.form ? m.about : 'About ' + m.about),
    m.via && 'came from ' + m.via,
    m.camp && 'through ' + m.camp,
    m.bot && 'written with ' + m.bot,
  ]
    .filter(Boolean)
    .join(', ');
  return `<article class="md" data-key="${id}" aria-labelledby="mdh"><header>${face(m)}<div><h2 id="mdh" tabindex="-1">${esc(m.name)}</h2><small>${esc(info || since(m.at))}</small></div><button class="ico" data-del="${id}" aria-label="Delete message from ${esc(m.name)}">${svg(I.bin, 21, 1.9)}</button><button class="ico cls" data-a="back" aria-label="Close this message">${svg(I.x, 22, 2.1)}</button></header>${asked(m)}${
    m.heat ? `<p class="why2">${tag(m)}${esc((m.why || []).join('. '))}</p>` : ''
  }<h3>${again ? 'No answer yet? Send a friendly reminder' : m.sent ? 'Write again' : 'Your answer'}</h3>${readyBox(m)}<textarea class="ans" data-nt="${id}" rows="4" maxlength="1500" aria-label="Your answer to ${esc(m.name)}" placeholder="Hi ${esc(m.name.trim().split(/\s+/)[0])}, …">${esc(m.txt ?? (again ? nudge(m) : ''))}</textarea>${replyHelp(m.id)}<p class="err" id="ntx" role="alert"></p><div class="snd">${send
    .map(([k, n], j) => `<button class="rb${j ? ' w' : ''}" data-nd="${k}:${id}">${n}</button>`)
    .join(
      '',
    )}${mail ? '' : `<a class="rb w" href="tel:${t}">Call</a>`}</div><p class="hint">It goes from your own ${mail ? 'email' : 'phone'}. ${esc(m.reply)}</p>${
    m.sent || m.done
      ? ''
      : `<button class="txt okd" data-sn="${id}" aria-pressed="false">${svg(I.ok, 17, 3)}I answered another way</button>`
  }<label class="nt2"><span>Note, only you see this</span><textarea data-no="${id}" rows="2" maxlength="1000" placeholder="What to remember about them">${esc(m.note)}</textarea></label>${story(m)}<h3>How far is it?</h3><div class="seg stg" role="group" aria-label="How far is it?">${STAGES.map(([k, n]) => `<button data-sg="${k}:${id}" aria-pressed="${g === k}">${n}</button>`).join('')}</div>${
    g === 'won'
      ? `<label class="nf wn"><span>What did it bring in? Only you see this</span><input data-won="${id}" inputmode="decimal" maxlength="14" placeholder="0" value="${m.won ? esc(money(m.won)) : ''}"></label>`
      : ''
  }${
    m.done
      ? ''
      : m.later > Date.now()
        ? `<p class="ltr">${svg(CLOCK, 19, 2)}<span>Comes back ${esc(when(m.later))}</span><button data-lt="0:${id}">Bring it back</button></p>`
        : `<h3>Not now? Bring it back</h3><div class="chips lts1">${LATER.map(([n, d]) => `<button data-lt="${d}:${id}"><span>${n}</span></button>`).join('')}</div>`
  }${parcel(m)}${S.page?.cal?.on && !m.done ? `<button class="btn w fnb rvb" data-deal="${id}">${svg('M7 3.500h7l4 4v13H7zM14 3.500v4h4M9.500 12.500h5M9.500 16h3', 20, 1.9)}Send a proposal</button>` : ''}${(m.done || g === 'won') && S.page?.live && m.asked !== 2 ? `<button class="btn w fnb rvb" data-askr="${id}">${svg(I.star, 20, 1.9)}${m.asked ? 'Ask for the review again' : 'Ask for a review'}</button>` : ''}<button class="btn w fnb" data-ok1="${id}">${m.done ? 'Open it again' : 'Finish'}</button></article>`;
};

/** The tags in use, to show only those messages. */
const tagRow = (): string => {
  const n = new Map<string, number>();
  for (const m of S.msgs!) if (pile(m) === S.mf) for (const t of tagsOf(m)) n.set(t, (n.get(t) || 0) + 1);
  if (S.mt1 && !n.has(S.mt1)) n.set(S.mt1, 0);
  return n.size > 1 || S.mt1
    ? `<div class="tgr" role="group" aria-label="Tags">${[...n]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 12)
        .map(
          ([t, c]) =>
            `<button data-tag="f:${esc(t)}" aria-pressed="${S.mt1 === t}">${esc(t)}<b>${c || ''}</b></button>`,
        )
        .join('')}</div>`
    : '';
};
const board = (): string =>
  `<div class="brd">${STAGES.map(([k, n]) => {
    const l = S.msgs!.filter((m) => stage(m) === k && (k === 'won' || !m.done));
    const sum = l.reduce((a, m) => a + (m.won || 0), 0);
    return `<section data-col="${k}" aria-label="${n}"><h2>${n}<small>${l.length}</small>${sum ? `<em>${money(sum)}</em>` : ''}</h2><div>${l
      .slice(0, 60)
      .map(
        (m) =>
          `<button class="bc" draggable="true" data-mo="${esc(m.id)}"${S.mo === m.id ? ' aria-current="true"' : ''}>${face(m)}<b>${esc(m.name)}</b><small class="bd1">${esc(m.body.replace(/\s+/g, ' ').slice(0, 70))}</small><span>${tag(m)}${m.via ? `<em class="hx">${esc(m.via)}</em>` : ''}</span></button>`,
      )
      .join('')}</div></section>`;
  }).join('')}</div>`;

export const inboxViews = {
  inbox() {
    const l = S.msgs;
    const open = l?.find((m) => m.id === S.mo);
    const head = top();
    const more =
      S.page?.cal === null
        ? ''
        : `<button class="mlk" data-a="auto">${svg(I.spark, 21, 1.9)}Automatic</button><button class="mlk" data-a="news">${svg(MAIL, 21, 1.9)}News</button>`;
    const how = l?.length
      ? `<div class="bdt">${seg(
          'Show as',
          [
            [0, 'List'],
            [1, 'Board'],
          ],
          S.mb ? 1 : 0,
          'bd',
        )}</div>`
      : '';
    if (!l)
      return `${head}<main class="pub ibx full"><section class="ml"><h1 tabindex="-1">Messages</h1>${soon('Opening your messages', 4)}</section></main>`;
    if (!l.length)
      return `${head}<main class="pub acc ibx"><h1 tabindex="-1">Messages</h1><div class="none"><i>${svg(I.chat, 34, 1.7)}</i><b>No messages yet</b><p>${S.page?.live ? 'Share your page so people can write to you.' : 'Publish your page so people can write to you.'}</p><button class="btn" data-a="${S.page?.live ? 'code' : 'resume'}">${S.page?.live ? 'Show my QR code' : 'Open my page'}</button></div>${more ? `<div class="srr mid3">${more}</div>` : ''}</main>`;
    const n = (p: Pile) => l.filter((m) => pile(m) === p).length;
    const heat = l.filter((m) => m.heat && pile(m) === 'ask').length > 1;
    return `${head}<main class="pub ibx full${open ? ' open' : ''}${S.mb ? ' board' : ''}"><section class="ml"><div class="hd1"><h1 tabindex="-1">Messages</h1>${how}</div><div class="srr"><label class="srch">${svg(FIND, 21, 2)}<input id="mq" type="search" maxlength="60" autocomplete="off" placeholder="Search" aria-label="Search your messages" value="${esc(S.mq)}"></label>${more}</div>${
      S.mb
        ? board()
        : `<div class="pls1" role="group" aria-label="Which messages">${PILES.map(([k, t]) => `<button data-fl="${k}" aria-pressed="${S.mf === k && !S.mq.trim()}">${t}<b>${n(k) || ''}</b></button>`).join('')}</div>${tagRow()}${heat && S.mf === 'ask' ? `<button class="best" data-hot="${S.hot ? 0 : 1}" aria-pressed="${S.hot}">${svg(S.hot ? I.ok : 'M8 5v14M4.500 15.500L8 19l3.500-3.500M14 7h6M14 12h4M14 17h2', 18, 2.2)}Best chances first</button>` : ''}<div id="mls">${rows()}</div>`
    }</section>${open ? detail(open) : `<div class="md nul" aria-hidden="true">${svg(I.chat, 40, 1.4)}<p>Choose a message</p></div>`}</main>`;
  },
} satisfies Partial<Record<Step, () => string>>;
