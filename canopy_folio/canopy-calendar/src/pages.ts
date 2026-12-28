// The pages themselves. They only carry what the scripts in web/ need to begin.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Owner, Reply } from './types.ts';
import { LANGS } from './words.ts';

const WEB = path.join(path.dirname(fileURLToPath(import.meta.url)), '../web'),
  TYPE: Record<string, string> = {
    json: 'application/json; charset=utf-8',
    js: 'text/javascript; charset=utf-8',
    css: 'text/css; charset=utf-8',
    woff2: 'font/woff2',
  };
export const E = (s: string): string => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const isColour = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);

/** The version of a file in web/, so a browser can keep it until it changes. */
export const ver = (f: string): string => {
  const s = fs.statSync(path.join(WEB, f));
  return s.size.toString(36) + '-' + Math.round(s.mtimeMs).toString(36);
};
/** Which languages there are, for the script that loads them. */
const words = (): string =>
  `data-words="${E(JSON.stringify(Object.fromEntries(LANGS.filter((l) => l !== 'en').map((l) => [l, ver(l + '.json')]))))}"`;
export const quiet = { 'cache-control': 'no-store' };
const html = (text: string, head: Record<string, string> = {}): Reply => ({
  status: 200,
  type: 'text/html; charset=utf-8',
  text,
  head: { ...quiet, ...head },
});
const top = (title: string, colour: string, css: string) =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${E(title)}</title><link rel="icon" href="${ICON}"><meta name="robots" content="noindex"><meta name="referrer" content="no-referrer"><meta name="theme-color" content="${colour}"><link rel="preload" href="/cal/web/host-grotesk.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/cal/web/${css}?v=${ver(css)}"></head>`;

/** A page for visitors, in the colours of the person it is about. inside: it is shown in another website. */
/** The little picture in the browser's tab. */
export const ICON = `data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%3E%3Crect%20width%3D%2224%22%20height%3D%2224%22%20rx%3D%226%22%20fill%3D%22%23b3124f%22%2F%3E%3Cpath%20d%3D%22M6.500%208h11v10h-11zM6.500%2011.300h11M9.500%206v3M14.500%206v3%22%20fill%3D%22none%22%20stroke%3D%22%23fff%22%20stroke-width%3D%221.700%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E`;
export const shell = (title: string, inner: string, w: Partial<Owner>, inside = false): Reply => {
  const deep = isColour(w.colour) ? w.colour : '',
    [g1, g2] = Array.isArray(w.glow) ? w.glow : [],
    glow = isColour(g1) && isColour(g2) ? `;--cc-g1:${g1};--cc-g2:${g2}` : '',
    like = w.home
      ? `<p class="cc-own"><a href="${E(w.like || w.home)}"${inside ? ' target="_blank"' : ''} data-t="Get a booking page like this">Get a booking page like this</a></p>`
      : '';
  return html(
    `${top(title, deep || '#4a0d2b', 'calendar.css')}<body ${words()} class="cc-page${inside ? ' cc-in' : ''}"${deep ? ` style="--cc-deep:${deep}${glow}"` : ''}>${inner}${like}<script src="/cal/web/book.js?v=${ver('book.js')}"></script></body></html>`,
  );
};
export const header = (w: Owner, inside = false): string =>
  `<header class="cc-top">${w.back && !inside ? `<a class="cc-back" href="${E(w.back)}" data-back="${E(w.name)}" aria-label="Back to ${E(w.name)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></a>` : ''}${w.photo ? `<img alt="" src="${E(w.photo)}">` : `<i aria-hidden="true">${E((w.name.match(/[\p{L}\p{N}]/u) || [''])[0])}</i>`}<p><b>${E(w.name)}</b>${w.about ? `<small>${E(w.about)}</small>` : ''}</p></header>`;

/** The day of somebody in the team. Who they are is only known to the script, never in the address. */
export const crewPage = (): Reply =>
  html(
    `${top('My day', '#fff1f3', 'calendar.css')}<body class="cc-page"><main id="cc-book" class="cc-solo"><div id="desk" class="cd-root"></div></main><script src="/cal/web/crew.js?v=${ver('crew.js')}"></script></body></html>`,
  );

/** The video room. Only this page may use the camera. */
export const roomPage = (k: string): Reply =>
  html(
    `${top('Video room', '#25060f', 'room.css')}<body ${words()} data-room="${k}"><script src="/cal/web/room.js?v=${ver('room.js')}"></script></body></html>`,
    { 'permissions-policy': 'camera=(self), microphone=(self), display-capture=(self), geolocation=()' },
  );

/** A script, a style or the font. null when it is not one of ours. */
export const webFile = (p: string, v?: string): Reply | null => {
  const f = p.match(
    /^\/cal\/web\/((?:fr|es|de|pt|hi|id)\.json|book\.js|desk\.js|crew\.js|room\.js|calendar\.css|room\.css|host-grotesk\.woff2)$/,
  )?.[1];
  if (!f) return null;
  return {
    status: 200,
    type: TYPE[f.split('.').pop()!]!,
    file: fs.readFileSync(path.join(WEB, f)),
    head: {
      'cache-control':
        v && v === ver(f)
          ? 'public, max-age=31536000, immutable'
          : f.endsWith('woff2')
            ? 'public, max-age=2592000'
            : 'no-cache',
    },
  };
};
