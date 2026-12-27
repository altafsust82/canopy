import { defineConfig } from 'vite';

/* Joins src/ into two plain scripts in build/, next to the files tools/build.mjs makes:
   app.js is the app, public.js is the little that a published page needs.
   The results are kept in the repository, so running Canopy needs Node and nothing else. */
export default defineConfig(({ mode }) => {
  const part = mode === 'public' ? 'public' : 'app';
  return {
    publicDir: false,
    build: {
      outDir: 'build',
      emptyOutDir: false, // the other files in build/ do not come from here
      target: 'es2022',
      lib: { entry: `src/${part}/main.ts`, formats: ['iife'], name: 'Canopy', fileName: () => part + '.js' },
    },
  };
});
