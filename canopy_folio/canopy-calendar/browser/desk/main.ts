/* Canopy Calendar, the owner's side. CanopyDesk(element, {types, link, changed}) draws bookings, clients, numbers, hours and settings. */
import { E, addDays } from '../shared/html.ts';
import { patch } from '../shared/patch.ts';
import { bookings } from './bookings.ts';
import { clientsTab, rows } from './clients.ts';
import { bars, hoursTab } from './hours.ts';
import { offered } from './more.ts';
import { numbersTab } from './numbers.ts';
import { settings } from './settings.ts';
import { added, adding, blocking, card, client, group, shifting, waitStart, type Start } from './sheets.ts';
import {
  desk,
  mm,
  newId,
  type Client,
  type Data,
  type Numbers,
  type Options,
  type Tab,
  type Visit,
  tell,
  told,
} from './state.ts';
import { BOXES, messages, pen } from './money.ts';
import {
  agreement,
  dealLine,
  isAgreement,
  refunding,
  type Credit,
  type Deals,
  type Payments,
} from './pays.ts';
import { kinds, newVisit } from './visits.ts';

const TABS: [Tab, string][] = [
  ['list', 'Bookings'],
  ['people', 'Clients'],
  ['numbers', 'Numbers'],
  ['hours', 'Hours'],
  ['set', 'Settings'],
];
type Any = Record<string, unknown>;

/* what was here last, so coming back shows it at once while the newest is on its way */
let last: { who: unknown; S: { D: Data; R: Data['rules'] }; flush: () => Promise<void> } | null = null;

