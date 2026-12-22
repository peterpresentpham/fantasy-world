import { ERA_THRESHOLDS, TECH, TECH_FIELDS } from 'src/configs/map/culture';
import { TCell } from 'src/types/global';

export const FIELD_COUNT = TECH_FIELDS.length;

/** What an owner (nation or realm) has to work with in one step. */
export type TOwnerStats = {
  people: number;
  cells: number;
  /** coastal cells, weighted so the share does not depend on the detail of the map */
  coast: number;
  rough: number;
  fertile: number;
  /** people in its capital and trade hubs */
  urban: number;
  neighbours: Set<number>;
};

const FERTILE = new Set(['plain', 'grassland', 'temperate_forest', 'savanna']);

/** People, land and neighbours of every owner, from who holds each cell now. */
export function createOwnerMeasure(cells: TCell[], stepKm: number) {
  // What never changes about a cell, worked out once
  const coastWeight = Math.sqrt(TECH.coastStepKm / Math.max(1, stepKm));
  const coast = Float32Array.from(cells, (cell) =>
    cell.neighbors.some((id) => cells[id].isWater && !cells[id].isLake) ? coastWeight : 0
  );
  const rough = Uint8Array.from(cells, (c) =>
    c.landform === 'mountain' || c.landform === 'hills' ? 1 : 0
  );
  const fertile = Uint8Array.from(cells, (c) => (FERTILE.has(c.biome) || c.isRiver ? 1 : 0));
  const urban = Uint8Array.from(cells, (c) => (c.isCapital || c.isEconomicHub ? 1 : 0));
  return (owners: Int32Array, people: Float64Array): Map<number, TOwnerStats> => {
    const stats = new Map<number, TOwnerStats>();
    for (const cell of cells) {
      const owner = owners[cell.id];
      if (cell.isWater || owner < 0) continue;
      let entry = stats.get(owner);
      if (!entry) {
        entry = {
          people: 0,
          cells: 0,
          coast: 0,
          rough: 0,
          fertile: 0,
          urban: 0,
          neighbours: new Set(),
        };
        stats.set(owner, entry);
      }
      const id = cell.id;
      entry.people += people[id];
      entry.cells += 1;
      entry.coast += coast[id];
      entry.rough += rough[id];
      entry.fertile += fertile[id];
      if (urban[id]) entry.urban += people[id];
      for (const neighborId of cell.neighbors) {
        const other = owners[neighborId];
        if (other >= 0 && other !== owner) entry.neighbours.add(other);
      }
    }
    return stats;
  };
}

type TGrowth = {
  stats: TOwnerStats;
  /** wars it has fought so far */
  wars: number;
  /** its court holds an organised faith */
  organisedFaith: boolean;
};

/** How well an owner's land and towns suit each field, about 1 for an average one. */
function affinities({ stats, wars, organisedFaith }: TGrowth, levels: Float32Array) {
  const share = (value: number) => value / Math.max(1, stats.cells);
  const urban = stats.urban / Math.max(1, stats.people);
  return [
    0.5 + 1.5 * share(stats.fertile),
    0.4 + 2 * share(stats.rough),
    0.15 + 2.5 * Math.min(1, share(stats.coast)),
    0.5 + 6 * urban,
    0.4 + 5 * urban + (organisedFaith ? 0.5 : 0),
    0.5 + 0.1 * Math.min(wars, 8) + 0.1 * levels[1],
  ];
}

/**
 * One step of an owner's knowledge: more people, towns and the right land learn faster (collective
 * learning), neighbours pass on what they know, and a small or stricken nation forgets.
 */
export function advanceTechnology(
  levels: Float32Array,
  growth: TGrowth,
  neighbourLevels: Float32Array[],
  lostShare: number
): Float32Array {
  const { people } = growth.stats;
  const scale = Math.log10(Math.max(people, 1e4) / 1e4) / 2;
  const fit = affinities(growth, levels);
  const next = new Float32Array(FIELD_COUNT);
  for (let field = 0; field < FIELD_COUNT; field += 1) {
    const level = levels[field];
    let gain = TECH.rate * scale * fit[field] * (1 - level / TECH.maxLevel);
    const lead = Math.max(0, ...neighbourLevels.map((other) => other[field] - level));
    gain += TECH.diffusion * lead;
    if (people < TECH.forgetBelow) gain -= TECH.forget;
    if (lostShare >= TECH.shockShare) gain -= TECH.shockLoss;
    next[field] = Math.min(TECH.maxLevel, Math.max(0, level + gain));
  }
  return next;
}

/** Index of the era of an owner, from its average level. */
export function getEraIndex(levels: ArrayLike<number>): number {
  let sum = 0;
  for (let field = 0; field < FIELD_COUNT; field += 1) sum += levels[field];
  const average = sum / FIELD_COUNT;
  const index = ERA_THRESHOLDS.findIndex((threshold) => average < threshold);
  return index < 0 ? ERA_THRESHOLDS.length : index;
}
