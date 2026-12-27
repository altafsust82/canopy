/* Step 1: what. */
import { E } from '../shared/html.ts';
import { t as word } from '../shared/say.ts';
import { giveLink } from './gift.ts';
import { PLACE, S, lasts, price, root } from './state.ts';

export const drawTypes = (): void => {
  root.className = '';
  S.draw = drawTypes;
  root.innerHTML = `<h1 tabindex="-1">${word('What would you like to book?')}</h1><div class="cc-types">${S.info!.types.map(
    (t, i) => {
      const facts = [
          word(PLACE[t.place]),
          t.seats > 1 ? word('up to {n} people', { n: t.seats }) : '',
        ].filter(Boolean),
        cost = t.price ? price(t.price) : '';
      return `<button data-type="${i}" style="--i:${i}" aria-label="${E([t.name, lasts(t.mins), ...facts, cost].filter(Boolean).join(', '))}"><b>${E(t.name)}</b>${t.about ? `<q>${E(t.about)}</q>` : ''}<small>${E(facts.join(', '))}</small><span aria-hidden="true"><em>${lasts(t.mins)}</em>${cost ? `<em>${E(cost)}</em>` : ''}</span></button>`;
    },
  ).join('')}</div>${giveLink()}`;
};
