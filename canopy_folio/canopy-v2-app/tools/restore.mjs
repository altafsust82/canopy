// Opens a locked safety copy. Run on the server's own computer: node tools/restore.mjs storage/backups/canopy-2027-01-31.locked opened.db
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const store =
    process.env.CANOPY_DATA || path.join(path.dirname(fileURLToPath(import.meta.url)), '../storage'),
  [, , from, to] = process.argv;
if (!from || !to) {
  console.log(
    'Say which copy and where to put it: node tools/restore.mjs <copy> <new file>\nCopies: ' +
      (fs.existsSync(path.join(store, 'backups'))
        ? fs.readdirSync(path.join(store, 'backups')).join(', ')
        : 'none'),
  );
  process.exit(1);
}
if (fs.existsSync(to)) {
  console.log(to + ' is there already. Choose another name.');
  process.exit(1);
}
const { openFile } = await import('../server/backup.ts');
await openFile(from, to);
console.log(
  'Opened as ' +
    to +
    '. To go back to it: close Canopy, move canopy.db, canopy.db-wal and canopy.db-shm out of storage, then put this file there as canopy.db.',
);
