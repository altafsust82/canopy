/* All screens. */
import type { Step } from '../types.ts';
import { editViews } from './edit.ts';
import { aiViews } from './ai.ts';
import { homeViews } from './home.ts';
import { inboxViews } from './inbox.ts';
import { postViews } from './post.ts';
import { copyViews } from './copies.ts';
import { eventViews } from './events.ts';
import { publishViews } from './publish.ts';
import { startViews } from './start.ts';

export const views = (): Record<Step, () => string> => ({
  ...startViews,
  ...editViews,
  ...publishViews,
  ...aiViews,
  ...homeViews,
  ...inboxViews,
  ...postViews,
  ...copyViews,
  ...eventViews,
});
