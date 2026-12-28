/* Step 3: who, on a sheet over the page. Also the waiting list. */
import { E, ask, icon } from '../shared/html.ts';
import { t as word, w } from '../shared/say.ts';
import {
  S,
  type Cut,
  clock,
  dayOf,
  f,
  find,
  mins,
  moving,
  picked,
  price,
  root,
  say,
  costs,
} from './state.ts';

const line = (name: string, label: string, rest: string): string =>
  `<label><span>${label}</span><input name="${name}" value="${E(S.form[name] || '')}" ${rest}></label>`;
export const contact = (phone: boolean): string =>
  line('name', word('Your name'), 'autocomplete="name" maxlength="60"') +
  line(
    'reply',
    phone ? word('Phone number to call you on') : word('Your email or phone'),
    `autocomplete="${phone ? 'tel' : 'email'}"${phone ? ' inputmode="tel"' : ''} autocapitalize="off" spellcheck="false" maxlength="120"`,
  );
/* people never see this one, robots fill it in */
export const trap = (): string =>
  `<label class="cc-hp" aria-hidden="true">${word('Leave empty')}<input name="site" tabindex="-1" autocomplete="off"></label>`;

const questions = (): string =>
  S.type!.asks.map((q) => {
    const v = S.answers[q.id],
      n = `name="q-${q.id}"`,
      text = E(q.ask) + (q.must ? '' : ' ' + word('(optional)'));
    if (q.kind === 'tick')
      return `<label class="cc-tk"><input type="checkbox" ${n}${v === true ? ' checked' : ''}><span>${E(q.ask)}</span></label>`;
    /* a few short answers stand side by side, longer ones go in a list */
    if (q.kind === 'choice' && q.options.length <= 4 && q.options.join('').length <= 34)
      return `<fieldset class="cc-seg"><legend>${text}</legend><div>${q.options.map((o) => `<label><input type="radio" ${n} value="${E(o)}"${o === v ? ' checked' : ''}><span>${E(o)}</span></label>`).join('')}</div></fieldset>`;
    return q.kind === 'choice'
      ? `<label><span>${text}</span><select ${n}><option value="">${word('Choose one')}</option>${q.options.map((o) => `<option${o === v ? ' selected' : ''}>${E(o)}</option>`).join('')}</select></label>`
      : `<label><span>${text}</span><textarea ${n} rows="2" maxlength="300">${E(v || '')}</textarea></label>`;
  }).join('');

