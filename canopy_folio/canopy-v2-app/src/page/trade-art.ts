/* Trade: a colour pair and a drawing for each kind of work. */

export type Paint = { back: string; accent: string; drawing: string };

const PAINT: [work: RegExp, back: string, accent: string, drawing: string][] = [
  [/plumb|heat|bath|drain|appliance|air cond/i, '#063a40', '#ff6a1f', 'pipes'],
  [/electric|ev charger|solar|security|it support|phone/i, '#10235a', '#ffc929', 'bolt'],
  [/garden|landscap|tree|lawn|plant|fence/i, '#12382a', '#ffd54a', 'leaf'],
  [/clean|wash|pool|laundry|pest|junk|gutter/i, '#0a3a66', '#7fe0ff', 'bubble'],
  [/paint|plaster|upholster|floor|tile|carpet/i, '#43143f', '#ff9ab8', 'brush'],
  [/mechanic|car|taxi|mover|bike|driv/i, '#1c2027', '#ff5a3c', 'wheel'],
  [/roof|chimney|carpent|kitchen|furniture|home/i, '#4a1a16', '#ffb648', 'roof'],
  [/brick|build|concrete|weld|glaz|handy|lock/i, '#23262b', '#ff8a2b', 'brick'],
];
/* the pairs for the hues an owner can pick */
const PICKED: Record<string, [back: string, accent: string]> = {
  berry: ['#4a0d2b', '#ff9ab8'],
  plum: ['#3b1240', '#ffb3e6'],
  indigo: ['#221d5c', '#ffc929'],
  blue: ['#0d2c5c', '#ffb648'],
  teal: ['#063a40', '#ff6a1f'],
  forest: ['#12382a', '#ffd54a'],
  amber: ['#4a2408', '#ffb25c'],
  ink: ['#1c1a1e', '#ff5a3c'],
};

export const paint = (work: string, picked = ''): Paint => {
  const [, back, accent, drawing] = PAINT.find((p) => p[0].test(work)) || [
    0,
    '#25304f',
    '#ffb25c',
    'quarter',
  ];
  const own = Object.hasOwn(PICKED, picked) ? PICKED[picked] : undefined;
  return own ? { back: own[0], accent: own[1], drawing } : { back, accent, drawing };
};

export const TRADE_ART: Record<string, string> = {
  pipes:
    '<g fill="none" stroke="var(--a)" stroke-width="27"><path d="M-20 62H92a34 34 0 0 1 34 34v52a34 34 0 0 0 34 34H410"/><path d="M196-20v54a34 34 0 0 0 34 34h42a34 34 0 0 1 34 34v170"/><path d="M-20 214h54a30 30 0 0 1 30 30v40M356-20v120a30 30 0 0 0 30 30h30"/></g>',
  bolt: '<g fill="none" stroke="var(--a)" stroke-width="9" opacity=".5"><path d="M-10 60H70l34 34h40M400 50h-84l-30 30M-10 190h92l26-26M400 196h-66l-44-44"/></g><g fill="var(--a)"><path d="M236-14L118 142h70l-34 128 142-164h-72l48-120z"/><circle cx="70" cy="60" r="13"/><circle cx="316" cy="50" r="13"/><circle cx="82" cy="190" r="13"/><circle cx="334" cy="196" r="13"/></g>',
  leaf:
    '<g transform="translate(195 262)">' +
    [-78, -52, -26, 0, 26, 52, 78]
      .map(
        (a, i) =>
          `<path transform="rotate(${a})" d="M0-14C54-84 50-170 0-236C-50-170-54-84 0-14Z" fill="var(--a)" opacity="${i % 2 ? 0.55 : 1}"/>`,
      )
      .join('') +
    '</g>',
  bubble:
    '<g fill="var(--a)"><circle cx="86" cy="150" r="70"/><circle cx="322" cy="78" r="52" opacity=".55"/></g><g fill="none" stroke="var(--a)" stroke-width="15"><circle cx="216" cy="86" r="50"/><circle cx="262" cy="206" r="36"/><circle cx="364" cy="188" r="24"/><circle cx="150" cy="22" r="19"/></g>',
  brush:
    '<g fill="none" stroke="var(--a)" stroke-width="42" stroke-linecap="round"><path d="M-10 196L170 16"/><path d="M58 236L268 26" opacity=".55"/><path d="M160 238L330 68"/><path d="M262 240L400 102" opacity=".55"/></g>',
  wheel:
    '<g fill="none" stroke="var(--a)"><circle cx="262" cy="136" r="102" stroke-width="30"/><circle cx="262" cy="136" r="40" stroke-width="16"/><path d="M262 96V40M262 176v56M222 136h-56M302 136h56" stroke-width="14"/><path d="M-10 222h70M-10 176h110M-10 130h60" stroke-width="16" stroke-linecap="round" opacity=".6"/></g>',
  roof: '<g fill="none" stroke="var(--a)" stroke-width="26" stroke-linejoin="round" stroke-linecap="round"><path d="M-10 146L195-4 400 146"/><path d="M-10 212L195 62 400 212" opacity=".7"/><path d="M-10 278L195 128 400 278" opacity=".42"/></g>',
  brick:
    '<g fill="var(--a)">' +
    [0, 1, 2, 3, 4]
      .map((r) =>
        [0, 1, 2, 3, 4]
          .map(
            (c) =>
              `<rect x="${c * 104 - (r % 2 ? 72 : 20)}" y="${r * 50 + 4}" width="94" height="40" rx="9" opacity="${[1, 0.55, 0.8][(r * 2 + c) % 3]}"/>`,
          )
          .join(''),
      )
      .join('') +
    '</g>',
  quarter:
    '<g fill="var(--a)">' +
    [0, 1, 2, 3]
      .map((c) =>
        [0, 1, 2]
          .map(
            (r) =>
              `<path transform="translate(${c * 98} ${r * 88 - 4}) rotate(${((c + r) % 2) * 180} 49 44)" d="M0 0h88a88 88 0 0 1-88 88z" opacity="${[1, 0.5, 0.76][(c + r * 2) % 3]}"/>`,
          )
          .join(''),
      )
      .join('') +
    '</g>',
};
