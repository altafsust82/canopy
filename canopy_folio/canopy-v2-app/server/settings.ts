/* Where Canopy keeps things and how it was started. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadLibrary } from './library.ts';

export const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

export const store = process.env.CANOPY_DATA || path.join(root, 'storage');

fs.mkdirSync(store, { recursive: true });

const file = path.join(store, 'settings.env');

if (fs.existsSync(file)) {
  process.loadEnvFile(file);
}

export const env = process.env;

export const port = +(env.PORT || 4321);

export const phone = env.CANOPY_PHONE === '1';

export const host = env.HOST || (phone ? '0.0.0.0' : 'localhost');

export const base = (env.CANOPY_URL || `http://localhost:${port}`).replace(/\/+$/, '');

export const secure = base.startsWith('https:');

export const LIM = +(env.CANOPY_LIMIT || 1);

loadLibrary(root);

export const log = (...a: unknown[]) => console.log(new Date().toISOString(), ...a);

export const LOCAL =
  /^(?:localhost|127\.0\.0\.1|10(?:\.\d{1,3}){3}|192\.168(?:\.\d{1,3}){2}|172\.(?:1[6-9]|2\d|3[01])(?:\.\d{1,3}){2})(?::\d+)?$/;

/* only our own names are answered. A hostile site that points its name at this computer gets nothing. */
export const HOME = new URL(base);