const EVERY: [number, string][] = [
  [0, w('Just once')],
  [1, w('Every week')],
  [2, w('Every 2 weeks')],
  [4, w('Every 4 weeks')],
];
const again = (): string => {
  if (!S.type!.repeat) return '';
  const off = S.dates.filter((d) => !d.free).length;
  return `<div class="cc-again"><label><span>${word('Repeat')}</span><select name="weeks">${EVERY.map(([k, t]) => `<option value="${k}"${k === S.weeks ? ' selected' : ''}>${word(t)}</option>`).join('')}</select></label>${S.weeks ? `<label><span>${word('Visits')}</span><select name="times">${Array.from({ length: 11 }, (_, i) => `<option${i + 2 === S.times ? ' selected' : ''}>${i + 2}</option>`).join('')}</select></label>` : ''}</div>${
    S.weeks && S.dates.length
      ? `<ul class="cc-dates" aria-live="polite">${S.dates.map((d) => `<li${d.free ? '' : ' class="no"'}>${d.free ? icon.ok : icon.x}${f({ weekday: 'short', day: 'numeric', month: 'short' }).format(d.start)}, ${clock(d.start)}${d.free ? '' : `<small>${word('not free')}</small>`}</li>`).join('')}</ul>${off ? `<p class="cc-note">${off === 1 ? word('The date that is not free is left out.') : word('The dates that are not free are left out.')}</p>` : ''}`
      : ''
  }`;
};
const button = (): string => {
  const n = S.dates.filter((d) => d.free).length;
  if (moving()) return word('Move my booking');
  if (S.info!.ask) return n > 1 ? word('Ask for these {n} visits', { n }) : word('Ask for this time');
  const { total } = costs();
  if (S.info!.card === 'must' && total) return word('Continue to payment');
  const cost = total ? `, ${price(total)}` : '';
  return (n > 1 ? word('Book {n} visits', { n }) : word('Book it')) + cost;
};
const sum = (): string => {
  const { full, total } = costs(),
    card = total ? S.info!.card : '',
    what =
      card === 'must'
        ? word('To pay now')
        : card === 'can'
          ? word('Price')
          : S.dates.length
            ? word('To pay at the visits')
            : word('To pay at the visit'),
    how =
      card === 'must'
        ? word('You pay by card on the next page. Tax is added there if there is any.')
        : card === 'can'
          ? S.info!.ask
            ? word('You can pay by card once it is confirmed, or at the visit.')
            : word('You can pay by card after booking, or at the visit.')
          : '';
  return full && !moving()
    ? `<p class="cc-sum"><span>${what}</span><b>${total < full ? `<del>${E(price(full))}</del>` : ''}${total ? E(price(total)) : S.cut?.kind === 'pass' ? word('With your pass') : S.cut?.kind === 'gift' ? word('With your gift card') : word('Nothing')}</b></p>${how ? `<p class="cc-note">${how}</p>` : ''}`
    : '';
};
/** What the typed code is good for, in words. */
const worth = (): string =>
  !S.cut
    ? ''
    : S.cut.kind === 'pass'
      ? word('Your pass works.')
      : S.cut.kind === 'gift'
        ? word('Your gift card has {sum} on it.', { sum: price(S.cut.sum) })
        : word('{sum} off.', { sum: S.cut.kind === '%' ? S.cut.sum + '%' : price(S.cut.sum) });
let asked = 0;
/** Asks what a typed code is worth, and shows it without touching the fields. */
export const checkCode = async (): Promise<void> => {
  const code = (S.form.pass || '').trim(),
    me = ++asked,
    show = (words: string) => {
      const s = find('#cc-sum'),
        b = find('[data-a=send]'),
        n = find('#cc-code');
      if (s) s.innerHTML = sum();
      if (b) b.textContent = button();
      if (n) n.textContent = words;
    };
  S.cut = null;
  if (!code) return show('');
  try {
    const o = await ask<Cut>('POST', 'code', {
      ...{ who: S.who, type: S.type!.id, code, n: S.n, reply: S.form.reply || '' },
    });
    if (me !== asked) return;
    S.cut = o;
    show(worth());
  } catch (e) {
    if (me === asked) show((e as Error).message);
  }
};

