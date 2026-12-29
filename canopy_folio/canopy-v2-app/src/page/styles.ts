/* The full page styles. Works out what a page holds, then lets one style draw it.
   Trade, Wall and Cinema are here; linen and three more in four.ts; twelve in src/drawn/. All were drawn in Figma first.
   Each one must look finished with only a name and one way to get in touch. */
import { hex, hue } from './colour.ts';
import { badges, extras, EXTRAS_CSS, service } from './extras.ts';
import { drawSet, planes } from './four.ts';
import { setCss } from './four-css.ts';
import { E, HR, ICONS, mark } from './html.ts';
import { lettering, PILL, pill } from './lettering.ts';
import { airCss, airHtml } from './air.ts';
import { sticksHtml } from './stick.ts';
import { job, network } from './library.ts';
import { contactCard, direct, networkNamed, NO_TOWN, person, social, wayTo } from './person.ts';
import { lines } from './poster.ts';
import { behind, isDark, isSet, SETS, shade } from './shade.ts';
import { aim, skin } from './finish.ts';
import { shape } from './shape.ts';
import { BASE, STAR_CSS, THREE_CSS } from './styles-css.ts';
import { paint, TRADE_ART } from './trade-art.ts';
import type { Drawn, Maker, Me, Options, Page, Row } from './types.ts';

export const IDS: readonly string[] = ['trade', 'wall', 'cinema', ...SETS];

/** What a style gives back: the page, its own variables, the colour behind it, and an extra class. */
type Drawing = { html: string; vars?: string; back: string; cls?: string };
/** Trade shows these itself, so it wants them apart. */
type Contact = ReturnType<typeof direct> & { town: string };

const size = (s: number): string => `font-size:${s.toFixed(1)}px;font-size:${(s / 3.9).toFixed(2)}cqw`;
const words = (o: Row): string =>
  `${o.i || ''}<span>${E(o.t)}${o.k ? `<small>${E(o.k)}</small>` : ''}</span>`;
const some = (...rows: (Row | null | false)[]): Row[] => rows.filter((o) => !!o);

