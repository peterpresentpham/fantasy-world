import { CAPACITY } from 'src/configs/map/culture';
import { getOwnersAt } from 'src/services/lore/history';
import { getPopulationFactors } from 'src/services/lore/populationHistory';
import { clamp } from 'src/services/utils/math';
import { TCapacity, TWorldCulture } from 'src/types/culture';
import { TCell, TNation } from 'src/types/global';
import { TPopulationTrend, TWorldHistory } from 'src/types/lore';
import { getTechAt } from './cultureMesh';

const AGRICULTURE = 0;
const NAVIGATION = 2;

/** Connected pieces of land, numbered in cell order. */
function findLandmasses(cells: TCell[]): Int32Array {
  const landmass = new Int32Array(cells.length).fill(-1);
  let next = 0;
  for (const start of cells) {
    if (start.isWater || landmass[start.id] >= 0) continue;
    const stack = [start.id];
    landmass[start.id] = next;
    while (stack.length > 0) {
      const id = stack.pop() as number;
      for (const neighborId of cells[id].neighbors) {
        if (cells[neighborId].isWater || landmass[neighborId] >= 0) continue;
        landmass[neighborId] = next;
        stack.push(neighborId);
      }
    }
    next += 1;
  }
  return landmass;
}

/** Everything about the land that does not change with the years; `present` is filled later. */
export function createCapacityModel(
  cells: TCell[],
  nations: TNation[],
  history: TWorldHistory
): TCapacity {
  const landmass = findLandmasses(cells);
  const homeMass = new Map<number, number>();
  for (const nation of nations) {
    if (nation.capitalCellId !== null) homeMass.set(nation.id, landmass[nation.capitalCellId]);
  }
  const realmSeats = new Map<number, { foundedYear: number; fallenYear: number }>();
  for (const realm of history.lostRealms) {
    homeMass.set(realm.id, landmass[realm.capitalCellId]);
    realmSeats.set(realm.capitalCellId, realm);
  }
  const cityFounded = Float64Array.from(cells, (cell) => {
    if (cell.isWater || !(cell.isCapital || cell.isEconomicHub) || cell.nationId === null) {
      return Number.NaN;
    }
    return history.foundedYears.get(cell.nationId) ?? Number.NaN;
  });
  const places = cells
    .filter((cell) => !Number.isNaN(cityFounded[cell.id]) || realmSeats.has(cell.id))
    .map((cell) => cell.id);
  return {
    landmass,
    homeMass,
    cityFounded,
    realmSeats,
    places,
    present: new Float64Array(cells.length).fill(1),
  };
}

/**
 * What the land of a cell could hold in `year`, as a multiple of bare farmland: better farming
 * feeds more people, land across the sea fills up only once ships reach it, a city grows after its
 * nation is founded, and the seat of a lost realm was a crowded city until the fall.
 */
export function getCellCapacity(
  capacity: TCapacity,
  cellId: number,
  owner: number,
  levels: ArrayLike<number> | null,
  year: number
): number {
  return landFactor(capacity, cellId, owner, levels) * placeFactor(capacity, cellId, year);
}

function landFactor(
  capacity: TCapacity,
  cellId: number,
  owner: number,
  levels: ArrayLike<number> | null
) {
  if (owner < 0) return 1;
  const farming = 1 + CAPACITY.farming * (levels?.[AGRICULTURE] ?? 0);
  const home = capacity.homeMass.get(owner);
  if (home === undefined || capacity.landmass[cellId] === home) return farming;
  const ships = levels?.[NAVIGATION] ?? 0;
  const reach = CAPACITY.overseasBase + CAPACITY.overseasPerLevel * ships;
  return farming * Math.min(CAPACITY.overseasMax, reach);
}

/** Growth of a city, or the crowding of a realm's seat; 1 for any other cell. */
function placeFactor(capacity: TCapacity, cellId: number, year: number) {
  let value = 1;
  const founded = capacity.cityFounded[cellId];
  if (!Number.isNaN(founded)) {
    value *= clamp((year - founded) / CAPACITY.cityGrowthYears, CAPACITY.cityStart, 1);
  }
  const seat = capacity.realmSeats.get(cellId);
  if (seat && year >= seat.foundedYear) {
    const fade = year < seat.fallenYear ? 1 : 1 - (year - seat.fallenYear) / CAPACITY.realmSeatFade;
    value *= 1 + (CAPACITY.realmSeat - 1) * Math.max(0, fade);
  }
  return value;
}

/**
 * Capacity of every cell, the same as `getCellCapacity` cell by cell, but quick: the farming and
 * ships of each owner are read once, and only cities and seats are looked at for their growth.
 */
export function fillCapacities(
  capacity: TCapacity,
  owners: Int32Array,
  levelsOf: (owner: number) => ArrayLike<number> | null,
  year: number,
  out: Float64Array
): Float64Array {
  const farmingOf = new Map<number, number>();
  const overseasOf = new Map<number, number>();
  for (let id = 0; id < owners.length; id += 1) {
    const owner = owners[id];
    if (owner < 0) {
      out[id] = 1;
      continue;
    }
    let farming = farmingOf.get(owner);
    if (farming === undefined) {
      const levels = levelsOf(owner);
      farming = 1 + CAPACITY.farming * (levels?.[AGRICULTURE] ?? 0);
      const reach = CAPACITY.overseasBase + CAPACITY.overseasPerLevel * (levels?.[NAVIGATION] ?? 0);
      farmingOf.set(owner, farming);
      overseasOf.set(owner, Math.min(CAPACITY.overseasMax, reach));
    }
    const home = capacity.homeMass.get(owner);
    const abroad = home !== undefined && capacity.landmass[id] !== home;
    out[id] = abroad ? farming * (overseasOf.get(owner) as number) : farming;
  }
  for (const id of capacity.places) out[id] *= placeFactor(capacity, id, year);
  return out;
}

/** Capacity of every cell in `year`, with the owners and knowledge of that year. */
export function getCapacities(
  capacity: TCapacity,
  history: TWorldHistory,
  culture: TWorldCulture,
  year: number
): Float64Array {
  const owners = getOwnersAt(history, year);
  const levelsOf = (owner: number) => getTechAt(culture, owner, year);
  return fillCapacities(capacity, owners, levelsOf, year, new Float64Array(owners.length));
}

type TPeopleLore = {
  history: TWorldHistory;
  population: TPopulationTrend;
  culture: TWorldCulture;
  capacity: TCapacity;
};

/**
 * Share of today's people each cell had in `year`: the growth and shocks of history, times what
 * the land could hold then over what it holds today. Exactly 1 in the present year.
 */
export function getPeopleFactors(lore: TPeopleLore, year: number): Float64Array {
  const { presentYear } = lore.history;
  const factors = getPopulationFactors(lore.population, presentYear, year);
  if (year >= presentYear) return factors;
  const then = getCapacities(lore.capacity, lore.history, lore.culture, year);
  for (let id = 0; id < factors.length; id += 1) {
    factors[id] *= then[id] / lore.capacity.present[id];
  }
  return factors;
}
