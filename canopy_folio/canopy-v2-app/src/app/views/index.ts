/* All screens. */
import type { Step } from '../types.ts';
import { editViews } from './edit.ts';
import { homeViews } from './home.ts';
import { inboxViews } from './inbox.ts';
import { publishViews } from './publish.ts';
import { startViews } from './start.ts';

export const views = (): Record<Step, () => string> => ({
  ...startViews,
  ...editViews,
  ...publishViews,
  ...homeViews,
  ...inboxViews,
});
