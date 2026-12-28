/* The older designs. Each brings its own HTML and style from build/designs.js; this file puts the owner's things into it.
   They were made before Canopy had bookings, projects and prices, so those are added to what the design draws. */
import { pair } from './colour.ts';
import { badges, extras, EXTRAS_CSS, service } from './extras.ts';
import { HR } from './html.ts';
import { PILL, pill } from './lettering.ts';
import { job, profiles, type Someone } from './library.ts';
import { person, social, wayTo } from './person.ts';
import { roomOlder } from './shape.ts';
import type { Drawn, Me, Options } from './types.ts';

/* two pictures for people who have none: their initials, and a quiet view */
const picture = (svg: string): string => 'data:image/svg+xml,' + encodeURIComponent(svg);
const initials = (name: string): string =>
  name
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');
const monogram = (name: string, back: string, ink: string): string =>
  picture(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600"><rect width="600" height="600" fill="${back}"/><text x="300" y="386" font-family="Bricolage,Arial" font-weight="700" font-size="250" text-anchor="middle" fill="${ink}">${initials(name)}</text></svg>`,
  );
const VIEW = picture(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="#8fa596"/><path d="M0 320l120-120 90 90 60-50 130 120v40H0z" fill="#6f8878"/><circle cx="280" cy="120" r="36" fill="#dfe8d8"/></svg>',
);

/* the variables a design reads: five colours, then corners and lettering */
const COLOURS = ['bg0', 'ln', 'pn', 'ac', 'at'];
const OTHERS = ['rd', 'fb', 'fh', 'fw', 'fs', 'ft'];
const CORNER: Record<string, string> = { square: '0px', soft: '10px', round: '24px' };
const colours = (v: string[]): string[] => COLOURS.map((k, i) => `--${k}:${v[i]}`);
const others = (v: string[], round = ''): string[] =>
  OTHERS.map((k, i) => `--${k}:${(k === 'rd' && CORNER[round]) || v[i + 5]}`);

/* where the name stands in the three looks of a job */
const HEAD = {
  live: ['side', 'mid', 'side'],
  person: ['split', 'mid', 'side'],
  both: ['band', 'split', 'band'],
  business: ['side', 'side', 'side'],
};

const plain = (attribute: string): string =>
  attribute
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

