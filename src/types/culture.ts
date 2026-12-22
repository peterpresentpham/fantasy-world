import { TFaithTheme } from 'src/configs/map/lore';

export type TReligionKind = 'polytheism' | 'monotheism' | 'philosophy' | 'ancestral';

/** An organised faith: founded in a crowded city, spread from cell to cell. */
export type TReligion = {
  id: number;
  name: string;
  kind: TReligionKind;
  deity: string;
  tenet: string;
  holyCellId: number;
  holyCityName: string;
  foundedYear: number;
  /** the faith it split from, for a schism */
  parentId: number | null;
};

/** The old belief of a people, tied to the land it lives on; it never spreads. */
export type TFolkBelief = {
  id: number;
  name: string;
  tenet: string;
  theme: TFaithTheme;
  /** the peoples who keep it */
  ethnicIds: number[];
};

export type TTechField =
  | 'agriculture'
  | 'metallurgy'
  | 'navigation'
  | 'architecture'
  | 'writing'
  | 'military';

/** From `year` on the cell follows `religionId`; -1 means only its folk belief. */
export type TReligionChange = { year: number; religionId: number };

export type TWorldCulture = {
  religions: TReligion[];
  folkBeliefs: TFolkBelief[];
  /** folk belief of each people, by ethnic id */
  folkOfEthnic: Map<number, number>;
  /** per cell, oldest first */
  religionChanges: TReligionChange[][];
  /** years of the technology samples, oldest first */
  techYears: number[];
  /**
   * Technology of every owner (nation or lost realm) at each sample year: for sample i and field
   * f, the level 0–5 is at i × fields + f. NaN while the owner does not exist.
   */
  techLevels: Map<number, Float32Array>;
};

/** What the land of each cell could hold at a time; see services/culture/capacity.ts. */
export type TCapacity = {
  /** connected piece of land of each cell; -1 for water */
  landmass: Int32Array;
  /** landmass of each owner's seat */
  homeMass: Map<number, number>;
  /** for a city of today, the year its nation was founded; NaN for other cells */
  cityFounded: Float64Array;
  /** lost realm whose seat the cell was, by cell id */
  realmSeats: Map<number, { foundedYear: number; fallenYear: number }>;
  /** cells that are a city or a realm's seat, whose capacity changes with the years */
  places: number[];
  /** capacity of every cell in the present year */
  present: Float64Array;
};
