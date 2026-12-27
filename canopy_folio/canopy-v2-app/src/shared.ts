/* The bridge while Canopy moves to TypeScript: files that are still plain scripts find these under their old names.
   When the last script is a module, this file goes. */
import * as CanopyDrawn from './drawn/index.ts';
import { CanopyQR } from './qr.ts';
import * as CanopyRules from './rules.ts';

Object.assign(globalThis, { CanopyDrawn, CanopyQR, CanopyRules });