/** Everything the styles need to know about this page. */
const workOut = (
  id: string,
  name: string,
  me: Me,
  opt: Options,
): { c: Page; mine: boolean; contact: Contact } => {
  const { real } = opt;
  const live = !!me.live;
  const { p, mine } = person(name, me);
  const kind = me.kind || job(name)?.kind || 'person';
  const src = (photo: string): string => `${real ? '/' : ''}profiles/img/${photo}.webp`;
  const n = p.n;

  const T: Maker = (url, html, cls = '', attributes = '') => {
    const c = cls ? ` class="${cls}"` : '';
    return real && url ? `<a${c}${HR(url)}${attributes}>${html}</a>` : `<div${c}>${html}</div>`;
  };
  const ic = (net: string): string => {
    const s = network(net);
    return s ? mark(s.d) : '';
  };

  /* photos: their own, or examples until there are some */
  const samples = [...new Set([...p.g.map((g) => g[0]), ...p.off.map((o) => o.i)])];
  const work = me.work?.length
    ? me.work
    : live
      ? []
      : samples
          .filter((k) => k && k !== 'blank')
          .slice(0, 5)
          .map(src);
  const face = me.photo || (live || kind === 'business' || !p.face ? '' : src(p.face));

  const contact = { ...direct(me), town: p.p && p.p !== NO_TOWN ? p.p : '' };
  const { call, wa } = contact;
  const go = wayTo(me, '');

  /* accounts, with the icon of their network */
  const found = social(me.links, me.more, me.sure);
  let acc: Row[] = [];
  if (found.n) {
    const nets = found.rows.filter((o) => o.t !== 'My website' && !o.own && !(wa && o.t === 'WhatsApp'));
    acc = [
      ...nets.map((o) => ({ ...o, i: mark(networkNamed(o.t)!.d) })),
      ...found.site.map((o) => ({ ...o, t: o.own ? o.t : 'Website', i: ICONS.WEBI })),
    ].filter((o) => !(me.star && o.own && o.t === me.star));
  } else if (!live) {
    acc = (me.demo || []).map((k) => ({ t: network(k)?.n || k, k: '', u: '', i: ic(k) }));
  }

  /* services, and the one that is highlighted */
  const all = (me.offers ? p.off : p.off.slice(0, 3)).map((o): Row => ({
    t: o.t,
    u: live ? wayTo(me, o.t) : '',
  }));
  const starred = me.star
    ? [...found.site.filter((o) => o.own), ...all].find((o) => o.t === me.star)
    : undefined;
  const at = [p.r, contact.town].filter(Boolean).join(', ');
  const fans = me.fans ? ` <span data-fans>${E(me.fans)}</span>` : '';
  const facts = me.facts || [];

  const fact = (f: [string, string]): string =>
    real && f[0] !== 'Hours'
      ? `<a${HR((f[0] === 'Phone' ? 'tel:' : 'mailto:') + f[1])}>${E(f[1])}</a>`
      : E(f[1]);
  const icon = (o: Row): string =>
    real && o.u ? `<a${HR(o.u)} aria-label="${E(o.t)}">${o.i}</a>` : `<div>${o.i}</div>`;
  const card = live ? contactCard(n, name, me, opt.url) : '';
  const longest = Math.max(...n.split(/\s+/).map((x) => [...x].length));
  const letters = [...n].length;

  const c: Page = {
    E,
    T,
    I: ICONS,
    me,
    n,
    kind,
    name,
    p,
    go,
    hush: live && !go,
    call,
    wa,
    face,
    work,
    star: starred ? [{ t: starred.t, k: starred.k || '', u: starred.u, i: ICONS.STAR, star: 1 }] : [],
    sv: all.filter((o) => o.t !== me.star),
    acc,
    ask: me.msg && go !== '#message' ? { t: 'Send a message', u: '#message', i: ICONS.MSG } : null,
    bk: (always) =>
      me.book && (always || !me.bookMain)
        ? { t: me.bookMain ? p.c : 'Book a time', u: me.book, i: ICONS.CAL }
        : null,
    brief: !all.length,
    jb: at ? `<p class="jb">${E(at)}</p>` : '',
    un: me.un ? `<p class="un">@${E(me.un)}${fans}</p>` : '',
    pl: pill(me),
    ln: me.line ? `<p class="ln">${E(me.line)}</p>` : '',
    dl: facts.length ? `<dl>${facts.map((f) => `<dt>${E(f[0])}</dt><dd>${fact(f)}</dd>`).join('')}</dl>` : '',
    icons: acc.length ? `<div class="so">${acc.map(icon).join('')}</div>` : '',
    bd: badges(E, me, real),
    ex: extras(E, me, real),
    tag: real ? 'h1' : 'h2',
    ic,
    service: (o, cls, arrow = ICONS.GO) => service(E, me, o, { mk: T, cls, name: words(o), arrow }),
    save: (cls) => {
      if (!card) return '';
      const inside = `${cls ? ` class="${cls}"` : ''}><span>Save contact</span>${ICONS.SAVE}`;
      return real ? `<button data-vcf="${E(card)}"${inside}</button>` : `<div${inside}</div>`;
    },
    shot: (w, i, cls = '') =>
      real
        ? `<a class="${cls}" href="${E(w)}" target="_blank"><img src="${E(w)}" ` +
          `alt="${E(`Work by ${n}, photo ${i + 1}`)}"${i > 1 ? ' loading="lazy"' : ''}></a>`
        : `<div class="${cls}"><img src="${E(w)}" alt=""></div>`,
    fact,
    lines,
    px: size,
    thin: (largest, width) => {
      const long = largest * (letters > 26 ? 0.7 : letters > 18 ? 0.84 : 1);
      return size(Math.max(30, Math.min(largest, width / (longest * 0.56), long)));
    },
    real,
    opt,
  };
  return { c, mine, contact };
};

