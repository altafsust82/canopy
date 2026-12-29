/* The photo page: one big picture, the name on it, then what people can do. */
import { hue } from './colour.ts';
import { badges, extras, EXTRAS_CSS, service } from './extras.ts';
import { E, HR, ICONS, mark } from './html.ts';
import { lettering, PILL, pill } from './lettering.ts';
import { airCss, airHtml } from './air.ts';
import { sticksHtml } from './stick.ts';
import { job, network, profiles } from './library.ts';
import { contactCard, direct, networkNamed, NO_TOWN, person, social, wayTo } from './person.ts';
import { shade } from './shade.ts';
import { aim, skin, topCss, topOf } from './finish.ts';
import { shape } from './shape.ts';
import type { Drawn, Me, Options } from './types.ts';

const CSS =
  ':host{display:block}*{box-sizing:border-box;margin:0}.fnt{width:390px;min-height:100%;font:400 16px/1.4 HostG,system-ui,sans-serif;color:#180b12;background:linear-gradient(var(--c) 0 60%,var(--s) 60%);-webkit-font-smoothing:antialiased}.fnt svg{display:block;width:22px;height:22px;flex:none}.hero{position:relative;height:430px;background:radial-gradient(circle at 76% 12%,#ffffff2e,#fff0 58%),var(--c);color:#fff;overflow:hidden}.hero.bare{height:330px;background:radial-gradient(circle at 88% 4%,color-mix(in srgb,var(--g2) 74%,transparent),transparent 52%),radial-gradient(circle at 4% 34%,color-mix(in srgb,var(--g1) 62%,transparent),transparent 58%),var(--c)}.hero.bare::before{content:"";position:absolute;inset:auto 0 0;height:60%;background:linear-gradient(transparent,var(--c))}.hero>img{width:100%;height:100%;object-fit:cover;object-position:50% 24%;display:block}.hero::after{content:"";position:absolute;inset:0;background:linear-gradient(color-mix(in srgb,var(--c) 0%,transparent) 36%,color-mix(in srgb,var(--c) 74%,transparent) 66%,var(--c) 94%)}.hero.bare::after{display:none}.ini{position:absolute;right:-6px;top:-64px;font-size:330px;line-height:1.15;font-weight:600;letter-spacing:-.06em;color:#ffffff24}.card .ini{font-size:470px;top:-60px;right:0}.id{position:absolute;z-index:1;left:22px;right:22px;bottom:20px}.id :is(h1,h2){font-size:46px;line-height:.98;letter-spacing:-.05em;font-weight:600;overflow-wrap:anywhere;text-wrap:balance}.id .m{font-size:37px}.id .l{font-size:30px;letter-spacing:-.04em}.id p{font-size:17px;margin-top:9px}.tile{width:88px;height:88px;border-radius:28px;object-fit:cover;display:block;margin-bottom:16px;box-shadow:0 0 0 3px #fff,0 18px 34px -8px #0009;background:#fff}.so{display:flex;flex-wrap:wrap;gap:12px;padding:2px 22px 18px;background:var(--c);color:#fff}.so :is(i,a){color:inherit;width:50px;height:50px;border-radius:50%;display:grid;place-items:center;background:#ffffff26;box-shadow:inset 0 0 0 1px #ffffff38}.bd{padding:0 18px 28px;background:linear-gradient(var(--c) 0 36px,var(--s) 36px);min-height:120px}.act{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:10px}.act :is(span,a){color:inherit;text-decoration:none;min-height:66px;border-radius:24px;background:#fff;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 22px;font-size:20px;line-height:1.15;font-weight:600;letter-spacing:-.025em;box-shadow:0 2px 5px #180b1226,0 22px 40px -16px #180b1270}.act.two :is(span,a){justify-content:center;padding:8px 10px}.r{color:inherit;text-decoration:none;display:flex;align-items:center;gap:15px;min-height:66px;margin-top:12px;padding:9px 18px 9px 20px;border-radius:24px;background:#fff;box-shadow:0 0 0 1px #180b120a,0 12px 26px -14px #180b124d}.r.p{padding-left:9px}.r img{width:66px;height:66px;border-radius:17px;object-fit:cover}.r div{flex:1;min-width:0}.r b{display:block;font-size:18px;line-height:1.2;letter-spacing:-.025em;font-weight:600;overflow-wrap:anywhere}.r small{display:block;font-size:14.500px;line-height:1.3;color:#5d4f57;margin-top:2px;overflow-wrap:anywhere}dl{margin:20px 6px 0}.gal{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px}.gal>*{display:block;border-radius:24px;overflow:hidden;aspect-ratio:1;box-shadow:0 14px 28px -16px #180b1266}.gal>.w{grid-column:1/-1;aspect-ratio:16/11}.gal img{width:100%;height:100%;object-fit:cover;display:block}dt{font-size:14.500px;color:#5d4f57}dd a{color:inherit;display:inline-block;padding:9px 0;margin:-9px 0}dd{font-size:18px;font-weight:500;margin-bottom:10px;overflow-wrap:anywhere}.id .un{font-size:16px;font-weight:500;margin-top:5px;opacity:.86}.id .ln{font-size:18px;line-height:1.38;margin-top:12px;text-wrap:pretty;overflow-wrap:anywhere}.fnt.live{display:flex;flex-direction:column}.live .hero{flex:1 0 auto;height:auto;min-height:430px;display:flex;flex-direction:column;justify-content:flex-end}.live .hero.bare{min-height:330px}.live .hero>img{position:absolute;inset:0}.live .hero .id{position:relative;left:0;right:0;bottom:0;padding:200px 22px 20px}.live .bare .id{padding-top:140px}.live.card .hero{height:590px;flex:none}.live.card .id{padding-bottom:112px}.live .bd{flex:none}.live .act:not(:empty)+*{margin-top:12px}.brief{background:var(--c)}.brief .bd{background:radial-gradient(ellipse 95% 58% at 100% 50%,color-mix(in srgb,var(--g1) 50%,transparent),transparent 82%),var(--c);color:#fff;min-height:0}.brief :is(.r,.t){background:#ffffff1c;box-shadow:inset 0 0 0 1px #ffffff2e;color:#fff}.brief .act :is(span,a){color:#180b12}.brief :is(small,dt){color:#ffffffd9}.ts{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px}.t{color:inherit;text-decoration:none;min-width:0;min-height:112px;border-radius:26px;padding:15px 16px;display:flex;flex-direction:column;justify-content:space-between;gap:12px;position:relative}.t>svg:first-child{width:27px;height:27px}.t>svg:last-child{position:absolute;right:14px;top:15px;width:18px;height:18px;opacity:.7}.t b{display:block;font-size:17px;font-weight:600;letter-spacing:-.02em;line-height:1.2}.t small{display:block;font-size:14.5px;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.t.w{grid-column:1/-1;min-height:74px;flex-direction:row;align-items:center;justify-content:flex-start;gap:15px}.t.w>svg:last-child{position:static;margin-left:auto}.t.w div{min-width:0}.r.star,.brief .r.star{background:linear-gradient(100deg,#ffd9a8,#ffb26b)!important;color:#2a1206!important;box-shadow:0 0 0 1px #ffffff52,0 16px 34px -12px #ffb26b!important}.r.star small{color:#4d2a12!important}.vc{width:100%;font:inherit;border:0;text-align:left;cursor:pointer}.card .hero{height:590px}.card .id{bottom:112px}.card .id :is(h1,h2){font-size:42px}.card .so{position:absolute;z-index:1;left:0;right:0;bottom:0;padding:0 22px 22px;background:none}.card .cta{position:absolute;z-index:1;left:22px;right:22px;bottom:22px;height:62px;border-radius:31px;background:#fff;color:#180b12;display:grid;place-items:center;font-size:20px;font-weight:600;letter-spacing:-.02em}';

