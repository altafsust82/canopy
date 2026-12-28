/* Screen: what AI assistants may do with the page, what they see, and what they did. */
import { head, I, since, svg } from '../icons.ts';
import { esc } from '../dom.ts';
import { readyCard } from '../next.ts';
import { S } from '../state.ts';

/** What an assistant asked for, in plain words. */
const DID: Record<string, string> = {
  get_tree_summary: 'Read who you are',
  list_capabilities: 'Asked what it can do here',
  get_node_details: 'Read a part of your page',
  get_available_slots: 'Looked at your free times',
  draft_booking: 'Prepared a booking',
  draft_message: 'Prepared a message',
  draft_request: 'Filled in a request form',
  'read the page': 'Read your page',
};
const did = (): string => {
  const l = S.calls;
  const n = l?.length || 0;
  return l
    ? `<section class="did"><h2>What assistants did</h2>${
        n
          ? `<ul>${l
              .slice(0, 12)
              .map(
                (c) =>
                  `<li><b>${DID[c.tool] || 'Tried something that is not here'}${c.ok || !DID[c.tool] ? '' : ', but it did not work'}</b><small>${esc(c.who)}, ${since(c.at).toLowerCase()}</small></li>`,
              )
              .join('')}</ul>`
          : '<p>Nothing yet. When one reads your page, you see it here.</p>'
      }<p>Only what programs say about themselves. No visitor is named.</p></section>`
    : '';
};
const PART: Record<string, string> = {
  services: 'Services and their prices',
  credentials: 'Certificates and awards',
  projects: 'Projects',
  timeline: 'Timeline',
  prices: 'Price list',
  packages: 'Packages',
  questions: 'Questions and answers',
  videos: 'Videos',
  files: 'Files',
  reviews: 'Reviews',
  seen_in: 'Seen in',
  coming_up: 'What is coming up',
  places: 'Places',
  request_forms: 'Request forms',
  latest: 'Latest posts',
  numbers: 'Numbers',
  notes: 'Notes',
  highlights: 'Highlights',
  tips: 'Ways to say thanks',
  guest_book: 'Guest book',
  newsletter: 'Newsletter',
  ratings: 'Ratings elsewhere',
  donations: 'Donations',
  media_kit: 'Media kit',
  links: 'Links and accounts',
  contact: 'Phone and email you show',
  hours: 'Hours and status',
  photos: 'Photos',
  booking: 'Free times and booking',
};
export type May = 'all' | 'less' | 'none';
export const may = (): May => (S.page!.draft.ai === false ? 'none' : S.page!.draft.less ? 'less' : 'all');

export const aiViews = {
  ai() {
    const p = S.page!;
    const n = (S.name || 'you').split(' ')[0]!;
    const m = may();
    const c = p.cal?.on;
    const choice = (k: May, t: string, s: string) =>
      `<button class="mch" data-may="${k}" aria-pressed="${m === k}"><i aria-hidden="true">${svg(I.ok, 15, 3.2)}</i><span><b>${t}</b><small>${s}</small></span></button>`;
    const see = S.sees;
    return `${head()}<main class="pub aip"><h1 tabindex="-1">Let assistants help people find you</h1><p class="sub3">ChatGPT, Claude and others can prepare a message or a booking for somebody. A person always checks and sends it.</p>${
      m === 'none'
        ? ''
        : `<div class="cht" id="ch" role="log">${S.chat.length ? S.chat.map(([w, t]) => `<p class="${w}">${esc(t)}</p>`).join('') : `<p class="hint2">Try it. The answers come from your real page.</p>`}</div><div class="asks"><button data-ask1="get_tree_summary">What does ${esc(n)} do?</button>${c && m === 'all' && !p.draft.mute?.includes('booking') ? `<button data-ask1="get_available_slots">When is ${esc(n)} free?</button>` : ''}${S.msg ? `<button data-ask1="draft_message">Send ${esc(n)} a message</button>` : ''}</div>`
    }${m === 'none' ? '' : readyCard()}<h2 class="aih">What may they do?</h2><div class="mcs" role="group" aria-label="What may assistants do?">${choice('all', 'Read my page and prepare', `Everything visitors see${c ? ', and your free times' : ''}`)}${choice('less', 'Only hours and forms', 'For work where little should be told, such as care or law')}${choice('none', 'Nothing', 'They get no answer from Canopy')}</div>${
      m === 'none'
        ? ''
        : `<form id="hf" class="hnt" novalidate><label for="ht">What should they know about your work?</label><textarea id="ht" rows="3" maxlength="300" placeholder="I only take weddings with fewer than 80 guests">${esc(p.draft.hint || '')}</textarea><p class="err" id="hx" role="alert"></p><button class="rb">Save</button></form>${
            see
              ? `<details class="see"${S.seeing ? ' open' : ''}><summary>What they see</summary>${m === 'less' ? '<p>Your name, work, town, hours and forms. Nothing else.</p>' : `<p>Switch off what should stay for people only. Visitors still see it.</p><div>${see.parts.map((x) => `<label class="tg"><span><b>${PART[x.id]}</b>${x.n > 1 ? `<small>${x.n}</small>` : ''}</span><input type="checkbox" role="switch" data-mu1="${x.id}"${x.on ? ' checked' : ''}></label>`).join('')}</div>`}<h3>Exactly what they get</h3><pre tabindex="0" aria-label="Your page as assistants get it">${esc(JSON.stringify(see.data, null, 2))}</pre></details>`
              : ''
          }`
    }${did()}<label class="tg"><span><b>Keep AI training robots out</b><small>Robots that say who they are get no page and no pictures. Your pictures carry a “not for AI training” label. One that hides its name can still slip in.</small></span><input type="checkbox" role="switch" data-as="shy"${p.draft.shy ? ' checked' : ''}></label>${m === 'none' ? '' : `<details><summary>For technical people</summary><p>Tools address (MCP)</p><div class="cpy"><code>${esc(p.url)}/mcp</code><button data-cp="${esc(p.url)}/mcp">Copy</button></div><p>Text for assistants</p><div class="cpy"><code>${esc(p.url)}/llms.txt</code><button data-cp="${esc(p.url)}/llms.txt">Copy</button></div><p>All listed pages, for an assistant that searches</p><div class="cpy"><code>${esc(S.base)}/mcp</code><button data-cp="${esc(S.base)}/mcp">Copy</button></div></details>`}</main>`;
  },
};
