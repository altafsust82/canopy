// For working on Canopy: rebuilds src/ when it changes, and restarts the server when its files change. Run: npm run dev
import { spawn } from 'node:child_process';
import { build } from 'vite';

for (const mode of ['app', 'public']) await build({ mode, build: { watch: {} }, logLevel: 'warn' });
const server = spawn(process.execPath, ['--watch', '--watch-preserve-output', 'server/server.mjs'], {
  stdio: 'inherit',
});
for (const s of ['SIGINT', 'SIGTERM'])
  process.on(s, () => {
    server.kill();
    process.exit(0);
  });
server.on('exit', (code) => process.exit(code ?? 0));
