/* Everything a button can do. */
import { formActs } from './forms.ts';
import { moveActs } from './move.ts';
import { shareActs } from './share.ts';

export const acts = () => ({ ...moveActs, ...formActs, ...shareActs });
