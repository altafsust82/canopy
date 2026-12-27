/* Gift cards: choosing one, paying for it, and the page of the card itself. */
import { DF, E, Fault, ask, icon, lang } from '../shared/html.ts';
import { t } from '../shared/say.ts';
import { contact, trap } from './form.ts';
import { S, find, inside, price, root, say, title, top } from './state.ts';

type Card = {
  sum: number;
  left: number;
  name: string;
  who: string;
  words: string;
  until: string;
  money: string;
  with: string;
  book: string;
  on: boolean;
  state: 'wait' | 'on' | 'stop' | 'over';
  pay?: string;
  total?: number;
  code?: string;
};
const PETAL =
  'M-7 -52C-33.6 -106 -56 -150 -56 -206A56 56 0 0 1 56 -206C56 -150 33.6 -106 7 -52A8 8 0 0 1 -7 -52Z';
/** The card as a picture. In the colours of the person it is for. */
const face = (c: Pick<Card, 'sum' | 'name' | 'with' | 'words' | 'who'> & { code?: string }): string =>
  `<div class="cc-gift"><svg viewBox="0 0 400 300" aria-hidden="true"><g transform="translate(200 288)"><path transform="rotate(-41)" d="${PETAL}"/><path transform="rotate(41)" d="${PETAL}"/><path d="${PETAL}"/></g></svg><header><span>${t('Gift card')}</span><b>${E(c.with)}</b></header><strong>${E(price(c.sum))}</strong><footer>${c.code ? `<code>${c.code.replace(/(.{4})(?=.)/g, '$1 ')}</code>` : `<b>${c.name ? t('For {name}', { name: E(c.name) }) : '&nbsp;'}</b>`}</footer></div>`;

export const giveLink = (): string =>
  S.info?.gifts.length && !S.info.once
    ? `<button class="cc-give" data-a="give"><i aria-hidden="true">${icon.gift}</i><span><b>${t('Give a gift card')}</b><small>${t('Pay by card, and send it right away.')}</small></span>${icon.next}</button>`
    : '';

const chosen = (): number => {
  const l = S.info!.gifts,
    n = Number(S.form.sum);
  return l.includes(n) ? n : l[Math.floor((l.length - 1) / 2)]!;
};
const preview = () =>
  face({
    ...{ sum: chosen(), name: S.form.to || '', words: S.form.words || '', who: S.form.name || '' },
    with: S.info!.name,
  });
export const drawGive = (): void => {
  S.draw = drawGive;
  root.className = 'cc-sheet cc-giving';
  root.innerHTML = `<h1 tabindex="-1">${t('Give a gift card')}</h1><div id="cc-face">${preview()}</div><form id="cc-f" novalidate><fieldset class="cc-seg cc-sums"><legend>${t('How much?')}</legend><div>${S.info!.gifts.map((n) => `<label><input type="radio" name="sum" value="${n}"${n === chosen() ? ' checked' : ''}><span>${E(price(n))}</span></label>`).join('')}</div></fieldset><label><span>${t('Who is it for? (optional)')}</span><input name="to" maxlength="60" autocomplete="off" value="${E(S.form.to || '')}"></label><label><span>${t('A few words for them (optional)')}</span><textarea name="words" rows="2" maxlength="200">${E(S.form.words || '')}</textarea></label>${contact(false)}${trap()}</form><p class="cc-err" role="alert"></p><button class="cc-btn" data-a="buy">${icon.card}${t('Continue to payment')}</button><button class="cc-btn cc-w" data-a="ungive">${t('Back')}</button><p class="cc-note cc-mid">${t('It works for any visit with {who}. What is left stays on the card.', { who: E(S.info!.name) })}</p>`;
};
export const redrawFace = (): void => {
  const e = find('#cc-face');
  if (e) e.innerHTML = preview();
};
export const buy = async (b: HTMLButtonElement): Promise<void> => {
  b.disabled = true;
  say('');
  try {
    const o = await ask<{ key: string }>('POST', 'buygift', {
      ...{ who: S.who, sum: chosen(), name: S.form.name, reply: S.form.reply, to: S.form.to },
      ...{ words: S.form.words, lang: document.documentElement.lang, site: S.form.site },
    });
    if (!o.key) return;
    if (!inside) history.replaceState(null, '', '/cal/gift/' + o.key);
    await giftPage(o.key, true);
    top();
  } catch (e) {
    b.disabled = false;
    say((e as Fault).message, (e as Fault).at);
  }
};

