/* Card payments: what came in, what went back, and proposals people can sign. */
import { E, icon } from '../shared/html.ts';
import type { Desk, Visit } from './state.ts';

export type Payments = {
  in: {
    id: string;
    at: number;
    name: string;
    what: string;
    start: number;
    part: boolean;
    sum: number;
    back: number;
    receipt: string;
  }[];
  back: { id: string; ref: string; sum: number; name: string; at: number }[];
};
export type Deals = {
  on: boolean;
  money?: string;
  made?: string;
  deals: {
    id: string;
    title: string;
    name: string;
    reply: string;
    sum: number;
    part: number;
    state: 'sent' | 'signed' | 'deposit' | 'changes' | 'no';
    note: string;
    at: number;
    link: string;
    receipt: string;
    /** The last moment it can be signed. */
    until: number;
    parts: { n: number; sum: number; due: number; paid: number; link: string }[];
  }[];
};
export type Credit = { credit: { id: string; what: string; at: number; sum: number } | null };

export const payments = (K: Desk): string => {
  const P = K.S.payments,
    head = '<h2 tabindex="-1">Payments</h2>';
  if (!P) return `${head}<p class="cd-p">Looking…</p>`;
  if (!P.in.length)
    return `${head}<div class="cd-free"><b>No card payments yet</b><p>Each one shows here with its receipt, and you can give money back from the booking.</p></div>`;
  const month = K.ymd(Date.now()).slice(0, 7),
    mine = P.in.filter((x) => K.ymd(x.at).startsWith(month)),
    sum = mine.reduce((a, x) => a + x.sum, 0),
    back = P.back.filter((x) => K.ymd(x.at).startsWith(month)).reduce((a, x) => a + x.sum, 0);
  return `${head}<div class="cd-tiles cd-pt"><div><b>${E(K.price(sum))}</b><span>by card this month</span></div>${back ? `<div><b>${E(K.price(back))}</b><span>given back</span></div>` : ''}</div>
  <div class="cd-rows cd-pays">${P.in
    .map((x) => {
      const words = `<span><b>${E(x.name || 'Somebody')}</b><small>${E(x.what)}${x.start ? ', ' + K.short(x.start) : ''}${x.part ? ', deposit' : ''}</small><small>Paid ${K.short(x.at)}${x.back ? `. ${E(K.price(x.back))} given back` : ''}</small></span><em>${E(K.price(x.sum))}</em>`;
      return `<div class="cd-pay">${x.id ? `<button data-b="${x.id}" data-far="1">${words}</button>` : `<div>${words}</div>`}${x.receipt ? `<a href="${E(x.receipt)}" target="_blank" rel="noopener" aria-label="Receipt for ${E(x.name || 'somebody')}">${icon.receipt}</a>` : ''}</div>`;
    })
    .join('')}</div><p class="cd-h">Fees and payouts are in Invoice Optic and with your card company.</p>`;
};

/** Giving money back, over the desk. */
export const refunding = (K: Desk, b: Visit, left: number, lost: number): string =>
  `<form method="dialog"><button class="cd-x" aria-label="Close">${icon.x}</button></form><p class="cd-when">${E(b.name)}, ${E(b.kind)}</p><h2 id="cd-dn" tabindex="-1">Give money back</h2>
  ${lost ? `<p class="cd-warn">${icon.card}<span><b>${E(K.price(lost))} was taken back by their bank</b>They said to their bank that this payment was wrong. Answer it with your card company.</span></p>` : ''}
  ${
    left
      ? `<form data-f="refund" data-id="${b.id}" class="cd-form"><label><span>How much? At most ${E(K.price(left))}</span><input name="sum" inputmode="decimal" maxlength="10" autocomplete="off" value="${left}"></label><p class="cd-h">It goes to the card they paid with. That takes some days, and card fees are usually not returned to you. This cannot be undone.</p><p class="cd-err" role="alert"></p><button class="cd-btn">Give it back</button></form>`
      : '<p>All of it has gone back.</p>'
  }`;

const STATE: Record<Deals['deals'][number]['state'], [string, string]> = {
  sent: ['Waiting', ''],
  changes: ['Asks for a change', 'ask'],
  signed: ['Signed', 'yes'],
  deposit: ['Signed, deposit paid', 'yes'],
  no: ['Said no', 'no'],
};
/** One line of a proposal that is being written. */
export const dealLine = (what = '', sum = ''): string =>
  `<div class="cd-dl"><label><span>What</span><input name="what" maxlength="200" autocomplete="off" value="${E(what)}"></label><label><span>Amount</span><input name="each" inputmode="decimal" maxlength="10" autocomplete="off" value="${E(sum)}"></label></div>`;
