import { POPULATION_HISTORY } from 'src/configs/map/lore';
import { smoothStep } from 'src/services/utils/math';
import { TCell } from 'src/types/global';
import { TPopulationShock, TPopulationTrend, TWorldHistory } from 'src/types/lore';
import { getOwnersAt, NO_OWNER } from './history';

/** Cells within `reach` steps of `from` over land, `from` not included. */
function cellsAround(cells: TCell[], from: Set<number>, reach: number): number[] {
  const seen = new Set(from);
  let frontier = [...from];
  const found: number[] = [];
  for (let step = 0; step < reach && frontier.length > 0; step += 1) {
    const next: number[] = [];
    for (const id of frontier) {
      for (const neighborId of cells[id].neighbors) {
        if (seen.has(neighborId) || cells[neighborId].isWater) continue;
        seen.add(neighborId);
        next.push(neighborId);
        found.push(neighborId);
      }
    }
    frontier = next;
  }
  return found;
}

function collapseShocks(cells: TCell[], history: TWorldHistory, shocks: TPopulationShock[][]) {
  const rules = POPULATION_HISTORY;
  for (const realm of history.lostRealms) {
    const held = new Set<number>();
    // The trouble starts when the first province breaks away
    let year = realm.fallenYear;
    history.ownerChanges.forEach((changes, cellId) => {
      const index = changes.findIndex(({ ownerId }) => ownerId === realm.id);
      if (index < 0) return;
      held.add(cellId);
      const left = changes[index + 1]?.year;
      if (left !== undefined) year = Math.min(year, left);
    });
    const drop = rules.collapseDrop[realm.cause];
    const recovery = rules.collapseRecovery;
    for (const cellId of held) {
      const extra =
        realm.cause === 'riverShift' && cells[cellId].isRiver ? rules.riverShiftExtra : 0;
      shocks[cellId].push({ year, drop: drop + extra, recovery });
    }
    if (realm.cause !== 'plague') continue;
    for (const cellId of cellsAround(cells, held, rules.plagueReach)) {
      shocks[cellId].push({ year, drop: rules.plagueNeighbourDrop, recovery });
    }
  }
}

function warShocks(cells: TCell[], history: TWorldHistory, shocks: TPopulationShock[][]) {
  const { warReach, warDrop, warRecovery } = POPULATION_HISTORY;
  for (const war of history.wars) {
    const owners = getOwnersAt(history, war.year);
    const sides = [war.attackerId, war.defenderId];
    const front = new Set<number>();
    for (const [side, enemy] of [sides, [...sides].reverse()]) {
      const enemyLand = new Set<number>();
      owners.forEach((owner, cellId) => owner === enemy && enemyLand.add(cellId));
      for (const cellId of cellsAround(cells, enemyLand, warReach)) {
        if (owners[cellId] === side) front.add(cellId);
      }
    }
    for (const cellId of front) {
      shocks[cellId].push({ year: war.year, drop: warDrop, recovery: warRecovery });
    }
  }
}

/** Unscaled trend of a cell in `year`: growth since it was settled, less the shocks so far. */
function levelAt(settledYear: number, shocks: TPopulationShock[], year: number, present: number) {
  const { tribal } = POPULATION_HISTORY;
  const grown =
    year < settledYear
      ? tribal
      : tribal + (1 - tribal) * smoothStep((year - settledYear) / (present - settledYear || 1));
  let level = grown;
  for (const { year: hit, drop, recovery } of shocks) {
    if (year < hit) continue;
    level *= 1 - Math.min(0.95, drop) * Math.max(0, 1 - (year - hit) / recovery);
  }
  return level;
}

/**
 * How the people of every cell changed through history: few tribes before a realm holds the land,
 * growth once it is settled, losses when a realm falls (by the cause of its fall) and on the front
 * of a war. Scaled so that the present year has exactly the people of today's map.
 */
export function createPopulationTrend(cells: TCell[], history: TWorldHistory): TPopulationTrend {
  const settledYears = Float64Array.from(history.ownerChanges, (changes) => {
    const first = changes.find(({ ownerId }) => ownerId !== NO_OWNER);
    return first ? first.year : Infinity;
  });
  const shocks: TPopulationShock[][] = cells.map(() => []);
  collapseShocks(cells, history, shocks);
  warShocks(cells, history, shocks);
  const presentLevels = Float64Array.from(cells, (_, id) =>
    levelAt(settledYears[id], shocks[id], history.presentYear, history.presentYear)
  );
  return { settledYears, shocks, presentLevels };
}

/** Share of today's people each cell had in `year` (1 in the present). */
export function getPopulationFactors(
  trend: TPopulationTrend,
  presentYear: number,
  year: number
): Float64Array {
  const { presentLevels, settledYears, shocks } = trend;
  const factors = new Float64Array(presentLevels.length).fill(1);
  if (year >= presentYear) return factors;
  for (let id = 0; id < factors.length; id += 1) {
    const presentLevel = presentLevels[id];
    if (presentLevel > 0) {
      factors[id] = levelAt(settledYears[id], shocks[id], year, presentYear) / presentLevel;
    }
  }
  return factors;
}

/** People in the world in each of `years`. */
export function getWorldPopulationSeries(
  cells: TCell[],
  factorsAt: (year: number) => Float64Array,
  years: number[]
): number[] {
  return years.map((year) => {
    const factors = factorsAt(year);
    let total = 0;
    for (const cell of cells) if (!cell.isWater) total += cell.population * factors[cell.id];
    return Math.round(total);
  });
}