export const drawForm = (): void => {
  S.draw = drawForm;
  root.className = 'cc-sheet';
  const t = S.type!,
    who = t.staff.find((p) => p.id === S.staff)?.name,
    what =
      [t.name, ...picked().map((x) => x.name)].join(', ') +
      (S.n > 1 ? `, ${word('{n} people', { n: S.n })}` : '');
  root.innerHTML = `<h1 tabindex="-1">${moving() ? word('Move it here?') : S.info!.ask ? word('Ask for this time') : word('Almost done')}</h1>${S.made ? `<p class="cc-note">${word('An assistant prepared this. Check it first: nothing is booked yet.')}</p>` : ''}
  <div class="cc-pick"><button data-a="when">${word('Change')}</button><p>${icon.date}<b>${f({ weekday: 'short', day: 'numeric', month: 'long' }).format(S.time)}</b></p><p>${icon.clock}<span>${word('{a} to {b}', { a: clock(S.time), b: clock(S.time + mins() * 6e4) })}</span></p>${what ? `<p>${icon.ok}<span>${E(what)}</span></p>` : ''}${who ? `<p>${icon.person}<span>${E(who)}</span></p>` : ''}</div>
  ${
    moving()
      ? ''
      : `<form id="cc-f" novalidate>${again()}${contact(t.place === 'phone')}${t.place === 'yours' ? line('addr', word('Address to come to'), 'autocomplete="street-address" maxlength="160"') : ''}${questions()}<label><span>${word('Anything they should know? (optional)')}</span><textarea name="note" rows="2" maxlength="500">${E(S.form.note || '')}</textarea></label>${S.info!.pass || S.info!.code || S.info!.gift ? line('pass', word('A code, if you have one'), 'autocapitalize="characters" autocomplete="off" spellcheck="false" maxlength="24"') + '<p class="cc-note" id="cc-code" role="status">' + E(worth()) + '</p>' : ''}${S.info!.policy ? `<div class="cc-rule"><p>${E(S.info!.policy)}</p><label class="cc-tk"><input type="checkbox" name="agree"${S.agree ? ' checked' : ''}><span>${word('I agree to this')}</span></label></div>` : ''}${trap()}</form>`
  }
  <div id="cc-sum">${sum()}</div><p class="cc-err" role="alert"></p><button class="cc-btn" data-a="send">${button()}</button><p class="cc-note cc-mid">${moving() ? '' : word('Only {who} sees your details.', { who: E(S.info!.name) })}</p>`;
  /* a code that came with the address, or one typed before another time was chosen */
  if (!moving() && S.form.pass && !S.cut) void checkCode();
};
/** Asks which of the repeated dates are free, then draws them. */
export const checkDates = async (focus: string): Promise<void> => {
  S.dates = [];
  if (S.weeks) {
    try {
      const o = await ask<{ dates: typeof S.dates }>(
        'GET',
        'again?' +
          new URLSearchParams({
            who: S.who,
            type: S.type!.id,
            start: String(S.time),
            weeks: String(S.weeks),
            times: String(S.times),
            n: String(S.n),
            staff: S.staff,
            extras: S.extras.join(','),
          }),
      );
      S.dates = o.dates;
    } catch (e) {
      S.weeks = 0;
      drawForm();
      return say((e as Error).message);
    }
  }
  drawForm();
  find(`[name="${focus}"]`)?.focus({ preventScroll: true });
};

export const drawQueue = (): void => {
  S.draw = drawQueue;
  root.className = 'cc-sheet';
  const today = dayOf(Date.now()),
    end = S.form.b || dayOf(Date.now() + 30 * 864e5),
    from = S.form.a || S.day || today;
  root.innerHTML = `<h1 tabindex="-1">${word('Waiting list')}</h1><p class="cc-say">${word('If a place comes free, {who} can get in touch with you. {what}, any day between:', { who: E(S.info!.name), what: E(S.type!.name) })}</p><form id="cc-f" novalidate><div class="cc-pair"><label><span>${word('From')}</span><input type="date" name="a" min="${today}" value="${from}"></label><label><span>${word('Until')}</span><input type="date" name="b" min="${today}" value="${end}"></label></div>${contact(S.type!.place === 'phone')}<label><span>${word('Which times suit you? (optional)')}</span><textarea name="note" rows="2" maxlength="200">${E(S.form.note || '')}</textarea></label>${trap()}</form><p class="cc-err" role="alert"></p><button class="cc-btn" data-a="wait">${word('Put me on the list')}</button><button class="cc-btn cc-w" data-a="when">${word('Back to the calendar')}</button>`;
};
export const drawWaiting = (): void => {
  S.draw = drawWaiting;
  root.className = 'cc-sheet';
  root.innerHTML = `<h1 tabindex="-1">${word('You’re on the list')}</h1><p class="cc-say">${word('{who} has your details and can contact you when a place comes free. This is not a booking yet.', { who: E(S.info!.name) })}</p><button class="cc-btn" data-a="when">${word('Back to the calendar')}</button>`;
};
