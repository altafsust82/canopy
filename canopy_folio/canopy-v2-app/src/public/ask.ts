/* What visitors can send besides a plain message: a request with a few questions, a place on a waiting list, a note in the guest book. */
import { asks, dayWords, type Ask } from '../rules.ts';
import { hit, post, type Refused } from './dom.ts';
import { about, done, E, field, HIDDEN, NAME, prepared, REPLY, sheet, to, type Sheet } from './sheet.ts';
import { forget, half, keepHalf } from './later.ts';
import { camp, came } from './visits.ts';

const today = () => {
  const d = new Date();
  return new Date(+d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
};
/** Runs once at a time, and shows what went wrong beside the button. */
const send = async (s: Sheet, f: () => Promise<void>, at?: (k: string) => boolean) => {
  const b = s.form.querySelector<HTMLButtonElement>('.b')!;
  const err = s.form.querySelector<HTMLElement>('.me')!;
  if (b.disabled) return;
  b.disabled = true;
  err.textContent = '';
  try {
    await f();
  } catch (e) {
    const x = e as Refused;
    if (x.at && at?.(x.at)) {
      s.form.querySelector<HTMLElement>('.me')!.textContent = x.message;
      return;
    }
    err.textContent = x.message;
    (s.form.elements.namedItem(x.at || '') as HTMLElement | null)?.focus();
  } finally {
    b.disabled = false;
  }
};
const val = (s: Sheet, k: string) => (s.form.elements.namedItem(k) as HTMLInputElement | null)?.value || '';

/* ---- a request, one question at a time ---- */

/** A photo leaves the phone smaller, and without the place where it was taken. */
const small = async (f: File): Promise<Blob> => {
  if (f.type === 'application/pdf') return f;
  const pic = await createImageBitmap(f);
  const k = Math.min(1, 1800 / Math.max(pic.width, pic.height));
  const c = document.createElement('canvas');
  c.width = Math.round(pic.width * k);
  c.height = Math.round(pic.height * k);
  const g = c.getContext('2d')!;
  g.fillStyle = '#fff';
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(pic, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(Error())), 'image/jpeg', 0.84));
};