/* ---- Trade: big buttons, and a name that fills the page ---- */
const trade = (c: Page, contact: Contact): Drawing => {
  const { T, I, face, work, star, sv, acc, ask } = c;
  const { back, accent, drawing } = paint(c.name, c.me.tone);
  const shown = work[0] || (c.kind !== 'business' ? face : '');
  const logo = face && face !== shown ? face : '';
  const lazy = c.opt.card ? ' loading="lazy"' : '';
  const { l, s } = lines(c.n.toLocaleUpperCase(), 344, 128);
  const direct = [
    c.call ? T(c.call, I.TEL + 'Call') : '',
    c.wa ? T(c.wa, c.ic('whatsapp') + 'WhatsApp') : '',
  ].filter(Boolean);

  const picture = shown
    ? `<img${lazy || ' fetchpriority="high"'} alt="" src="${E(shown)}">` +
      (logo ? `<img class="av"${lazy} alt="" src="${E(logo)}">` : '')
    : `<svg viewBox="0 0 390 236" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${TRADE_ART[drawing]}</svg>`;
  const buttons = direct.length
    ? `<div class="big">${direct.join('')}</div>`
    : c.hush
      ? ''
      : `<div class="big one">${T(c.go, E(c.p.c) + I.GO)}</div>`;
  const row = (o: Row): string =>
    o.star ? c.service(o, 'rw star') : T(o.u, `${o.i}<span>${E(o.t)}</span>${I.GO}`, 'rw');
  const { town, hours, tel, mail } = contact;
  const about = [
    town && [ICONS.PIN, 'Based in', E(town)],
    hours && [ICONS.CLK, 'Hours', E(hours[1])],
    tel && [I.TEL, 'Phone', c.fact(tel)],
    mail && [ICONS.MSG, 'Email', c.fact(mail)],
  ]
    .filter((x) => !!x)
    .map(([icon, name, value]) => `<div>${icon}<div><dt>${name}</dt><dd>${value}</dd></div></div>`);
  const photos = work.slice(1).map((w, i) => c.shot(w, i + 1));

  return {
    back,
    vars: `--b:${back};--a:${accent}`,
    html:
      `<div class="hd${shown ? ' pc' : ''}">${picture}</div>` +
      (!shown && logo ? `<div class="solo"><img alt="" src="${E(logo)}"></div>` : '') +
      `<${c.tag} class="nm" style="${size(s)}">${l.map((x) => `<span>${E(x)} </span>`).join('')}</${c.tag}>` +
      c.jb +
      c.un +
      c.pl +
      c.ln +
      buttons +
      c.bd +
      some(...star, c.bk(!!direct.length), ask)
        .map(row)
        .join('') +
      sv.map((o) => c.service(o, 'rw')).join('') +
      (about.length ? `<dl class="inf">${about.join('')}</dl>` : '') +
      (photos.length ? `<div class="gal">${photos.join('')}</div>` : '') +
      c.ex +
      (c.ex ? '<div style="height:18px"></div>' : '') +
      (acc.length ? `<div class="g2">${acc.map((o) => T(o.u, words(o), 'rw gl')).join('')}</div>` : '') +
      c.save('rw gl'),
  };
};

const heading = (c: Page, largest: number, width: number): string =>
  `<${c.tag} class="nm" style="${c.thin(largest, width)}">${E(c.n)}</${c.tag}>`;

/* ---- Wall: a white room with the work on it ---- */
const wall = (c: Page): Drawing => {
  const { T, I, me, face, work } = c;
  const tint = hue(c.name, me.tone);
  const who = c.jb + c.un + c.pl;
  const buttons =
    '<div class="bs">' +
    (c.call ? T(c.call, I.TEL + 'Call', 'bt') : '') +
    (c.wa ? T(c.wa, c.ic('whatsapp') + 'WhatsApp', 'bt' + (c.call ? ' lt' : '')) : '') +
    (!c.call && !c.wa && !c.hush ? T(c.go, E(c.p.c), 'bt') : '') +
    '</div>';
  const say = c.ln + buttons + c.bd;
  const top = work[0];
  let html: string;
  if (top) {
    const title = face
      ? `<div class="who"><div class="av"><img alt="" src="${E(face)}"></div><div>${heading(c, 44, 250)}${who}</div></div>`
      : heading(c, 54, 342) + who;
    html = `${c.shot(top, 0, 'top')}<div class="pad">${title}${say}</div>`;
  } else if (face) {
    html =
      `<div class="fr"><img alt="" src="${E(face)}"></div>` +
      `<div class="pad">${heading(c, 54, 342)}${who}${say}</div>`;
  } else {
    html = `<div class="lit">${heading(c, 82, 346)}${who}${say}</div>`;
  }

  const rest = work.slice(1).map((w, i) => c.shot(w, i + 1));
  const open = (o: Row): string => c.service(o, o.star ? 'star' : '', I.UP);
  const plain = (o: Row): string => T(o.u, words(o) + (me.live && !o.u ? '' : I.UP));
  const rows =
    c.star.map(open).join('') +
    some(c.bk(!!(c.call || c.wa)), ...(c.brief ? c.acc : []))
      .map(plain)
      .join('') +
    c.sv.map(open).join('') +
    some(c.ask).map(plain).join('') +
    c.save('');
  return {
    back: '#f8f6f2',
    vars:
      (me.tone ? `--k:${tint.c};` : '') +
      `--w1:${hex(0.96, 0.03, tint.h)};--w2:${hex(0.985, 0.035, tint.h + 0.5)}`,
    html:
      html +
      (rest.length ? `<div class="mas${rest.length === 1 ? ' uno' : ''}">${rest.join('')}</div>` : '') +
      (rows ? `<div class="ls">${rows}</div>` : '') +
      c.ex +
      (c.brief ? '' : c.icons) +
      c.dl,
  };
};