const waiting = (c: Card): string =>
  `<h1 tabindex="-1">${t('One step left')}</h1>${face(c)}<div class="cc-paybox cc-alone"><a class="cc-btn" href="${E(c.pay)}" target="_blank" rel="noopener">${icon.card}${t('Pay {sum}', { sum: E(price(c.total || c.sum)) })}</a><p class="cc-small" role="status"><i class="cc-spin" aria-hidden="true"></i>${t('The code shows here once it is paid. Keep this page open.')}</p></div>`;
const ready = (c: Card, mine: boolean): string => {
  const dead = c.state === 'stop' || c.state === 'over' || !c.left,
    until = c.until ? DF(lang, { dateStyle: 'long', timeZone: 'UTC' }).format(Date.parse(c.until)) : '';
  return `<h1 tabindex="-1">${
    c.state === 'stop'
      ? t('This gift card no longer works')
      : c.state === 'over'
        ? t('This gift card has run out')
        : !c.left
          ? t('This gift card is used up')
          : mine
            ? t('It’s ready to give')
            : c.name
              ? t('A gift for {name}', { name: E(c.name) })
              : t('A gift for you')
  }</h1>${mine && !dead ? `<p class="cc-lead">${t('Send this page to them, or print it.')}</p>` : ''}${face(c)}${
    c.words && !dead
      ? `<blockquote class="cc-words"><p>${E(c.words)}</p>${c.who ? `<cite>${E(c.who)}</cite>` : ''}</blockquote>`
      : ''
  }${dead ? '' : `<p class="cc-lead">${t('{left} of {sum} left.', { left: `<b>${E(price(c.left))}</b>`, sum: E(price(c.sum)) })}${until ? ' ' + t('Use it by {day}.', { day: until }) : ''}</p>${c.on && c.book ? `<a class="cc-btn${mine ? ' cc-w' : ''}" href="${E(c.book)}#code=${c.code}">${t('Book a visit with it')}</a>` : ''}<div class="cc-pair"><button class="cc-btn cc-w" data-a="share"><span>${t('Send it')}</span></button><button class="cc-btn cc-w" data-a="print"><span>${t('Print it')}</span></button></div><p class="cc-note cc-mid">${t('Anyone who has this code can use it.')}</p>`}<p class="cc-err" role="alert"></p>`;
};
let timer: ReturnType<typeof setTimeout> | undefined;
/** The page of one card. mine: the person who bought it is looking. */
export const giftPage = async (key: string, mine = false): Promise<void> => {
  clearTimeout(timer);
  let c: Card;
  try {
    c = await ask<Card>('GET', 'gift?k=' + key);
  } catch (e) {
    root.className = '';
    root.innerHTML = `<h1 tabindex="-1">${(e as Fault).code === 404 ? t('This page is not here') : t('Something went wrong')}</h1><p class="cc-sub">${E((e as Error).message)}</p>`;
    return;
  }
  S.gift = c.money;
  S.giftKey = key;
  root.className = 'cc-end cc-gifted';
  const show = () => {
    root.innerHTML = c.state === 'wait' ? waiting(c) : ready(c, mine);
  };
  S.draw = show;
  show();
  title(() => t('Gift card') + ', ' + c.with);
  if (c.state !== 'wait') return;
  const again = () => {
    timer = setTimeout(async () => {
      if (document.hidden) return again();
      try {
        if ((await ask<Card>('GET', 'gift?k=' + key)).state !== 'wait') {
          await giftPage(key, true);
          return top();
        }
      } catch {
        /* the next look may work */
      }
      again();
    }, 5000);
  };
  again();
};
