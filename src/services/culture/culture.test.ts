import { EN_MESSAGES } from 'src/configs/i18n/en';
import { VI_MESSAGES } from 'src/configs/i18n/vi';
import { DEFAULT_CONFIG } from 'src/configs/map/common';
import { ERA_COLORS, LEVEL_COLORS, RELIGION, TECH } from 'src/configs/map/culture';
import { createWorldLore } from 'src/services/lore';
import { MapGenerator, createGeneratorState } from 'src/services/pipeline/MapGenerator';
import { describe, expect, it } from 'vitest';
import { createCultureMesh, getCultureNames, getReligionAt, getTechAt } from './cultureMesh';
import { distance } from './religion';
import { advanceTechnology, getEraIndex, TOwnerStats } from './technology';

const seed = 'culture';
const mesh = new MapGenerator(
  { ...DEFAULT_CONFIG, seed, cellCount: 6000 },
  true,
  createGeneratorState()
).generate().geopolitics;
const lore = createWorldLore(mesh, seed);
const { culture, history } = lore;
const present = history.presentYear;
const land = mesh.cells.filter((cell) => !cell.isWater);

describe('faiths of a world', () => {
  it('are the same for the same seed, and only their words change with the language', () => {
    const again = createWorldLore(mesh, seed).culture;
    expect(again.religionChanges).toEqual(culture.religionChanges);
    const vietnamese = createWorldLore(mesh, seed, VI_MESSAGES).culture;
    expect(vietnamese.religionChanges).toEqual(culture.religionChanges);
    expect(vietnamese.religions.map((r) => [r.holyCellId, r.foundedYear, r.kind])).toEqual(
      culture.religions.map((r) => [r.holyCellId, r.foundedYear, r.kind])
    );
    expect(vietnamese.religions[0]?.name).not.toBe(culture.religions[0]?.name);
  });

  it('are founded in the seat of a realm or nation, in the years faiths are founded', () => {
    const seats = new Set([
      ...mesh.nations.map((n) => n.capitalCellId),
      ...history.lostRealms.map((r) => r.capitalCellId),
    ]);
    expect(culture.religions.length).toBeGreaterThan(0);
    expect(culture.religions.length).toBeLessThanOrEqual(RELIGION.maxReligions);
    for (const religion of culture.religions) {
      expect(seats.has(religion.holyCellId)).toBe(true);
      if (religion.parentId !== null) {
        const parent = culture.religions[religion.parentId];
        expect(distance(mesh.cells, religion.holyCellId, parent.holyCellId)).toBeGreaterThanOrEqual(
          RELIGION.schismDistance
        );
        continue;
      }
      expect(religion.foundedYear).toBeGreaterThanOrEqual(RELIGION.firstYear);
      expect(religion.foundedYear).toBeLessThanOrEqual(RELIGION.lastYear);
    }
  });

  it('spread over land only, never before they were founded', () => {
    culture.religionChanges.forEach((changes, cellId) => {
      if (mesh.cells[cellId].isWater) expect(changes).toEqual([]);
      for (let index = 1; index < changes.length; index += 1) {
        expect(changes[index].year).toBeGreaterThanOrEqual(changes[index - 1].year);
      }
      for (const { year, religionId } of changes) {
        expect(year).toBeGreaterThanOrEqual(culture.religions[religionId].foundedYear);
      }
    });
    const followed = new Set(land.map((cell) => getReligionAt(culture, cell.id, present)));
    expect([...followed].some((id) => id >= 0)).toBe(true);
  });

  it('give every people a folk belief of its land', () => {
    for (const ethnic of mesh.ethnics) {
      if (!land.some((cell) => cell.ethnicId === ethnic.id)) continue;
      const beliefId = culture.folkOfEthnic.get(ethnic.id);
      const belief = culture.folkBeliefs.find(({ id }) => id === beliefId);
      expect(belief?.ethnicIds).toContain(ethnic.id);
      expect(EN_MESSAGES.lore.faiths[belief!.theme].map((f) => f.name)).toContain(belief?.name);
    }
  });

  it('tell their founding and every first invention in the history', () => {
    const founded = history.events.filter((e) => e.kind === 'religion');
    expect(founded.length).toBeGreaterThanOrEqual(culture.religions.length);
    const inventions = history.events.filter((e) => e.kind === 'invention');
    expect(inventions.length).toBeGreaterThan(0);
    expect(inventions.length).toBeLessThanOrEqual(6 * TECH.maxLevel);
  });
});

