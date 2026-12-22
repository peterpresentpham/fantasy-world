import { EN_MESSAGES } from 'src/configs/i18n/en';
import { COLLAPSE_CAUSES, PRESENT_YEAR } from 'src/configs/map/lore';
import { createRegionalName } from 'src/services/geopolitics/shared/names';
import { createPlaceName } from 'src/services/rendering/mapSymbols';
import { fill } from 'src/services/utils/i18n';
import { createSeededRandom, shuffleSeeded } from 'src/services/utils/math';
import { TCell, TNation } from 'src/types/global';
import { TMessages } from 'src/types/i18n';
import { THistoryEvent, TLostRealm, TOwnerChange, TWar, TWorldHistory } from 'src/types/lore';
import { findMainRival, groupLandByNation, measureSharedBorders, orderByDistance } from './borders';

export const NO_OWNER = -1;

const MIN_REALM_LAND = 60;
/** Living nations stop growing by this year; the wars come after it. */
const LAST_GROWTH_YEAR = 860;
const LAST_WAR_YEAR = 975;
/** Share of a nation's land that can change hands in one war. */
const WAR_ZONE_SHARE = 0.22;
const MIN_WAR_ZONE = 4;
/** Years from the first province breaking away to the fall of the realm's capital. */
const DECLINE_YEARS = { low: 60, high: 110 };

type TRandom = () => number;

function between(random: TRandom, low: number, high: number) {
  return Math.round(low + random() * (high - low));
}

/** Big old realms that rise and fall before most of today's nations exist. */
function createLostRealms(
  cells: TCell[],
  nations: TNation[],
  seed: string,
  random: TRandom,
  changes: TOwnerChange[][]
) {
  const land = cells.filter((cell) => !cell.isWater && !cell.isLake);
  const realms: TLostRealm[] = [];
  /** per realm, its cells from the capital outwards */
  const realmCells: number[][] = [];
  if (land.length < MIN_REALM_LAND) return { realms, realmCells };

  const firstId = Math.max(-1, ...nations.map(({ id }) => id)) + 1;
  const places = shuffleSeeded(land, random);
  const realmCount = nations.length < 4 ? 1 : 2;
  for (let index = 0; index < realmCount; index += 1) {
    // Best of a few places, far from the realm before it
    const previous = realms[0] ? cells[realms[0].capitalCellId].site : null;
    const score = (cell: TCell) =>
      cell.suitability +
      (previous ? Math.hypot(cell.site[0] - previous[0], cell.site[1] - previous[1]) / 400 : 0);
    const candidates = places
      .slice(index * 30, index * 30 + 30)
      .filter((cell) => changes[cell.id].length === 0);
    if (candidates.length === 0) continue;
    const capital = candidates.reduce((best, cell) => (score(cell) > score(best) ? cell : best));

    const size = Math.round(land.length * (0.14 + random() * 0.1));
    const ownCells = orderByDistance(
      cells,
      [capital.id],
      (cell) => !cell.isWater && !cell.isLake && changes[cell.id].length === 0
    ).slice(0, size);
    const foundedYear = between(random, 20, 110) + index * 40;
    const fallenYear = between(random, 380, 470) + index * 30;
    const growth = between(random, 100, 160);
    const id = firstId + index;
    ownCells.forEach((cellId, rank) => {
      const share = rank / ownCells.length;
      changes[cellId].push({ year: foundedYear + Math.round(share * growth), ownerId: id });
    });
    realmCells.push(ownCells);
    realms.push({
      id,
      name: createRegionalName(seed, 'lost-realm', index),
      capitalCellId: capital.id,
      foundedYear,
      fallenYear,
      // drawn with the story of the fall, in createWorldHistory
      cause: 'famine',
    });
  }
  return { realms, realmCells };
}

type TSuccession = { realmId: number; nationId: number; year: number };

/**
 * A realm does not leave empty land behind: it breaks into the nations that hold its land today.
 * Its provinces break away one by one, the farthest first, and the nation that holds the realm's
 * capital today takes it last, in the year the realm falls.
 */
