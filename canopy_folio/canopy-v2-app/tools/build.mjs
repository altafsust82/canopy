// Joins the V2 profile files into two scripts and one stylesheet: profiles.js (people, networks, addresses), data.js (kinds of
// work) and fonts.css. Run: node tools/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'),
  P = (f) => path.join(root, 'profiles', f),
  R = (f) => fs.readFileSync(P(f), 'utf8');
const kit = R('kit.js').split('\n'),
  at = (s) => {
    const i = kit.findIndex((l) => l.startsWith(s));
    if (i < 0) throw Error('kit.js has no ' + s);
    return i;
  },
  soc = R('icons.js')
    .split('\n')
    .find((l) => l.startsWith('const SOC='));
/* Every design is a full style in src/ now. The sources of the first 255 stay in profiles/ and are not used.
   KEEP: the designs that suit nearly any work. PER: which of them each kind of work gets. */
const KEEP = ['two-tabs', 'small-site', 'cut-steel', 'block-bento'];
const PER = [
  ['cut-steel', 'two-tabs'],
  ['small-site', 'block-bento'],
  ['small-site', 'block-bento'],
  ['small-site', 'two-tabs'],
  ['block-bento', 'two-tabs'],
  ['small-site', 'block-bento'],
  ['two-tabs', 'small-site'],
  ['block-bento', 'two-tabs'],
  ['block-bento', 'two-tabs'],
  ['block-bento', 'small-site'],
  ['block-bento', 'small-site'],
  ['block-bento', 'small-site'],
  ['block-bento', 'two-tabs'],
];
const core = [
  R('people.js'),
  soc,
  R('fv.js'),
  kit[at('const address=')],
  kit.slice(at('const MAIL='), at('const HOURS=')).join('\n'),
].join('\n;');
fs.writeFileSync(
  path.join(root, 'build/profiles.js'),
  `(()=>{${core}\n;window.CanopyProfiles={PEOPLE,FV:window.FV,SOC,address,reachBy};dispatchEvent(new Event("canopy-ready"))})();`,
);
const css = R('base.css'),
  faces = css.match(/@font-face\{[^}]*\}/g);
fs.writeFileSync(
  path.join(root, 'build/fonts.css'),
  faces
    .map((f) => f.replace(/url\(fonts\//g, 'url(../profiles/fonts/').replace(/\}$/, ';font-display:swap}'))
    .join('\n'),
);
const data = JSON.parse(fs.readFileSync(path.join(root, 'data/jobs.json'), 'utf8'));
/* eight services to choose from: the job's own three, then those in services.txt */
const more = new Map(
  fs
    .readFileSync(path.join(root, 'data/services.txt'), 'utf8')
    .split(/\r?\n/)
    .filter((l) => l && l[0] !== '#')
    .map((l) => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1).trim()]),
);
for (const j of data.jobs) {
  const m = more.get(j.name) || '';
  j.offers = [
    ...(m[0] === '=' ? [] : j.services.map((s) => s[0])),
    ...m
      .replace(/^=/, '')
      .split(';')
      .map((s) => s.trim())
      .filter(Boolean),
  ];
}
/* tint: the design whose colours suit this work, also when that design itself is not offered */
for (const j of data.jobs) {
  j.tint = j.looks[0];
  j.looks = [...new Set([...j.looks.filter((l) => KEEP.includes(l)), ...PER[j.group]])].slice(0, 3);
}
fs.writeFileSync(path.join(root, 'build/data.js'), `window.CANOPY=${JSON.stringify(data)};`);
console.log(data.jobs.length, 'jobs');
