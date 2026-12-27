/* Step 1: what. */
import { E } from '../shared/html.ts';
import { PLACE, S, lasts, price, root } from './state.ts';

export const drawTypes = (): void => {
  root.className = '';
  root.innerHTML = `<h1 tabindex="-1">What would you like to book?</h1><div class="cc-types">${S.info!.types.map(
    (t, i) => {
      const facts = [PLACE[t.place], t.seats > 1 ? `up to ${t.seats} people` : ''].filter(Boolean),
        cost = t.price ? price(t.price) : '';
      return `<button data-type="${i}" style="--i:${i}" aria-label="${E([t.name, lasts(t.mins), ...facts, cost].filter(Boolean).join(', '))}"><b>${E(t.name)}</b>${t.about ? `<q>${E(t.about)}</q>` : ''}<small>${E(facts.join(', '))}</small><span aria-hidden="true"><em>${lasts(t.mins)}</em>${cost ? `<em>${E(cost)}</em>` : ''}</span></button>`;
    },
  ).join('')}</div>`;
};