const CanopyDesk = (root: HTMLElement, opt: Options = {}): void => {
  const K = desk(root, opt),
    { S, find, api, note, took, push, save, fault } = K,
    focus = (s: string) => find(s)?.focus({ preventScroll: true });

  /* ---- drawing ---- */
  const VIEW: Record<Tab, () => string> = {
    list: () => bookings(K),
    people: () => clientsTab(K),
    numbers: () => numbersTab(K),
    hours: () => hoursTab(K),
    set: () => settings(K),
  };
  const setup = () =>
    `<h1 tabindex="-1">Let people book you</h1><p class="cd-p">They pick a free time on your page. You never get two bookings at once.</p><h2>When do you work?</h2>${bars(K)}<h2>What can they book?</h2>${kinds(K)}<p class="cd-h">Prices, classes, a team and more are under Settings later.</p><p class="cd-st" role="status"></p><button class="cd-btn" data-a="on">Turn on booking</button>`;
  const dialog = '<dialog class="cd-dlg" aria-labelledby="cd-dn"></dialog>';
  const draw = (keep = false) => {
    const y = root.scrollTop,
      page = scrollY;
    close();
    if (opt.only) {
      patch(
        root,
        `<div class="cd cd-only" data-key="only">${messages(K, true)}<p class="cd-st" role="status"></p></div>`,
      );
      if (keep) root.scrollTop = y;
      return;
    }
    if (!S.R.on) {
      patch(root, `<div class="cd cd-first">${setup()}</div>`);
      if (keep) root.scrollTop = y;
      return;
    }
    patch(
      root,
      `<div class="cd cd-in-${S.tab}" data-key="in"><header class="cd-hd"><div class="cd-top"><h1 tabindex="-1">Calendar</h1><p class="cd-st" role="status"></p></div><div class="cd-tabs cd-main5" role="group" aria-label="Calendar">${TABS.map(([k, t]) => `<button data-tab="${k}" aria-pressed="${S.tab === k}">${t}</button>`).join('')}</div></header><div class="cd-body" data-key="${S.tab}">${VIEW[S.tab]()}</div>${dialog}</div>`,
    );
    if (keep) {
      root.scrollTop = y;
      scrollTo(scrollX, page);
    } else root.scrollTop = 0;
    const strip = find('.cd-main5'),
      on = strip?.querySelector<HTMLElement>('[aria-pressed=true]');
    if (strip && on) strip.scrollLeft = on.offsetLeft - 60;
    if (S.err) note(S.err, true);
  };
  const people = async (): Promise<Client[]> => {
    S.clients ??= (await api<{ people: Client[] }>('GET', 'people')).people;
    return S.clients;
  };
  /** A new proposal for this person, ready to be written. */
  const offer = async (who: typeof S.dealFor) => {
    S.tab = 'set';
    S.deals = null;
    S.dealFor = who;
    S.sub = 'deals';
    draw();
    await fill();
    find('[data-f="deal"] [name="title"]')?.scrollIntoView({ block: 'center' });
    focus('[data-f="deal"] [name="title"]');
  };
  /* two tabs ask for what they show only when they are opened */
  const fill = async () => {
    const tab = S.tab;
    if (tab === 'people' && !S.clients) await people();
    else if (tab === 'numbers' && S.numbers?.days !== S.days)
      S.numbers = await api<Numbers>('GET', 'numbers?days=' + S.days);
    else if (tab === 'set' && S.sub === 'pays' && !S.payments)
      S.payments = await api<Payments>('GET', 'payments');
    else if (tab === 'set' && S.sub === 'deals' && !S.deals) S.deals = await api<Deals>('GET', 'deals');
    else return;
    if (S.tab === tab) draw(true);
  };
  const sheet = (html: string) => {
    const g = find<HTMLDialogElement>('.cd-dlg');
    if (!g) return;
    g.innerHTML = html;
    if (!g.open) g.showModal();
    g.scrollTop = 0;
    focus('#cd-dn');
  };
  const close = () => find<HTMLDialogElement>('.cd-dlg')?.close();
  /** Sends a change, then shows what became of it. */
  const act = async (path: string, body: object): Promise<Data> => {
    const o = await api('POST', path, body);
    took(o);
    draw(true);
    void fill().catch(fault);
    opt.changed?.(o);
    return o;
  };
  const known = new Map<string, Visit>(),
    booking = (id: string): Visit | undefined =>
      [...S.D.next, ...S.D.past].find((x) => x.id === id) || known.get(id);

  const openClient = async (person: string) => {
    const c = (await people()).find((x) => x.person === person);
    if (!c) return;
    sheet(client(K, c, null));
    const o = await api<{ bookings: Visit[] }>('GET', 'person?p=' + encodeURIComponent(person));
    for (const b of o.bookings) known.set(b.id, b);
    if (find(`.cd-dlg[open] [data-note="${CSS.escape(person)}"]`)) sheet(client(K, c, o.bookings));
  };

  /* ---- settings: a path like "types.0.price" leads to the place ---- */
  const place = (path: string): [Any, string] => {
    const p = path.split('.'),
      last = p.pop()!;
    return [p.reduce<Any>((o, k) => o[k] as Any, S.R as unknown as Any), last];
  };
  const money = (v: string) =>
    Math.max(0, opt.amount ? opt.amount(v) || 0 : parseFloat(v.replace(',', '.')) || 0);
  const valueOf = (t: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement): unknown => {
    if (t instanceof HTMLInputElement && t.type === 'checkbox') return t.checked;
    const v = t.value,
      low = Number(t.dataset.low || 0);
    if (t.dataset.as === 'n0') return v === '' ? null : +v;
    if (t.dataset.as === 'n') return Math.max(low, Math.round(parseFloat(v)) || 0);
    if (t.dataset.as === 'm') return money(v);
    if (t.dataset.as === 'nums')
      return v
        .split(/[,;\s]+/)
        .map(Number)
        .filter((n) => n > 0);
    if (t.dataset.as === 'l')
      return v
        .split(/[,\n]/)
        .map((x) => x.trim())
        .filter(Boolean);
    return v;
  };
  const cut = async (b: HTMLButtonElement) => {
    if (b.dataset.sure && !confirm(b.dataset.sure)) return;
    const [l, i] = place(b.dataset.cut!),
      list = l as unknown as unknown[],
      had = list[+i];
    list.splice(+i, 1);
    if (b.dataset.back) {
      await push();
      if (S.err) {
        list.splice(+i, 0, had);
        return;
      }
      S.sub = b.dataset.back;
    } else save();
    draw(true);
  };
  const addNew = (path: string) => {
    const [o, k] = place(path),
      l = o[k] as object[];
    l.push(
      k === 'asks'
        ? { id: newId(), ask: '', kind: 'text', must: false, options: [] }
        : k === 'things'
          ? { id: newId(), name: '', count: 1 }
          : k === 'tables'
            ? {
                id: newId(),
                name: '',
                area: (l.at(-1) as { area?: string } | undefined)?.area || '',
                seats: 2,
                count: 1,
              }
            : { id: newId(), name: '', mins: 0, price: 0 },
    );
    draw(true);
    focus(`[data-r="${path}.${l.length - 1}.${k === 'asks' ? 'ask' : 'name'}"]`);
  };

  /* ---- buttons with a name ---- */
  const go = (sub: string) => {
    S.sub = sub;
    S.edit = -1;
    draw();
    scrollTo(0, 0);
    find('.cd h2')?.focus({ preventScroll: true });
  };
  const copy = async (b: HTMLButtonElement) => {
    await navigator.clipboard.writeText(b.parentElement?.querySelector('code')?.textContent || '');
    b.textContent = 'Copied';
  };
  /* what was typed under Messages stays when another way is chosen. Passwords are not kept. */
  const keepReach = () => {
    const f = find<HTMLFormElement>('[data-f="reach"]');
    if (!f) return;
    const o: Any = {};
    for (const e of f.querySelectorAll<HTMLInputElement>('[name]'))
      if (e.name !== 'pass' && e.name !== 'token')
        o[e.name] =
          e.type === 'checkbox'
            ? e.checked
            : ['port', 'first', 'second'].includes(e.name)
              ? +e.value
              : e.value;
    Object.assign(S.D.reach, o);
  };
  const DO: Record<string, (b: HTMLButtonElement) => unknown> = {
    async share(b) {
      try {
        if (navigator.share) await navigator.share({ url: K.link });
        else {
          await navigator.clipboard.writeText(K.link);
          b.textContent = 'Link copied';
        }
      } catch (e) {
        if ((e as Error).name !== 'AbortError') note(K.link);
      }
    },
    add: () => sheet(adding(K)),
    block: () => sheet(blocking(K)),
    async sheet() {
      const { text } = await api<{ text: string }>('GET', 'sheet'),
        a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
      a.download = 'bookings.csv';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
    },
    addcal() {
      S.linking = true;
      S.how ||= 'Google';
      draw(true);
      focus('[data-f="link"] input');
    },
    way() {
      S.R.route.l.push({ say: '', type: S.R.types[0]!.id, staff: '' });
      draw(true);
      find('[data-r="route.l.' + (S.R.route.l.length - 1) + '.say"]')?.focus();
    },
    kind() {
      S.R.types.push(newVisit(S.R.types.at(-1)?.place || 'here'));
      const i = S.R.types.length - 1;
      if (S.R.on) go('visit:' + i);
      else draw(true);
      focus(`[data-r="types.${i}.name"]`);
    },
    async dining() {
      S.R.types.push({ ...newVisit('here'), name: 'Table', mins: 90, table: true });
      await push();
      if (S.err) return void S.R.types.pop();
      go('visit:' + (S.R.types.length - 1));
    },
    dealline() {
      const l = find('.cd-dls');
      if (!l || l.children.length >= 20) return;
      l.insertAdjacentHTML('beforeend', dealLine());
      l.lastElementChild?.querySelector('input')?.focus();
    },
    person() {
      S.R.staff.push({ id: newId(), name: '', hours: null, off: [] });
      go('person:' + (S.R.staff.length - 1));
      focus(`[data-r="staff.${S.R.staff.length - 1}.name"]`);
    },
    async on(b) {
      S.R.on = true;
      b.disabled = true;
      await push();
      if (S.err) {
        S.R.on = false;
        b.disabled = false;
        return;
      }
      S.tab = 'list';
      draw();
      focus('h1');
    },
    copy,
    offer() {
      const v = (n: string) => find<HTMLInputElement>(`[data-f="newpoll"] [name="${n}"]`)?.value || '',
        t = v('d') && v('a') ? K.moment(v('d'), v('a')) : 0;
      if (!t) throw new Error('Choose a day and a time.');
      if (t < Date.now()) throw new Error('This time is already over.');
      if (S.offer.length >= 20) throw new Error('Twenty times is the most.');
      S.offer = [...new Set([...S.offer, t])].sort((a, b) => a - b);
      find('.cd-times')!.innerHTML = offered(K);
      note('');
    },
    async uncard() {
      if (confirm('Stop card payments? Invoices that were made stay in Invoice Optic.'))
        await act('uncard', {});
    },
    async feed() {
      if (confirm('Make a new address? The old one stops working.')) await act('feed', {});
    },
  };
  /* a break splits the longest stretch: an hour in the middle */
  const addBreak = (i: string) => {
    const l = K.week()[i]!,
      k = l.reduce((a, r, n) => (mm(r[1]) - mm(r[0]) > mm(l[a]![1]) - mm(l[a]![0]) ? n : a), 0),
      [a, b] = l[k]!,
      half = Math.floor((mm(a) + mm(b)) / 2 / 60) * 60,
      t = (n: number) => String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
    if (mm(b) - mm(a) < 180) return note('This stretch is too short for a break.', true);
    l.splice(k, 1, [a, t(half)], [t(half + 60), b]);
    save();
    draw(true);
    focus(`[data-h="${i},${k},1"]`);
  };

  /* ---- what a tap can do, by the first data- name that fits ---- */
  const TAP: Record<string, (v: string, b: HTMLButtonElement) => unknown> = {
    async b(v) {
      let b = booking(v);
      if (!b) {
        const o = await api<{ bookings: Visit[] }>('GET', 'person?id=' + v);
        for (const x of o.bookings) known.set(x.id, x);
        b = booking(v);
      }
      if (b) sheet(card(K, b));
    },
    async refund(v) {
      const b = booking(v);
      if (!b) return;
      const o = await api<{ left: number; lost: number }>('GET', 'payment?id=' + v);
      sheet(refunding(K, b, o.left, o.lost));
    },
    async deal(v) {
      const c = (await people()).find((x) => x.person === v);
      await offer(c ? { name: c.name, reply: c.reply } : {});
    },
    async redeal(v) {
      const d = S.deals?.deals.find((x) => x.id === v);
      if (d) await offer({ name: d.name, reply: d.reply, title: d.title });
    },
    async undeal(v) {
      if (!confirm('Remove this proposal from the list? It stays in Invoice Optic.')) return;
      S.deals = await api<Deals>('POST', 'undeal', { id: v });
      draw(true);
    },
    food(v) {
      const [o, k] = place(v);
      (o[k] as object[]).push({
        ...{ id: newId(), ask: 'Any allergies or diet we should know about?', kind: 'text' },
        ...{ must: false, options: [] },
      });
      save();
      draw(true);
    },
    g(v) {
      const b = booking(v);
      if (b) sheet(group(K, b));
    },
    dd(v) {
      S.day = v;
      draw(true);
      focus(`[data-dd="${v}"]`);
    },
    wk(v) {
      S.week = Math.max(0, S.week + +v);
      S.day = addDays(K.ymd(Date.now()), S.week * 7);
      draw(true);
      focus(`[data-wk="${v}"]`);
    },
    only(v) {
      S.only = v;
      draw(true);
      focus(`[data-only="${v}"]`);
    },
    tab(v) {
      S.tab = v as Tab;
      S.edit = -1;
      S.sub = '';
      S.find = '';
      draw();
      focus(`[data-tab="${v}"]`);
      return fill();
    },
    sub(v) {
      delete S.D.made;
      S.pen = null;
      S.penned = false;
      S.linking = false;
      /* a proposal can be signed while nobody looks, so it is read again each time */
      S.deals = null;
      S.dealFor = {};
      go(v);
      return fill();
    },
    ed(v) {
      S.edit = S.edit === +v ? -1 : +v;
      draw(true);
      focus(`[data-ed="${v}"]`);
    },
    same(v) {
      const w = K.week(),
        l = w[v]!;
      for (const i in w) if (w[i]!.length) w[i] = l.map((r) => [...r]);
      save();
      draw(true);
    },
    more: (v) => addBreak(v),
    less(v) {
      const [i, k] = v.split(',');
      K.week()[i!]!.splice(+k!, 1);
      save();
      draw(true);
    },
    cut: (_, b) => cut(b),
    new: (v) => addNew(v),
    how(v) {
      const had = find<HTMLInputElement>('[data-f="link"] input')?.value || '';
      S.how = v;
      draw(true);
      const i = find<HTMLInputElement>('[data-f="link"] input');
      if (i) i.value = had;
      focus(`[data-how="${v}"]`);
    },
    async lx(v) {
      if (confirm('Remove this calendar? Times that are busy there can then be booked.'))
        await act('unlink', { id: v });
    },
    yes: (v) => act('answer', { id: v, yes: true }),
    async no(v, b) {
      const all = !!b.dataset.every;
      if (
        confirm(
          booking(v)?.kind
            ? `Cancel ${all ? 'these visits' : 'this visit'}? ${told(K, booking(v)!.reply) ? 'They get a message.' : 'Please let them know. They are not told automatically.'}${booking(v)!.card === 'paid' ? ' The card payment is not given back by itself. You can do that next.' : ''}`
            : 'Remove this block?',
        )
      ) {
        const paid = booking(v)?.card === 'paid' && !!S.D.pay;
        await act('answer', { id: v, yes: false, all });
        if (paid) await TAP.refund!(v, b);
      }
    },
    async mark(v) {
      const [id = '', m = ''] = v.split(','),
        b = booking(id);
      await act('mark', { id, mark: b?.mark === m ? '' : m });
      const now = [...S.D.next, ...S.D.past].find((x) => x.id === id);
      if (now) sheet(card(K, now));
    },
    async review(v, b) {
      const x = booking(v);
      if (!x || !opt.review) return;
      try {
        const link = await opt.review(v);
        const at = b.closest('[data-rv]');
        const words = `Hi ${x.name.trim().split(/\s+/)[0]}, thank you for coming. Would you write a few words about it? It takes a minute: ${link}`;
        if (at)
          at.innerHTML = `<p class="cd-p">Send it to ${E(x.name.split(' ')[0])}. The link works once.</p>${tell(x.reply, words)}`;
      } catch (e) {
        note((e as Error).message, true);
      }
    },
    shift(v) {
      const b = booking(v);
      if (b) sheet(shifting(K, b));
    },
    addto(v) {
      const b = booking(v);
      if (b)
        sheet(
          adding(K, {
            ...{ type: b.type, day: K.ymd(b.start), staff: b.staff },
            time: new Date(b.start + K.offset(b.start)).toISOString().slice(11, 16),
          }),
        );
    },
    fromwait(v) {
      const w = S.D.wait.find((x) => x.id === v);
      if (w) sheet(adding(K, waitStart(K, w)));
    },
    unwait: (v) => act('unwait', { id: v }),
    client: (v) => openClient(v),
    async again(v) {
      const c = (await people()).find((x) => x.person === v),
        s: Start = c ? { name: c.name, reply: c.reply } : {};
      sheet(adding(K, s));
    },
    async forget(v) {
      if (
        !confirm(
          'Forget this client? Their name, contact, notes and answers are deleted. The visits stay as numbers.',
        )
      )
        return;
      await api('POST', 'forget', { p: v });
      close();
      took(await api('GET', 'desk'));
      draw(true);
      await fill();
    },
    async days(v) {
      S.days = +v;
      S.numbers = null;
      draw(true);
      focus(`[data-days="${v}"]`);
      await fill();
    },
    async unpass(v) {
      if (confirm('Remove this pass? Its code stops working.')) await act('unpass', { id: v });
    },
    async unonce(v) {
      if (confirm('Stop this link?')) await act('unonce', { id: v });
    },
    step(v) {
      const [path = '', n = '0'] = v.split(','),
        [o, k] = place(path);
      o[k] = Math.max(1, Math.min(k === 'seats' ? 40 : 99, Number(o[k]) + +n));
      save();
      draw(true);
      focus(`[data-step="${v}"]:not(:disabled),[data-step^="${path}"]:not(:disabled)`);
    },
    async uncode(v) {
      if (confirm('Remove this code? It stops working. Prices already agreed stay.'))
        await act('uncode', { id: v });
    },
    untime(v) {
      S.offer = S.offer.filter((t) => t !== +v);
      find('.cd-times')!.innerHTML = offered(K);
    },
    async unpoll(v) {
      if (
        confirm(
          'Remove this poll? Its page stops working. A meeting that was decided stays in your calendar.',
        )
      )
        await act('unpoll', { id: v });
    },
    async pick(v) {
      const [id = '', t = '0'] = v.split(',');
      if (confirm(`Decide on ${K.short(+t)}, ${K.clock(+t)}? Everybody sees it on the poll page.`)) {
        await act('endpoll', { id, start: +t });
        note('Decided, and in your calendar');
      }
    },
    async tryhook(v) {
      const o = await act('tryhook', { id: v }),
        h = o.hooks.find((x) => x.id === v);
      note(h?.err ? h.err : 'It arrived', !!h?.err);
    },
    pen(v) {
      keepReach();
      const [k, x] = v.split(',') as ['mail' | 'text', 'off' | 'app' | 'own'];
      pen(K)[k] = x;
      S.penned = true;
      draw(true);
      focus(`[data-pen="${v}"]`);
    },
    box(v) {
      keepReach();
      pen(K).box = v;
      draw(true);
      focus(`[data-box="${v}"]`);
    },
    async stopgift(v) {
      const g = S.D.gifts.find((x) => x.id === v);
      if (
        g?.state === 'stop' ||
        confirm('Stop this gift card? Nobody can pay with it until you switch it on again.')
      )
        await act('stopgift', { id: v });
    },
    async unhook(v) {
      if (confirm('Stop sending signals to this address?')) await act('unhook', { id: v });
    },
    async invite(v) {
      /* somebody just added has to be saved before they can be invited */
      await push();
      if (!S.err) await act('invite', { staff: v });
      find('.cd-feed')?.scrollIntoView({ block: 'center' });
    },
    async signout(v) {
      if (confirm('Sign them out on every device?')) await act('signout', { staff: v });
    },
    a: (v, b) => DO[v]?.(b),
  };
  root.addEventListener('click', (e) => {
    const t = e.target as Element;
    if (t.classList.contains('cd-dlg')) return close();
    const told = t.closest<HTMLElement>('[data-told]')?.dataset.told;
    if (told) {
      /* the message opens on their phone; here it is only remembered */
      const b = booking(told);
      if (b) b.told = Date.now();
      void api('POST', 'told', { id: told }).catch(fault);
      return;
    }
    const b = t.closest('button');
    if (!b || b.disabled || (b.type === 'submit' && b.form)) return;
    const k = Object.keys(b.dataset).find((x) => TAP[x]);
    if (!k) return;
    void (async () => TAP[k]!(b.dataset[k]!, b))().catch((x: Error) => {
      const q = find('.cd-dlg[open] .cd-err') || b.form?.querySelector('.cd-err');
      if (q) q.textContent = x.message;
      else fault(x);
    });
  });

  /* ---- fields ---- */
  type Field = HTMLInputElement; // a select or a longer text works the same way here
  const setTime = (t: Field) => {
    const [i = '', k = 0, p] = t.dataset.h!.split(','),
      r = K.week()[i]?.[+k];
    if (!t.value || !r) return;
    if (p === '1') r[1] = t.value === '00:00' ? '24:00' : t.value;
    else r[0] = t.value;
    save();
    /* only the bar is drawn again, so the next field keeps its place */
    const n = document.createElement('div'),
      w = find(`[data-ed="${i}"]`);
    n.innerHTML = bars(K);
    if (w && mm(r[1]) > mm(r[0])) w.innerHTML = n.querySelector(`[data-ed="${i}"]`)!.innerHTML;
  };
  root.addEventListener('change', (e) => {
    const t = e.target as Field,
      d = t.dataset;
    if (d.paid) {
      const n = money(t.value);
      t.value = n ? String(n) : '';
      api('POST', 'paid', { id: d.paid, sum: n }).then((o) => {
        took(o);
        opt.changed?.(o);
      }, fault);
    } else if (d.note) {
      const c = S.clients?.find((x) => x.person === d.note);
      if (c) c.note = t.value;
      api('POST', 'person', { p: d.note, note: t.value }).catch(fault);
    } else if (d.on) {
      K.week()[d.on] = t.checked ? [['09:00', '17:00']] : [];
      S.edit = t.checked ? +d.on : -1;
      save();
      draw(true);
      focus(`[data-on="${d.on}"]`);
    } else if (d.h) setTime(t);
    else if (d.own !== undefined) {
      const p = S.R.staff[+d.r!.split('.')[1]!]!;
      p.hours = t.checked ? structuredClone(S.R.hours) : null;
      save();
      draw(true);
    } else if (d.has) {
      /* everybody ticked is kept as "everybody", so somebody new belongs too */
      const [o, k] = place(d.has),
        on = [...root.querySelectorAll<HTMLInputElement>(`[data-has="${d.has}"]`)]
          .filter((x) => x.checked)
          .map((x) => x.value);
      if (!on.length) {
        t.checked = true;
        return note('Somebody has to do it.', true);
      }
      o[k] = on.length === S.R.staff.length ? [] : on;
      save();
    } else if (d.mon) {
      const [o, k] = place(d.mon),
        on = [...root.querySelectorAll<HTMLInputElement>(`[data-mon="${d.mon}"]:checked`)].map(
          (x) => +x.value,
        );
      if (!on.length) {
        t.checked = true;
        return note('Leave at least one month.', true);
      }
      o[k] = on.length === 12 ? [] : on;
      save();
    } else if (d.need) {
      const [o, k] = place(d.need);
      o[k] = [...root.querySelectorAll<HTMLInputElement>(`[data-need="${d.need}"]:checked`)].map(
        (x) => x.value,
      );
      save();
    } else if (d.land !== undefined) {
      S.land = t.value;
      draw(true);
      focus('[data-land]');
    } else if (d.r) {
      const [o, k] = place(d.r);
      o[k] = valueOf(t);
      if (d.as === 'm') t.value = o[k] ? String(o[k]) : '';
      save();
      if (d.draw === 'all') void push().then(() => draw());
      else if (d.draw !== undefined || k === 'seats') draw(true);
    } else if (t.name === 'type' && t.form?.dataset.f === 'add') {
      const m = find<HTMLInputElement>('[data-f="add"] [name="mins"]'),
        v = S.R.types.find((x) => x.id === t.value);
      if (m && v) m.value = String(v.mins);
    }
  });
  root.addEventListener('input', (e) => {
    const t = e.target as Field,
      d = t.dataset;
    if (d.find !== undefined) {
      S.find = t.value;
      find('#cd-people')!.innerHTML = rows(K);
    } else if (
      d.r &&
      !d.as &&
      (t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && t.type !== 'checkbox'))
    ) {
      const [o, k] = place(d.r);
      o[k] = t.value;
      /* half a name or half an address is not saved yet */
      if (k !== 'link' && (k !== 'name' || t.value.trim())) save();
    }
  });
  /* the amount may be typed and the sheet closed in one go: draw a moment later */
  root.addEventListener(
    'close',
    (e) => {
      const g = e.target as Element;
      if (g.classList.contains('cd-dlg') && g.querySelector('[data-paid],[data-told]'))
        setTimeout(() => draw(true), 150);
    },
    true,
  );

  /* ---- forms ---- */
  const SEND: Record<string, (v: (n: string) => string, f: HTMLFormElement) => Promise<unknown>> = {
    async off(v, f) {
      if (!v('f')) throw new Error('Choose the first day.');
      const [o, k] = place(f.dataset.path!);
      (o[k] as object[]).push({ from: v('f'), to: v('t') || v('f') });
      await push();
      if (S.D.rules && !S.err) S.R = S.D.rules;
      draw(true);
    },
    async special(v) {
      if (!v('d') || !v('a') || !v('b')) throw new Error('Fill in the date and both times.');
      const s = S.R.special.find((x) => x.date === v('d')),
        r: [string, string] = [v('a'), v('b') === '00:00' ? '24:00' : v('b')];
      if (mm(r[1]) <= mm(r[0])) throw new Error('The end time must be after the start time.');
      /* the same date again adds a second stretch, for a break in between */
      if (s && s.spans.some((x) => mm(x[0]) < mm(r[1]) && mm(r[0]) < mm(x[1]))) s.spans = [r];
      else if (s) s.spans.push(r);
      else S.R.special.push({ date: v('d'), spans: [r] });
      await push();
      if (S.D.rules && !S.err) S.R = S.D.rules;
      draw(true);
    },
    async link(v) {
      if (!v('u').trim()) throw new Error('Paste the address first.');
      const o = await api('POST', 'link', { url: v('u'), staff: v('staff') });
      took(o);
      S.linking = false;
      draw(true);
      note('Calendar added');
      opt.changed?.(o);
    },
    async block(v) {
      if (!v('d') || !v('a') || !v('b')) throw new Error('Fill in the day and both times.');
      const end = v('b') === '00:00' ? K.moment(addDays(v('d'), 1), '00:00') : K.moment(v('d'), v('b'));
      S.day = v('d');
      await act('block', { start: K.moment(v('d'), v('a')), end, note: v('n'), staff: v('staff') });
    },
    async add(v, f) {
      if (!v('d') || !v('a')) throw new Error('Choose a day and a time.');
      const weeks = +v('weeks'),
        o = await api('POST', 'add', {
          ...{ type: v('type'), start: K.moment(v('d'), v('a')), name: v('name'), reply: v('reply') },
          ...{ staff: v('staff'), mins: +v('mins'), n: +v('n'), addr: v('addr'), note: v('note') },
          tab: v('tab'),
          ...(weeks ? { weeks, times: +v('times') } : {}),
          ...(f.dataset.wait ? { wait: f.dataset.wait } : {}),
        });
      took(o);
      S.tab = 'list';
      S.day = v('d');
      S.week = Math.max(0, Math.floor((Date.parse(S.day) - Date.parse(K.ymd(Date.now()))) / 6048e5));
      draw(true);
      if (o.made) sheet(added(o.made));
      opt.changed?.(o);
    },
    async shift(v, f) {
      if (!v('d') || !v('a')) throw new Error('Choose a day and a time.');
      await act('shift', {
        id: f.dataset.id,
        start: K.moment(v('d'), v('a')),
        staff: v('staff'),
        tab: v('tab'),
      });
      note('Moved');
    },
    async pass(v) {
      await act('pass', { name: v('name'), total: +v('total'), until: v('until'), type: v('type') });
    },
    async holidays(_, f) {
      const l = [...f.querySelectorAll<HTMLInputElement>('[name=day]:checked')];
      if (!l.length) throw new Error('Tick at least one day.');
      S.R.off.push(...l.map((x) => ({ from: x.value, to: x.value, why: x.dataset.why || '' })));
      await push();
      if (S.D.rules && !S.err) S.R = S.D.rules;
      draw(true);
      note(`${l.length} ${l.length === 1 ? 'day' : 'days'} off added`);
    },
    async newcode(v, f) {
      await act('newcode', {
        ...{ code: v('code'), kind: v('kind'), sum: money(v('sum')), type: v('type'), until: v('until') },
        most: v('most') ? Number(v('most')) : 0,
        once: (f.elements.namedItem('once') as Field).checked,
      });
    },
    async newpoll(v) {
      await act('newpoll', { title: v('title'), mins: +v('mins'), note: v('note'), times: S.offer });
      S.offer = [];
      draw(true);
      find('.cd-poll')?.scrollIntoView({ block: 'center' });
    },
    async reach(v, f) {
      const p = pen(K),
        b = BOXES[p.box]!,
        has = (n: string) => !!f.elements.namedItem(n),
        o: Any = { mail: p.mail, text: p.text };
      for (const n of ['from', 'sid', 'num', 'cc', 'most', 'first', 'second', 'me', 'pass', 'token', 'sign'])
        if (has(n)) o[n] = v(n);
      if (has('news')) o.news = (f.elements.namedItem('news') as Field).checked;
      if (p.mail === 'own')
        Object.assign(
          o,
          b.host
            ? { host: b.host, port: b.port, user: v('from').trim() }
            : { host: v('host').trim(), port: +v('port'), user: v('user').trim() },
        );
      /* answers go to the mailbox itself, unless they said another */
      if (p.mail === 'own' && !o.me) o.me = v('from').trim();
      const d = await api('POST', 'reach', o);
      took(d);
      S.pen = null;
      S.penned = false;
      draw(true);
      note('Saved');
      find('[data-f="tryreach"]')?.scrollIntoView({ block: 'center' });
    },
    async tryreach(v) {
      took(await api('POST', 'tryreach', { to: v('to').trim() }));
      draw(true);
      note('Sent. Look in your inbox');
    },
    async card(v, f) {
      await act('card', {
        ...{ key: v('key').trim(), part: +v('part') },
        must: (f.elements.namedItem('must') as Field).checked,
      });
      note('Saved');
    },
    async refund(v, f) {
      const n = money(v('sum')),
        b = booking(f.dataset.id!);
      if (!confirm(`Give ${K.price(n)} back to ${b?.name || 'them'}? This cannot be undone.`)) return;
      known.delete(f.dataset.id!);
      await act('refund', { id: f.dataset.id, sum: n });
      note(`${K.price(n)} is on its way back`);
    },
    async deal(v, f) {
      const all = (n: string) =>
          [...f.querySelectorAll<HTMLInputElement>(`[name="${n}"]`)].map((x) => x.value),
        sums = all('each');
      S.deals = await api<Deals>('POST', 'deal', {
        ...{ name: v('name'), reply: v('reply'), title: v('title'), part: +v('part'), words: v('words') },
        days: +v('days'),
        credit: f.querySelector<HTMLInputElement>('[name=credit]:checked')?.value || '',
        lines: all('what').map((what, i) => ({ what, sum: money(sums[i] || '') })),
      });
      S.dealFor = {};
      if (S.deals.made) opt.dealt?.(S.deals.made);
      draw(true);
      find('.cd-feed')?.scrollIntoView({ block: 'center' });
    },
    async parts(v, f) {
      S.deals = await api<Deals>('POST', 'parts', { id: f.dataset.id, n: +v('n') });
      draw(true);
      note('The bills are ready to send');
    },
    async newgift(v) {
      await act('newgift', {
        ...{ sum: money(v('sum')), until: v('until'), name: v('name'), words: v('words') },
      });
      find('.cd-feed')?.scrollIntoView({ block: 'center' });
    },
    async hook(v) {
      await act('hook', { url: v('url').trim() });
    },
    async once(v) {
      await act('once', { type: v('type'), days: +v('days'), note: v('note') });
      find('.cd-feed')?.scrollIntoView({ block: 'center' });
    },
  };
  root.addEventListener('change', (e) => {
    const t = e.target as HTMLInputElement;
    const f = t.closest<HTMLFormElement>('[data-f="deal"]');
    if (!f) return;
    if (t.hasAttribute('data-agree')) {
      const w = f.querySelector<HTMLTextAreaElement>('[name=words]')!;
      /* words somebody wrote themselves are never replaced */
      if (!w.value.trim() || isAgreement(w.value)) w.value = agreement(t.value);
      else if (t.value) w.value = `${w.value.trim()}\n\n${agreement(t.value)}`.slice(0, 1500);
      w.rows = w.value ? 7 : 3;
    }
    if (t.name === 'reply') {
      const at = f.querySelector<HTMLElement>('.cd-credit')!;
      at.hidden = true;
      at.innerHTML = '';
      if (t.value.trim())
        void api<Credit>('GET', 'credit?reply=' + encodeURIComponent(t.value.trim())).then(
          ({ credit: c }) => {
            if (!c) return;
            at.innerHTML = `<label class="cd-tg"><span><b>Take off ${E(K.price(c.sum))}</b><small>They paid it by card for ${E(c.what)} on ${K.short(c.at)}.</small></span><input type="checkbox" role="switch" name="credit" value="${c.id}"></label>`;
            at.hidden = false;
          },
          () => {},
        );
    }
  });
  root.addEventListener('submit', (e) => {
    const f = e.target as HTMLFormElement;
    if (f.method === 'dialog') return;
    e.preventDefault();
    const b = f.querySelector<HTMLButtonElement>('button.cd-btn'),
      x = f.querySelector('.cd-err'),
      work = SEND[f.dataset.f || ''];
    if (!b || !work || b.disabled) return;
    b.disabled = true;
    if (x) x.textContent = '';
    work((n) => (f.elements.namedItem(n) as Field | null)?.value || '', f)
      .catch((q: Error) => {
        if (x) x.textContent = q.message;
        else fault(q);
      })
      .finally(() => {
        b.disabled = false;
      });
  });

  /* this desk may live inside another app: its events stay here */
  for (const n of ['click', 'change', 'input', 'submit', 'keydown', 'focusin', 'focusout'])
    root.addEventListener(n, (e) => e.stopPropagation());
  root.classList.add('cd-root');
  const had = last && last.who === opt.who ? last.S : null;
  if (had?.D && had.R) {
    took({ ...had.D, rules: had.R });
    draw();
  } else
    patch(
      root,
      opt.only
        ? '<div class="cd cd-only" data-key="only"><p class="cd-p cd-soon" role="status">One moment…</p></div>'
        : '<div class="cd" data-key="in"><header class="cd-hd"><div class="cd-top"><h1 tabindex="-1">Calendar</h1></div></header><p class="cd-p cd-soon" role="status">Opening your calendar…</p></div>',
    );
  const flush = last?.flush;
  last = { who: opt.who, S, flush: K.flush };
  void (async () => {
    try {
      /* a change made just before leaving is saved first, so the newest really is the newest */
      await flush?.();
      let o = await api('GET', 'desk');
      /* somebody is already busy with what they see, so the newest waits for the next change */
      if (
        had &&
        (find('.cd-dlg[open]') || document.activeElement?.matches('.cd-root :is(input,textarea,select)'))
      )
        return;
      if (!o.ready)
        o = await api('POST', 'begin', {
          tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
          types: opt.types || [],
          money: opt.money,
        });
      took(o);
      draw(!!had);
      if (opt.deal && S.R.on) await offer(opt.deal);
      else if (!had) find('h1')?.focus({ preventScroll: true });
      if (!opt.only && ([...o.next, ...o.past].some((b) => !b.seen) || o.wait.length)) {
        await api('POST', 'seen', {});
        opt.changed?.(o);
      }
    } catch (e) {
      root.innerHTML = `<p class="cd-p">${E((e as Error).message)}</p>`;
    }
  })();
};
Object.assign(globalThis, { CanopyDesk });