function planSuccessions(
  cells: TCell[],
  realms: TLostRealm[],
  realmCells: number[][],
  random: TRandom,
  changes: TOwnerChange[][]
) {
  /** year a cell leaves its realm, 0 for cells no realm ever held */
  const leaveYears = new Int32Array(cells.length);
  /** id of the realm a cell left, NO_OWNER for the others */
  const realmOf = new Int32Array(cells.length).fill(NO_OWNER);
  const successions: TSuccession[] = [];
  realms.forEach((realm, index) => {
    const groups = new Map<number, { cellIds: number[]; rankSum: number }>();
    realmCells[index].forEach((cellId, rank) => {
      const heir = cells[cellId].nationId ?? NO_OWNER;
      const group = groups.get(heir) ?? { cellIds: [], rankSum: 0 };
      group.cellIds.push(cellId);
      group.rankSum += rank;
      groups.set(heir, group);
    });
    const lastHeir = cells[realm.capitalCellId].nationId ?? NO_OWNER;
    const order = [...groups.entries()]
      .filter(([heir]) => heir !== lastHeir)
      .sort(
        ([idA, a], [idB, b]) =>
          b.rankSum / b.cellIds.length - a.rankSum / a.cellIds.length || idA - idB
      );
    order.push([lastHeir, groups.get(lastHeir) ?? { cellIds: [], rankSum: 0 }]);

    const decline = between(random, DECLINE_YEARS.low, DECLINE_YEARS.high);
    order.forEach(([heir, { cellIds }], step) => {
      const planned =
        order.length === 1
          ? realm.fallenYear
          : realm.fallenYear - decline + Math.round((step / (order.length - 1)) * decline);
      let firstLeave = realm.fallenYear;
      for (const cellId of cellIds) {
        leaveYears[cellId] = Math.min(
          realm.fallenYear,
          Math.max(planned, lastChangeYear(changes[cellId]) + 1)
        );
        realmOf[cellId] = realm.id;
        firstLeave = Math.min(firstLeave, leaveYears[cellId]);
        // Land no nation holds today simply empties
        if (heir === NO_OWNER)
          changes[cellId].push({ year: leaveYears[cellId], ownerId: NO_OWNER });
      }
      if (heir !== NO_OWNER) {
        successions.push({ realmId: realm.id, nationId: heir, year: firstLeave });
      }
    });
  });
  return { leaveYears, realmOf, successions };
}

function lastChangeYear(changes: TOwnerChange[]) {
  return changes.length > 0 ? changes[changes.length - 1].year : 0;
}

/** Each nation spreads from its capital until it holds exactly the land it holds today. */
function growNations(
  cells: TCell[],
  nations: TNation[],
  landByNation: Map<number, number[]>,
  leaveYears: Int32Array,
  realmOf: Int32Array,
  successions: TSuccession[],
  random: TRandom,
  changes: TOwnerChange[][]
) {
  const foundedYears = new Map<number, number>();
  const fullYears = new Map<number, number>();
  /** nations whose capital lay in a realm: nation → realm */
  const bornIn = new Map<number, number>();
  for (const nation of nations) {
    const land = landByNation.get(nation.id);
    if (!land) continue;
    const isOwnLand = (id: number | null): id is number =>
      id !== null && cells[id]?.nationId === nation.id && !cells[id].isWater && !cells[id].isLake;
    const capitalId = isOwnLand(nation.capitalCellId)
      ? nation.capitalCellId
      : land.reduce((best, id) => (cells[id].population > cells[best].population ? id : best));

    const ownSuccessions = successions.filter(({ nationId }) => nationId === nation.id);
    const firstSuccession = Math.min(...ownSuccessions.map(({ year }) => year));
    const ownStart = between(random, 90, 480);
    // A nation born in a realm's land is founded when it breaks away; any other may inherit
    // provinces of a falling realm, so it must exist by then
    const isBornInRealm = leaveYears[capitalId] > 0;
    if (isBornInRealm) bornIn.set(nation.id, realmOf[capitalId]);
    const founded = isBornInRealm ? firstSuccession : Math.min(ownStart, firstSuccession);
    const growthEnd = Math.min(LAST_GROWTH_YEAR, founded + between(random, 190, 340));
    // The walk may cross water, so islands are settled after the coast that faces them
    const order = orderByDistance(cells, [capitalId], () => true).filter(
      (id) => cells[id].nationId === nation.id && !cells[id].isWater && !cells[id].isLake
    );
    let full = founded;
    order.forEach((cellId, rank) => {
      const planned = founded + Math.round((rank / order.length) * (growthEnd - founded));
      const year =
        leaveYears[cellId] > 0
          ? leaveYears[cellId]
          : Math.max(planned, lastChangeYear(changes[cellId]) + 1);
      changes[cellId].push({ year, ownerId: nation.id });
      full = Math.max(full, year);
    });
    foundedYears.set(nation.id, founded);
    fullYears.set(nation.id, full);
  }
  return { foundedYears, fullYears, bornIn };
}

