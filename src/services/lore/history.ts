import { COLLAPSE_CAUSES, PRESENT_YEAR } from 'src/configs/map/lore';
import { createRegionalName } from 'src/services/geopolitics/shared/names';
import { createPlaceName } from 'src/services/rendering/mapSymbols';
import { createSeededRandom, shuffleSeeded } from 'src/services/utils/math';
import { TCell, TNation } from 'src/types/global';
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
  if (land.length < MIN_REALM_LAND) return realms;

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
    const realmCells = orderByDistance(
      cells,
      [capital.id],
      (cell) => !cell.isWater && !cell.isLake && changes[cell.id].length === 0
    ).slice(0, size);
    const foundedYear = between(random, 20, 110) + index * 40;
    const fallenYear = between(random, 300, 420) + index * 30;
    const growth = between(random, 100, 160);
    const id = firstId + index;
    realmCells.forEach((cellId, rank) => {
      const share = rank / realmCells.length;
      changes[cellId].push(
        { year: foundedYear + Math.round(share * growth), ownerId: id },
        // The far provinces break away first, the capital falls last
        { year: fallenYear - Math.round(share * 40), ownerId: NO_OWNER }
      );
    });
    realms.push({
      id,
      name: createRegionalName(seed, 'lost-realm', index),
      capitalCellId: capital.id,
      foundedYear,
      fallenYear,
    });
  }
  return realms;
}

function lastChangeYear(changes: TOwnerChange[]) {
  return changes.length > 0 ? changes[changes.length - 1].year : 0;
}

/** Each nation spreads from its capital until it holds exactly the land it holds today. */
function growNations(
  cells: TCell[],
  nations: TNation[],
  landByNation: Map<number, number[]>,
  random: TRandom,
  changes: TOwnerChange[][]
) {
  const foundedYears = new Map<number, number>();
  const fullYears = new Map<number, number>();
  for (const nation of nations) {
    const land = landByNation.get(nation.id);
    if (!land) continue;
    const isOwnLand = (id: number | null): id is number =>
      id !== null && cells[id]?.nationId === nation.id && !cells[id].isWater && !cells[id].isLake;
    const capitalId = isOwnLand(nation.capitalCellId)
      ? nation.capitalCellId
      : land.reduce((best, id) => (cells[id].population > cells[best].population ? id : best));

    const earliest = lastChangeYear(changes[capitalId]);
    const founded = earliest > 0 ? earliest + between(random, 5, 70) : between(random, 90, 480);
    const full = Math.min(LAST_GROWTH_YEAR, founded + between(random, 190, 340));
    // The walk may cross water, so islands are settled after the coast that faces them
    const order = orderByDistance(cells, [capitalId], () => true).filter(
      (id) => cells[id].nationId === nation.id && !cells[id].isWater && !cells[id].isLake
    );
    order.forEach((cellId, rank) => {
      const planned = founded + Math.round((rank / order.length) * (full - founded));
      const year = Math.max(planned, lastChangeYear(changes[cellId]) + 1);
      changes[cellId].push({ year, ownerId: nation.id });
    });
    foundedYears.set(nation.id, founded);
    fullYears.set(nation.id, full);
  }
  return { foundedYears, fullYears };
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
      // The loser held this land first, from the day it was settled
      const settled = cellChanges[cellChanges.length - 1];
      const loserYear = Math.max(settled.year, (foundedYears.get(attackerId) ?? 0) + 1);
      cellChanges.pop();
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

const WAR_NAMES = ['the War of {}', 'the {} Campaign', 'the Siege of {}', 'the {} Uprising'];

/**
 * A history that ends at the map as it is. It only reads the finished world and never changes it, so
 * links and saved worlds stay the same.
 */
export function createWorldHistory(
  cells: TCell[],
  nations: TNation[],
  seed: string
): TWorldHistory {
  const random = createSeededRandom(`${seed}:history`);
  const changes: TOwnerChange[][] = cells.map(() => []);
  const landByNation = groupLandByNation(cells);
  const nameOf = new Map(nations.map(({ id, name }) => [id, name]));

  const lostRealms = createLostRealms(cells, nations, seed, random, changes);
  const { foundedYears, fullYears } = growNations(cells, nations, landByNation, random, changes);
  const wars = fightWars({ cells, nations, landByNation, foundedYears, random, changes });

  const events: THistoryEvent[] = [];
  for (const realm of lostRealms) {
    const capital = createPlaceName(seed, realm.capitalCellId);
    const cause = COLLAPSE_CAUSES[Math.floor(random() * COLLAPSE_CAUSES.length)];
    events.push(
      {
        year: realm.foundedYear,
        kind: 'founding',
        title: `The realm of ${realm.name} rises`,
        text: `The first great realm of these lands is ruled from ${capital}.`,
        ownerIds: [realm.id],
      },
      {
        year: realm.fallenYear,
        kind: 'collapse',
        title: `${realm.name} falls`,
        text: `The realm collapses ${cause}. ${capital} is left to the ravens.`,
        ownerIds: [realm.id],
      }
    );
  }
  for (const { id, name, capitalCellId } of nations) {
    const year = foundedYears.get(id);
    const full = fullYears.get(id);
    if (year === undefined || full === undefined) continue;
    const seat = capitalCellId === null ? 'a hill fort' : createPlaceName(seed, capitalCellId);
    events.push(
      {
        year,
        kind: 'founding',
        title: `${name} is founded`,
        text: `Settlers raise the first walls of ${seat} and crown a ruler of their own.`,
        ownerIds: [id],
      },
      {
        year: full,
        kind: 'expansion',
        title: `${name} reaches its full size`,
        text: 'Its riders meet no more empty land. From here on, growth means war.',
        ownerIds: [id],
      }
    );
  }
  wars.forEach((war, index) => {
    const battlefield = createRegionalName(seed, 'battlefield', index);
    war.name = WAR_NAMES[Math.floor(random() * WAR_NAMES.length)].replace('{}', battlefield);
    const attacker = nameOf.get(war.attackerId);
    const defender = nameOf.get(war.defenderId);
    events.push({
      year: war.year,
      kind: 'war',
      title: `${war.name.charAt(0).toUpperCase()}${war.name.slice(1)}`,
      text:
        war.winnerId === war.defenderId
          ? `${attacker} overruns the marches of ${defender}. By ${war.endYear} it is driven back.`
          : `${attacker} marches on ${defender} and by ${war.endYear} keeps the land it took.`,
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
