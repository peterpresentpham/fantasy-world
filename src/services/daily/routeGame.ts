import { MAX_ROUTE_ATTEMPTS, ROUTE_LENGTH } from 'src/configs/map/daily';
import { findLogisticsRoute, getPathCost } from 'src/services/logistics/routeFinder';
import { findSettlements } from 'src/services/rendering/mapSymbols';
import { TDeterministicMinHeap } from 'src/services/utils/collections';
import { createSeededRandom, shuffleSeeded } from 'src/services/utils/math';
import { TCell } from 'src/types/global';
import { TRouteResult } from 'src/types/daily';

export type TRoutePuzzle = {
  startCellId: number;
  goalCellId: number;
  startName: string;
  goalName: string;
  bestPath: number[];
  bestCost: number;
};

// Roads the player built in the normal route tool must not make the challenge cheaper
const NO_ROADS: ReadonlySet<string> = new Set();
/** Pairs to look at; each costs one route search. */
const MAX_PAIRS = 40;

/**
 * Two towns a fair walk apart. Towns, not capitals or hubs: those are hidden in the other game.
 */
export function pickRoutePuzzle(cells: TCell[], seed: string): TRoutePuzzle | null {
  const random = createSeededRandom(`${seed}:daily:route`);
  const towns = shuffleSeeded(findSettlements(cells, seed), random);
  let fallback: TRoutePuzzle | null = null;
  let tried = 0;
  for (let first = 0; first < towns.length; first += 1) {
    for (let second = first + 1; second < towns.length; second += 1) {
      if (tried >= MAX_PAIRS) return fallback;
      const [start, goal] = [towns[first], towns[second]];
      // Cells are about 8 units wide, so skip pairs that cannot have the right length
      const gap = Math.hypot(start.x - goal.x, start.y - goal.y);
      if (gap < ROUTE_LENGTH.min * 6 || gap > ROUTE_LENGTH.max * 8) continue;
      tried += 1;
      const route = findLogisticsRoute({
        cells,
        startCellId: start.cellId,
        goalCellId: goal.cellId,
        roadEdges: NO_ROADS,
      });
      if (!route) continue;
      const puzzle = {
        startCellId: start.cellId,
        goalCellId: goal.cellId,
        startName: start.name,
        goalName: goal.name,
        bestPath: route.pathCellIds,
        bestCost: getPathCost(cells, route.pathCellIds),
      };
      const length = route.pathCellIds.length;
      if (length >= ROUTE_LENGTH.min && length <= ROUTE_LENGTH.max) return puzzle;
      fallback ??= puzzle;
    }
  }
  return fallback;
}

/**
 * The shortest walk over land between two clicks. It looks at distance only, never at cost, so the
 * player has to know the land to find the cheap way.
 */
export function walkBetween(cells: TCell[], fromId: number, toId: number): number[] | null {
  if (cells[fromId].isWater || cells[toId].isWater) return null;
  const distances = new Map([[fromId, 0]]);
  const previous = new Map<number, number>();
  const done = new Set<number>();
  const frontier = new TDeterministicMinHeap<number>();
  const [goalX, goalY] = cells[toId].site;
  frontier.push(fromId, 0);
  while (frontier.size > 0) {
    const id = frontier.pop() as number;
    if (id === toId) break;
    if (done.has(id)) continue;
    done.add(id);
    const [x, y] = cells[id].site;
    for (const nextId of cells[id].neighbors) {
      const next = cells[nextId];
      if (next.isWater || done.has(nextId)) continue;
      const distance = (distances.get(id) ?? 0) + Math.hypot(next.site[0] - x, next.site[1] - y);
      if (distance >= (distances.get(nextId) ?? Number.POSITIVE_INFINITY)) continue;
      distances.set(nextId, distance);
      previous.set(nextId, id);
      const rest = Math.hypot(next.site[0] - goalX, next.site[1] - goalY);
      frontier.push(nextId, distance + rest);
    }
  }
  if (fromId !== toId && !previous.has(toId)) return null;
  const path = [toId];
  while (path[0] !== fromId) path.unshift(previous.get(path[0]) as number);
  return path;
}

/** The whole path through the stops, or null when one leg has no way over land. */
export function joinStops(cells: TCell[], stops: number[]): number[] | null {
  const path = [stops[0]];
  for (let index = 1; index < stops.length; index += 1) {
    const leg = walkBetween(cells, stops[index - 1], stops[index]);
    if (!leg) return null;
    path.push(...leg.slice(1));
  }
  return path;
}

/** 100 for the cheapest possible route; a route twice as dear gets 50. */
export function scoreRoute(cells: TCell[], path: number[], bestCost: number) {
  const cost = getPathCost(cells, path);
  if (cost <= bestCost + 1e-6) return 100;
  // Never round a worse route up to a perfect score
  return Math.min(99, Math.round((bestCost / cost) * 100));
}

export function addAttempt(result: TRouteResult, percent: number): TRouteResult {
  if (result.finished) return result;
  const attempts = [...result.attempts, percent];
  return { attempts, finished: percent === 100 || attempts.length >= MAX_ROUTE_ATTEMPTS };
}