/** Starting words for an agreement. The owner reads and changes them. */
const WORDS: [string, string][] = [
  [
    'Commission',
    'I make one original piece as described above. You see a sketch first, and one round of changes is included. Later changes are charged by the hour. The piece stays mine until everything is paid. I keep the copyright; you may show the piece and pictures of it in private.',
  ],
  [
    'Pictures and rights',
    'You may use the pictures on your own website and social media for as long as you like. Adverts, print runs, resale and passing them on need a separate agreement. Please name me next to the pictures. I may show them as my own work unless you ask me not to.',
  ],
  [
    'Coaching',
    'The sessions happen at the times we agree. You can move one up to 24 hours before; after that it counts. Sessions that are left can be used for six months. What you tell me stays between us, unless somebody is in danger. Coaching is not medical or legal advice.',
  ],
  [
    'Confidential work',
    'Each of us keeps what we learn about the other’s business private, during this work and for two years after it, and uses it only for this work. This is not about things that are public, or that the law makes us share. When we finish, we give back or delete what we were given.',
  ],
];
export const agreement = (k: string): string => WORDS[Number(k)]?.[1] || '';
export const isAgreement = (t: string): boolean => WORDS.some((x) => x[1] === t.trim());
export const dealForm = (K: Desk, o: { name?: string; reply?: string; title?: string } = {}): string =>
  `<form data-f="deal" class="cd-form"><h3>New proposal</h3><div class="cd-2"><label><span>Who is it for?</span><input name="name" maxlength="60" autocomplete="off" value="${E(o.name || '')}"></label><label><span>Their email or phone</span><input name="reply" maxlength="120" autocomplete="off" autocapitalize="off" value="${E(o.reply || '')}"></label></div><label><span>What is it for?</span><input name="title" maxlength="100" autocomplete="off" placeholder="Garden wall" value="${E(o.title || '')}"></label><div class="cd-dls">${dealLine()}</div><button type="button" class="cd-add" data-a="dealline">${icon.plus}Add a line</button><div class="cd-2"><label><span>Deposit when they sign</span><select name="part"><option value="0">None</option><option value="20">20%</option><option value="30" selected>30%</option><option value="50">50%</option><option value="100">All of it</option></select></label><label><span>They can sign it for</span><select name="days"><option value="7">7 days</option><option value="14" selected>14 days</option><option value="30">30 days</option><option value="60">60 days</option></select></label></div><div class="cd-credit" hidden></div><label><span>What you agree on</span><select name="agree" data-agree><option value="">My own words</option>${WORDS.map((x, i) => `<option value="${i}">${x[0]}</option>`).join('')}</select></label><label><span>The words (optional)</span><textarea name="words" rows="3" maxlength="1500"></textarea></label><p class="cd-err" role="alert"></p><button class="cd-btn">Make the proposal</button></form><p class="cd-h">Amounts are in ${E(K.S.R.money)}. Invoice Optic adds your tax, shows the page and keeps the signature. The ready words are a start, not legal advice: change them to fit.</p>`;
export const proposals = (K: Desk): string => {
  const P = K.S.deals,
    head =
      '<h2 tabindex="-1">Proposals</h2><p class="cd-p">A price they can sign on their phone, with a deposit if you want one.</p>';
  if (!K.S.D.pay)
    return `${head}<div class="cd-rows cd-menu cd-lead2"><button data-sub="card"><i class="t1" aria-hidden="true">${icon.card}</i><span><b>Connect card payments first</b><small>Proposals are made in Invoice Optic</small></span>${icon.next}</button></div>`;
  if (!P) return `${head}<p class="cd-p">Looking…</p>`;
  return `${head}${P.made ? `<div class="cd-feed"><code>${E(P.made)}</code><button data-a="copy">Copy</button></div><p class="cd-h">Send them this link. You see here when they sign.</p>` : ''}${P.deals
    .map((d) => {
      const open = d.state === 'sent' || d.state === 'changes';
      const late = open && d.until < Date.now();
      const [words, look] = late ? ['Ran out', 'no'] : STATE[d.state];
      const left = Math.ceil((d.until - Date.now()) / 864e5);
      const rest =
        d.part < 100 && !d.parts.length && (d.state === 'deposit' || (d.state === 'signed' && !d.part));
      return `<article class="cd-deal"><span><b>${E(d.title)}</b><small>${E(d.name)}, ${K.short(d.at)}</small><mark class="${look}">${words}</mark>${open ? `<small>${late ? 'It could be signed until ' + K.short(d.until) : left < 2 ? 'Runs out today' : `${left} days left`}</small>` : ''}${d.note ? `<q>${E(d.note)}</q>` : ''}</span><em>${E(K.price(d.sum))}${d.part ? `<small>${d.part}% first</small>` : ''}</em><div class="cd-ac cd-soft"><a href="${E(d.link)}" target="_blank" rel="noopener">Open</a>${d.receipt ? `<a href="${E(d.receipt)}" target="_blank" rel="noopener">Receipt</a>` : ''}${late ? `<button data-redeal="${d.id}">Offer it again</button>` : ''}<button data-undeal="${d.id}">Remove</button></div>${d.parts.length ? `<div class="cd-parts">${d.parts.map((p) => `<a href="${E(p.link)}" target="_blank" rel="noopener"><span>Part ${p.n} of ${d.parts.length}<small>${p.paid ? 'Paid ' + K.short(p.paid) : 'Until ' + K.short(p.due)}</small></span><b>${E(K.price(p.sum))}</b>${p.paid ? icon.ok : icon.next}</a>`).join('')}<p class="cd-h">Send each link when its month comes. Invoice Optic can remind them.</p></div>` : rest ? `<form data-f="parts" data-id="${d.id}" class="cd-split"><label><span>Pay the rest in parts</span><select name="n">${[2, 3, 4, 5, 6].map((n) => `<option value="${n}"${n === 3 ? ' selected' : ''}>${n} monthly parts</option>`).join('')}</select></label><button class="cd-btn">Make the bills</button><p class="cd-err" role="alert"></p></form>` : ''}</article>`;
    })
    .join('')}${dealForm(K, K.S.dealFor)}`;
};