type TWarInput = {
  cells: TCell[];
  nations: TNation[];
  landByNation: Map<number, number[]>;
  foundedYears: Map<number, number>;
  random: TRandom;
  changes: TOwnerChange[][];
};

/**
 * Wars between neighbours. All of them end with today's border: either the attacker is thrown back,
 * or the winner takes land that is still theirs now.
 */
function fightWars({ cells, nations, landByNation, foundedYears, random, changes }: TWarInput) {
  const borders = measureSharedBorders(cells);
  const pairs = new Map<string, [number, number]>();
  for (const { id } of nations) {
    const rival = findMainRival(id, borders);
    if (rival !== null) pairs.set(`${Math.min(id, rival)}:${Math.max(id, rival)}`, [id, rival]);
  }

  const contested = new Uint8Array(cells.length);
  const wars: TWar[] = [];
  for (const [first, second] of pairs.values()) {
    const [attackerId, holderId] = random() < 0.5 ? [first, second] : [second, first];
    const holderLand = landByNation.get(holderId) ?? [];
    const isHolder = (cell: TCell) =>
      cell.nationId === holderId && !cell.isWater && !cell.isLake && !cell.isCapital;
    const front = holderLand.filter(
      (id) =>
        isHolder(cells[id]) &&
        cells[id].neighbors.some(
          (other) =>
            cells[other].nationId === attackerId && !cells[other].isWater && !cells[other].isLake
        )
    );
    const zone = orderByDistance(cells, front, isHolder)
      .slice(0, Math.round(holderLand.length * WAR_ZONE_SHARE))
      .filter((id) => contested[id] === 0);
    if (front.length === 0 || zone.length < MIN_WAR_ZONE) continue;

    const year = between(random, LAST_GROWTH_YEAR + 10, LAST_WAR_YEAR - 30);
    const endYear = year + between(random, 6, 28);
    const isThrownBack = random() < 0.55;
    for (const cellId of zone) {
      contested[cellId] = 1;
      const cellChanges = changes[cellId];
      if (isThrownBack) {
        cellChanges.push({ year, ownerId: attackerId }, { year: endYear, ownerId: holderId });
        continue;
      }
      // The loser held this land first, from the day it was settled. If the loser did not exist yet,
      // the land was the winner's before the loser took it, so no earlier owner is kept longer.
      const settled = cellChanges[cellChanges.length - 1];
      const loserYear = Math.max(settled.year, (foundedYears.get(attackerId) ?? 0) + 1);
      if (loserYear === settled.year) cellChanges.pop();
      cellChanges.push(
        { year: loserYear, ownerId: attackerId },
        { year: endYear, ownerId: holderId }
      );
    }
    wars.push({
      name: '',
      year,
      endYear,
      attackerId: isThrownBack ? attackerId : holderId,
      defenderId: isThrownBack ? holderId : attackerId,
      winnerId: holderId,
    });
  }
  return wars.sort((a, b) => a.year - b.year);
}

/**
 * A history that ends at the map as it is. It only reads the finished world and never changes it, so
 * links and saved worlds stay the same.
 */
