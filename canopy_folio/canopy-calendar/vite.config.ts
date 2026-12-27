import { defineConfig } from 'vite';

/* Joins browser/ into four plain scripts in web/: what visitors see, the owner's desk, the day of somebody in the team, and the video room.
   The results are kept in the repository, so running the calendar needs Node and nothing else. */
export default defineConfig(({ mode }) => {
  const part = ['desk', 'crew', 'room'].includes(mode) ? mode : 'book';
  return {
    publicDir: false,
    build: {
      outDir: 'web',
      emptyOutDir: false, // the styles and the font live there too
      target: 'es2022',
      lib: {
        entry: `browser/${part}/main.ts`,
        formats: ['iife'],
        name: 'Calendar',
        fileName: () => part + '.js',
      },
    },
  };
});
