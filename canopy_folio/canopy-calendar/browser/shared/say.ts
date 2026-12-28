/* The words on the pages for visitors, in their own language. English is written in the code, the other languages are lists in web/. */
import type { Lang } from '../../src/words.ts';

export const NAMES: Record<Lang, string> = {
  en: 'English',
  fr: 'Français',
  es: 'Español',
  de: 'Deutsch',
  pt: 'Português',
  hi: 'हिन्दी',
  id: 'Bahasa Indonesia',
};
const KEEP = 'cal-lang';
let words: Record<string, string> = {},
  shapes: [RegExp, string, string[]][] | null = null;
/** The language of the words, and the one for dates and money: "en" and "en-CA". */
export let said: Lang = 'en';
export let lang = navigator.language || 'en';

/** Marks words that are put on the page later. */
export const w = (words: string): string => words;
/** One line in the chosen language. {name} is filled in. What is filled in must be safe already. */
export const t = (line: string, v: Record<string, string | number> = {}): string =>
  (words[line] ?? line).replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? ''));
export const many = (n: number, one: string, more: string): string => t(n === 1 ? one : more, { n });

/** What the server answered. It speaks English, sometimes with a number or a name inside. */
export const heard = (line: string): string => {
  if (said === 'en' || words[line]) return t(line);
  shapes ??= Object.keys(words)
    .filter((k) => k.includes('{'))
    .map((k) => {
      const names: string[] = [],
        x = k
          .split(/(\{\w+\})/)
          .map((p) => {
            if (!/^\{\w+\}$/.test(p)) return p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            names.push(p.slice(1, -1));
            return '(.+?)';
          })
          .join('');
      return [new RegExp(`^${x}$`), k, names];
    });
  for (const [x, k, names] of shapes) {
    const m = line.match(x);
    /* a shape that is only a gap would fit everything */
    if (m && k.replace(/\{\w+\}/g, '').trim().length > 5)
      return t(k, Object.fromEntries(names.map((n, i) => [n, m[i + 1]!])));
  }
  return line;
};

const isLang = (v: string): v is Lang => v in NAMES;
const kept = (v?: string): string => {
  try {
    if (v) localStorage.setItem(KEEP, v);
    return localStorage.getItem(KEEP) || '';
  } catch {
    return '';
  }
};
const wanted = (): Lang => {
  for (const l of [kept(), ...(navigator.languages || [lang])]) {
    const k = l.slice(0, 2).toLowerCase();
    if (isLang(k)) return k;
  }
  return 'en';
};
/** Loads a language. Without its list the page stays in English. */
export const speak = async (choice?: Lang): Promise<void> => {
  const l = choice || wanted(),
    v = (JSON.parse(document.body.dataset.words || '{}') as Record<string, string>)[l];
  let list: Record<string, string> = {};
  if (l !== 'en')
    try {
      const r = await fetch(`/cal/web/${l}.json?v=${v || ''}`);
      if (!r.ok) return;
      list = (await r.json()) as typeof list;
    } catch {
      return;
    }
  if (choice) kept(choice);
  words = list;
  shapes = null;
  said = l;
  lang = navigator.language?.slice(0, 2) === l ? navigator.language : l === 'en' ? 'en-GB' : l;
  document.documentElement.lang = l;
  for (const e of document.querySelectorAll<HTMLElement>('[data-t]')) e.textContent = t(e.dataset.t!);
  for (const e of document.querySelectorAll<HTMLElement>('[data-back]'))
    e.setAttribute('aria-label', t('Back to {who}', { who: e.dataset.back! }));
};
/** A small choice at the top of the page. */
export const languages = (draw: () => unknown): void => {
  const top = document.querySelector('.cc-top');
  if (!top) return;
  const l = document.createElement('label'),
    s = document.createElement('select'),
    code = document.createElement('b');
  l.className = 'cc-lang';
  for (const [k, n] of Object.entries(NAMES)) s.add(new Option(n, k, false, k === said));
  const show = () => {
    code.textContent = said.toUpperCase();
    s.setAttribute('aria-label', t('Language'));
  };
  s.addEventListener('change', () => {
    void speak(s.value as Lang).then(() => {
      s.value = said;
      show();
      draw();
    });
  });
  code.setAttribute('aria-hidden', 'true');
  l.append(code, s);
  top.append(l);
  show();
};
