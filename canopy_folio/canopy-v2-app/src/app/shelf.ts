/* The shelf: logos, portraits and press photos that everybody who looks after the same pages can use. */
import { api, upload } from './api.ts';
import { $, app, el, esc, type Trouble } from './dom.ts';
import { draw } from './draw.ts';
import { svg } from './icons.ts';
import { say } from './say.ts';
import { S } from './state.ts';
import type { Shared } from './types.ts';

let asked = false;
const got = (o: { stock: Shared[] }): void => {
  S.stock = o.stock;
  if (!o.stock.some((x) => x.id === S.shelf)) S.shelf = '';
  if (S.step === 'pages') draw(null);
};
const PLUS = 'M12 5v14M5 12h14';

/** Under the list of pages, for anybody with more than one. */
export const pictureShelf = (): string => {
  if (!S.stock) {
    if (!asked) {
      asked = true;
      void api('GET', '/api/stock').then(got, () => {
        asked = false;
      });
    }
    return '';
  }
  const x = S.stock.find((y) => y.id === S.shelf);
  const pages = (S.pages?.pages || []).filter((p) => !p.away && p.role !== 'reader' && p.role !== 'reviewer');
  return `<section class="shf"><h2>Shared pictures</h2><p class="hint">Logos, portraits and press photos for everybody who looks after these pages.</p><div class="shg"><label class="sha">${svg(PLUS, 24, 2)}<span>Add</span><input type="file" accept="image/*" multiple data-shn aria-label="Add pictures"></label>${S.stock
    .map(
      (y) =>
        `<button data-sh="${y.id}" aria-pressed="${S.shelf === y.id}"><img src="/api/stock/${y.id}.jpg" alt="" loading="lazy"><span>${esc(y.name)}</span></button>`,
    )
    .join('')}</div>${
    x
      ? `<form class="shu" id="shu" data-id="${x.id}" novalidate>${x.mine ? `<label class="nf"><span>Name</span><input id="shm" maxlength="60" value="${esc(x.name)}"></label>` : `<b>${esc(x.name)}</b>`}<label class="nf"><span>Page</span><select id="shp">${pages.map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></label><div class="pgb"><button class="rb" value="work">Add to its pictures</button><button class="rb w" value="photo">Use as its photo or logo</button></div><p class="hint">It waits as a change until the page is published.</p>${x.mine ? '<button type="button" class="txt" data-shx>Take it off the shelf</button>' : ''}</form>`
      : ''
  }</section>`;
};

/** A picture at most 1600 wide or high, on white. */
const jpeg = async (f: Blob): Promise<string> => {
  const b = await createImageBitmap(f);
  const z = Math.min(1, 1600 / Math.max(b.width, b.height));
  const c = document.createElement('canvas');
  c.width = Math.round(b.width * z);
  c.height = Math.round(b.height * z);
  const x = c.getContext('2d')!;
  x.fillStyle = '#fff';
  x.fillRect(0, 0, c.width, c.height);
  x.drawImage(b, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.86);
};

app.addEventListener('change', (e) => {
  const i = el(e) as HTMLInputElement;
  if (i.id === 'shm') {
    void api('POST', '/api/stock/name', { id: S.shelf, name: i.value }).then(got, (x: Trouble) =>
      say(x.message),
    );
    return;
  }
  if (!('shn' in i.dataset) || !i.files) return;
  const l = [...i.files].slice(0, 20);
  void (async () => {
    let bad = 0;
    for (const f of l)
      try {
        const photo = await upload(await jpeg(f));
        got(await api('POST', '/api/stock', { photo, name: f.name.replace(/\.\w{2,5}$/, '') }));
      } catch (x) {
        bad++;
        if (l.length === 1) say((x as Trouble).message || 'That is not a picture we can read.');
      }
    if (l.length > 1) say(bad ? `${bad} could not be added.` : 'Added');
  })();
});
app.addEventListener('click', (e) => {
  const b = el(e).closest<HTMLElement>('[data-sh],[data-shx]');
  if (!b) return;
  if (b.dataset.sh) {
    S.shelf = S.shelf === b.dataset.sh ? '' : b.dataset.sh;
    draw(null);
    $('#shu')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    return;
  }
  if (confirm('Take this picture off the shelf? Pages that use it keep their copy.'))
    void api('POST', '/api/stock/drop', { id: S.shelf }).then(got, (x: Trouble) => say(x.message));
});
app.addEventListener(
  'submit',
  (e) => {
    const f = el(e);
    if (f.id !== 'shu') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const as = ((e as SubmitEvent).submitter as HTMLButtonElement | null)?.value || 'work';
    const page = $<HTMLSelectElement>('#shp')!.value;
    const name = S.pages!.pages.find((p) => p.id === page)!.name;
    void api('POST', '/api/stock/use', { id: f.dataset.id, page, as }).then(
      () => say(`On ${name} now. Publish the page to show it.`),
      (x: Trouble) => say(x.message),
    );
  },
  true,
);