export function createWorldHistory(
  cells: TCell[],
  nations: TNation[],
  seed: string,
  t: TMessages = EN_MESSAGES
): TWorldHistory {
  const random = createSeededRandom(`${seed}:history`);
  const changes: TOwnerChange[][] = cells.map(() => []);
  const landByNation = groupLandByNation(cells);
  const nameOf = new Map(nations.map(({ id, name }) => [id, name]));

  const { realms: lostRealms, realmCells } = createLostRealms(
    cells,
    nations,
    seed,
    random,
    changes
  );
  const { leaveYears, realmOf, successions } = planSuccessions(
    cells,
    lostRealms,
    realmCells,
    random,
    changes
  );
  const { foundedYears, fullYears, bornIn } = growNations(
    cells,
    nations,
    landByNation,
    leaveYears,
    realmOf,
    successions,
    random,
    changes
  );
  const wars = fightWars({ cells, nations, landByNation, foundedYears, random, changes });

  const events: THistoryEvent[] = [];
  for (const realm of lostRealms) {
    const capital = createPlaceName(seed, realm.capitalCellId);
    const causeIndex = Math.floor(random() * COLLAPSE_CAUSES.length);
    realm.cause = COLLAPSE_CAUSES[causeIndex];
    const cause = t.lore.collapseCauses[causeIndex];
    const heirId = cells[realm.capitalCellId].nationId;
    const heir = heirId === null ? undefined : nameOf.get(heirId);
    for (const { realmId, nationId, year } of successions) {
      if (realmId !== realm.id || nationId === heirId) continue;
      const name = nameOf.get(nationId);
      events.push(
        bornIn.get(nationId) === realm.id
          ? {
              year: foundedYears.get(nationId) ?? year,
              kind: 'founding',
              title: fill(t.lore.breakAwayTitle, { name: name ?? '', realm: realm.name }),
              text: fill(t.lore.breakAwayText, { realm: realm.name }),
              ownerIds: [nationId, realm.id],
            }
          : {
              year,
              kind: 'expansion',
              title: fill(t.lore.takesLandTitle, { name: name ?? '', realm: realm.name }),
              text: fill(t.lore.takesLandText, { name: name ?? '', realm: realm.name }),
              ownerIds: [nationId, realm.id],
            }
      );
    }
    events.push(
      {
        year: realm.foundedYear,
        kind: 'founding',
        title: fill(t.lore.realmRisesTitle, { realm: realm.name }),
        text: fill(t.lore.realmRisesText, { capital }),
        ownerIds: [realm.id],
      },
      {
        year: realm.fallenYear,
        kind: 'collapse',
        title: fill(t.lore.realmFallsTitle, { realm: realm.name }),
        text: heir
          ? fill(t.lore.realmFallsHeir, { cause, capital, heir })
          : fill(t.lore.realmFallsEmpty, { cause, capital }),
        ownerIds: heirId === null ? [realm.id] : [realm.id, heirId],
      }
    );
  }
  for (const { id, name, capitalCellId } of nations) {
    const year = foundedYears.get(id);
    const full = fullYears.get(id);
    if (year === undefined || full === undefined) continue;
    const seat = capitalCellId === null ? t.lore.hillFort : createPlaceName(seed, capitalCellId);
    const realmId = bornIn.get(id);
    const heirOf = lostRealms.find(
      (realm) => realm.id === realmId && cells[realm.capitalCellId].nationId === id
    );
    // The other nations born in a realm already have their founding event
    if (realmId === undefined || heirOf)
      events.push(
        heirOf
          ? {
              year,
              kind: 'founding',
              title: fill(t.lore.risesFromTitle, { name, realm: heirOf.name }),
              text: fill(t.lore.risesFromText, { realm: heirOf.name, seat }),
              ownerIds: [id],
            }
          : {
              year,
              kind: 'founding',
              title: fill(t.lore.foundedTitle, { name }),
              text: fill(t.lore.foundedText, { seat }),
              ownerIds: [id],
            }
      );
    events.push({
      year: full,
      kind: 'expansion',
      title: fill(t.lore.fullTitle, { name }),
      text: t.lore.fullText,
      ownerIds: [id],
    });
  }
  wars.forEach((war, index) => {
    const battlefield = createRegionalName(seed, 'battlefield', index);
    war.name = fill(t.lore.warNames[Math.floor(random() * t.lore.warNames.length)], {
      place: battlefield,
    });
    const attacker = nameOf.get(war.attackerId);
    const defender = nameOf.get(war.defenderId);
    events.push({
      year: war.year,
      kind: 'war',
      title: `${war.name.charAt(0).toUpperCase()}${war.name.slice(1)}`,
      text:
        war.winnerId === war.defenderId
          ? fill(t.lore.warDefended, {
              attacker: attacker ?? '',
              defender: defender ?? '',
              end: war.endYear,
            })
          : fill(t.lore.warKept, {
              attacker: attacker ?? '',
              defender: defender ?? '',
              end: war.endYear,
            }),
      ownerIds: [war.attackerId, war.defenderId],
    });
  });
  events.sort((a, b) => a.year - b.year || a.title.localeCompare(b.title, 'en'));

  return {
    startYear: 0,
    presentYear: PRESENT_YEAR,
    events,
    lostRealms,
    wars,
    foundedYears,
    ownerChanges: changes,
  };
}

/** Who held each cell in `year`: a nation id, the id of a lost realm, or NO_OWNER. */
export function getOwnersAt(history: TWorldHistory, year: number): Int32Array {
  return Int32Array.from(history.ownerChanges, (changes) => {
    let owner = NO_OWNER;
    for (const change of changes) {
      if (change.year > year) break;
      owner = change.ownerId;
    }
    return owner;
  });
}
