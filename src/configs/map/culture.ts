import { TReligionKind, TTechField } from 'src/types/culture';
import { TFaithTheme } from './lore';

/** Years between two steps of the culture simulation, and between two technology samples. */
export const CULTURE_STEP = 10;

export const FAITH_THEMES: readonly TFaithTheme[] = [
  'sea',
  'mountain',
  'desert',
  'forest',
  'cold',
  'plain',
];

export const RELIGION_KINDS: readonly TReligionKind[] = [
  'polytheism',
  'monotheism',
  'philosophy',
  'ancestral',
];

/** The kind of faith a city of each land tends to found. */
export const RELIGION_KIND_OF_THEME: Record<TFaithTheme, TReligionKind> = {
  sea: 'polytheism',
  plain: 'polytheism',
  desert: 'monotheism',
  mountain: 'philosophy',
  forest: 'ancestral',
  cold: 'ancestral',
};

export const RELIGION = {
  /** faiths are founded between these years */
  firstYear: 150,
  lastYear: 850,
  maxFounded: 5,
  /** most faiths a world can hold, schisms included */
  maxReligions: 7,
  /** people within `cityReachKm` of a capital before it can found a faith */
  foundingPeople: 150_000,
  cityReachKm: 40,
  /** chance in a step that a city crowded enough founds a faith */
  foundingChance: 0.06,
  /** chance that the faith is not the usual kind for its land */
  oddKindChance: 0.3,
  /** least distance between two holy cities, in map units (2.5 km each) */
  holyDistance: 220,
  /** how fast a faith walks from cell to cell, in km per year */
  spreadKmPerYear: 4,
  /** chance that a cell takes the faith of one neighbour in a pass */
  spreadChance: 0.35,
  /** a faith held by the realm spreads faster in it, and the realm's faith resists others */
  stateFavour: 2.5,
  stateResistance: 0.3,
  /** a cell with an organised faith gives it up less easily than a folk belief */
  organisedResistance: 0.35,
  /** mountains and deserts slow a faith down */
  roughGround: 0.35,
  /** a faith splits when it holds this share of the land and is this old */
  schismShare: 0.18,
  schismAge: 200,
  /** least distance of the new holy city from the old one, in map units */
  schismDistance: 200,
} as const;

export const TECH_FIELDS: readonly TTechField[] = [
  'agriculture',
  'metallurgy',
  'navigation',
  'architecture',
  'writing',
  'military',
];

export const TECH = {
  maxLevel: 5,
  /** level gained in a step by an average nation of a million people, before the land's bonus */
  rate: 0.035,
  /** share of a neighbour's lead learned in a step */
  diffusion: 0.04,
  /** a nation smaller than this slowly forgets what it knew */
  forgetBelow: 150_000,
  forget: 0.02,
  /** losing this share of its people in a step costs a nation some of its knowledge */
  shockShare: 0.15,
  shockLoss: 0.25,
  /** share of the old realm's knowledge a successor keeps */
  inherited: 0.8,
  /**
   * cell size (km) at which a coastal cell counts as one; finer maps have a smaller share of
   * coastal cells (about with the square root of the cell size), so they count for more
   */
  coastStepKm: 20,
} as const;

/** Era of a nation by its average level: below 1, 2, 3, 4, and from 4 on. */
export const ERA_THRESHOLDS = [1, 2, 3, 4] as const;

/** How knowledge and towns change what the land holds (services/culture/capacity.ts). */
export const CAPACITY = {
  /** each level of agriculture feeds this many more people */
  farming: 0.15,
  /** land away from the home island of its owner: share it holds with no ships, and per level */
  overseasBase: 0.4,
  overseasPerLevel: 0.2,
  overseasMax: 1.2,
  /** a city of today grows to its size over these years after its nation is founded */
  cityGrowthYears: 150,
  cityStart: 0.25,
  /** the seat of a lost realm held this many times its people of today while the realm stood */
  realmSeat: 3,
  /** years the seat takes to empty after the fall */
  realmSeatFade: 60,
  /** capacity the simulation divides by while the final one is not known yet */
  typical: 1.1,
} as const;

/** Colours of the eras and of the levels of one field, from little knowledge to much. */
export const LEVEL_COLORS = [
  '#d9cfae',
  '#e0a030',
  '#d0603a',
  '#a83c6c',
  '#5a4aa8',
  '#1e6f9c',
] as const;
export const ERA_COLORS = LEVEL_COLORS.slice(1);
