/* Reads a CV: from lines of text to a name, a sentence, a timeline, skills and links.
   Everything is a suggestion. The person sees each part and ticks what to keep. */

export type Line = { t: string; size: number };
/** A piece of text on a page of a PDF, measured from the bottom left. */
export type Piece = { t: string; x: number; y: number; w: number; h: number };
export type Cv = {
  name: string;
  line: string;
  job: string;
  town: string;
  mail: string;
  tel: string;
  nets: Record<string, string>;
  more: { t: string; u: string }[];
  path: { y: string; t: string }[];
  own: { t: string }[];
  badge: string[];
  story: { t: string; b: string }[];
};
export type Help = { netOf: (u: string) => string; jobs: string[] };

const join = (row: Piece[]): string => {
  let s = '',
    end = -1;
  for (const p of row.sort((a, b) => a.x - b.x)) {
    const gap = p.x - end;
    if (s && gap > p.h * 2.2) s += '\t';
    else if (s && gap > p.h * 0.18 && !/\s$/.test(s) && !/^\s/.test(p.t)) s += ' ';
    s += p.t;
    end = p.x + p.w;
  }
  return s;
};
const rows = (l: Piece[]): (Line & { y: number })[] => {
  const out: Piece[][] = [];
  for (const p of [...l].sort((a, b) => b.y - a.y || a.x - b.x)) {
    const r = out.at(-1);
    if (r && Math.abs(r[0]!.y - p.y) < Math.max(r[0]!.h, p.h) * 0.45) r.push(p);
    else out.push([p]);
  }
  return out.map((r) => ({ t: join(r), size: Math.max(...r.map((p) => p.h)), y: r[0]!.y }));
};
/** Puts the pieces of one page in reading order. Two columns are read one after the other. */
export const toLines = (all: Piece[], width: number): Line[] => {
  const l = all.filter((p) => p.t.trim());
  let cut = 0,
    best = 0;
  for (let x = width * 0.22; x < width * 0.78; x += width / 120) {
    const over = l.filter((p) => p.x < x - 1 && p.x + p.w > x + 1).length,
      left = l.filter((p) => p.x + p.w <= x + 1),
      right = l.filter((p) => p.x >= x - 1),
      n = (s: Piece[]) => s.reduce((a, p) => a + p.t.length, 0);
    /* dates at the right edge are not a column: they are short, and full lines run underneath */
    if (
      over > l.length * 0.08 ||
      Math.min(n(left), n(right)) < n(l) * 0.16 ||
      Math.min(left.length, right.length) < 6
    )
      continue;
    const near = Math.min(...right.map((p) => p.x)) - Math.max(...left.map((p) => p.x + p.w)),
      even = near + 1000 / (1 + over * 40);
    if (even > best) {
      best = even;
      cut = x;
    }
  }
  if (!cut) return rows(l);
  const cross = rows(l.filter((p) => p.x < cut - 1 && p.x + p.w > cut + 1)),
    out: Line[] = [];
  let top = Infinity;
  for (const y of [...cross.map((r) => r.y), -Infinity]) {
    const band = l.filter((p) => p.y < top && p.y > y + 1 && !(p.x < cut - 1 && p.x + p.w > cut + 1));
    out.push(...rows(band.filter((p) => p.x < cut)), ...rows(band.filter((p) => p.x >= cut)));
    const line = cross.find((r) => r.y === y);
    if (line) out.push(line);
    top = y - 1;
  }
  return out;
};

