/* Ten of the older designs, drawn again in Figma and built as full page styles, light and dark.
   They keep their old names, so a page that already uses one gets the new version.
   Each must look finished with only a name and one way to get in touch. */
import * as art from './art.ts';
import type { Helpers, Page, Row, TenId } from './types.ts';

export const centred = (html: string): string => `<div class="ctr">${html}</div>`;
const letters = (word: string): string[] => [...word]; // whole letters, so an accent or emoji is never cut
/** A poster name: one line under another, as big as fits. */
export const poster = ({ E, n, tag, lines, px }: Page, width: number, largest: number): string => {
  const { l, s } = lines(n.toLocaleUpperCase(), width, largest);
  return `<${tag} class="nm" style="${px(s)}">${l.map((x) => `<span>${E(x)} </span>`).join('')}</${tag}>`;
};

/** What every drawn style starts from. */
export const parts = (c: Page, h: Helpers) => {
  const { work, face } = c;
  const pic = work[0] || face;
  const left = work.slice(1);
  /** What they offer, booking, accounts when there is nothing else, a message, save contact. */
  const list = (cls: string, icon?: (i: number) => string | undefined): string => {
    const service = h.serv(cls);
    const plain = h.row(cls);
    return (
      '<div class="ls1">' +
      c.star.map(service).join('') +
      (h.book ? plain(h.book) : '') +
      c.sv.map((o, i) => service(icon ? { ...o, i: icon(i) } : o)).join('') +
      [...(c.brief ? c.acc : []), ...(c.ask ? [c.ask] : [])].map(plain).join('') +
      h.saved(cls) +
      '</div>'
    );
  };
  return {
    pic,
    /** Extra class for a picture that is a portrait, not a photo of the work. */
    portrait: pic && pic === face ? ' p' : '',
    left,
    list,
    /** Photos, projects, accounts and facts. */
    end: (photos = left): string => h.gal(photos) + h.ex + (c.brief ? '' : c.icons) + c.dl,
    who: c.jb + c.un + c.pl,
    /** Their line, the main buttons and the badges. */
    say: c.ln + h.acts + h.bd,
  };
};