describe('knowledge of a nation', () => {
  it('stays between 0 and 5, and is unknown before the owner exists', () => {
    for (const nation of mesh.nations) {
      const levels = getTechAt(culture, nation.id, present);
      expect(levels).not.toBeNull();
      for (const level of levels!) {
        expect(level).toBeGreaterThanOrEqual(0);
        expect(level).toBeLessThanOrEqual(TECH.maxLevel);
      }
      const founded = history.foundedYears.get(nation.id) ?? 0;
      if (founded > 20) expect(getTechAt(culture, nation.id, founded - 20)).toBeNull();
    }
  });

  const stats = (people: number): TOwnerStats => ({
    people,
    cells: 100,
    coast: 20,
    rough: 20,
    fertile: 50,
    urban: people * 0.08,
    neighbours: new Set(),
  });
  const growth = (people: number) => ({ stats: stats(people), wars: 0, organisedFaith: false });
  const start = new Float32Array(6).fill(1);

  it('grows faster with more people (collective learning)', () => {
    const small = advanceTechnology(start, growth(300_000), [], 0);
    const big = advanceTechnology(start, growth(10_000_000), [], 0);
    for (let field = 0; field < 6; field += 1) expect(big[field]).toBeGreaterThan(small[field]);
  });

  it('learns from a neighbour that knows more', () => {
    const alone = advanceTechnology(start, growth(1_000_000), [], 0);
    const taught = advanceTechnology(start, growth(1_000_000), [new Float32Array(6).fill(3)], 0);
    expect(taught[0] - alone[0]).toBeCloseTo(TECH.diffusion * 2, 5);
  });

  it('forgets when it is tiny or loses many of its people', () => {
    const tiny = advanceTechnology(start, growth(50_000), [], 0);
    expect(tiny[0]).toBeLessThan(start[0]);
    const stricken = advanceTechnology(start, growth(1_000_000), [], TECH.shockShare);
    expect(stricken[0]).toBeLessThan(start[0]);
  });

  it('is named by its era from the average level', () => {
    expect(getEraIndex(new Float32Array(6).fill(0.5))).toBe(0);
    expect(getEraIndex(new Float32Array(6).fill(2.5))).toBe(2);
    expect(getEraIndex(new Float32Array(6).fill(5))).toBe(4);
  });
});

describe('culture map', () => {
  const eras = getCultureNames(EN_MESSAGES.culture, null);

  it('draws each faith as a region named after it', () => {
    const map = createCultureMesh(mesh, culture, 'religion', present, eras);
    map.cells.forEach((cell) => {
      if (cell.isWater) return expect(cell.ethnicId).toBeNull();
      const religionId = getReligionAt(culture, cell.id, present);
      expect(cell.ethnicId).toBe(religionId < 0 ? null : religionId);
    });
    for (const region of map.ethnics) {
      expect(region.name).toBe(culture.religions[region.id].name);
    }
  });

  it('draws the era of each nation, and the folk belief of each people', () => {
    const eraMap = createCultureMesh(mesh, culture, 'technology', present, eras);
    for (const region of eraMap.ethnics) {
      expect(region.name).toBe(eras.eras[region.id]);
      expect(region.color).toBe(ERA_COLORS[region.id]);
    }
    const beliefMap = createCultureMesh(mesh, culture, 'belief', present, eras);
    beliefMap.cells.forEach((cell, id) => {
      const ethnicId = mesh.cells[id].ethnicId;
      if (cell.isWater || ethnicId === null) return;
      const belief = culture.folkBeliefs[cell.ethnicId ?? -1];
      expect(belief?.id).toBe(culture.folkOfEthnic.get(ethnicId));
    });
    for (const region of beliefMap.ethnics) {
      expect(region.name).toBe(culture.folkBeliefs[region.id].name);
    }
  });

  it('draws one field by its levels, named by the invention reached', () => {
    const names = getCultureNames(EN_MESSAGES.culture, 0);
    expect(names.levels[1]).toBe('Level 1: the plough');
    const fieldMap = createCultureMesh(mesh, culture, 'technology', present, names);
    fieldMap.cells.forEach((cell) => {
      if (cell.isWater || cell.nationId === null) return;
      const levels = getTechAt(culture, cell.nationId, present);
      expect(cell.ethnicId).toBe(Math.min(TECH.maxLevel, Math.floor(levels![0])));
    });
    for (const region of fieldMap.ethnics) {
      expect(region.name).toBe(names.levels[region.id]);
      expect(region.color).toBe(LEVEL_COLORS[region.id]);
    }
  });
});
