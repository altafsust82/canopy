/* Which three looks somebody sees first for their work. The rest wait behind "More". */
import type { Job } from './library.ts';

type Three = [string, string, string];

export const FOOD = /restaurant|café|tea house|pizza|chef|coffee/i;
const PAPER = /graphic|brand|packaging|illustrat|sign painter|animator|creative director|design studio/i;
const TRADES = /mechanic|car detailer|taxi|phone repair|it support|home inspector|dog walker/i;
const ART =
  /potter|jeweller|candle|furniture|^artist|florist|gallery|curator|exhibition|studio|fashion designer|creative director|^model$|tattoo|tailor/i;
const STAGE = /film|video|podcaster|streamer|music|voice actor|comedy|photo studio/i;

/** A page that was brought over can say how it feels, and that style then comes first. */
const FEEL: Record<string, Three> = {
  art: ['linen', 'wall', 'cubist'],
  care: ['clinic', 'photo', 'wall'],
  tech: ['photo', 'cubist', 'cinema'],
  lux: ['cinema', 'wall', 'linen'],
  tap: ['cards', 'deck', 'photo'],
};
const feels = (feel = ''): Three | undefined => (Object.hasOwn(FEEL, feel) ? FEEL[feel] : undefined);

/* the drawn style made for this work */
const MADE: [RegExp, string][] = [
  [
    /novelist|poet|^(author|writer|storyteller|bookshop|book club|copywriter|resume writer)$/i,
    'first-edition',
  ],
  [
    /carpent|handyman|roofer|joiner|^(electrician|emergency plumber|locksmith|kitchen fitter|plasterer|house painter|flooring installer|glazier|solar installer|security installer|builder|chimney sweep|mover)$/i,
    'pegboard',
  ],
  [
    /therapist|counsell?or|psycholog|meditation|mindful|^(yoga teacher|pilates teacher|acupuncturist|doula|osteopath)$/i,
    'river-stones',
  ],
  [/^(art gallery|artist|curator|exhibition.*|art advisor|sculptor)$/i, 'white-room'],
  [
    /^(graphic designer|brand designer|branding studio|design studio|architecture studio|typographer)$/i,
    'swiss-poster',
  ],
  [/lectur|professor|research|academ|historian|^(translator|language teacher|writer|author)$/i, 'parchment'],
  [
    /^(guitar teacher|drum teacher|band|music producer|singer-songwriter|recording studio|sound engineer)$/i,
    'tube-amp',
  ],
  [
    /^(running coach|running club|personal trainer|football coach|basketball coach|boxing coach|crossfit.*|gym)$/i,
    'neon-lime',
  ],
  [
    /weld|metalwork|blacksmith|^(mechanic|bike mechanic|car detailer|fence builder|concrete finisher|appliance repairer|ev charger installer)$/i,
    'cut-steel',
  ],
  [/tutor|^(virtual assistant|charity|driving instructor|book club)$/i, 'two-tabs'],
  [
    /^((basketball|football|tennis|running|golf) coach|personal trainer|running club|cycling club|podcaster|streamer|fitness creator)$/i,
    'block-bento',
  ],
  [
    /^(portrait photographer|fashion photographer|photo studio|personal stylist|model|creative director|wig maker|voice actor|fashion creator)$/i,
    'small-site',
  ],
  [/plumb|heating|boiler|drain|^(bathroom fitter|air conditioning technician|pool cleaner)$/i, 'pipe-run'],
  [
    /^(it support|web developer|app developer|coding teacher|ai consultant|.*software.*|.*programmer)$/i,
    'terminal',
  ],
  [/^(ux designer|web designer|product designer|social media manager|phone repair)$/i, 'home-screen'],
  [/^(babysitter|nanny|daycare|storyteller|children[’']s entertainer|.*nursery.*|toy shop)$/i, 'pop-up-book'],
  [/^(videographer|filmmaker|video editor|film studio)$/i, 'film-strip'],
  [/nail|lash|^(brow artist|beautician|beauty creator)$/i, 'black-varnish'],
  [
    /^(clothing shop|bookshop|sign painter|tailor|locksmith|dog groomer|gift shop|antiques?.*)$/i,
    'painted-sign',
  ],
  [/grocer|farm|fruit|vegetable|market stall|^(butcher|meal prep cook)$/i, 'veg-crate'],
  [
    /^(accountant|bookkeeper|tax preparer|financial planner|copywriter|resume writer|book club|writer|author)$/i,
    'ledger-lines',
  ],
  [/comic|cartoon|^(illustrator|animator|comedian|comedy club)$/i, 'panel-grid'],
  [/^(florist|plant shop|gardener|dietitian|acupuncturist|doula|midwife|home organiser)$/i, 'leafy-gate'],
  [
    /^(event planner|wedding dj|bartender|caterer|mc and host|balloon decorator|children|magician|singer|violinist|pianist)/i,
    'string-lights',
  ],
  [
    /^(running club|cycling club|comedy club|band|dj|comedian|boxing coach|basketball coach|football coach|martial arts teacher|hiking guide|bike mechanic|tattoo artist)$/i,
    'gig-poster',
  ],
  [
    /^(wedding planner|getting married|lawyer|family lawyer|wills and estates lawyer|notary public|bridal makeup artist|wedding photographer)$/i,
    'wax-seal',
  ],
  [/^(café owner|coffee cart|tea house|baker|cake maker)$/i, 'coffee-counter'],
  [/^(food truck|ice cream shop|pizza shop|meal prep cook|butcher)$/i, 'food-truck'],
  [
    /^(immigration lawyer|tenant lawyer|.* consultant|recruiter|real estate agent|property manager|keynote speaker|career coach|virtual assistant|.* broker|translator|accountant|bookkeeper|tax preparer|financial planner)$/i,
    'name-badge',
  ],
  [
    /^(architect|architecture studio|interior design(er| studio)|bricklayer|builder|private chef|restaurant|tour guide)$/i,
    'arch-keystone',
  ],
  [
    /^(potter|tiler|ceramics studio|candle maker|furniture maker|jeweller|clothing shop|bookshop|art teacher|upholsterer)$/i,
    'tile-flip',
  ],
  [
    /(tutor|teacher|creator|coach|trainer|influencer|youtuber|stylist|hair|barber|graphic designer|brand designer)/i,
    'grid-portrait',
  ],
];
/* for these it comes second */
const SECOND =
  /gardener|bricklayer|builder|tiler|upholsterer|bike mechanic|midwife|restaurant|photographer|tattoo|chef|makeup|singer|pianist|violinist|designer|creator|coach|trainer|influencer|stylist|hair|barber|youtuber|dietitian|acupuncturist/i;

/* People whose work is pictures meet the two swipe styles first, in turn: one job opens with Full bleed, the next with Deck. */
const PICS: string[] =
  'photographer,portrait photographer,wedding photographer,newborn photographer,food photographer,property photographer,fashion photographer,videographer,hairdresser,curly hair specialist,hair braider,hair colourist,barber,nail technician,makeup artist,bridal makeup artist,brow artist,henna artist,tattoo artist,personal stylist,tailor,illustrator,interior designer,florist,cake maker,potter,jeweller,artist,ceramics studio,art gallery,content creator,influencer,fashion creator,beauty creator,food creator,travel creator,fitness creator,home and craft creator,youtuber,model,fashion designer'.split(
    ',',
  );

/* the groups in data/jobs.json */
const G = { building: 0, garden: 1, health: 3, fitness: 4, words: 7, parties: 8, food: 9, creators: 12 };

const suited = (name: string, job?: Job): Three => {
  const g = job ? job.group : -1;
  const own = (job?.looks || ['two-tabs'])[0]!;
  if (FOOD.test(name)) return ['menu', 'photo', own];
  if (g === G.health) return ['clinic', 'photo', own];
  if (PAPER.test(name)) return ['wall', 'cubist', 'cinema'];
  if (/^artist$|art teacher/i.test(name)) return ['linen', 'wall', 'cinema'];
  if (g === G.food) return ['photo', 'menu', own];
  const outdoors = g === G.garden && !/organiser|upholster/i.test(name);
  if (g === G.building || outdoors || TRADES.test(name)) return ['trade', 'photo', own];
  const party = g === G.parties && !/planner|caterer|florist|balloon/i.test(name);
  if (STAGE.test(name) || party) return ['cinema', 'photo', 'wall'];
  if (ART.test(name) || g === G.words) return ['wall', 'cinema', 'photo'];
  if (g === G.creators || g === G.fitness) return ['photo', 'cinema', 'wall'];
  return ['photo', 'wall', own];
};

export const first = (name: string, job?: Job, feel?: string): string[] => {
  const felt = feels(feel);
  if (felt) return felt;
  let looks: string[] = suited(name, job);
  const made = MADE.find(([work]) => work.test(name))?.[1];
  if (made) {
    const [a, b] = looks.filter((x) => x !== made) as [string, string];
    looks = SECOND.test(name) ? [a, made, b] : [made, a, b];
  }
  const i = PICS.indexOf(String(name).toLowerCase());
  return i < 0 ? looks : [i % 2 ? 'deck' : 'cards', looks[0]!, looks[1]!];
};
