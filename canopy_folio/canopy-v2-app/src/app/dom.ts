/* Small helpers for the page this app runs in. */
/** What went wrong while talking to the server: `at` is the field it is about, `off` means there is no connection. */
export type Trouble = Error & { code?: number; at?: string; off?: number };

/** The first element that matches. Most of what the app looks for is a field, so that is the default. */
export const $ = <T extends HTMLElement = HTMLInputElement>(s: string): T | null => {
  const e = document.querySelector<T>(s);
  /* a screen that is on its way out comes after the new one, and does not count any more */
  return e?.closest('.gone') ? null : e;
};

export const $$ = (s: string) =>
  [...document.querySelectorAll<HTMLElement>(s)].filter((e) => !e.closest('.gone'));

export const app = $<HTMLElement>('#app')!;

/** What was pressed or typed in. */
export const el = (e: Event) => e.target as HTMLInputElement;

export const kids = (e: Element | null) => [...e!.children] as HTMLElement[];

export const esc = (s: unknown) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’']/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const mq = (q: string) => matchMedia(q).matches;

export const small = () => mq('(max-width:899px),(max-height:540px)');

export const narrow = () => mq('(max-width:699px),(max-height:540px)');

/** One column, with the menu as a bar at the bottom. */
export const phone = () => mq('(max-width:899px)');

export const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

export const ini = (n: string) => esc((n.match(/[\p{L}\p{N}]/u) || ['?'])[0].toUpperCase());

/** 1,234 and not 1234. The first comma costs a phone a sixth of a second, so small numbers go without asking. */
export const num = (n: number): string => (Math.abs(n) < 1000 ? String(n) : n.toLocaleString());
