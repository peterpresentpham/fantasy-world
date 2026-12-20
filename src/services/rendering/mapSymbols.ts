import { createRegionalName } from 'src/services/geopolitics/shared/names';
import { createSeededRandom, shuffleSeeded } from 'src/services/utils/math';
import { TCell, TPoint } from 'src/types/global';

export type TSymbolKind = 'mountain' | 'volcano' | 'hill' | 'pine' | 'tree' | 'dune';

export type TMapSymbol = {
  kind: TSymbolKind;
  x: number;
  y: number;
  size: number;
  /** 0..1, small differences between symbols of one kind */
  variant: number;
};

export type TSettlement = { cellId: number; x: number; y: number; name: string; isTown: boolean };

/** Distance to keep around a symbol, and its size, in world units. */
const SYMBOL_SPACING: Record<TSymbolKind, { gap: number; size: number }> = {
  mountain: { gap: 18, size: 11 },
  volcano: { gap: 20, size: 12 },
  hill: { gap: 20, size: 7 },
  pine: { gap: 11, size: 7 },
  tree: { gap: 11, size: 6.5 },
  dune: { gap: 22, size: 7 },
};
const CITY_GAP = 11;
const SETTLEMENT_GAP = 13;
/** Share of the settlements, biggest first, that count as towns. */
const TOWN_SHARE = 0.3;

/** Remembers placed points in a coarse grid, so "is anything close?" looks at a few of them only. */
class TPointGrid {
  private readonly buckets = new Map<string, { x: number; y: number; gap: number }[]>();

  constructor(private readonly size: number) {}

  add(x: number, y: number, gap: number) {
    const key = `${Math.floor(x / this.size)},${Math.floor(y / this.size)}`;
    const bucket = this.buckets.get(key);
    if (bucket) bucket.push({ x, y, gap });
    else this.buckets.set(key, [{ x, y, gap }]);
  }

  isFree(x: number, y: number, gap: number) {
    const column = Math.floor(x / this.size);
    const row = Math.floor(y / this.size);
    for (let dx = -1; dx <= 1; dx += 1) {
      for (let dy = -1; dy <= 1; dy += 1) {
        for (const other of this.buckets.get(`${column + dx},${row + dy}`) ?? []) {
          if (Math.hypot(other.x - x, other.y - y) < Math.max(gap, other.gap)) return false;
        }
      }
    }
    return true;
  }
}

function getSymbolKind(cell: TCell, cells: TCell[]): TSymbolKind | null {
  if (cell.landform === 'volcanic_field') return 'volcano';
  if (cell.landform === 'mountain') {
    // Only the heart of a range gets a peak; its fringe becomes hills
    const isRange = cell.neighbors.every(
      (id) => cells[id].landform === 'mountain' || cells[id].landform === 'volcanic_field'
    );
    return isRange ? 'mountain' : 'hill';
  }
  if (cell.biome === 'boreal_forest') return 'pine';
  if (cell.biome === 'temperate_forest' || cell.biome === 'tropical_forest') return 'tree';
  if (cell.landform === 'hills') return 'hill';
  if (cell.biome === 'desert_hot' || cell.biome === 'desert_cold') return 'dune';
  return null;
}

/**
 * Picks where the hand-drawn symbols go: spread out, never on water, the shore or a city, and the
 * same for the same world. Mountains choose first because they say most about the land.
 */
export function placeMapSymbols(cells: TCell[], seed: string): TMapSymbol[] {
  const random = createSeededRandom(`${seed}:map-symbols`);
  const grid = new TPointGrid(24);
  const candidates: { cell: TCell; kind: TSymbolKind }[] = [];
  for (const cell of cells) {
    if (cell.isCapital || cell.isEconomicHub) grid.add(cell.site[0], cell.site[1], CITY_GAP);
    if (cell.isWater || cell.isLake) continue;
    const kind = getSymbolKind(cell, cells);
    const isShore = cell.neighbors.some((id) => cells[id].isWater || cells[id].isLake);
    if (kind && !isShore) candidates.push({ cell, kind });
  }

  const rank: Record<TSymbolKind, number> = {
    volcano: 0,
    mountain: 1,
    hill: 2,
    pine: 3,
    tree: 3,
    dune: 4,
  };
  const order = shuffleSeeded(candidates, random).sort((a, b) => rank[a.kind] - rank[b.kind]);
  const symbols: TMapSymbol[] = [];
  for (const { cell, kind } of order) {
    const { gap, size } = SYMBOL_SPACING[kind];
    const [x, y] = cell.site;
    if (!grid.isFree(x, y, gap)) continue;
    grid.add(x, y, gap);
    const variant = random();
    symbols.push({ kind, x, y, size: size * (0.85 + variant * 0.35), variant });
  }
  // From back to front, so a lower symbol covers the foot of the one behind it
  return symbols.sort((a, b) => a.y - b.y);
}

/** Cities, towns and villages are places no neighbouring cell out-populates. */
export function findSettlements(cells: TCell[], seed: string): TSettlement[] {
  const peaks = cells.filter(
    (cell) =>
      !cell.isWater &&
      !cell.isLake &&
      !cell.isCapital &&
      !cell.isEconomicHub &&
      cell.population > 0 &&
      cell.neighbors.every((id) => cells[id].population <= cell.population)
  );
  peaks.sort((a, b) => b.population - a.population || a.id - b.id);

  const grid = new TPointGrid(16);
  for (const cell of cells) {
    if (cell.isCapital || cell.isEconomicHub) grid.add(cell.site[0], cell.site[1], SETTLEMENT_GAP);
  }
  const chosen = peaks.filter(({ site: [x, y] }) => {
    if (!grid.isFree(x, y, SETTLEMENT_GAP)) return false;
    grid.add(x, y, SETTLEMENT_GAP);
    return true;
  });
  const townCount = Math.ceil(chosen.length * TOWN_SHARE);
  return chosen.map((cell, index) => ({
    cellId: cell.id,
    x: cell.site[0],
    y: cell.site[1],
    name: createPlaceName(seed, cell.id),
    isTown: index < townCount,
  }));
}

/** The name of a city, town or village. */
export function createPlaceName(seed: string, cellId: number) {
  return createRegionalName(seed, 'place', cellId);
}

/** The corner with the least land, where the compass hides nothing. */
export function pickCompassSpot(
  cells: TCell[],
  width: number,
  height: number,
  radius: number
): TPoint {
  const inset = radius + 34;
  const corners: TPoint[] = [
    [width - inset, height - inset],
    [inset, height - inset],
    [width - inset, inset],
    [inset, inset],
  ];
  let best = corners[0];
  let bestLand = Number.POSITIVE_INFINITY;
  for (const corner of corners) {
    const land = cells.filter(
      ({ isWater, site }) =>
        !isWater && Math.hypot(site[0] - corner[0], site[1] - corner[1]) < radius * 1.25
    ).length;
    if (land < bestLand) {
      best = corner;
      bestLand = land;
    }
  }
  return best;
}
