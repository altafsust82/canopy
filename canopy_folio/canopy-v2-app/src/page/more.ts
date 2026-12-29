/* The second round of parts: homes on a map, licences, a course, a first price, an area, before and after, something to try,
   groups, people to recommend, dates, a shop and direct payment. Drawn with the same card and button as the first round. */
import { CanopyQR } from '../qr.ts';
import * as Reads from '../reads.ts';
import { amount, risky } from '../rules.ts';
import type { Bit, Block } from '../types.ts';
import { ICONS, L } from './html.ts';
import { mix } from './mix.ts';
import type { Escape, Me } from './types.ts';

/** What blocks.ts lends: the frame of a part, a link, and the two buttons that reach the owner. */
export type Tools = {
  real?: boolean;
  wrap: (inner: string, cls?: string) => string;
  a: (url: string, html: string, cls: string, attributes?: string) => string;
  ask: (about: string, words: string) => string;
  list: (about: string, words: string, icon?: string) => string;
};

const PLUS = L('M12 5v14M5 12h14');
const COPY = L('M9 9h10.500v10.500H9zM15 5H5v10', 2);
const ARROWS = L('M9 7l-5 5 5 5M15 7l5 5-5 5', 2.4);
const SHIELD = L(
  'M12 2.800l7.500 2.800v5.700c0 4.700-3.200 8-7.500 9.700-4.300-1.700-7.500-5-7.500-9.700V5.600zM8.500 11.800l2.500 2.500 4.600-4.800',
  1.8,
);
const CUBE = L(
  'M12 3.200l7.800 4.400v8.800L12 20.800l-7.800-4.400V7.600zM4.400 7.800L12 12l7.600-4.200M12 12v8.600',
  1.9,
);
const YES = L('M5 12.500l4.500 4.500L19 7.500', 2.4);
const TRY = L('M5 5.500h14v13H5zM10 9.500v5l4.500-2.500z', 1.9);
const CHAT = ICONS.MSG;

const whole = (u: string): string => (/^https?:/i.test(u) ? u : 'https://' + u);
const okUrl = (u?: string): string => (u && !risky(whole(u)) ? whole(u) : '');
/** The first letter of a name, for a tile without a picture. */
const letter = (t: string): string => (t.match(/[\p{L}\p{N}]/u) || ['•'])[0]!.toUpperCase();
/** "$745,000" is "$745k" on a pin. Words stay words. */
export const pinWords = (p = ''): string => {
  const n = amount(p);
  if (n < 1000) return p.slice(0, 9).trim() || '•';
  const sign = /[^\d\s.,]{1,3}/.exec(p.replace(/^(from|about)\s+/i, ''))?.[0] || '';
  const s = n
    .toLocaleString('en', { notation: 'compact', maximumFractionDigits: n >= 1e6 || n < 1e4 ? 2 : 0 })
    .toLowerCase();
  return /\d\s*[^\d\s.,]+$/.test(p) && !/^[^\d\s.,]/.test(p.trim()) ? s + ' ' + sign : sign + s;
};
const TZ = { timeZone: 'UTC' } as const;
/** A date is kept as the time on the clock at that place, so it reads the same everywhere. */
const day = (at: string) => {
  const d = new Date(at);
  return {
    n: d.toLocaleDateString('en-GB', { day: 'numeric', ...TZ }),
    m: d.toLocaleDateString('en-GB', { month: 'short', ...TZ }),
    w: d.toLocaleDateString('en-GB', { weekday: 'long', ...TZ }),
    y: d.getUTCFullYear(),
    t:
      d.getUTCHours() || d.getUTCMinutes()
        ? d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', ...TZ })
        : '',
  };
};
const monthYear = (d: string): string =>
  new Date(d).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', ...TZ });
const SOLD: Record<string, string> = { offer: 'Under offer', sold: 'Sold', let: 'Taken' };

/** Lines like a hill on a map. They are only drawing: no map company is asked for anything. */
const GROUND = `<svg class="ygr" viewBox="0 0 358 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.4" opacity=".13">${[
  0, 1, 2, 3, 4, 5, 6,
]
  .map(
    (i) =>
      `<path d="M-20 ${36 + i * 34}c${88 + i * 4}-${42 - i * 5} ${148 - i * 6} ${30 + i * 2} ${230 - i * 3}-${10 + i * 3}s${112 + i * 3} ${4 + i} 172-${30 - i * 4}"/>`,
  )
  .join('')}</g></svg>`;

const code = (t: string): string => {
  const g = CanopyQR(t);
  if (!g) return '';
  const n = g.length;
  const d = g.flatMap((r, y) => r.flatMap((v, x) => (v ? [`M${x + 3} ${y + 3}h1v1h-1z`] : []))).join('');
  return `<svg class="yqr" viewBox="0 0 ${n + 6} ${n + 6}" role="img" aria-label="Code to scan" shape-rendering="crispEdges"><rect width="100%" height="100%" rx="3" fill="#fff"/><path fill="#160a10" d="${d}"/></svg>`;
};

