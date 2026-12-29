/* Step 1: what. */
import { E } from '../shared/html.ts';
import { t as word } from '../shared/say.ts';
import { giveLink } from './gift.ts';
import { PLACE, S, day, lasts, price, root } from './state.ts';

/** "May - Sept", or the months one by one. A season can go over the new year. */
const season = (l: number[]): string => {
  if (!l.length) return '';
  const name = (m: number) => day(`2023-${String(m).padStart(2, '0')}-15`, { month: 'short' }),
    at = l.findIndex((m) => !l.includes(m === 1 ? 12 : m - 1)),
    run = l.map((_, i) => ((l[at]! - 1 + i) % 12) + 1);
  return l.length > 2 && run.every((m) => l.includes(m))
    ? `${name(run[0]!)} – ${name(run.at(-1)!)}`
    : l.map(name).join(', ');
};

/** The owner's own question, for people who do not know which visit is theirs. */
export const drawRoute = (): void => {
  const r = S.info!.route!;
  root.className = '';
  S.draw = drawRoute;
  root.innerHTML = `<h1 tabindex="-1">${E(r.ask)}</h1><div class="cc-types cc-ways">${r.l
    .map((x, i) => `<button data-way="${i}" style="--i:${i}"><b>${E(x.say)}</b></button>`)
    .join('')}</div><p class="cc-sub"><button data-a="all">${word('See everything')}</button></p>`;
};

export const drawTypes = (): void => {
  root.className = '';
  S.draw = drawTypes;
  root.innerHTML = `<h1 tabindex="-1">${word('What would you like to book?')}</h1><div class="cc-types">${S.info!.types.map(
    (t, i) => {
      if (t.hidden) return '';
      const facts = [
          word(PLACE[t.place]),
          t.seats > 1 ? word('up to {n} people', { n: t.seats }) : '',
          season(t.months || []),
        ].filter(Boolean),
        cost = t.pick
          ? t.price
            ? word('from {sum}', { sum: price(t.price) })
            : word('Pay what you want')
          : t.price
            ? price(t.price)
            : '';
      return `<button data-type="${i}" style="--i:${i}" aria-label="${E([t.name, lasts(t.mins), ...facts, cost].filter(Boolean).join(', '))}"><b>${E(t.name)}</b>${t.about ? `<q>${E(t.about)}</q>` : ''}<small>${E(facts.join(', '))}</small><span aria-hidden="true"><em>${lasts(t.mins)}</em>${cost ? `<em>${E(cost)}</em>` : ''}</span></button>`;
    },
  ).join('')}</div>${giveLink()}`;
};