/* ---- Cinema: a dark room, one large picture, and light through a lens when there is none ---- */
const cinema = (c: Page): Drawing => {
  const { T, I, me, work } = c;
  const tint = hue(c.name, me.tone);
  const MOODS = [[-0.2, -1.1], [-1, -0.2], [-1.5, -0.5]]; // prettier-ignore
  const letters = [...c.name].reduce((sum, x) => sum + x.charCodeAt(0), 0);
  const [m1, m2] = (me.tone ? [tint.h - 6.28, tint.h - 7] : MOODS[letters % 3]) as [number, number];
  const top = work[0] || c.face;
  const rest = top === work[0] ? work.slice(1) : work;
  const title = `<div class="tt">${heading(c, top ? 66 : 88, 342)}${c.jb}${c.un}${c.pl}${c.ln}</div>`;
  const speed = c.opt.card ? ' loading="lazy"' : ' fetchpriority="high"';

  /* pairs of photos; a wide one where a photo would stand alone */
  const wide = (i: number): boolean =>
    rest.length % 2 ? i === 0 : rest.length > 3 && (i === 0 || i === rest.length - 1);
  const film = rest.map((w, i) => c.shot(w, i + 1, wide(i) ? 'w' : '')).join('');
  const rows =
    some(
      !!c.call && { t: 'Call', u: c.call, i: I.TEL },
      !!c.wa && { t: 'WhatsApp', u: c.wa, i: c.ic('whatsapp') },
      c.bk(false),
      ...(c.brief ? c.acc : []),
      c.ask,
    )
      .map((o) => T(o.u, words(o) + I.GO))
      .join('') + c.save('');
  return {
    back: '#0f0b0c',
    cls: top ? '' : ' lens',
    vars: `--g1:${hex(0.5, 0.16, m1)};--g2:${hex(0.48, 0.13, m2)}`,
    html:
      (top ? `<div class="sh"><img${speed} alt="" src="${E(top)}">${title}</div>` : title) +
      (film ? `<div class="film">${film}</div>` : '') +
      (c.bd ? `<div style="padding:0 24px">${c.bd}</div>` : '') +
      (c.star.length ? `<div class="gs">${c.star.map((o) => c.service(o, 'star')).join('')}</div>` : '') +
      (c.sv.length ? `<div class="sv">${c.sv.map((o) => c.service(o, '')).join('')}</div>` : '') +
      c.ex +
      (rows ? `<div class="gs">${rows}</div>` : '') +
      (c.brief ? '' : c.icons) +
      c.dl +
      (c.hush ? '' : `<div class="br">${T(c.go, E(c.p.c) + I.GO)}</div>`),
  };
};

/** The colour behind the page, in light and in dark. */
export const back = (id: string, name: string, me: Me = {}): [light: string, dark: string] =>
  behind(id, me, hue(name, me.tone), id === 'trade' ? paint(name, me.tone).back : '');

const drawing = (id: string, c: Page, contact: Contact): Drawing => {
  if (id === 'trade') return trade(c, contact);
  if (id === 'wall') return wall(c);
  if (!isSet(id)) return cinema(c);
  return {
    html: drawSet(id, c),
    back: back(id, c.name, c.me)[isDark(id, c.me) ? 1 : 0],
    vars: id === 'cubist' ? planes(c.me, hue(c.name, c.me.tone)) : '',
  };
};

export const draw = (host: HTMLElement, id: string, name: string, me: Me, opt: Options): Drawn => {
  const { c, mine, contact } = workOut(id, name, me, opt);
  const d = drawing(id, c, contact);
  const css =
    (isSet(id) ? BASE + setCss(id, opt.real) : THREE_CSS[id]) +
    EXTRAS_CSS +
    shade(id, me, hue(name, me.tone)) +
    shape(me) +
    skin(me, id) +
    PILL +
    STAR_CSS +
    lettering(me.font) +
    airCss(me, opt.real);
  const style = (d.vars ?? '') + (opt.min ? `;min-height:${opt.min}px` : '');
  const root = host.shadowRoot || host.attachShadow({ mode: 'open' });
  const put = opt.put && root.firstChild && host.dataset.look === id && opt.put;
  host.dataset.look = id;
  const html =
    `<style>${css}</style><div class="w">` +
    `<div class="fnt st-${id}${d.cls ?? ''}${me.live ? ' live' : ''}" style="${style}">` +
    `${opt.top || ''}${aim(d.html, me)}${airHtml(me, hue(name, me.tone).g1, hue(name, me.tone).g2)}${opt.card ? '' : sticksHtml(E, me, !!opt.real)}</div></div>`;
  if (put) put(root, html);
  else root.innerHTML = html;
  if (!opt.real) root.querySelector<HTMLElement>('.w')!.inert = true;
  return { button: c.p.c, near: '', colors: [d.back], mine };
};
