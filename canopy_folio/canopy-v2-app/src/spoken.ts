/* A few spoken sentences become the first page: who, what, where, for how much. English, by plain rules, on this device. */
export type Spoken = {
  name: string;
  job: string;
  town: string;
  line: string;
  mail: string;
  tel: string;
  own: { t: string; p?: string }[];
};
const NAME = "\\p{Lu}[\\p{L}'’-]+";
/** Words that begin with a capital but are no place and no name. */
const NOT =
  /^(I|My|We|Our|The|A|An|And|But|So|Hi|Hello|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|January|February|March|April|May|June|July|August|September|October|November|December|English|French|Spanish|German|Instagram|Facebook|TikTok|YouTube|WhatsApp|Google)$/;
const SIGN: [RegExp, string][] = [
  [/^(pounds?|quid|gbp)$/i, '£'],
  [/^(dollars?|bucks|usd|cad)$/i, '$'],
  [/^(euros?|eur)$/i, '€'],
  [/^(taka|bdt)$/i, '৳'],
  [/^(rupees?|inr)$/i, '₹'],
];
const FEW =
  'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(
    ' ',
  );
const TENS = 'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
/** "twenty five" and "a hundred and fifty" as figures. Speech usually brings figures already. */
export const figures = (t: string): string =>
  t.replace(
    new RegExp(
      `\\b(?:(?:${[...FEW.slice(1), ...TENS, 'an?(?= (?:hundred|thousand))', 'hundred', 'thousand'].join('|')})\\b(?:[ -]| and (?=${[...FEW.slice(1), ...TENS].join('|')}))?)+(?= ?(?:pounds?|quid|dollars?|bucks|euros?|taka|rupees?)\\b)`,
      'gi',
    ),
    (all) => {
      let sum = 0,
        now = 0;
      for (const w of all.toLowerCase().split(/[ -]+/)) {
        if (FEW.includes(w)) now += FEW.indexOf(w);
        else if (TENS.includes(w)) now += (TENS.indexOf(w) + 2) * 10;
        else if (w === 'hundred') now = (now || 1) * 100;
        else if (w === 'thousand') {
          sum += (now || 1) * 1000;
          now = 0;
        }
      }
      return String(sum + now) + (/[ -]$/.test(all) ? ' ' : '');
    },
  );
const up = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const esc = (t: string): string => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const tidy = (t: string): string =>
  t
    .replace(/^(?:(?:and|or|also|then|so|the|a|an|my|our|some|all kinds of|things like)\s+)+/i, '')
    .replace(/[\s,.;:]+$/, '')
    .trim();

export const spoken = (said: string, jobs: readonly string[]): Spoken => {
  const text = figures(said.slice(0, 4000).replace(/\s+/g, ' ').trim());
  const o: Spoken = { name: '', job: '', town: '', line: '', mail: '', tel: '', own: [] };
  if (!text) return o;
  o.mail = text.match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/)?.[0] || '';
  o.tel =
    text
      .replace(o.mail, '')
      .match(/\+?\d[\d\s().-]{7,}\d/)?.[0]
      .trim() || '';
  /* the longest kind of work that is said, so "wedding photographer" wins over "photographer" */
  const low = text.toLowerCase();
  let len = 0;
  for (const j of jobs)
    if (j.length > len && new RegExp(`(^|[^\\p{L}])${esc(j.toLowerCase())}s?(?![\\p{L}])`, 'u').test(low)) {
      o.job = j;
      len = j.length;
    }
  const sure = text.match(
    new RegExp(
      `\\b(?:[Mm]y name is|[Mm]y name['’]s|[Tt]his is|[Cc]all me)\\s+(${NAME}(?:\\s${NAME}){0,2})`,
      'u',
    ),
  )?.[1];
  const maybe = text.match(new RegExp(`\\bI(?:['’]m| am)\\s+(${NAME}(?:\\s${NAME}){0,2})`, 'u'))?.[1];
  o.name =
    [sure, maybe].find((x) => x && !NOT.test(x.split(' ')[0]!) && x.toLowerCase() !== o.job.toLowerCase()) ||
    '';
  for (const m of text.matchAll(
    new RegExp(`\\b(?:based in|live in|work in|in|near|around|from)\\s+(${NAME}(?:\\s${NAME}){0,2})`, 'gu'),
  ))
    if (!NOT.test(m[1]!.split(' ')[0]!) && !o.name.includes(m[1]!)) {
      o.town = m[1]!;
      break;
    }
  const add = (t: string, p?: string): void => {
    t = up(tidy(t));
    if (t.length < 3 || t.length > 48 || t.split(' ').length > 7 || o.own.length > 11) return;
    const had = o.own.find((x) => x.t.toLowerCase() === t.toLowerCase());
    if (had) had.p ||= p;
    else o.own.push(p ? { t, p } : { t });
  };
  /* what they do, as a list after a verb */
  for (const m of text.matchAll(
    /\b(?:I|we)(?:\s(?:also|mostly|mainly|can))?\s(?:do|offer|teach|sell|make|repair|fix|build|design|bake|cook|cut|help with|specialise in|specialize in)\s+([^.!?;]{3,220})/gi,
  )) {
    const list = m[1]!.split(/\s(?:for|because|since|so that|in|at|from|with)\s/i)[0]!;
    for (const x of list.split(/,\s*(?:and\s+)?|\s+and\s+/i)) if (!/\d/.test(x)) add(x);
  }
  /* "a cup is 12 pounds", "lessons from £40 an hour" */
  const price =
    '(?:([£$€₹৳])\\s?(\\d[\\d,.]*\\d|\\d)|(\\d[\\d,.]*\\d|\\d)\\s?(pounds?|quid|dollars?|bucks|euros?|taka|rupees?))((?:\\s(?:an|a|per)\\s(?:hour|day|person|session|month|week|night))?)';
  for (const m of text.matchAll(
    new RegExp(
      `([\\p{L}][\\p{L}'’ -]{2,60}?)\\s(?:is|are|costs?|for|starts? (?:at|from)|from|at)\\s(from |about |around )?${price}`,
      'giu',
    ),
  )) {
    const s = m[3] || SIGN.find((x) => x[0].test(m[6]!))?.[1] || '';
    const from = /start|from/i.test(m[0].slice(m[1]!.length, m[1]!.length + 14)) ? 'from ' : '';
    add(
      m[1]!.split(/\s(?:and|or)\s/i).at(-1)!,
      `${from}${s}${(m[4] || m[5])!.replace(/[.,]$/, '')}${m[7] || ''}`,
    );
  }
  /* the sentence that says it best becomes the line under the name */
  const lines = text.match(/[^.!?]+[.!?]?/g) || [];
  const best =
    lines.find(
      (x) =>
        /\b(?:I|we)\s(?:\w+\s)?(?:make|help|teach|build|design|fix|repair|bake|cook|do|offer|create|write|play|look after)\b/i.test(
          x,
        ) && !/\d/.test(x),
    ) || '';
  o.line = best.trim().length <= 140 ? up(best.trim()) : '';
  return o;
};
