export type THistoryEventKind = 'founding' | 'expansion' | 'war' | 'collapse';

export type THistoryEvent = {
  year: number;
  kind: THistoryEventKind;
  title: string;
  text: string;
  /** owners taking part: nation ids, or ids of lost realms */
  ownerIds: number[];
};

/** A realm that fell before the present. Its id continues after the nation ids. */
export type TLostRealm = {
  id: number;
  name: string;
  capitalCellId: number;
  foundedYear: number;
  fallenYear: number;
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
};
