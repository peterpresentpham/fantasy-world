import { DEFAULT_CONFIG } from 'src/configs/map/common';
import { DEMOGRAPHY, KM_PER_UNIT } from 'src/configs/map/demography';
import { MapGenerator, createGeneratorState } from 'src/services/pipeline/MapGenerator';
import { TCell, TGenerationConfig } from 'src/types/global';
import { describe, expect, it } from 'vitest';
import { buildDemography, cellAreaKm2, ruralDensity } from './demography';
import { buildGeopolitics } from './index';

const generate = (overrides: Partial<TGenerationConfig> = {}) =>
  new MapGenerator(
    { ...DEFAULT_CONFIG, seed: 'demography', cellCount: 6000, ...overrides },
    true,
    createGeneratorState()
  ).generate();

const stages = generate();
// The same world one step earlier: borders drawn on settlement scores, people not yet counted
const scored = buildGeopolitics({
  mesh: stages.population,
  seed: 'demography',
  nationCount: DEFAULT_CONFIG.nationCount,
});
const people = buildDemography(scored, 'demography');
const land = stages.geopolitics.cells.filter((cell) => !cell.isWater);
const total = (cells: TCell[]) => cells.reduce((sum, cell) => sum + cell.population, 0);

function cell(overrides: Partial<TCell>): TCell {
  return {
    id: 0,
    neighbors: [],
    isRiver: false,
    isLake: false,
    temperature: 0.58,
    precipitation: 0.52,
    biome: 'plain',
    landform: 'plain',
    ...overrides,
  } as TCell;
}

describe('people per km²', () => {
  it('the cells cover the whole map, in km²', () => {
    const area = stages.geopolitics.cells.reduce((sum, c) => sum + cellAreaKm2(c), 0);
    const expected = DEFAULT_CONFIG.width * DEFAULT_CONFIG.height * KM_PER_UNIT ** 2;
    expect(area / expected).toBeGreaterThan(0.99);
    expect(area / expected).toBeLessThan(1.01);
  });

  it('a farmed plain feeds about a hundred times a hot desert, and a river makes an oasis', () => {
    const plain = ruralDensity(cell({}), [], 1);
    const desert = ruralDensity(cell({ biome: 'desert_hot', landform: 'plain' }), [], 1);
    expect(plain).toBeGreaterThan(30);
    expect(plain / desert).toBeGreaterThan(50);
    expect(plain / desert).toBeLessThan(200);
    const oasis = ruralDensity(cell({ biome: 'desert_hot', isRiver: true }), [], 1);
    expect(oasis).toBeGreaterThanOrEqual(DEMOGRAPHY.oasisDensity);
  });
});

describe('population of a world', () => {
  it('counts people without moving a border, a capital or a people', () => {
    const pick = (c: TCell) => [c.nationId, c.provinceId, c.ethnicId, c.isCapital, c.isEconomicHub];
    expect(people.cells.map(pick)).toEqual(scored.cells.map(pick));
    expect(people.cells.map((c) => c.population)).toEqual(
      stages.geopolitics.cells.map((c) => c.population)
    );
  });

  it('lands between 10 and 100 million people on a map the size of Europe', () => {
    expect(total(land)).toBeGreaterThan(10_000_000);
    expect(total(land)).toBeLessThan(100_000_000);
  });

  it('gives the biggest nation millions of people', () => {
    const byNation = new Map<number, number>();
    for (const c of land) {
      if (c.nationId !== null)
        byNation.set(c.nationId, (byNation.get(c.nationId) ?? 0) + c.population);
    }
    expect(Math.max(...byNation.values())).toBeGreaterThan(3_000_000);
  });

  it('puts its cities above the farmland, never above a pre-industrial capital', () => {
    const capital = land.find((c) => c.isCapital);
    const median = land.map((c) => c.population).sort((a, b) => a - b)[land.length >> 1];
    expect(capital?.population).toBeGreaterThan(median * 10);
    for (const c of land) {
      expect(c.population).toBeLessThanOrEqual(
        DEMOGRAPHY.urban.max + cellAreaKm2(c) * 45 * 1.5 * 2.5 * 1.15
      );
    }
  });

  it('keeps the output per person of each cell', () => {
    let checked = 0;
    for (const c of people.cells) {
      const before = scored.cells[c.id];
      if (c.isWater || before.population < 100 || c.population < 10_000) continue;
      expect(c.economy / c.population).toBeCloseTo(before.economy / before.population, 1);
      checked += 1;
    }
    expect(checked).toBeGreaterThan(50);
  });

  it('barely depends on the detail of the map', () => {
    const coarse = generate({ cellCount: 3000 }).geopolitics.cells.filter((c) => !c.isWater);
    // Counted per km², not per cell. What is left comes from the terrain itself: a coarser map
    // classifies more of its land as settled plain (before, half the cells meant ~1/3 the people)
    expect(total(coarse) / total(land)).toBeGreaterThan(0.7);
    expect(total(coarse) / total(land)).toBeLessThan(1.5);
  });
});