type Part = 'about' | 'work' | 'learn' | 'skills' | 'badge' | 'story' | 'other';
/* the usual headings, in English and seven more languages */
const HEADS: [Part, RegExp][] = [
  [
    'about',
    /^((professional |personal |career )?(summary|profile|statement|objective)|about( me)?|profil|über mich|à propos|perfil|sobre m[ií]|profilo|chi sono|profiel|over mij|resumo)$/,
  ],
  [
    'work',
    /^((professional |work |relevant |career |employment )?(experience|history|background)|employment|work|career|(berufs|arbeits)erfahrung|beruflicher werdegang|expériences?( professionnelles?)?|experiencia( profesional| laboral)?|esperienz[ae]( professional[ei]| lavorativ[ae])?|werkervaring|experiência( profissional)?|exhibitions|selected exhibitions|performances)$/,
  ],
  [
    'learn',
    /^(education( (and|&) (training|qualifications))?|qualifications|academic( background)?|training|studies|(aus)?bildung|ausbildung|studium|formations?|études|educaci[oó]n|formaci[oó]n|istruzione( e formazione)?|formazione|opleiding(en)?|educação|formação)$/,
  ],
  [
    'skills',
    /^((key |core |technical |professional |main )?(skills|competenc(ies|es)|strengths|expertise)( (and|&) .{2,24})?|areas of expertise|what i do|services|kenntnisse|fähigkeiten|compétences|habilidades|competencias|aptitudes|competenze|vaardigheden|competências)$/,
  ],
  [
    'badge',
    /^(certificat(ions?|es)( (and|&) .{2,24})?|licen[cs]es( (and|&) .{2,24})?|awards?( (and|&) .{2,24})?|hono(u)?rs( (and|&) awards)?|accreditations?|memberships?|zertifikate|certificaciones|certificazioni|certificaten|prix|premi)$/,
  ],
  [
    'story',
    /^((selected |key |personal |notable )?projects|portfolio|projekte|projets|proyectos|progetti|projecten|projetos)$/,
  ],
  [
    'other',
    /^(languages?|interests|hobbies( (and|&) interests)?|references?|publications|volunteer(ing)?( (experience|work))?|contact( (details|info(rmation)?|me))?|personal (details|information)|links|sprachen|interessen|kontakt|langues|loisirs|centres d.intérêt|idiomas|intereses|contacto|lingue|interessi|contatti|talen|hobby.s|referenties|contatto)$/,
  ],
];
const spread = (t: string): string => (/^(?:\S ){3,}\S$/.test(t) ? t.replace(/ /g, '') : t);
const tidy = (t: string): string =>
  spread(
    t
      .normalize('NFKC')
      .replace(/[\p{Co}\p{Cc}\u200b-\u200f\ufeff]/gu, (c) => (c === '\t' ? c : ''))
      .replace(/[^\S\t]+/g, ' ')
      .replace(/ ?\t[\t ]*/g, '\t')
      .trim(),
  );