/* a page of light behind the glass, so there is something to see through it */
const GLASS =
  '.live:not(.brief) .bd{background:linear-gradient(var(--c) 36px,transparent 36px),radial-gradient(circle at 104% 14%,color-mix(in srgb,var(--g2) 62%,transparent),transparent 34%),radial-gradient(circle at -6% 44%,color-mix(in srgb,var(--g1) 46%,transparent),transparent 36%),radial-gradient(circle at 100% 84%,color-mix(in srgb,var(--g1) 40%,transparent),transparent 34%),var(--gs,var(--s))}.live:not(.brief) .bd :is(.r,.t):not(.star){background:var(--gc,#ffffff94)}';

/** A row of this page: `d` stands under the name, `i` is a photo, `s` an icon. */
type Line = { t: string; u: string; d?: string; i?: string; s?: string; k?: string; own?: number };

export const drawPhoto = (host: HTMLElement, name: string, me: Me, opt: Options): Drawn => {
  const { real } = opt;
  const live = !!me.live;
  const { p, mine } = person(name, me);
  const { n } = p;
  const kind = me.kind || job(name)?.kind || 'person';
  const tint = hue(name, me.tone);
  const go = wayTo(me, '');
  const hush = live && !go;
  const src = (photo: string): string => `${real ? '/' : ''}profiles/img/${photo}.webp`;
  /** A link on a published page. Otherwise a box, or plain words inside the main buttons. */
  const T = (url: string, attributes: string, html: string): string => {
    if (real && url) return `<a${attributes}${HR(url)}>${html}</a>`;
    const tag = attributes ? 'div' : 'span';
    return `<${tag}${attributes}>${html}</${tag}>`;
  };
  const icon = (id: string): string => {
    const s = network(id);
    return s ? mark(s.d) : '';
  };

  /* pictures: their own first, examples only until there are some */
  const own = me.work || [];
  const samples = live ? [] : [...p.g.map((g) => g[0]), ...p.off.map((o) => o.i)];
  const work = own.length ? own : samples.filter((k) => k && k !== 'blank').map(src);
  const face = !live && p.face ? src(p.face) : '';
  const portrait = me.photo || (kind === 'business' ? '' : face);
  const hero = kind === 'person' ? portrait : work[0] || (kind === 'both' ? portrait : '');
  const tile = kind !== 'person' && portrait && portrait !== hero ? portrait : '';
  const rest = own.filter((w) => w !== hero);
  const top = opt.card ? '' : topOf(me, !!hero);

  /* accounts and services */
  const found = social(me.links, me.more, me.sure);
  const nets = (found.n ? Object.keys(found.links) : live ? [] : me.demo || []).filter(
    (k) => !(k === 'whatsapp' && me.wa),
  );
  const rows = (me.offers ? p.off : p.off.slice(0, 3)).map((o): Line => ({
    t: o.t,
    u: '',
    d: o.d,
    i: !live && !own.length && o.i && o.i !== 'blank' ? src(o.i) : '',
  }));
  const brief = live && !rows.length;
  const isStar = (o: { t: string }): boolean => !!me.star && o.t === me.star;

  const row = (o: Line): string => {
    const cls = 'r' + (o.i ? ' p' : '') + (isStar(o) ? ' star' : '');
    const about = o.u === '#message' && o.t !== 'Send a message' ? ` data-about="${E(o.t)}"` : '';
    return T(
      o.u,
      ` class="${cls}"${about}`,
      (o.i ? `<img alt="" src="${E(o.i)}">` : '') +
        `<div><b>${E(o.t)}</b>${o.d ? `<small>${E(o.d)}</small>` : ''}</div>` +
        (live && !o.u ? '' : ICONS.UP),
    );
  };
  /* a service with details or a price opens in place */
  const offer = (o: Line, star = ''): string => {
    if (!live || !me.info?.[o.t]) return row(o);
    return service(E, me, o, {
      mk: (url, html, cls, attributes) => T(url, ` class="${cls}"${attributes}`, html),
      cls: 'r' + (o.i ? ' p' : '') + star,
      name: `<div><b>${E(o.t)}</b></div>`,
      arrow: ICONS.UP,
    });
  };
  const ask = (o: Line): Line => ({ ...o, u: live ? wayTo(me, o.t) : '' });

  /* with no services, each account becomes a full button of its own */
  let tiles = '';
  if (brief) {
    const accounts: Line[] = [
      ...found.rows
        .filter((o) => o.t !== 'My website' && !o.own && !(me.wa && o.t === 'WhatsApp'))
        .map((o) => ({ ...o, s: mark(networkNamed(o.t)!.d) })),
      ...found.site.map((o) => ({ ...o, s: ICONS.WEBI })),
    ].filter((o) => !isStar(o));
    const one = (o: Line, i: number): string =>
      T(
        o.u,
        ` class="t${accounts.length % 2 && !i ? ' w' : ''}"`,
        `${o.s}<div><b>${E(o.t === 'My website' ? 'Website' : o.t)}</b><small>${E(o.k ?? '')}</small></div>${ICONS.UP}`,
      );
    if (accounts.length) tiles = `<div class="ts">${accounts.map(one).join('')}</div>`;
  }
  const iconOf = (id: string): string => {
    const s = network(id)!;
    const url = real ? profiles().address(s, me.links?.[id] ?? '') : '';
    return url ? `<a${HR(url)} aria-label="${E(s.n)}">${icon(id)}</a>` : `<i>${icon(id)}</i>`;
  };
  const icons = !brief && nets.length ? `<div class="so">${nets.map(iconOf).join('')}</div>` : '';

  /* the picture with the name on it */
  const at = [p.r, p.p && p.p !== NO_TOWN ? p.p : ''].filter(Boolean).join(', ');
  const tag = real ? 'h1' : 'h2';
  const fans = me.fans ? ` <span data-fans>${E(me.fans)}</span>` : '';
  const speed = opt.card ? ' loading="lazy"' : ' fetchpriority="high"';
  const initial = `<span class="ini" aria-hidden="true">${E((n.match(/[\p{L}\p{N}]/u) || [''])[0])}</span>`;
  const head =
    `<div class="hero${hero || (opt.card && !live) ? '' : ' bare'}">` +
    (opt.top || '') +
    (top === 'split' ? `<p class="vt1" aria-hidden="true">${E(me.town || p.r)}</p>` : '') +
    /* in the middle of a card a logo says more than a photo of the work */
    (hero || (top === 'card' && tile)
      ? `<img${speed} alt="" src="${E(top === 'card' && tile ? tile : hero)}">`
      : tile
        ? ''
        : initial) +
    '<div class="id">' +
    (tile && top !== 'card' ? `<img class="tile" alt="" src="${E(tile)}">` : '') +
    `<${tag} class="${n.length > 22 ? 'l' : n.length > 13 ? 'm' : ''}">${E(n)}</${tag}><p>${E(at)}</p>` +
    (me.un ? `<p class="un">@${E(me.un)}${fans}</p>` : '') +
    (opt.card ? '' : pill(me)) +
    (me.line && !opt.card ? `<p class="ln">${E(me.line)}</p>` : '') +
    '</div>' +
    (opt.card && !hush ? `<span class="cta">${E(p.c)}</span>` : '') +
    '</div>';

  /* what people can do */
  const { call, wa } = direct(me);
  const acts = [
    call ? T(call, '', ICONS.TEL + 'Call') : '',
    wa ? T(wa, '', icon('whatsapp') + 'WhatsApp') : '',
  ].filter(Boolean);
  const main = acts.join('') || (hush ? '' : T(go, '', E(p.c) + ICONS.GO));
  const book =
    me.book && (acts.length || !me.bookMain) ? row({ t: me.bookMain ? p.c : 'Book a time', u: me.book }) : '';
  const write =
    (acts.length || (me.book && me.bookMain)) && me.msg ? row({ t: 'Send a message', u: '#message' }) : '';
  const star: Line | undefined = [...found.site.filter((o) => o.own), ...rows].find(isStar);
  let starred = '';
  if (star)
    starred = star.own ? row({ ...star, d: star.k }) : offer(ask({ ...star, d: star.d || star.k }), ' star');

  const shot = (w: string, i: number): string => {
    const cls = rest.length % 2 && !i ? 'w' : '';
    return real
      ? `<a class="${cls}" href="${E(w)}" target="_blank"><img src="${E(w)}" ` +
          `alt="${E(`Work by ${n}, photo ${i + 1}`)}" loading="lazy"></a>`
      : `<span class="${cls}"><img src="${E(w)}" alt=""></span>`;
  };
  const facts = (me.facts || []).map(([k, v]) => {
    const value =
      real && k !== 'Hours' ? `<a${HR((k === 'Phone' ? 'tel:' : 'mailto:') + v)}>${E(v)}</a>` : E(v);
    return `<dt>${E(k)}</dt><dd>${value}</dd>`;
  });
  const card = brief ? contactCard(n, name, me, opt.url) : '';
  const save = `<div><b>Save contact</b></div>${ICONS.SAVE}`;

  const body =
    icons +
    `<div class="bd"><div class="act${acts.length ? ' two' : ''}">${main}</div>` +
    badges(E, me, real) +
    book +
    write +
    starred +
    tiles +
    (brief
      ? ''
      : found.site
          .filter((o) => !isStar(o))
          .map((o) => row({ t: o.t, d: o.k, u: o.u }))
          .join('')) +
    rows
      .filter((o) => !isStar(o))
      .map((o) => offer(ask(o)))
      .join('') +
    (rest.length ? `<div class="gal">${rest.map(shot).join('')}</div>` : '') +
    extras(E, me, real) +
    (facts.length ? `<dl>${facts.join('')}</dl>` : '') +
    (card
      ? real
        ? `<button class="r vc" data-vcf="${E(card)}">${save}</button>`
        : `<div class="r vc">${save}</div>`
      : '') +
    '</div>';

  const css =
    CSS +
    EXTRAS_CSS +
    shade('photo', me, tint) +
    topCss(top) +
    (me.skin === 'glass' ? GLASS : '') +
    shape(me) +
    skin(me) +
    PILL +
    lettering(me.font) +
    airCss(me, real);
  const cls =
    'fnt' + (opt.card ? ' card' : '') + (live ? ' live' : '') + (brief && !opt.card ? ' brief' : '');
  const style =
    `--c:${tint.c};--s:${tint.soft};--g1:${tint.g1};--g2:${tint.g2}` +
    (opt.min ? `;min-height:${opt.min}px` : '');
  const root = host.shadowRoot || host.attachShadow({ mode: 'open' });
  const put = opt.put && root.firstChild && host.dataset.look === 'photo' && opt.put;
  host.dataset.look = 'photo';
  const html =
    `<style>${css}</style><div class="w"><div class="${cls}" style="${style}">` +
    `${aim(head + (opt.card ? '' : (top === 'rail' && !icons ? `<p class="vt1" aria-hidden="true">${E(me.un ? '@' + me.un : n)}</p>` : '') + body), me)}${airHtml(me, tint.g1, tint.g2)}${opt.card ? '' : sticksHtml(E, me, !!opt.real)}</div></div>`;
  if (put) put(root, html);
  else root.innerHTML = html;
  if (!real) root.querySelector<HTMLElement>('.w')!.inert = true;
  return { button: p.c, near: '', colors: [tint.c], mine };
};