/** What an assistant filled in: the answers in the order of the questions, and the link it came with. */
type Filled = { made: string; say: string; got: string[]; name: string; reply: string };
const request = (a: HTMLElement, from?: Filled) => {
  const title = a.dataset.form!;
  const list = asks(a.dataset.q!);
  const files = 'files' in a.dataset;
  const old = from ? null : half();
  const had = old?.form === title && old.got.length === list.length ? old : null;
  const got: string[] = list.map((q, n) => {
    const v = from?.got[n] || had?.got[n] || '';
    return q.k === 'pick' && !q.l.includes(v) ? '' : v;
  });
  const mine: { id: string; name: string }[] = [];
  const me = { name: from?.name || '', reply: from?.reply || '' };
  /* somebody checks what was filled in on one screen, and answers only what is still open */
  const open = () => list.findIndex((q, n) => q.need && !got[n]);
  let i = from ? (open() < 0 ? list.length : open()) : had ? Math.min(had.i, list.length) : 0;
  let sure = false;
  const s = sheet('<div class="aq"></div>', 'ask', () => removeEventListener('beforeunload', stay));
  const stay = (e: BeforeUnloadEvent) => {
    if (!sure && got.some(Boolean)) e.preventDefault();
  };
  addEventListener('beforeunload', stay);
  const box = s.form.querySelector<HTMLElement>('.aq')!;
  const answer = (q: Ask, n: number): string => {
    const v = E(got[n]!);
    if (q.k === 'pick' || q.k === 'yes') {
      return `<div class="chs" role="group" aria-labelledby="aqt">${(q.k === 'yes' ? ['Yes', 'No'] : q.l)
        .map(
          (x) =>
            `<button type="button" class="ch" data-v="${E(x)}" aria-pressed="${got[n] === x}"><span>${E(x)}</span></button>`,
        )
        .join('')}</div>`;
    }
    if (q.k === 'long')
      return `<label><textarea name="v" rows="5" maxlength="1000" aria-labelledby="aqt">${v}</textarea></label>`;
    if (q.k === 'date')
      return `<label><input type="date" name="v" min="${today()}" value="${v}" aria-labelledby="aqt"></label>`;
    if (q.k === 'num')
      return `<label><input name="v" inputmode="numeric" pattern="[0-9]*" maxlength="7" value="${v}" aria-labelledby="aqt"></label>`;
    return `<label><input name="v" maxlength="120" value="${v}" aria-labelledby="aqt"></label>`;
  };
  const tiles = () =>
    `<div class="fls">${mine.map((f, n) => `<span class="flc">${E(f.name)}<button type="button" data-out="${n}" aria-label="Remove ${E(f.name)}">×</button></span>`).join('')}${mine.length < 3 ? `<label class="ch up"><span>${mine.length ? 'Add another' : 'Add a photo or PDF (optional)'}</span><input type="file" accept="image/*,application/pdf" data-up></label>` : ''}</div>`;
  const check = () =>
    `<dl class="chk">${list.map((q, n) => `<div><dt>${E(q.t)}</dt><dd>${got[n] ? E(q.k === 'date' ? dayWords(got[n]!) : got[n]!) : '<i>No answer</i>'}</dd><button type="button" class="abt" data-ed="${n}" aria-label="Change: ${E(q.t)}">${got[n] ? 'Change' : 'Add'}</button></div>`).join('')}</dl>`;
  const draw = (back = false) => {
    const last = i === list.length;
    const q = list[i];
    box.innerHTML = `<p class="ast">${E(title)}</p>${from ? from.say : ''}<div class="abr" role="img" aria-label="Step ${i + 1} of ${list.length + 1}">${[...list, 0].map((_, n) => `<i class="${n <= i ? 'on' : ''}"></i>`).join('')}</div><div class="aqs${back ? ' bk' : ''}"><h2 id="aqt" tabindex="-1">${last ? (from ? 'Is this right?' : 'Where can ' + E(about().n) + ' answer you?') : E(q!.t)}</h2>${last ? `${from ? check() : ''}${field('name', 'Your name', NAME + ` value="${E(me.name)}"`)}${field('reply', 'Your email or phone', REPLY + ` value="${E(me.reply)}"`)}${files ? tiles() : ''}<label class="nws"><input type="checkbox" name="news"><span>Also tell me about news and offers</span></label>${HIDDEN}` : answer(q!, i)}</div><p class="me" role="alert"></p><div class="ago">${i && !(last && from) ? '<button type="button" class="abt" data-bk>Back</button>' : ''}<button class="b">${last ? 'Send' : got[i] || q!.need ? 'Next' : 'Skip'}</button></div>${last ? `<small>Only ${E(about().n)} sees this, and may answer you about it.</small>` : ''}`;
    const f = box.querySelector<HTMLElement>('[name=v],[name=name]');
    if (f && matchMedia('(hover:hover)').matches) f.focus();
    else box.querySelector('h2')!.focus();
  };
  const keep = () => {
    if (i < list.length) {
      const f = s.form.elements.namedItem('v') as HTMLInputElement | null;
      if (f) got[i] = f.value.trim();
    } else {
      me.name = val(s, 'name');
      me.reply = val(s, 'reply');
    }
    if (!from) keepHalf(title, got, i);
  };
  const err = (t: string): void => {
    box.querySelector('.me')!.textContent = t;
  };
  const next = () => {
    keep();
    const q = list[i]!;
    if (q.need && !got[i]) {
      return err(
        q.k === 'pick' || q.k === 'yes'
          ? 'Choose one to go on.'
          : q.k === 'date'
            ? 'Choose a day.'
            : 'This one needs an answer.',
      );
    }
    if (q.k === 'num' && got[i] && !/^\d+$/.test(got[i]!)) return err('Use a number here.');
    i = from ? (open() < 0 ? list.length : open()) : i + 1;
    return draw();
  };
  box.addEventListener('click', (e) => {
    const c = hit(e).closest<HTMLElement>('[data-v],[data-bk],[data-out],[data-ed]');
    if (!c) return undefined;
    if (c.dataset.ed) {
      keep();
      i = +c.dataset.ed;
      return draw(true);
    }
    if ('bk' in c.dataset) {
      keep();
      i = from && open() < 0 ? list.length : i - 1;
      return draw(true);
    }
    if (c.dataset.out) {
      keep();
      mine.splice(+c.dataset.out, 1);
      return draw();
    }
    /* a second tap takes the answer back */
    const same = got[i] === c.dataset.v;
    got[i] = same ? '' : c.dataset.v!;
    for (const x of box.querySelectorAll('.ch')) x.setAttribute('aria-pressed', String(!same && x === c));
    const at = i;
    if (!same) setTimeout(() => i === at && s.box.isConnected && next(), 190);
    return undefined;
  });
  box.addEventListener('input', () => {
    err('');
    const q = list[i];
    if (q && !q.need) box.querySelector('.b')!.textContent = val(s, 'v').trim() ? 'Next' : 'Skip';
    keep();
  });
  box.addEventListener('change', async (e) => {
    const u = hit(e) as HTMLInputElement;
    const f = u.files?.[0];
    if (!('up' in u.dataset) || !f) return;
    keep();
    err('');
    u.closest('.up')!.querySelector('span')!.textContent = 'Adding it…';
    u.disabled = true;
    try {
      const b = await small(f);
      if (b.size > 5e6) throw Error('That file is over 5 MB. Choose a smaller one.');
      const r = await fetch('/api/attach?to=' + encodeURIComponent(to), {
        method: 'POST',
        headers: { 'content-type': b.type },
        body: b,
      });
      const o = (await r.json()) as { file?: string; error?: string };
      if (!o.file) throw Error(o.error);
      mine.push({ id: o.file, name: f.name.slice(0, 40) });
      keep();
      draw();
    } catch (x) {
      keep();
      draw();
      err((x as Error).message || 'That file could not be read. Choose a photo or a PDF.');
    }
  });
  s.form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!s.form.contains(box)) return;
    if (i < list.length) {
      next();
      return;
    }
    keep();
    void send(
      s,
      async () => {
        await post('/api/message', {
          to,
          form: title,
          answers: got,
          ...me,
          news: (s.form.elements.namedItem('news') as HTMLInputElement).checked,
          files: mine.map((x) => x.id),
          site: val(s, 'site'),
          via: came(),
          camp: camp(),
          made: from?.made,
        });
        sure = true;
        forget();
        done(s, 'Sent', `${about().n} has your answers, and can reply to ${me.reply.trim()}.`, true);
      },
      /* a question the server did not accept: go back to it */
      (k) => {
        const n = /^q(\d+)$/.exec(k);
        if (n) {
          i = +n[1]!;
          draw(true);
        }
        return !!n;
      },
    );
  });
  draw();
};

