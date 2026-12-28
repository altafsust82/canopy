/* Everything a button can do. */
import { extraActs } from './extra.ts';
import { formActs } from './forms.ts';
import { inboxActs } from './inbox.ts';
import { moveActs } from './move.ts';
import { handActs } from '../hand.ts';
import { lockActs } from '../locks.ts';
import { shareActs } from './share.ts';

export const acts = () => ({
  ...moveActs,
  ...formActs,
  ...shareActs,
  ...extraActs,
  ...inboxActs,
  ...lockActs,
  ...handActs,
});
