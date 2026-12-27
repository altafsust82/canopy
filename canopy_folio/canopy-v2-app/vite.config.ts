import { defineConfig } from 'vite';

/* Joins src/ into one plain script in build/, next to the files tools/build.mjs makes.
   The result is kept in the repository, so running Canopy needs Node and nothing else. */
export default defineConfig({
  publicDir: false,
  build: {
    outDir: 'build',
    emptyOutDir: false, // the other files in build/ do not come from here
    target: 'es2022',
    lib: { entry: 'src/shared.ts', formats: ['iife'], name: 'CanopyShared', fileName: () => 'shared.js' },
  },
});