/** Up to eight scores as a web, and the same scores as words below it. Under three there is no web to draw. */
const radar = (E: Escape, l: Bit[], who: string): string => {
  const n = l.length;
  const R = 104;
  const at = (i: number, r: number): [number, number] => {
    const w = (i / n) * 2 * Math.PI - Math.PI / 2;
    return [Math.round((180 + r * Math.cos(w)) * 10) / 10, Math.round((146 + r * Math.sin(w)) * 10) / 10];
  };
  const ring = (r: (i: number) => number) => l.map((_, i) => at(i, r(i)).join(',')).join(' ');
  const usual = l.filter((x) => x.w).length === n;
  const label = (x: Bit, i: number) => {
    const [px, py] = at(i, R + 15);
    const side = Math.abs(px - 180) < 12 ? 'middle' : px > 180 ? 'start' : 'end';
    const w = x.t!.split(' ');
    let one = w.shift() || '';
    while (w.length && (one + ' ' + w[0]).length < 12) one += ' ' + w.shift();
    const two = w.join(' ');
    const up = two ? (py < 60 ? -14 : py > 225 ? 4 : -4) : 4;
    return `<text x="${px}" y="${py + up}" text-anchor="${side}">${E(one)}${two ? `<tspan x="${px}" dy="16">${E(two)}</tspan>` : ''}</text>`;
  };
  return `<div class="yrd">${
    n > 2
      ? `<svg viewBox="0 0 360 292" aria-hidden="true">${[0.25, 0.5, 0.75, 1].map((k) => `<polygon class="g" points="${ring(() => R * k)}"/>`).join('')}${l.map((_, i) => `<path class="g" d="M180 146L${at(i, R).join(' ')}"/>`).join('')}${usual ? `<polygon class="u" points="${ring((i) => (+l[i]!.w! / 10) * R)}"/>` : ''}<polygon class="m" points="${ring((i) => (+l[i]!.v! / 10) * R)}"/>${l.map((x, i) => `<circle r="4.500" cx="${at(i, (+x.v! / 10) * R)[0]}" cy="${at(i, (+x.v! / 10) * R)[1]}"/>`).join('')}${l.map(label).join('')}</svg>`
      : ''
  }<dl>${l.map((x) => `<div><dt>${E(x.t!)}</dt><dd><i style="--v:${+x.v! * 10}%${x.w ? `;--u:${+x.w * 10}%` : ''}"></i><b>${E(x.v!)}</b></dd></div>`).join('')}</dl><p class="xsm">Out of 10, as ${who} sees it.${l.some((x) => x.w) ? ` <span class="yus">The line shows what is usual elsewhere.</span>` : ''}</p></div>`;
};
export const more = (E: Escape, me: Me, b: Block, T: Tools): string => {
  const { real, wrap, a, ask, list } = T;
  const li = b.l;
  const each = (f: (x: Bit, i: number) => string): string => li.map(f).join('');
  const who = E(me.name || 'the owner');
  const button = (words: string, cls: string, attributes: string): string =>
    real
      ? `<button type="button" class="bxb ${cls}"${attributes}>${words}</button>`
      : `<div class="bxb ${cls}">${words}</div>`;

  switch (b.k) {
    case 'home': {
      const on = li.flatMap((x, i) => {
        const g = Reads.geo(x.g);
        return g ? [{ x, i, g }] : [];
      });
      const p = Reads.plot(
        on.map((o) => o.g),
        100,
        67,
        14,
      );
      const s = Reads.scale(p.unit);
      const map = on.length
        ? `<div class="ymp">${GROUND}${on
            .map((o, n) => {
              const at = `style="left:${p.at[n]![0]}%;top:${Math.round((p.at[n]![1] / 67) * 1000) / 10}%"`;
              const cls = `ypn${o.x.s ? ' off' : ''}`;
              return real
                ? `<button type="button" class="${cls}" ${at} data-pin="${o.i}" aria-label="${E(o.x.t! + (o.x.p ? ', ' + o.x.p : ''))}"${n ? '' : ' aria-current="true"'}>${E(pinWords(o.x.p))}</button>`
                : `<span class="${cls}" ${at}${n ? '' : ' aria-current="true"'}>${E(pinWords(o.x.p))}</span>`;
            })
            .join(
              '',
            )}<small class="ysc" aria-hidden="true"><i style="width:${s.wide.toFixed(1)}cqi"></i>${s.words}</small></div>`
        : '';
      return wrap(
        `${map}<div class="yhm${li.length > 1 ? ' n' : ''}">${each((x, i) => {
          const g = Reads.geo(x.g);
          const to = g
            ? `https://www.google.com/maps/search/?api=1&query=${g[0]},${g[1]}`
            : x.a
              ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(x.a)
              : '';
          return `<article class="yh1" data-home="${i}">${x.w ? `<img src="${E(x.w)}" alt="${E(x.t!)}" loading="lazy">` : `<i class="yno">${letter(x.t!)}</i>`}${x.s ? `<em>${SOLD[x.s] || ''}</em>` : ''}<p class="yrw"><b>${E(x.t!)}</b>${x.p ? `<b>${E(x.p)}</b>` : ''}</p>${x.a ? `<p>${E(x.a)}</p>` : ''}${x.d ? `<p>${E(x.d)}</p>` : ''}<div class="two">${x.s === 'sold' || x.s === 'let' ? ask(x.t!, 'Ask about others like it') : ask('A visit to ' + x.t, 'Ask for a visit')}${okUrl(x.u) ? a(okUrl(x.u), 'Details', 'bxb', ' data-tap="A listing"') : to ? a(to, 'Map', 'bxb', ' data-tap="Map"') : ''}</div></article>`;
        })}</div>`,
      );
    }
    case 'cred':
      return wrap(
        each((x) => {
          const orcid = /^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/.test(x.n || '') ? 'https://orcid.org/' + x.n : '';
          const u = okUrl(x.u) || orcid;
          const past = !!x.e && Date.parse(x.e) + 864e5 < Date.now();
          const no = [
            x.n && (orcid ? 'ORCID iD ' : 'No. ') + E(x.n),
            x.e && (past ? 'ended in ' : 'valid until ') + monthYear(x.e),
          ]
            .filter(Boolean)
            .join(', ');
          return `<article class="ycr${past ? ' past' : ''}">${SHIELD}<div><b>${E(x.t!)}</b>${x.i ? `<p>${E(x.i)}</p>` : ''}${no ? `<p class="yno1">${no.charAt(0).toUpperCase() + no.slice(1)}</p>` : ''}${u ? a(u, 'Check it there' + ICONS.UP, 'ylk', ' data-tap="A licence"') : ''}</div></article>`;
        }),
      );
    case 'week':
      return wrap(
        `<ol class="ywk">${each((x, i) => {
          const u = okUrl(x.u);
          const top = `<i>${i + 1}</i><span><b>${E(x.t!)}</b>${x.m ? `<small>${E(x.m)}</small>` : ''}</span>`;
          return x.d || u
            ? `<li><details><summary>${top}${PLUS}</summary><div>${x.d ? `<p>${E(x.d)}</p>` : ''}${u ? a(u, 'See this lesson', 'ylk') : ''}</div></details></li>`
            : `<li><p>${top}</p></li>`;
        })}</ol>${ask('The course', 'Ask for a place')}`,
      );
    case 'calc': {
      const money = li[0]!.m || 'USD';
      return wrap(
        `<form class="yca" data-yca="${E(money)}" novalidate>${each((x, i) => {
          const type = x.b ? 'checkbox' : 'radio';
          return `<fieldset><legend>${E(x.t!)}</legend>${Reads.choices(x.o)
            .map(
              (c, j) =>
                `<label><input type="${type}" name="y${i}" value="${j}" data-lo="${c.lo}" data-hi="${c.hi}" data-t="${E(c.t)}"${real ? '' : ' disabled'}><span>${E(c.t)}</span></label>`,
            )
            .join('')}</fieldset>`;
        })}<div class="ysm"><small>Roughly</small><output>${real ? 'Choose above' : 'Your price here'}</output><p>A first idea, not a quote. The final price depends on the details.</p></div>${ask('A first price', 'Send this and ask for a quote')}</form>`,
      );
    }
    case 'area': {
      const x = li[0]!;
      const say = ask('Work in my area', 'Ask about a day');
      return wrap(
        `<form class="yar" data-yar="${E(x.d!)}" novalidate><label for="yaq">Your postcode or town</label><div><input id="yaq" autocomplete="postal-code" autocapitalize="characters" spellcheck="false" maxlength="40"${real ? '' : ' disabled'}><button${real ? '' : ' type="button"'}>Check</button></div><p class="yay" data-y="${E(x.y || 'Yes, we work there.')}" data-n="${E(x.n || 'That is outside our usual area. Ask anyway, and we tell you.')}" role="status"></p>${say ? `<div class="yaw" hidden>${say}</div>` : ''}</form>`,
      );
    }
    case 'edge':
      return wrap(radar(E, b.l, who));
    case 'solid':
      return wrap(
        each(
          (x) =>
            a(
              x.f!,
              `${x.w ? `<img src="${E(x.w)}" alt="" loading="lazy">` : ''}<span class="ply">${CUBE}</span><span class="vt"><b>${E(x.t!)}</b><small>Turn it around in 3D</small></span>`,
              'vd y3d' + (x.w ? ' pic' : ''),
              ` data-3d="${E(x.f!)}" aria-label="See in 3D: ${E(x.t!)}"`,
            ) + (x.d ? `<p class="y3p">${E(x.d)}</p>` : ''),
        ),
      );
    case 'swap':
      return wrap(
        each(
          (x) =>
            `<figure class="ysw"><div style="--at:50%"><img src="${E(x.b!)}" alt="After${x.t ? ': ' + E(x.t) : ''}" loading="lazy"><img class="yov" src="${E(x.a!)}" alt="Before${x.t ? ': ' + E(x.t) : ''}" loading="lazy"><b>Before</b><b>After</b><i aria-hidden="true">${ARROWS}</i>${real ? `<input type="range" min="0" max="100" value="50" aria-label="How much of the picture before shows">` : ''}</div>${x.t ? `<figcaption>${E(x.t)}</figcaption>` : ''}</figure>`,
        ),
      );
    case 'demo':
      return wrap(
        each((x, i) => {
          const d = Reads.demoOf(x.u);
          const src = d ? d.src : `/${me.un || ''}/demo/${i}`;
          return a(
            d ? whole(x.u!) : '#try',
            `<span class="ply">${TRY}</span><span class="vt"><b>${E(x.t || 'Try it here')}</b><small>${d ? 'From ' + d.from : 'Runs on its own, inside this page'}</small></span>`,
            'vd ytr',
            ` data-try="${E(src)}"${d ? '' : ' data-own'} aria-label="Try: ${E(x.t || 'this demo')}"`,
          );
        }),
      );
    case 'club':
      return wrap(
        each((x) => {
          const from = Reads.groupOf(x.u);
          const n = me.clubs?.[x.u!];
          const count = n?.n
            ? `${n.n.toLocaleString('en')} members${n.on ? `<u></u>${n.on.toLocaleString('en')} online` : ''}`
            : '';
          return a(
            whole(x.u!),
            `<i>${CHAT}</i><span><b>${E(x.t || 'Join on ' + from)}</b>${x.d ? `<small>${E(x.d)}</small>` : ''}<small class="yon">${count || E(from)}</small></span>${ICONS.UP}`,
            'ycl',
            ' data-tap="A group"',
          );
        }),
      );
    case 'pals': {
      const l = li.flatMap((x) => {
        const p = me.pals?.[x.h!];
        return p
          ? [{ ...p, h: x.h!, d: x.d }]
          : real
            ? []
            : [{ n: '@' + x.h, j: '', p: '', h: x.h!, d: x.d }];
      });
      return l.length
        ? wrap(
            `<div class="ypl">${l
              .map((x) =>
                a(
                  '/' + x.h,
                  `${x.p ? `<img src="${E(x.p)}" alt="" loading="lazy">` : `<i class="yno">${letter(x.n)}</i>`}<b>${E(x.n)}</b>${x.j ? `<small>${E(x.j)}</small>` : ''}${x.d ? `<p>${E(x.d)}</p>` : ''}`,
                  'yp1',
                  ' data-tap="Somebody recommended"',
                ),
              )
              .join('')}</div>`,
          )
        : '';
    }
    case 'gig': {
      const l = li.map((x) => ({ x, end: Date.parse(x.at!) + 14 * 36e5 })).sort((p, q) => p.end - q.end);
      const next = l.filter((y) => y.end > Date.now()).map((y) => y.x);
      const past = l
        .filter((y) => y.end <= Date.now())
        .reverse()
        .map((y) => y.x);
      const line = (x: Bit) => {
        const d = day(x.at!);
        const far = Date.parse(x.at!) - Date.now() > 300 * 864e5;
        return {
          d,
          words: [d.w + (d.t ? ' ' + d.t : ''), x.p, far ? String(d.y) : ''].filter(Boolean).join(', '),
        };
      };
      if (!next.length && !past.length) return '';
      return wrap(
        (next.length
          ? next
              .map((x) => {
                const { d, words } = line(x);
                const n = me.going?.[x.t!] || 0;
                const most = Number(x.n) || 0;
                const full = !!x.b && most > 0 && n >= most;
                const u = okUrl(x.u);
                return `<article class="ygg"><p class="ydt"><small>${d.m}</small><b>${d.n}</b></p><div><b>${E(x.t!)}</b><p>${E(words)}</p>${x.d ? `<p>${E(x.d)}</p>` : ''}${n && x.b ? `<p class="ygo"><i></i><i></i><i></i><span>${n === 1 ? '1 is coming' : n.toLocaleString('en') + ' are coming'}${most && !full ? `, ${most - n} ${most - n === 1 ? 'place' : 'places'} left` : ''}</span></p>` : ''}<div class="two">${full ? '<span class="mc">Full now</span>' : x.b ? list(x.t!, 'I am coming', YES) : ''}${u ? a(u, 'Tickets', 'bxb', ' data-tap="Tickets"') : ''}</div></div></article>`;
              })
              .join('')
          : '<p class="cdn">New dates come soon.</p>') +
          (past.length
            ? `<details class="qa"><summary><span>Earlier dates</span>${PLUS}</summary><ul class="ypa">${past
                .slice(0, 12)
                .map((x) => {
                  const d = day(x.at!);
                  return `<li><b>${E(x.t!)}</b><small>${d.n} ${d.m} ${d.y}${x.p ? ', ' + E(x.p) : ''}</small></li>`;
                })
                .join('')}</ul></details>`
            : ''),
      );
    }
    case 'shop': {
      const groups = [...new Set(li.map((x) => (x.g || '').trim()).filter(Boolean))].slice(0, 8);
      const tabs =
        groups.length > 1
          ? `<div class="pgr ysg" role="group" aria-label="Kinds">${['All', ...groups]
              .map(
                (g, i) =>
                  `<label><input type="radio" name="yg" value="${i}"${i ? '' : ' checked'}><span>${E(g)}</span></label>`,
              )
              .join('')}</div>`
          : '';
      const few = 6;
      return wrap(
        `${tabs}<div class="ysh">${each((x, i) => {
          const u = okUrl(x.u);
          const inner = `${x.w ? `<img src="${E(x.w)}" alt="" loading="lazy">` : `<i class="yno">${letter(x.t!)}</i>`}<b>${E(x.t!)}</b>${x.d ? `<small>${E(x.d)}</small>` : ''}<span${x.s ? '' : ' class="ypr"'}>${x.s ? 'Sold out' : E(x.p || '')}${x.f && !x.s ? '<u>paid link</u>' : ''}</span>`;
          const attributes = ` data-g="${groups.indexOf((x.g || '').trim()) + 1}"`;
          const cls = `ys1${x.s ? ' out' : ''}${i >= few ? ' ylt' : ''}`;
          return u && !x.s && real
            ? `<a class="${cls}" href="${E(u)}" target="_blank" rel="noopener${x.f ? ' sponsored nofollow' : ''}" data-tap="The shop"${attributes}>${inner}</a>`
            : !u && !x.s && real && me.msg
              ? `<a class="${cls}" href="#message" data-about="${E(x.t!)}"${attributes}>${inner}</a>`
              : `<div class="${cls}"${attributes}>${inner}</div>`;
        })}</div>${li.length > few ? button(`See all ${li.length}`, 'yal', ' data-yal') : ''}${li.some((x) => x.f) ? `<p class="xsm">Links marked “paid link” may earn ${who} a part of the price. You pay the same.</p>` : ''}`,
      );
    }
    case 'cash':
      return wrap(
        each((x) => {
          const k = x.k as Reads.PayKind;
          const to = Reads.payTo(k, x.v);
          const c = Reads.payCode(k, x.v!, x.n || me.name || '', me.town);
          const show = k === 'iban' ? Reads.fours(to) : to;
          const what = { upi: 'UPI ID', pix: 'Pix key', iban: 'IBAN', interac: 'address', other: 'details' }[
            k
          ];
          return `<article class="ypy">${c ? code(k === 'iban' ? c : c) : ''}<div><b>${E(Reads.PAYS[k].name)}</b><p class="yto">${E(show).replace('@', '@<wbr>')}</p>${x.n ? `<p>${E(x.n)}</p>` : ''}${c ? '<small>Scan it with your banking app</small>' : ''}</div>${x.d ? `<p>${E(x.d)}</p>` : ''}${button(COPY + 'Copy the ' + what, '', ` data-yco="${E(k === 'pix' && c ? c : show)}"`)}${k === 'upi' ? a(c, 'Open a UPI app', 'bxb yup') : ''}</article>`;
        }) +
          `<p class="xsm">Goes straight to ${who}. Check the name in your banking app before you send. Canopy never sees the money.</p>`,
      );
  }
  return '';
};

const CARD = `border-radius:22px;background:var(--xb,${mix(8)});box-shadow:inset 0 0 0 1px ${mix(14)}`;
const NO = `display:grid;place-items:center;font-style:normal;font-size:44px;font-weight:600;letter-spacing:-.04em;background:linear-gradient(150deg,color-mix(in srgb,var(--g2,#ffb26b) 42%,transparent),color-mix(in srgb,var(--g1,#ff5c8a) 34%,transparent))`;
export const MORE_CSS = `.yno{${NO}}.fnt .ylk{display:inline-flex;align-items:center;gap:6px;min-height:44px;font-size:16px;font-weight:600;color:inherit;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:4px}.ylk svg{width:17px;height:17px}
.ymp{position:relative;container-type:inline-size;aspect-ratio:3/2;max-height:380px;width:100%;margin-bottom:12px;overflow:hidden;${CARD};border-radius:24px}.fnt .ygr{position:absolute;inset:0;width:100%;height:100%}.fnt .ypn{position:absolute;translate:-50% -50%;display:grid;place-items:center;min-width:44px;min-height:36px;padding:6px 12px;border:0;border-radius:18px;font:inherit;font-size:15px;font-weight:700;letter-spacing:-.02em;white-space:nowrap;color:#2b0a16;background:#fff;box-shadow:0 4px 14px #2b0a1638;cursor:pointer;transition:scale .18s,background .18s,color .18s}.ypn::after{content:"";position:absolute;inset:-5px}.fnt .ypn.off{opacity:.74}.fnt .ypn[aria-current]{z-index:2;scale:1.08;opacity:1;color:#fff;background:#2b0a16}.fnt .ypn:focus-visible{outline:3px solid currentColor;outline-offset:3px}.ysc{position:absolute;right:14px;bottom:11px;font-size:13px;font-weight:500;line-height:1.2;opacity:.8}.ysc i{display:block;height:2px;margin-bottom:4px;background:currentColor}
.yhm.n{display:flex;gap:11px;margin:0 calc(-1*var(--xp,0px));padding:2px calc(var(--xp,0px) + 22px) 4px var(--xp,0px);-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 30px),#0000);mask-image:linear-gradient(90deg,#000 calc(100% - 30px),#0000);overflow-x:auto;scroll-snap-type:x mandatory;scroll-padding:0 var(--xp,0px);scrollbar-width:none}.yhm.n .yh1{flex:0 0 min(86%,340px);scroll-snap-align:start}.yh1{position:relative;display:flex;flex-direction:column;padding:10px 10px 14px;${CARD}}.yh1 :is(img,.yno){display:grid;flex:1 0 auto;width:100%;height:auto!important;min-height:0;aspect-ratio:2/1;object-fit:cover;border-radius:15px;margin-bottom:11px}.yh1 em{position:absolute;left:20px;top:20px;padding:5px 12px;border-radius:14px;font-size:14px;font-weight:600;color:#fff;background:#1b0a10c7}.yh1 p{margin:0 6px 4px;font-size:16px;line-height:1.4}.yh1 .yrw{display:flex;align-items:baseline;justify-content:space-between;gap:12px;font-size:19px;letter-spacing:-.025em}.yrw b{font-weight:600}.yrw b+b{white-space:nowrap}.yh1 .two{margin-top:auto}
.ycr{display:flex;gap:14px;padding:17px 18px;margin-bottom:11px;${CARD}}.ycr>svg{width:42px;height:42px;flex:none}.ycr>div{flex:1;min-width:0}.ycr b{font-size:18.500px;font-weight:600;letter-spacing:-.025em;line-height:1.25}.ycr p{margin:3px 0 0;font-size:16px;line-height:1.4}.ycr .yno1{font-weight:500}.ycr.past>svg{opacity:.45}.ycr .ylk{margin:2px 0 -9px}
.xs ol.ywk{list-style:none;margin:0;padding:0}.ywk li{border-bottom:1px solid ${mix(14)}}.ywk li:last-child{border:0}.ywk summary,.ywk li>p{display:flex;align-items:center;gap:14px;min-height:62px;margin:0;padding:9px 0;list-style:none}.ywk summary{cursor:pointer}.ywk summary::-webkit-details-marker{display:none}.ywk i{display:grid;place-items:center;width:38px;height:38px;flex:none;border-radius:50%;font-style:normal;font-size:16px;font-weight:600;font-variant-numeric:tabular-nums;background:${mix(11)}}.ywk span{flex:1;min-width:0}.ywk b{display:block;font-size:17.500px;font-weight:600;letter-spacing:-.02em;line-height:1.25}.ywk small{font-size:15px;opacity:.85}.ywk summary svg{width:20px;height:20px;flex:none;transition:rotate .2s}.ywk [open] summary svg{rotate:45deg}.ywk details>div{padding:0 0 15px 52px;font-size:16.500px;line-height:1.5}.ywk details p{margin:0;white-space:pre-line}
.yca fieldset{margin:0 0 17px;padding:0;border:0;min-width:0}.yca legend{padding:0;margin-bottom:9px;font-size:17.500px;font-weight:600;letter-spacing:-.02em}.yca label{position:relative;display:inline-block;margin:0 7px 7px 0;cursor:pointer}.yca input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}.yca label span{display:flex;align-items:center;min-height:46px;padding:6px 17px;border-radius:23px;font-size:16.500px;font-weight:500;line-height:1.2;box-shadow:inset 0 0 0 1.5px ${mix(32)};transition:background .15s,box-shadow .15s}.yca :checked+span{font-weight:600;background:${mix(16)};box-shadow:inset 0 0 0 2.5px currentColor}.yca :focus-visible+span{outline:3px solid currentColor;outline-offset:2px}.ysm{padding:17px 18px;border-radius:22px;color:#fff;background:linear-gradient(140deg,color-mix(in srgb,var(--g1,#b3124f) 34%,#1b0a10),#1b0a10 72%)}.fnt .ysm small{font-size:15px;opacity:.9}:is(.ysm,.vt) small{color:inherit!important}.ysm output{display:block;margin:2px 0 5px;font-size:30px;font-weight:600;letter-spacing:-.04em;line-height:1.15;font-variant-numeric:tabular-nums}.ysm p{margin:0;font-size:15px;line-height:1.4;opacity:.92}
.yar{padding:17px 18px;${CARD}}.yar label{display:block;margin-bottom:9px;font-size:16.500px;font-weight:500}.yar>div:not(.yaw){display:flex;gap:9px}.fnt .yar input{flex:1;min-width:0;min-height:50px;padding:0 18px;border:0;border-radius:25px;font:inherit;font-size:17px;color:inherit;background:${mix(6)};box-shadow:inset 0 0 0 1.5px ${mix(50)}}.fnt .yar button{min-height:50px;padding:0 21px;border:0;border-radius:25px;font:inherit;font-size:17px;font-weight:600;color:#fff;background:#2b0a16;box-shadow:inset 0 0 0 1px #ffffff3d;cursor:pointer}.yay{margin:0;font-size:17px;line-height:1.4;font-weight:500}.yay:not(:empty){margin-top:14px}.fnt .yay svg{display:inline-block;width:22px;height:22px;margin-right:9px;vertical-align:-5px}
.xs .ysw{margin:0 0 12px}.ysw>div{position:relative;overflow:hidden;border-radius:24px;aspect-ratio:6/5;max-height:560px;width:100%;touch-action:pan-y;isolation:isolate}.ysw img{position:absolute;inset:0;width:100%;height:100%!important;object-fit:cover}.ysw .yov{clip-path:inset(0 calc(100% - var(--at)) 0 0)}.ysw b{position:absolute;bottom:14px;left:14px;padding:5px 12px;border-radius:14px;font-size:14px;font-weight:600;color:#fff;background:#1b0a10b3}.ysw b+b{left:auto;right:14px}.ysw i{position:absolute;top:0;bottom:0;left:var(--at);width:3px;translate:-50%;background:#fff}.ysw i svg{position:absolute;left:50%;top:50%;translate:-50% -50%;width:52px;height:52px;padding:12px;box-sizing:border-box;border-radius:50%;color:#2b0a16;background:#fff;box-shadow:0 4px 16px #0005}.ysw input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:ew-resize}.ysw div:has(:focus-visible){outline:3px solid currentColor;outline-offset:3px}.ysw figcaption{margin-top:8px;font-size:16px}
.vd .ply svg{overflow:visible}.yfr{display:block;width:100%;height:min(70vh,520px);border:0;border-radius:22px;margin-bottom:12px;background:#fff}
.fnt .ycl{display:flex;align-items:center;gap:14px;min-height:78px;margin-bottom:10px;padding:13px 16px 13px 13px;color:inherit;text-decoration:none;${CARD}}.ycl>i{display:grid;place-items:center;width:50px;height:50px;flex:none;border-radius:17px;background:${mix(14)}}.ycl i svg{width:26px;height:26px}.ycl>svg{width:20px;height:20px;flex:none}.ycl>span{flex:1;min-width:0}.ycl b{display:block;font-size:18px;font-weight:600;letter-spacing:-.025em;line-height:1.25}.ycl small{display:block;margin-top:2px;font-size:15.500px;line-height:1.35;opacity:.9}.ycl .yon{font-weight:500}.yon u{display:inline-block;width:9px;height:9px;margin:0 5px 0 11px;border-radius:50%;background:#23a55a;box-shadow:0 0 0 2px color-mix(in srgb,#23a55a 30%,transparent)}
.ypl{display:flex;gap:11px;margin:0 calc(-1*var(--xp,0px));padding:2px calc(var(--xp,0px) + 22px) 4px var(--xp,0px);-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 30px),#0000);mask-image:linear-gradient(90deg,#000 calc(100% - 30px),#0000);overflow-x:auto;scroll-snap-type:x proximity;scrollbar-width:none}.fnt .yp1{display:flex;flex-direction:column;flex:0 0 172px;padding:10px 10px 14px;scroll-snap-align:center;color:inherit;text-decoration:none;${CARD}}.yp1 :is(img,.yno){display:grid;width:100%;height:auto!important;aspect-ratio:1;object-fit:cover;object-position:50% 25%;border-radius:15px;margin-bottom:10px}.yp1 b{padding:0 4px;font-size:17.500px;font-weight:600;letter-spacing:-.025em;line-height:1.2}.yp1 small{padding:2px 4px 0;font-size:15px;line-height:1.3;opacity:.88}.yp1 p{margin:7px 4px 0;font-size:15.500px;line-height:1.35}
.ygg{display:flex;gap:14px;padding:12px 16px 15px 12px;margin-bottom:11px;${CARD}}.ygg>div{flex:1;min-width:0;padding-top:3px}.ygg .ydt{display:flex;flex-direction:column;align-items:center;align-self:flex-start;width:62px;flex:none;margin:0;padding:9px 4px 10px;border-radius:16px;background:${mix(11)}}.ydt small{font-size:14.500px;font-weight:600}.ydt b{font-size:29px;font-weight:600;letter-spacing:-.05em;line-height:1.05;font-variant-numeric:tabular-nums}.ygg>div>b{display:block;font-size:18.500px;font-weight:600;letter-spacing:-.025em;line-height:1.25}.ygg>div>p{margin:4px 0 0;font-size:16px;line-height:1.4}.ygg .ygo{display:flex;align-items:center;margin-top:9px;font-weight:500}.ygo span{flex:1;min-width:0}.ygo i{flex:none;width:24px;height:24px;margin-right:-8px;border-radius:50%;background:var(--g2,#e39a7b);box-shadow:0 0 0 2px ${mix(5)}}.ygo i+i{background:color-mix(in srgb,var(--g1,#7d5a86) 60%,#7d5a86)}.ygo i+i+i{margin-right:10px;background:var(--g1,#b3124f)}.fnt .ygg .mc{margin:12px 0 0}.ypa li{padding:0 18px 13px;font-size:16px}.ypa b{display:block;font-weight:600}.ypa small{font-size:15px;opacity:.87}
.ysh{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(150px,44%),1fr));gap:18px 12px}.fnt .ys1{display:flex;flex-direction:column;min-width:0;color:inherit;text-decoration:none}.ys1 :is(img,.yno){display:grid;width:100%;height:auto!important;aspect-ratio:7/8;object-fit:cover;border-radius:20px;margin-bottom:9px}.ys1 b{font-size:17px;font-weight:600;letter-spacing:-.02em;line-height:1.25}.ys1 small{font-size:15px;line-height:1.35;opacity:.87}.ys1>span{margin-top:3px;font-size:16.500px;font-weight:500}.ys1 u{margin-left:8px;padding:2px 9px;border-radius:10px;font-size:13px;text-decoration:none;background:${mix(13)}}.ys1.out{opacity:.62}.ysh:not(.all) .ylt,.ysh .hid{display:none}.fnt .yal{margin-top:20px}
.ypy{display:grid;grid-template-columns:auto 1fr;align-items:center;gap:0 16px;padding:17px 18px;margin-bottom:11px;${CARD}}.fnt .yqr{width:clamp(100px,31cqi,124px);height:auto;border-radius:14px}.ypy>div:not(.bxb){min-width:0}.ypy>div:not(.bxb):first-child{grid-column:1/-1}.ypy b{font-size:19px;font-weight:600;letter-spacing:-.025em}.ypy p{margin:3px 0 0;font-size:16px;line-height:1.4}.ypy .yto{font-size:17px;font-weight:500;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}.ypy small{display:block;margin-top:5px;font-size:15px;line-height:1.35;opacity:.87}.ypy>p,.ypy>.bxb{grid-column:1/-1}.ypy>p{margin-top:12px}
\n.yrd{padding:14px 16px 16px;${CARD}}.fnt .yrd svg{display:block;width:100%;height:auto;max-width:440px;margin:0 auto 8px;overflow:visible}.yrd .g{fill:none;stroke:currentColor;stroke-opacity:.2;stroke-width:1}.yrd .u{fill:none;stroke:currentColor;stroke-opacity:.6;stroke-width:1.6;stroke-dasharray:4 4}.yrd .m{fill:color-mix(in srgb,var(--g1,#b3124f) 34%,transparent);stroke:currentColor;stroke-width:2.200;stroke-linejoin:round}.yrd circle{fill:currentColor}.yrd text{fill:currentColor;font-size:14px;font-weight:600;letter-spacing:-.01em}.yrd dl{margin:0;display:grid;gap:9px}.yrd dl>div{display:grid;grid-template-columns:minmax(0,1fr) minmax(90px,42%);align-items:center;gap:12px}.yrd dt{font-size:16px;font-weight:500;line-height:1.25}.yrd dd{display:flex;align-items:center;gap:10px;margin:0}.yrd dd i{position:relative;flex:1;height:8px;border-radius:4px;background:${mix(14)}}.yrd dd i::before{content:"";position:absolute;inset:0 auto 0 0;width:var(--v);border-radius:4px;background:currentColor}.yrd dd i[style*="--u"]::after{content:"";position:absolute;left:var(--u);top:-4px;bottom:-4px;width:3px;translate:-50%;border-radius:2px;background:currentColor;box-shadow:0 0 0 2px var(--yrb,#fff)}.yrd dd b{min-width:24px;font-size:16px;font-weight:600;text-align:right;font-variant-numeric:tabular-nums}.yrd .xsm{margin:13px 0 0}\n.fnt .y3p{margin:-2px 4px 14px;font-size:16px;line-height:1.4}.y3v{position:relative;width:100%;aspect-ratio:1;max-height:560px;margin-bottom:12px;border-radius:24px;overflow:hidden;background:radial-gradient(circle at 50% 38%,#fff,#e9e2e0 72%);color:#2b0a16}.fnt .y3v canvas{display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab;outline:0}.y3v canvas:active{cursor:grabbing}.y3v canvas:focus-visible{outline:3px solid #2b0a16;outline-offset:-5px;border-radius:24px}.y3v p{position:absolute;inset:auto 0 0;margin:0;padding:12px 70px 15px 18px;font-size:15px;font-weight:500;line-height:1.3;pointer-events:none}.fnt .y3v .y3z{position:absolute;right:10px;bottom:10px;display:grid;gap:6px;width:auto}.fnt .y3v .y3z button{display:grid;place-items:center;width:44px;height:44px;min-height:44px;padding:0;border:0;border-radius:50%;font-size:24px;font-weight:500;line-height:1;color:#2b0a16;background:#fff;box-shadow:0 3px 12px #2b0a1630;cursor:pointer}
@media(prefers-reduced-motion:reduce){.fnt .ypn{transition:none}}`;
