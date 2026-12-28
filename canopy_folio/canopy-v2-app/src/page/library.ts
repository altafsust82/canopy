/* What tools/build.mjs makes: the kinds of work, the sample people and the networks.
   The server hands them over once, when it starts. */

export type Job = {
  name: string;
  /** Other words people type for it. */
  also: string;
  group: number;
  kind?: Kind;
  /** The sample person of the example page, the face to show, and which of their photos fits. */
  person?: string;
  face?: string;
  photo?: number | null;
  button: string;
  line: string;
  services: [name: string, words: string][];
  /** Everything this work may offer, the likely ones first. */
  offers: string[];
  looks: string[];
  /** The design whose colours suit this work. */
  tint?: string;
  opening?: string;
};
export type Kind = 'person' | 'business' | 'both';
export type Offer = { t: string; d: string; p: string; i: string };

/** Somebody on a page: a sample person, or the owner. */
export type Someone = {
  id: string;
  /** Name, work, place, one line, words on the button. */
  n: string;
  r: string;
  p: string;
  l: string;
  c: string;
  face: string;
  off: Offer[];
  /** Photos with their captions, and facts with their names. */
  g: [string, string][];
  f: [string, string][];
  reach?: { phone?: string; email?: string };
  real?: number;
  audio?: unknown;
};
export type Network = { id: string; n: string; u: string; d: string };
export type Profiles = {
  PEOPLE: Someone[];
  /** Colours, corners and lettering of every design ever made, by name. */
  FV: Record<string, string[]>;
  SOC: Network[];
  address: (network: Network, typed: string) => string;
  reachBy: (way: string, typed: string) => string;
};

declare global {
  var CANOPY: { groups: string[]; jobs: Job[] };
  var CanopyProfiles: Profiles;
}

export const jobs = (): Job[] => CANOPY.jobs;
export const job = (name: string): Job | undefined => CANOPY.jobs.find((j) => j.name === name);
export const profiles = (): Profiles => CanopyProfiles;
export const network = (id: string): Network | undefined => CanopyProfiles.SOC.find((s) => s.id === id);
