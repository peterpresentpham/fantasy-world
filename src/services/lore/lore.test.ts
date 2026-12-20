import { DEFAULT_CONFIG } from 'src/configs/map/common';
import { PRESENT_YEAR } from 'src/configs/map/lore';
import { MapGenerator } from 'src/services/pipeline/MapGenerator';
import { TCell } from 'src/types/global';
import { describe, expect, it } from 'vitest';
import { createWorldLore } from '.';
import { measureSharedBorders } from './borders';
import { getOwnersAt, NO_OWNER } from './history';

const isLand = (cell: TCell) => !cell.isWater && !cell.isLake;

describe.each(['balanced', 'archipelago'] as const)('lore of a %s world', (topography) => {
  const seed = `lore-${topography}`;
  const mesh = new MapGenerator({
    ...DEFAULT_CONFIG,
    seed,
    topography,
    cellCount: 4000,
  }).generate().geopolitics;
  const lore = createWorldLore(mesh, seed);
  const { history } = lore;
  const land = mesh.cells.filter(isLand);

  it('is the same every time and leaves the world alone', () => {
    const before = JSON.stringify(mesh.cells);
    expect(createWorldLore(mesh, seed)).toEqual(lore);
    expect(JSON.stringify(mesh.cells)).toBe(before);
  });

  it('gives every nation with land a ruler, a faith and a past', () => {
    const owners = new Set(
      land.map((cell) => cell.nationId).filter((id) => id !== null && id >= 0)
    );
    expect([...lore.nations.keys()].sort()).toEqual([...owners].sort());
  });

  it('picks rivals that share a border', () => {
    const borders = measureSharedBorders(mesh.cells);
    for (const [id, { rival }] of lore.nations) {
      const neighbours = borders.get(id);
      if (rival) expect(neighbours?.has(rival.nationId)).toBe(true);
      else expect(neighbours).toBeUndefined();
    }
  });

  it('puts ruins on land', () => {
    expect(lore.ruins.length).toBeGreaterThan(0);
    for (const { cellId } of lore.ruins) expect(isLand(mesh.cells[cellId])).toBe(true);
  });

  it('ends exactly at the present map', () => {
    const owners = getOwnersAt(history, PRESENT_YEAR);
    for (const cell of land) expect(owners[cell.id]).toBe(cell.nationId ?? NO_OWNER);
  });

  it('starts empty and keeps the changes of each cell in order', () => {
    expect(getOwnersAt(history, history.startYear).every((id) => id === NO_OWNER)).toBe(true);
    for (const changes of history.ownerChanges) {
      changes.forEach(({ year }, index) => {
        expect(year).toBeLessThan(PRESENT_YEAR);
        if (index > 0) expect(year).toBeGreaterThanOrEqual(changes[index - 1].year);
      });
    }
  });

  it('never gives land to a nation before it is founded', () => {
    for (const changes of history.ownerChanges) {
      for (const { year, ownerId } of changes) {
        const founded = history.foundedYears.get(ownerId);
        if (founded !== undefined) expect(year).toBeGreaterThanOrEqual(founded);
      }
    }
  });

  it('shows what its events tell', () => {
    for (const realm of history.lostRealms) {
      expect(getOwnersAt(history, realm.fallenYear - 1)[realm.capitalCellId]).toBe(realm.id);
      expect(getOwnersAt(history, realm.fallenYear)).not.toContain(realm.id);
    }
    for (const war of history.wars) {
      const before = getOwnersAt(history, war.endYear - 1);
      const after = getOwnersAt(history, war.endYear);
      const won = after.filter((id, index) => id === war.winnerId && before[index] !== id);
      expect(won.length).toBeGreaterThan(0);
    }
  });
});