const DRAW: Record<TenId, (c: Page, h: Helpers) => string> = {
  'leafy-gate': (c, h) => {
    const { pic, who, say, list, end } = parts(c, h);
    return (
      `<div class="gt${pic ? '' : ' no'} ctr">${art.garland}${pic ? h.img(pic, '') : h.nm(56, 266) + who}</div>` +
      centred((pic ? h.nm(64, 340) + who : '') + say) +
      list('li1', (i) => art.SPRIGS[i % 3]) +
      centred(end())
    );
  },

  'string-lights': (c, h) => {
    const { pic, portrait, who, say, list, end } = parts(c, h);
    return (
      art.lights +
      centred(h.nm(pic ? 68 : 84, 340) + who + (pic ? h.img(pic, 'ph1' + portrait) : '') + say) +
      list('li1', () => art.BULB) +
      centred(end())
    );
  },

  'gig-poster': (c, h) => {
    const { pic, say, list, end } = parts(c, h);
    return (
      poster(c, 338, 132) +
      c.jb +
      (pic ? h.img(pic, 'ph1') : `<div class="su1">${art.SUN}</div>`) +
      c.un +
      c.pl +
      say +
      list('sl') +
      end()
    );
  },

  'wax-seal': (c, h) => {
    const { pic, portrait, who, say, list, end } = parts(c, h);
    const initial = c.E((letters(c.n.trim())[0] || '').toLocaleUpperCase());
    return (
      '<div class="en ctr"><div class="le">' +
      (pic ? h.img(pic, 'pt1' + portrait) : '') +
      h.nm(54, 270) +
      who +
      art.TWIG +
      `</div><div class="pk">${art.FLAP}<div class="se">${art.SEAL}<b>${initial}</b></div></div></div>` +
      centred(say) +
      list('sl') +
      centred(end())
    );
  },

  'coffee-counter': (c, h) => {
    const { pic, who, list, end } = parts(c, h);
    const cup = `<div class="cu"><div>${pic ? h.img(pic, '') : art.LATTE}</div></div>`;
    return (
      centred(h.nm(66, 346) + who + c.ln + cup + h.acts + h.bd) +
      list('sl', (i) => art.CUPS[i % 3]) +
      centred(end())
    );
  },

  'food-truck': (c, h) => {
    const { pic, who, say, list, end } = parts(c, h);
    return (
      `<div class="tk">${art.truck(pic)}${pic ? h.img(pic, 'wi1') : ''}${art.AWN}</div>` +
      centred(h.nm(70, 346) + who + say) +
      list('sl') +
      centred(end())
    );
  },

  'name-badge': (c, h) => {
    const { pic, left, who, say, list, end } = parts(c, h);
    const { face, E } = c;
    const top = face || pic;
    const initials = c.n
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => letters(word)[0]);
    const badge = top
      ? h.img(top, face ? 'fc' : 'fc w')
      : `<div class="fc i" aria-hidden="true">${E(initials.join('').toLocaleUpperCase())}</div>`;
    return (
      art.LANYARD +
      `<div class="bg1 ctr">${badge}${h.nm(48, 274)}${who}</div>` +
      centred(say) +
      list('sl') +
      centred(end(face ? c.work : left))
    );
  },

  'arch-keystone': (c, h) => {
    const { pic, who, say, list, end } = parts(c, h);
    return (
      `<div class="ac">${pic ? h.img(pic, '') : `<div>${art.VIEW}</div>`}${art.arch}</div>` +
      `<div class="pq ctr">${h.nm(54, 290)}${who}</div>` +
      centred(say) +
      list('sl') +
      centred(end())
    );
  },

  'tile-flip': (c, h) => {
    const { who, say, end } = parts(c, h);
    const photos = [...(c.face ? [c.face] : []), ...c.work];
    const tile = (src: string): string => h.img(src, 'tl');
    const lead = photos[0] ? tile(photos[0]) : art.PATS[1];
    const spare = photos.slice(1);

    /* a gap between services gets the next photo, or a painted tile when the photos run out */
    let painted = 0;
    const fill = (): string => {
      const next = spare.shift();
      return next !== undefined ? tile(next) : (art.PATS[[2, 3, 1, 0][painted++ % 4] ?? 0] ?? '');
    };
    const all: Row[] = [...c.star, ...c.sv];
    let placed = 0;
    const service = (o: Row): string => h.serv('tl sv1 c' + (placed++ % 4))({ ...o, i: '' });
    let grid = '';
    for (let i = 0; i < all.length;) {
      const one = all[i++]!;
      // the first few alternate with pictures, like a chessboard; after that they stand two by two
      if (i <= 4 && (all.length < 5 || i % 2 === 1)) {
        grid += placed % 2 ? service(one) + fill() : fill() + service(one);
      } else {
        const two = all[i];
        grid += service(one) + (two ? service(two) : fill());
        if (two) i++;
      }
    }

    const plain = h.row('sl');
    const rows =
      [...(h.book ? [h.book] : []), ...(c.brief ? c.acc : []), ...(c.ask ? [c.ask] : [])]
        .map(plain)
        .join('') + h.saved('sl');
    return (
      `<div class="tg t1">${art.PATS[0]}${lead}<div class="tl w2 ctr">${h.nm(58, 320)}${who}</div></div>` +
      say +
      (grid ? `<div class="tg t2" style="margin-top:16px">${grid}</div>` : '') +
      (rows ? `<div class="ls1"${grid ? '' : ' style="margin-top:12px"'}>${rows}</div>` : '') +
      end(spare)
    );
  },

  'grid-portrait': (c, h) => {
    const { pic, who, say, list, end } = parts(c, h);
    const blocks = [1, 2, 3, 4, 5].map((i) => `<i class="i${i}"></i>`).join('');
    const top = pic ? h.img(pic, '').replace('class=""', 'style="height:100%"') + blocks : art.BLOCKS;
    return (
      `<div class="pg1${pic ? '' : ' no'}">${top}</div>` + h.nm(78, 350) + who + say + list('sl') + end()
    );
  },
};

export const drawTen = (id: TenId, c: Page, h: Helpers): string => DRAW[id](c, h);
