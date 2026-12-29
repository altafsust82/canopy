import { defineConfig } from 'vite';

/* Joins src/ into five plain scripts in build/, next to the files tools/build.mjs makes:
   app.js is the app, public.js is the little that a published page needs,
   map.js is the work map at /name/map,
   glb.js shows a 3D model, when somebody taps one,
   and cv.js opens a CV on the person's own device. It is large, and loads only when somebody chooses a CV.
   The results are kept in the repository, so running Canopy needs Node and nothing else. */
export default defineConfig(({ mode }) => {
  const part = ['public', 'cv', 'map', 'glb'].includes(mode) ? mode : 'app';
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