const head = (t: string): Part | '' => {
  const s = t
    .toLowerCase()
    .replace(/[^\p{L}\s&’']/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return s.length > 2 && s.length < 46 ? HEADS.find(([, r]) => r.test(s))?.[0] || '' : '';
};
const BUL = /^\s*[•●▪■◦‣·∙○*–—➢➤✓-]\s*/;
const MON =
  '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|mär|mai|okt|dez|janv|févr|avr|juin|juil|août|déc|ene|abr|ago|dic|gen|mag|giu|lug|set|ott|mrt|mei)\\p{L}*\\.?';
const DAY = `(?:(?:${MON}|spring|summer|autumn|fall|winter|\\d{1,2})[\\s./,]{0,2})?`;
const YEAR = '((?:19|20)\\d\\d)';
const NOW =
  '(present|now|today|current|ongoing|heute|aktuell|présent|aujourd.hui|actual|actualidad|presente|oggi|heden|atual)';
const SPAN = new RegExp(
  `[([]?\\s*(?:since |from )?${DAY}${YEAR}(?:\\s*(?:[-–—]|to|until|bis|à|a|al|tot)\\s*(?:${DAY}${YEAR}|${NOW}))?\\s*[)\\]]?`,
  'iu',
);
const LINK = /(?:https?:\/\/|www\.)[^\s<>"|]+|(?<![@\w.])(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s<>"|]*)?/gi;
const MAIL = /[^\s@<>"'|:]+@[^\s@<>"'|]+\.[a-z]{2,}/i;
const TEL = /(?:\+|\(0?|\b0|\b\(?\d{3}\)?[\s.-])[\d\s().-]{7,18}\d/;
const caps = (s: string): string =>
  s === s.toUpperCase()
    ? s.toLowerCase().replace(/(^|[\s'’-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase())
    : s;
const cut = (s: string, n: number): string =>
  s.length <= n
    ? s
    : s
        .slice(0, s.lastIndexOf(' ', n - 1) > n / 2 ? s.lastIndexOf(' ', n - 1) : n - 1)
        .replace(/[\s,;:–-]+$/, '') + '…';
const isName = (t: string): boolean =>
  /^(?:(?:dr|mr|mrs|ms|mx|prof)\.? )?\p{L}[\p{L}'’.-]*(?: \p{L}[\p{L}'’.-]*){1,4}$/u.test(t) &&
  t.length < 41 &&
  !/^(curriculum|resume|résumé|lebenslauf|personal|contact)\b/i.test(t) &&
  !head(t) &&
  t.split(' ').filter((w) => /^\p{Lu}|^\p{Lo}/u.test(w)).length >= 2;

export const readCv = (said: Line[], extra: string[], h: Help): Cv => {
  const l = said
    .slice(0, 1500)
    .map((x) => ({ t: tidy(x.t), size: x.size }))
    .filter((x) => x.t && !/^(page )?\d+( (of|\/) \d+)?$/i.test(x.t));
  const all = l.map((x) => x.t).join('\n');
  const parts: Record<Part | 'top', string[]> = {
    top: [],
    about: [],
    work: [],
    learn: [],
    skills: [],
    badge: [],
    story: [],
    other: [],
  };
  let now: Part | 'top' = 'top';
  for (const { t } of l) {
    /* "Skills: Figma, Sketch" is a heading and its content in one */
    const one = t.match(/^([^:\t]{3,40})[:\t]\s*(.+)$/),
      k = head(t) || (one && head(one[1]!));
    if (k) {
      now = k;
      if (!head(t) && one) parts[k].push(one[2]!);
    } else parts[now].push(t);
  }
  /* the name is the largest line near the top that looks like one */
  const early = l
      .slice(0, 40)
      .flatMap((x) => x.t.split(/\t| [|•·] |, (?=[A-Z]{2,5}\b)/).map((t) => ({ t: t.trim(), size: x.size }))),
    known = early.filter((x) => isName(x.t) && !h.jobs.some((j) => j.toLowerCase() === x.t.toLowerCase())),
    big = Math.max(0, ...known.slice(0, 12).map((x) => x.size)),
    nm = known.find((x) => x.size === big)?.t || '',
    name = caps(nm).replace(/^(mr|mrs|ms|mx)\.? /i, '');

  const at = early.findIndex((x) => x.t === nm),
    plain = (t: string) =>
      !!t &&
      t.length < 61 &&
      !MAIL.test(t) &&
      !/\d{3}|https?:|www\./.test(t) &&
      !head(t) &&
      !/[.!?]$/.test(t),
    low = (s: string) =>
      ' ' +
      s
        .toLowerCase()
        .replace(/[^\p{L}\s]/gu, ' ')
        .replace(/\s+/g, ' ') +
      ' ',
    fits = (t: string) =>
      h.jobs.filter((j) => low(t).includes(low(j))).sort((a, b) => b.length - a.length)[0] || '';
  const near =
    at < 0
      ? []
      : early
          .slice(at + 1, at + 5)
          .map((x) => x.t)
          .filter(plain);
  const title = near.find((t) => fits(t)) || near.find((t) => !/,/.test(t)) || '';
  const top = [...parts.top, ...parts.other].join('\n');
  const town =
    (top.match(
      /(?:^|[\n\t|•·] ?)(\p{Lu}[\p{L}’'. -]{2,30}),\s?(\p{Lu}\p{L}+(?: \p{L}+)?)(?= ?(?:$|[\n\t|•·,]| [A-Z\d]{2,}))/mu,
    ) || [])[1] || '';

  /* what happened when */
  const path: Cv['path'] = [];
  const seen = (sec: string[]) => {
    const day = (s: string) => s.match(SPAN);
    sec.forEach((raw, i) => {
      const m = !BUL.test(raw) && day(raw);
      if (!m || path.length > 19) return;
      /* a date in the middle of a sentence is part of the story, not a line of the timeline */
      const after = raw.slice(m.index! + m[0].length).trim();
      if (m.index! > 2 && /^[^\t,|(·•–-]/.test(after) && !/\t/.test(raw)) return;
      const rest = raw
        .replace(m[0], '\t')
        .split('\t')
        .map((s) => s.replace(/^[\s,|•·–—-]+|[\s,|•·–—(-]+$/g, ''))
        .filter((s) => s.length > 1);
      if (rest.join(' ').length > 110) return;
      const y = m[1]! + (m[2] && m[2] !== m[1] ? '–' + m[2] : m[3] ? '–now' : '');
      const beside = (n: number) => {
        const s = sec[n];
        return s && !BUL.test(s) && !day(s) && s.length < 80 && !/[.!?;]$/.test(s)
          ? s.replace(/\t/g, ', ')
          : '';
      };
      const more =
        rest.length > 1
          ? []
          : rest.length
            ? [beside(i + 1) || beside(i - 1)]
            : [beside(i - 2), beside(i - 1)].some(Boolean) && !beside(i + 1)
              ? [beside(i - 2), beside(i - 1)]
              : [beside(i - 1) || beside(i + 1), beside(i - 1) ? '' : beside(i + 2)];
      const t = [...rest, ...more.filter(Boolean)]
        .slice(0, 2)
        .join(', ')
        .replace(/\s*,\s*/g, ', ');
      if (t.length > 3 && !path.some((x) => x.y === y && x.t === t)) path.push({ y, t: cut(t, 90) });
    });
  };
  seen(parts.work);
  const jobs = path.length;
  seen(parts.learn);
  if (jobs > 7) path.splice(7, jobs - 7);

  const bits = (sec: string[], n: number) => [
    ...new Map(
      sec
        .flatMap((s) =>
          s
            .replace(BUL, '')
            .replace(/^[^:,;]{2,30}:\s*/, '')
            .split(/[,;|•·●▪\t]| {2,}/),
        )
        .map((s) =>
          s
            .replace(BUL, '')
            .replace(/\s*\([^)]*\)?$/, '')
            .replace(/[.\s]+$/, '')
            .trim(),
        )
        .filter(
          (s) =>
            s.length > 1 &&
            s.length <= n &&
            s.split(' ').length < 7 &&
            /\p{L}{2}|^C$/u.test(s) &&
            !/@|https?:/.test(s),
        )
        .map((s) => [s.toLowerCase(), s[0]!.toUpperCase() + s.slice(1)] as const),
    ).values(),
  ];
  /* a project: a short line, and the sentences under it */
  const story: Cv['story'] = [];
  for (const s of parts.story) {
    const words = s.replace(BUL, '').replace(LINK, '').trim(),
      open = story.at(-1);
    if (!BUL.test(s) && words.length < 61 && !/[.;,]$/.test(words) && words.length > 2)
      story.push({
        t:
          words
            .replace(SPAN, '')
            .replace(/[\s\t,|–—-]+$/, '')
            .replace(/\t/g, ', ') || words,
        b: '',
      });
    else if (open && words) open.b = cut((open.b + ' ' + words).trim(), 300);
  }

  const nets: Cv['nets'] = {},
    more: Cv['more'] = [],
    mail =
      (extra.find((u) => /^mailto:/i.test(u)) || '').slice(7).split('?')[0] || all.match(MAIL)?.[0] || '';
  for (const raw of [
    ...extra.filter((u) => /^https?:/i.test(u)),
    ...(all.replace(new RegExp(MAIL, 'gi'), ' ').match(LINK) || []),
  ]) {
    let u: URL;
    try {
      u = new URL(
        /^https?:/i.test(raw) ? raw.replace(/[),.;]+$/, '') : 'https://' + raw.replace(/[),.;]+$/, ''),
      );
    } catch {
      continue;
    }
    const n = h.netOf(u.href),
      host = u.hostname.replace(/^www\./, ''),
      sure =
        /^https?:|^www\./i.test(raw) ||
        /\.(com|net|org|io|me|dev|design|art|studio|photo|photography|co|uk|ca|au|nz|ie|de|fr|es|it|nl|be|at|ch|pt|eu|us|app|site|page|online)$/.test(
          host,
        );
    if (n) nets[n] ??= u.href;
    else if (sure && !/^(asp|node|vue|react|next|express|d3|three)\./i.test(host)) {
      if (!nets.web && u.pathname.length < 2) nets.web = u.href;
      else if (new URL(nets.web || 'http://x').href !== u.href && !more.some((x) => x.u === u.href))
        more.push({ t: host.slice(0, 40), u: u.href });
    }
  }
  /* a page takes one sentence or two, not the whole paragraph */
  const about = parts.about
    .map((s) => s.replace(BUL, ''))
    .join(' ')
    .replace(/\s+/g, ' ');
  let line = '';
  for (const s of about.match(/[^.!?]+[.!?]+(?=\s|$)|[^.!?]+$/g) || []) {
    if ((line + s).length > 140) break;
    line += s;
  }
  return {
    name: name.slice(0, 40),
    line: (line || cut(about, 140)).trim(),
    job: fits(title) || caps(title).slice(0, 40).trim(),
    town: town.trim(),
    mail,
    tel:
      (extra.find((u) => /^tel:/i.test(u)) || '').slice(4) ||
      ([...parts.top, ...parts.other, all].join('\n').match(TEL)?.[0] || '').trim(),
    nets,
    more: more.slice(0, 8),
    path: path.slice(0, 10),
    own: bits(parts.skills, 40)
      .slice(0, 8)
      .map((t) => ({ t })),
    badge: bits(parts.badge, 30).slice(0, 6),
    story: story.slice(0, 6).map((s) => ({ t: cut(s.t, 60), b: s.b })),
  };
};

const un = (s: string): string =>
  s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(\w+));/gi, (m, h, d, n) =>
    h || d
      ? String.fromCodePoint(Math.min(0x10ffff, h ? parseInt(h, 16) : +d))
      : ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" } as Record<string, string>)[n] || m,
  );
/** The lines of a Word file, from the XML inside it. */
export const wordLines = (xml: string): Line[] =>
  [...xml.replace(/<mc:Fallback>[^]*?<\/mc:Fallback>/g, '').matchAll(/<w:p[ >][^]*?<\/w:p>/g)].flatMap(
    ([p]) => {
      const size =
          Math.max(0, ...[...p.matchAll(/<w:sz w:val="(\d+)"/g)].map((m) => +m[1]!)) ||
          (/<w:pStyle w:val="Title"/.test(p) ? 56 : /<w:pStyle w:val="Heading/.test(p) ? 28 : 22),
        list = /<w:numPr>|w:val="List/.test(p) ? '• ' : '';
      const t = [...p.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>|<w:(tab|br|cr)\b[^>]*\/>/g)]
        .map((m) => (m[2] ? (m[2] === 'tab' ? '\t' : '\n') : un(m[1]!)))
        .join('');
      return t.split('\n').map((s) => ({ t: s.trim() ? list + s : '', size }));
    },
  );
