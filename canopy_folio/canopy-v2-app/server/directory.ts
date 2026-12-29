/* The directory: a search that understands a sentence, a few filters, and what each person can show for themselves. */
import { E } from '../src/page/html.ts';
import * as R from './render.ts';
import { seek, townsNow, type Want } from './finder.ts';
import { at } from './web.ts';

const MOST = 24;
const read = (g: URLSearchParams): Want & { from: number } => {
  const on = (g.get('on') || '').slice(0, 10);
  const max = Number((g.get('max') || '').replace(/[^\d.]/g, ''));
  return {
    q: (g.get('q') || '').slice(0, 160),
    town: (g.get('town') || '').slice(0, 60),
    max: max > 0 && max < 1e9 ? max : 0,
    on: /^\d{4}-\d\d-\d\d$/.test(on) && Date.parse(on) ? on : '',
    ...{ web: g.has('web'), book: g.has('book'), said: g.has('said') },
    from: Math.max(0, Math.min(20000, parseInt(g.get('from') || '') || 0)),
  };
};
const again = (w: ReturnType<typeof read>, from: number): string => {
  const o = new URLSearchParams();
  for (const [k, v] of Object.entries(w)) if (v && k !== 'from') o.set(k, v === true ? '1' : String(v));
  if (from) o.set('from', String(from));
  return String(o);
};

/** How visits from the directory are marked, for the owner and for the count in programs.ts. */
export const DIRECTORY = 'canopy directory';
export const directoryJson = (g: URLSearchParams): string => {
  const w = read(g);
  const r = seek({ ...w, ai: true }, w.from, MOST);
  return JSON.stringify({
    understood: {
      words: r.words,
      town: r.town || undefined,
      max_price: r.max || undefined,
      free_on: r.on || undefined,
    },
    results: r.got.map((x) => x.p.json),
    next: r.next ? `${at()}/directory.json?${again(w, r.next)}` : null,
  });
};

const long = (d: string): string =>
  new Date(d + 'T12:00Z').toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  });
const box = (k: string, t: string, on?: boolean): string =>
  `<label class="dck"><input type="checkbox" name="${k}" value="1"${on ? ' checked' : ''}><span>${t}</span></label>`;
export const directoryPage = (g: URLSearchParams): string => {
  const w = read(g);
  const r = seek(w, w.from, MOST);
  const set = !!(w.town || w.max || w.on || w.web || w.book || w.said);
  /* only what was read out of the sentence: the filters below say the rest */
  const got = [
    r.town && !w.town ? `in ${E(r.town)}` : '',
    r.max && !w.max ? `up to ${r.max.toLocaleString('en-GB')}` : '',
    r.on && !w.on ? `free on ${long(r.on)}` : '',
  ].filter(Boolean);
  const list = r.got
    .map(({ row, live, low, times, said, p }) => {
      const facts = [
        low ? (/^from\b/i.test(low) ? E(low) : `From ${E(low)}`) : '',
        times ? 'Free that day' : p.book ? 'Books online' : '',
        said ? `${said} checked ${said === 1 ? 'review' : 'reviews'}` : '',
        p.json.website_verified ? 'Website checked' : '',
      ].filter(Boolean);
      return `<li><a href="/${row.slug}?utm_source=${DIRECTORY.replace(' ', '+')}">${live.photo ? `<img alt="" src="${E(live.photo)}" loading="lazy">` : `<i>${E((live.name.match(/[\p{L}\p{N}]/u) || [''])[0]!)}</i>`}<span><b>${E(live.name)}</b>${E(R.at(live)) || '@' + row.slug}${facts.length ? `<small>${facts.join('<s></s>')}</small>` : ''}</span></a></li>`;
    })
    .join('');
  return `<h1>Find someone</h1><p class="lead">Say it in your own words. <a href="/picks">Picked this week</a></p><form action="/directory" class="dfm"><div><input name="q" type="search" aria-label="Who are you looking for?" placeholder="Guitarist in Leeds" maxlength="160" value="${E(w.q!)}"><button>Search</button></div><details${set ? ' open' : ''}><summary>Filters</summary><div class="dfg"><label><span>Town</span><input name="town" maxlength="60" list="dtn" autocomplete="off" value="${E(w.town!)}"></label><datalist id="dtn">${townsNow()
    .map((t) => `<option>${E(t)}</option>`)
    .join(
      '',
    )}</datalist><label><span>Highest price</span><input name="max" inputmode="numeric" maxlength="9" value="${w.max || ''}"></label><label><span>Free on</span><input name="on" type="date" value="${w.on}"></label></div><div class="dcs">${box('book', 'Books online', w.book)}${box('said', 'Has checked reviews', w.said)}${box('web', 'Website checked', w.web)}</div></details></form>${
    got.length ? `<p class="q">Looking ${got.join(', ')}.</p>` : ''
  }${
    list
      ? `<ul>${list}</ul>`
      : `<p>${w.q || set ? 'Nobody listed fits that yet.' : 'Nobody is listed yet.'}</p>${w.q || set ? `<p class="q">Try fewer words${set ? ', or <a href="/directory?' + E(again({ from: 0, q: w.q }, 0)) + '">search without the filters</a>' : ''}.</p>` : ''}`
  }${r.next ? `<p><a class="b" href="/directory?${E(again(w, r.next))}">More</a></p>` : ''}`;
};
