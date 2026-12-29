/* Request forms that are ready to use. Each asks only what somebody needs to answer well, and all of it can be changed. */
import { asked, type Ask, type AskKind } from './rules.ts';

export type Ready = {
  k: string;
  /** What the owner sees when choosing. */
  name: string;
  hint: string;
  /** What visitors see. */
  t: string;
  i?: string;
  files?: boolean;
  /** Kinds of work it suits. */
  for: RegExp;
  q: string;
};
const a = (k: AskKind, t: string, need = false, l: string[] = []): Ask => ({ k, t, need, l });

export const READY: Ready[] = [
  {
    k: 'day',
    name: 'A date',
    hint: 'Weddings, shoots, parties. You can hold the day while you talk.',
    t: 'Ask about a date',
    files: true,
    for: /wedding|photo|video|dj|band|music|singer|florist|cater|event|venue|makeup|hair|cake|bak|planner|magician|celebrant|chef/i,
    q: asked([
      a('date', 'Which day is it?', true),
      a('short', 'What is it for?', true),
      a('short', 'Where will it be?'),
      a('num', 'About how many people?'),
      a('long', 'What else should I know?'),
    ]),
  },
  {
    k: 'work',
    name: 'A project',
    hint: 'What they need, by when, and what they can spend.',
    t: 'Start a project',
    files: true,
    for: /design|develop|build|architect|studio|plumb|electric|carpent|paint|roof|garden|landscap|decorat|market|copy|writer|consult|agency|artist|illustrat|tattoo|software|engineer|clean|handy|contractor|tiler|joiner/i,
    q: asked([
      a('long', 'What do you need?', true),
      a('pick', 'When should it start?', true, [
        'As soon as possible',
        'This month',
        'In the next few months',
        'Not sure yet',
      ]),
      a('short', 'Where is it?'),
      a('short', 'What would you like to spend?'),
    ]),
  },
  {
    k: 'brand',
    name: 'A brand deal',
    hint: 'For creators: what to make, how it is used, and the budget.',
    t: 'Work with me',
    files: true,
    for: /influenc|creator|youtub|blog|podcast|stream|model|athlete|tiktok|instagram|presenter|speaker/i,
    q: asked([
      a('short', 'Which brand is it?', true),
      a('pick', 'What should I make?', true, [
        'A post',
        'A short video',
        'A long video',
        'Stories',
        'Something else',
      ]),
      a('pick', 'How will you use it?', true, ['On my channels only', 'In your adverts too', 'Not decided']),
      a('date', 'When should it be online?'),
      a('short', 'What is the budget?', true),
      a('long', 'Tell me about it'),
    ]),
  },
  {
    k: 'table',
    name: 'A table',
    hint: 'Day, time, how many people, and what the kitchen should know.',
    t: 'Ask for a table',
    for: /restaurant|cafe|café|coffee|bar\b|pub\b|bistro|pizz|diner|food|kitchen|brew|wine/i,
    q: asked([
      a('date', 'Which day?', true),
      a('pick', 'What time?', true, ['12:00', '13:00', '14:00', '18:00', '19:00', '20:00', '21:00']),
      a('num', 'How many people?', true),
      a('pick', 'Where would you like to sit?', false, ['Inside', 'Outside', 'No preference']),
      a('long', 'Allergies, a birthday, a wheelchair?'),
    ]),
  },
  {
    k: 'case',
    name: 'A first look at a case',
    hint: 'For law and health. It says clearly that this is not advice.',
    t: 'Tell me what happened',
    i: 'This is not advice, and it does not make you a client or patient yet. Leave out anything very private. In an emergency, call your local emergency number.',
    for: /law|legal|solicitor|attorney|barrister|doctor|clinic|dent|therap|psycholog|physio|nurse|midwi|vet\b|account|advis|health|osteopath|chiropract|dietit|nutrition/i,
    q: asked([
      a('short', 'What is it about, in a few words?', true),
      a('pick', 'How soon do you need help?', true, ['This week', 'This month', 'No rush']),
      a('yes', 'Have you seen anybody else about this?'),
      a('long', 'Anything that helps me prepare?'),
    ]),
  },
  {
    k: 'brief',
    name: 'A brief for a big project',
    hint: 'For studios and agencies: goals, who decides, budget and deadline.',
    t: 'Send us your brief',
    i: 'Six short questions. Add the brief as a PDF if you have one.',
    files: true,
    for: /agency|studio|consultan|production house|branding|architecture firm/i,
    q: asked([
      a('short', 'Which company or organisation is it for?', true),
      a('long', 'What should be different when this is done?', true),
      a('pick', 'What do you need?', true, [
        'Everything, from idea to launch',
        'A plan first',
        'Only the work',
        'Not sure yet',
      ]),
      a('pick', 'What is the budget?', true, [
        'Under 10,000',
        '10,000 to 50,000',
        '50,000 to 150,000',
        'Over 150,000',
        'Not decided',
      ]),
      a('date', 'When must it be ready?'),
      a('short', 'Who decides, and who else is involved?'),
    ]),
  },
  {
    k: 'price',
    name: 'Just my prices',
    hint: 'One question. For people who only want to know what it costs.',
    t: 'Send me your prices',
    for: /./,
    q: asked([a('short', 'What would you like a price for?', true)]),
  },
];
/** The ready forms with the one that suits this work first. */
export const readyFor = (job: string): Ready[] => {
  const best = READY.find((r) => r.k !== 'price' && r.for.test(job));
  return best ? [best, ...READY.filter((r) => r !== best)] : READY;
};
