/* All screens. */
import type { Step } from '../types.ts';
import { editViews } from './edit.ts';
import { aiViews } from './ai.ts';
import { homeViews } from './home.ts';
import { inboxViews } from './inbox.ts';
import { postViews } from './post.ts';
import { copyViews } from './copies.ts';
import { roomViews } from './rooms.ts';
import { pageViews } from '../pages.ts';
import { eventViews } from './events.ts';
import { publishViews } from './publish.ts';
import { startViews } from './start.ts';
import { speakViews } from '../speak.ts';

export const views = (): Record<Step, () => string> => ({
  ...startViews,
  ...speakViews,
  ...editViews,
  ...publishViews,
  ...aiViews,
  ...homeViews,
  ...inboxViews,
  ...postViews,
  ...copyViews,
  ...roomViews,
  ...pageViews,
  ...eventViews,
});
