import { TCapacity, TWorldCulture } from './culture';

export type THistoryEventKind =
  | 'founding'
  | 'expansion'
  | 'war'
  | 'collapse'
  | 'religion'
  | 'invention';

export type THistoryEvent = {
  year: number;
  kind: THistoryEventKind;
  title: string;
  text: string;
  /** owners taking part: nation ids, or ids of lost realms */
  ownerIds: number[];
};

/** Why a realm fell, in the order of `collapseCauses` in the texts. */
export type TCollapseCause = 'famine' | 'civilWar' | 'plague' | 'riverShift' | 'mutiny';

/** A realm that fell before the present. Its id continues after the nation ids. */
export type TLostRealm = {
  id: number;
  name: string;
  capitalCellId: number;
  foundedYear: number;
  fallenYear: number;
  cause: TCollapseCause;
};

export type TWar = {
  name: string;
  year: number;
  endYear: number;
  attackerId: number;
  defenderId: number;
  winnerId: number;
};

/** From `year` on the cell belongs to `ownerId`; NO_OWNER means nobody. */
export type TOwnerChange = { year: number; ownerId: number };

export type TWorldHistory = {
  startYear: number;
  presentYear: number;
  events: THistoryEvent[];
  lostRealms: TLostRealm[];
  wars: TWar[];
  foundedYears: Map<number, number>;
  /** per cell, oldest first */
  ownerChanges: TOwnerChange[][];
};

/** A blow to the people of a cell: `drop` of them are gone in `year`, back over `recovery` years. */
export type TPopulationShock = { year: number; drop: number; recovery: number };

/** How the people of each cell grew and suffered; see services/lore/populationHistory.ts. */
export type TPopulationTrend = {
  /** year each cell was first held by a realm or nation; Infinity if never */
  settledYears: Float64Array;
  /** per cell, in no order */
  shocks: TPopulationShock[][];
  /** the unscaled trend of each cell in the present year, which the trend is divided by */
  presentLevels: Float64Array;
};

export type TNationLore = {
  nationId: number;
  capitalName: string;
  ruler: { title: string; name: string; epithet: string };
  religion: { name: string; deity: string; tenet: string };
  rival: { nationId: number; name: string; reason: string } | null;
  foundedYear: number;
  legend: string;
  ruins: TRuin[];
};

/** Where a faith was founded, drawn on the religion map. */
export type THolySite = { cellId: number; color: string };

export type TRuin = {
  cellId: number;
  name: string;
  story: string;
  /** the nation whose land it stands on today */
  nationId: number | null;
};

export type TWorldLore = {
  nations: Map<number, TNationLore>;
  ruins: TRuin[];
  history: TWorldHistory;
  population: TPopulationTrend;
  culture: TWorldCulture;
  /** what the land held through the years, with the farming and ships of each owner */
  capacity: TCapacity;
};
