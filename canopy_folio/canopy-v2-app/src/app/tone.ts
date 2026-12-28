/* Three ways to say one line about somebody's work. Plain rules, no AI: only words the owner already gave are used. */
const FILLER =
  /\b(?:i am|i'm|i’m|we are|we're|we’re)\s+(?:a |an )?(?:very |really |truly )?(?:passionate|dedicated|committed|proud|excited)(?:\s+(?:about|to|in))?\s*|\b(?:very|really|truly|just|simply|basically|actually|highly|world-class|cutting-edge|passionate|best-in-class)\b\s*/gi;
const tidy = (s: string): string =>
  s
    .replace(/\s+/g, ' ')
    .replace(/\s+([.,;!?])/g, '$1')
    .trim();
const upper = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
const end = (s: string): string => (s && !/[.!?…]$/.test(s) ? s + '.' : s);
/** The longest beginning that ends with a sentence or a comma and still fits. */
const fit = (s: string, n: number): string => {
  if (s.length <= n) return s;
  const cut = s.slice(0, n);
  const at = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf(', '), cut.lastIndexOf(' and '));
  return end((at > n * 0.4 ? cut.slice(0, at) : cut.slice(0, cut.lastIndexOf(' '))).replace(/[,;\s]+$/, ''));
};

export type Facts = {
  line: string;
  job: string;
  town: string;
  name: string;
  services: string[];
  us: boolean;
};
export const tones = (f: Facts): [name: string, words: string][] => {
  const said = tidy(f.line);
  const core = upper(tidy(said.replace(FILLER, '')));
  const what = f.services.slice(0, 2).map((s) => s.toLowerCase());
  const job = f.job.toLowerCase();
  const an = /^[aeiou]/.test(job) ? 'an' : 'a';
  const first = f.name.trim().split(/\s+/)[0] || '';
  const place = f.town.trim() ? ' in ' + f.town.trim() : '';
  const short = core
    ? fit(core, 72)
    : what.length
      ? end(upper(what.join(' and ')) + place)
      : end(upper(job) + place);
  const hello = f.us
    ? `We are ${f.name.trim() || an + ' ' + job}${place}.`
    : `Hi, I’m ${first || an + ' ' + job}${place}.`;
  const more = core || (what.length ? `Ask me about ${what.join(' or ')}.` : `Tell me what you need.`);
  const bold = [
    ...(f.services.length ? f.services.slice(0, 3) : [upper(job)]),
    ...(f.town.trim() ? [f.town.trim()] : []),
  ].map((s) => end(s));
  const out: [string, string][] = [
    ['Short', short],
    ['Warm', fit(`${hello} ${end(f.us ? more.replace(/\bme\b/g, 'us') : more)}`, 140)],
    ['Bold', fit(bold.join(' '), 140)],
  ];
  return out.filter(([, t], i) => t && t !== said && out.findIndex((y) => y[1] === t) === i);
};