export const drawOlder = (host: HTMLElement, id: string, name: string, me: Me, opt: Options): Drawn => {
  const C = profiles();
  const { E } = C;
  const design = C.D!.find((d) => d.id === id)!;
  const { p, pics, mine } = person(name, me);
  const live = !!me.live;
  const { real } = opt;
  const n = opt.n || 0;
  const offers = me.offers || [];

  const root = host.shadowRoot || host.attachShadow({ mode: 'open' });
  if (host.dataset.look !== id) {
    const frame = '.pf{width:390px;min-height:100%;position:relative;font-synthesis-weight:none}';
    root.innerHTML = `<style>${CANOPY_CSS}${frame}</style><style>${design.css}</style><div class="w"></div>`;
    host.dataset.look = id;
  }
  const box = root.querySelector<HTMLElement>('.w')!;

  /* colours */
  const set = C.FV[id] || [];
  const auto = me.shade === 'auto';
  const v = pair(set, auto ? (opt.night ? 'dark' : 'light') : me.shade);

  /* what the design is told about the page */
  const found = social(me.links, me.more, me.sure);
  const brief = live && !offers.length;
  const hide: Record<string, number> = {};
  if (live) {
    if (!wayTo(me, '')) hide.button = 1;
    if (brief || !Object.keys(found.links).length) hide.icons = 1;
    if (!(me.town || '').trim() && !me.facts?.length) hide.about = 1;
  }
  if (!pics) hide.pic = 1;
  if (mine) hide.near = 1;
  const kind = me.kind || job(name)?.kind || 'person';
  const m = {
    ...(found.n ? { links: found.links } : {}),
    ...(live ? { out: brief ? found.rows : found.site } : found.site.length ? { out: found.site } : {}),
    front: {
      ...(live && C.frontOf({}, design).link === 'thumb' ? { link: 'fill' } : {}),
      ...(me.offers ? { order: ['services', 'links', 'about'] } : {}),
      head: (live ? HEAD.live : HEAD[kind])[n],
      hide,
      at: opt.at || '',
    },
  };

  /* the design's own part, only on example pages, and the front that every design has */
  const q = { ...p, links: C.linksOf(p, m).links } as Someone;
  const face = p.face || (pics ? p.g[0]![0] : 'nobody-face');
  let own = '';
  if (!live && !me.shade) {
    try {
      own = design.html({ ...q, off: q.off.slice(0, 3), face });
    } catch {
      /* this design cannot draw such a page: the front is enough */
    }
  }
  const sample = mine ? 0 : 1;
  const inside = opt.at || live ? null : C.frontIn(own, { ...q }, m, design, sample);
  const front = inside || opt.at === 'off' ? '' : C.front(q, m, design, null, sample);

  const both = `.pf{${colours(pair(set, 'light')).join(';')}}@media(prefers-color-scheme:dark){.pf{${colours(pair(set, 'dark')).join(';')}}}`;
  const vars = set.length ? [...(auto ? [] : colours(v)), ...others(set, me.round)] : [];
  let out =
    (auto ? `<style>${both}</style>` : '') +
    roomOlder(me.room) +
    `<div class="pf" style="${vars.join(';').replace(/"/g, "'")}">` +
    (front
      ? `<div class="fw">${front}${own ? `<div class="fd"><div class="x x-${id}">${own}</div></div>` : ''}</div>`
      : `<div class="x x-${id}">${inside || own}</div>`) +
    '</div>';
  /** Puts something at the end of the page. */
  const append = (html: string): void => {
    out = out.replace(/<\/div>$/, () => html + '</div>');
  };

  /* buttons become links on a published page, and links become plain words everywhere else */
  if (real) {
    for (const [k, value] of (me.facts || []).filter((f) => f[0] !== 'Hours')) {
      const url = (k === 'Phone' ? 'tel:' : 'mailto:') + value;
      const style =
        'text-decoration:underline;overflow-wrap:anywhere;display:inline-block;padding:10px 0;margin:-10px 0';
      out = out.replace(
        `<dd>${E(value)}</dd>`,
        () => `<dd><a${HR(url)} style="${style}">${E(value)}</a></dd>`,
      );
    }
    out = out.replace(
      /<button class="(fn-a|fn-cta)" data-ask="([^"]*)">([^]*?)<\/button>/g,
      (_, cls: string, asked: string, html: string) => {
        const service = cls === 'fn-a';
        const url = wayTo(me, service ? plain(asked) : '');
        if (!url) return `<div class="${cls} still">${html.replace(/<svg class="ar"[^]*?<\/svg>/, '')}</div>`;
        const about = url === '#message' && service ? ` data-about="${asked}"` : '';
        return `<a class="${cls}"${HR(url)}${about}>${html}</a>`;
      },
    );
  } else {
    out = out.replace(/<(\/?)a(?=[\s>])/g, '<$1span');
  }
  out = out.replace(/(?:\.\/)?img\/([\w-]+)\.webp/g, (_, photo: string) => {
    if (photo === 'nobody-face') return monogram(p.n, v[3] || '#234', v[4] || '#fff');
    if (photo === 'blank') return VIEW;
    if (me.photo && (photo === p.face || photo === 'own-face')) return me.photo;
    return `${real ? '/' : ''}profiles/img/${photo}.webp`;
  });

  if (live) {
    if (!p.p) out = out.replace(/, (?=<\/p>)/g, '');
    /* nothing to choose between: show it all, without tabs */
    if (brief) {
      out = out
        .replace(/<div class="fn-t"[^]*?<\/div>/, '')
        .replace(/(<div class="fn-c [^>]*?) hidden>/g, '$1>');
    }
    const status = pill(me);
    if (me.un) {
      const fans = me.fans ? ` <span data-fans>${E(me.fans)}</span>` : '';
      const line = `<p style="opacity:.8;margin-top:3px">@${E(me.un)}${fans}</p>${status}`;
      out = out.replace(/(<p class="fn-r">[^<]*<\/p>)/, (_, work: string) => work + line);
    }
    if (status) out = `<style>${PILL}</style>${out}`;

    /* when the main button calls or opens WhatsApp, writing still has a button of its own */
    const named = [...found.site.filter((o) => o.own), ...offers.map((t) => ({ t, u: wayTo(me, t) }))];
    const star = me.star ? named.find((o) => o.t === me.star) : undefined;
    const buttons = [
      ...(star ? [[star.t, star.u]] : []),
      ...(me.book && !me.bookMain ? [['Book a time', me.book]] : []),
      ...(me.msg && wayTo(me, '') !== '#message' ? [['Send a message', '#message']] : []),
    ] as [string, string][];
    if (buttons.length) {
      const style =
        'display:flex;align-items:center;justify-content:center;min-height:52px;margin:0 0 8px;padding:6px 14px;' +
        'box-sizing:border-box;font-weight:700;font-size:1.0625em;color:inherit;text-decoration:none;' +
        'border:1.5px solid currentColor;border-radius:var(--rd)';
      const html = buttons.map(([t, u]) =>
        real
          ? `<a${HR(u || '#message')} style="${style}">${E(t)}</a>`
          : `<span style="${style}">${E(t)}</span>`,
      );
      out = out.replace(/<div class="fn-go">/, (go) => html.join('') + go);
    }

    const photos = me.work || [];
    if (photos.length) {
      const tag = real ? 'a' : 'span';
      const html = photos.map((w, i) => {
        const link = real ? ` href="${E(w)}" target="_blank"` : '';
        const alt = E(`Work by ${p.n}, photo ${i + 1}`);
        const wide = photos.length % 2 && !i ? 'w' : '';
        return `<${tag} class="${wide}"${link}><img src="${E(w)}" alt="${alt}"></${tag}>`;
      });
      append(`<style>${GALLERY_CSS}</style><div class="gal">${html.join('')}</div>`);
    }

    /* details, prices, badges, projects and the timeline */
    const h = real ? 'h2' : 'h3';
    const told = offers
      .filter((t) => me.info?.[t])
      .map((t) =>
        service(
          E,
          me,
          { t, u: wayTo(me, t) },
          {
            mk: (url, html, cls, attributes) =>
              real && url
                ? `<a class="${cls}"${HR(url)}${attributes}>${html}</a>`
                : `<div class="${cls}">${html}</div>`,
            cls: 'od',
            name: `<span>${E(t)}</span>`,
          },
        ),
      );
    const more =
      badges(E, me) +
      (told.length ? `<section class="xs"><${h}>Details and prices</${h}>${told.join('')}</section>` : '') +
      extras(E, me, real);
    if (more) append(`<style>.pf.pf.pf{${EXTRAS_CSS}${MORE_CSS}}</style><div class="fnt xx">${more}</div>`);
    if (opt.top) out = out.replace('<div class="fw">', () => opt.top + '<div class="fw">');
  }

  if (opt.put && box.firstChild) opt.put(box, out);
  else box.innerHTML = out;
  const folded = me.offers || found.n ? '.fn-services .fn-x,.fn-links .fn-x' : '#none';
  box.querySelectorAll<HTMLElement>(folded).forEach((e) => {
    e.hidden = false;
    e.nextElementSibling?.remove();
  });
  if (opt.dock) {
    box.querySelectorAll('.x button,.x a,.x span').forEach((b) => {
      if (b.textContent.trim() === p.c.trim() && !b.closest('.fnt')) b.remove();
    });
  }
  box.inert = true;
  C.fitNames(box);

  /* designs move when they open. Here they stand still. */
  const settle = (): void =>
    box.getAnimations({ subtree: true }).forEach((a) => {
      try {
        if (a.effect!.getComputedTiming().iterations === Infinity) a.pause();
        else a.finish();
      } catch {
        /* an animation that cannot be finished is over already */
      }
    });
  settle();
  globalThis.requestAnimationFrame?.(settle);
  const j = job(name);
  const near = mine || !j?.person || j.photo !== null ? '' : C.nearOf(p, m, 1);
  return { button: p.c, near, colors: v, mine };
};

const GALLERY_CSS =
  '.gal{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:0 20px 24px;background:var(--bg0)}.gal>*{display:block;aspect-ratio:1;border-radius:var(--rd);overflow:hidden}.gal>.w{grid-column:1/-1;aspect-ratio:16/11}.gal img{width:100%;height:100%;object-fit:cover;display:block}';
/* these stand inside .pf three times over, so the resets of the older designs do not undo them */
const MORE_CSS =
  '.xx{padding:4px 20px 26px;background:var(--bg0);color:var(--ln);font-family:var(--fb);--xa:var(--ac);--xb:var(--pn);--xs:currentColor}.xx .xs{margin-top:34px}.xx .xs b{font-synthesis:none}.xx :is(.pkg,.qa,.vd,.vf,.fl,.sy,.cd0 span,.plc,.lkd,.bxb,.pj,.pgr span,.lkd input,.lkd button){border-radius:var(--rd)}.xx .od{display:flex;align-items:center;gap:14px;min-height:56px;border-bottom:1px solid color-mix(in srgb,currentColor 25%,transparent);color:inherit;text-decoration:none}.xx .od>span{flex:1}';
