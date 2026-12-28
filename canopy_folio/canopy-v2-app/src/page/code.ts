/* Colours in code samples. It knows no language in particular, only what most of them share: comments, text, numbers,
   words like "if" and "return", and names that are followed by a bracket. Every piece is escaped, so code stays text. */
import type { Escape } from './types.ts';

const WORDS =
  'abstract and as async await begin bool boolean break case catch chan char class const constructor continue create def default defer delete do double elif else end enum export extends extern false final finally float fn for from func function go goto group if impl implements import in inner insert instanceof int interface into is join key lambda left let limit long loop match mod module mut namespace new nil none not null of on or order package pass primary private protected pub public raise range return select self set short static string struct super switch table then this throw throws trait true try type typedef typeof undefined union unsigned update use using values var virtual void when where while with yield';
const KEY = new Set(WORDS.split(' '));
/* these are words of a language in one place and plain names in another */
const SOFT = new Set(
  'from go group insert join key left limit match of on order select set short type update use values'.split(
    ' ',
  ),
);

/* one look at each character: a comment, text in quotes, a tag, a colour or number, a name */
const PIECE =
  /(\/\*[^]*?\*\/|<!--[^]*?-->|(?<![:\w"'])\/\/[^\n]*|(?<![^\s])(?:#[ !]|-- )[^\n]*)|("(?:[^"\\\n]|\\.)*"|(?<![A-Za-z]{2}|\d)'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)|(<\/?[A-Za-z][\w:-]*|\/?>)|(#[\da-f]{3,8}\b|(?<![\w$])(?:0x[\da-f]+|\d[\d_]*(?:\.\d+)?)[a-z%]*)|([A-Za-z_$][\w$-]*)/gi;

const KINDS = ['', 'k-note', 'k-text', 'k-tag', 'k-num'];
export const code = (E: Escape, text: string): string => {
  let out = '';
  let at = 0;
  for (const m of text.matchAll(PIECE)) {
    const [all, ...g] = m;
    const next = text.slice(m.index + all.length, m.index + all.length + 3);
    let k = KINDS[g.findIndex((x) => x !== undefined) + 1] ?? '';
    if (all === '>' || all === '/>') k = '';
    /* SQL is often written in capitals */
    if (g[4]) {
      const word =
        KEY.has(all) || (all === all.toUpperCase() && all.length > 1 && KEY.has(all.toLowerCase()));
      const call = next[0] === '(';
      const name = /^\s?:(?!:)|^=["'{]/.test(next);
      k = word && !(call && SOFT.has(all)) ? 'k-word' : call ? 'k-call' : name ? 'k-name' : '';
    }
    out += E(text.slice(at, m.index)) + (k ? `<i class="${k}">${E(all)}</i>` : E(all));
    at = m.index + all.length;
  }
  return out + E(text.slice(at));
};
export const CODE_CSS =
  '.nte pre i{font-style:normal}.k-note{color:#b9a0ad}.k-text{color:#ffc890}.k-tag,.k-word{color:#ff9dba}.k-num{color:#d3b4ff}.k-call{color:#94d6ff}.k-name{color:#a5e6c3}';
