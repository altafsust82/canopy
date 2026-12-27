/* Loads what tools/build.mjs made: kinds of work, sample people, networks and the older designs. They are written for
   the browser, so they run in a small room of their own, and only their results come out. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import '../src/page/library.ts';

export const loadLibrary = (root: string): void => {
  const room: Record<string, any> = {
    URL,
    URLSearchParams,
    TextEncoder,
    Event: class {},
    dispatchEvent() {},
  };
  room.window = room;
  vm.createContext(room);
  for (const f of ['build/data.js', 'build/profiles.js', 'build/designs.js']) {
    vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), room, { filename: f });
  }
  globalThis.CANOPY = room.CANOPY;
  globalThis.CanopyProfiles = room.CanopyProfiles;
  globalThis.CANOPY_CSS = room.CANOPY_CSS;
};