/* ---- a waiting list, and the guest book ---- */

const join = (what: string) => {
  const s = sheet(
    `<h2 tabindex="-1">${E(what)}</h2><p>${E(about().n)} tells you when it is your turn or when it is here.</p>${field('name', 'Your name', NAME)}${field('reply', 'Your email or phone', REPLY)}${HIDDEN}<p class="me" role="alert"></p><button class="b">Put me on the list</button><small>Used only to tell you about this.</small>`,
  );
  s.form.addEventListener('submit', (e) => {
    e.preventDefault();
    void send(s, async () => {
      await post('/api/join', {
        to,
        what,
        name: val(s, 'name'),
        reply: val(s, 'reply'),
        site: val(s, 'site'),
      });
      done(s, 'You are on the list', `${about().n} will write to ${val(s, 'reply').trim() || 'you'}.`);
    });
  });
};
const sign = () => {
  const s = sheet(
    `<h2 tabindex="-1">Leave a note</h2><label><span>Your note</span><textarea name="body" rows="4" maxlength="280"></textarea></label>${field('name', 'Your name', 'autocomplete="given-name" maxlength="40"')}${HIDDEN}<p class="me" role="alert"></p><button class="b">Send my note</button><small>${E(about().n)} reads it first. Then everybody can see it, with your name.</small>`,
  );
  s.form.addEventListener('submit', (e) => {
    e.preventDefault();
    void send(s, async () => {
      await post('/api/note', { to, body: val(s, 'body'), name: val(s, 'name'), site: val(s, 'site') });
      done(s, 'Thank you', `Your note shows here when ${about().n} has read it.`);
    });
  });
};

document.addEventListener('click', (e) => {
  const a = hit(e).closest<HTMLElement>('a[data-form],a[data-list],a[data-sign]');
  if (!a) return;
  e.preventDefault();
  if (a.dataset.form) request(a);
  else if (a.dataset.list) join(a.dataset.list);
  else sign();
});
/* an assistant can fill a form in. The person checks it here and sends it, or not. */
const filled = async () => {
  const link = location.hash.slice(1);
  const w = new URLSearchParams(link);
  const name = w.get('ask');
  if (!name) return;
  history.replaceState(null, '', location.pathname);
  const a = [...document.querySelectorAll<HTMLElement>('a[data-form]')].find((x) => x.dataset.form === name);
  const x = await prepared(link);
  if (!a || !x.ok) {
    const s = sheet(
      `${x.ok ? '<p class="byw"><b>This form has changed</b>You can fill it in yourself on this page.</p>' : x.say}<button type="button" class="b mx">OK</button>`,
    );
    s.form.querySelector<HTMLElement>('.b')!.focus();
    return;
  }
  request(a, {
    ...{ made: link, say: x.say },
    got: asks(a.dataset.q!).map((_, n) => (w.get('a' + n) || '').slice(0, 1000)),
    name: (w.get('name') || '').slice(0, 60),
    reply: (w.get('reply') || '').slice(0, 120),
  });
};
void filled();
addEventListener('hashchange', () => void filled());
/* the address name#request opens the first form straight away */
if (/^#request/.test(location.hash)) {
  document.querySelector<HTMLElement>('a[data-form]')?.scrollIntoView({ block: 'center' });
}
