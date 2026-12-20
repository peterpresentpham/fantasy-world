import { DEFAULT_CONFIG } from 'src/configs/map/common';
import { buildNationRoads } from 'src/services/logistics/roads';
import { MapGenerator } from 'src/services/pipeline/MapGenerator';
import { describe, expect, it } from 'vitest';
import { findSettlements, pickCompassSpot, placeMapSymbols } from './mapSymbols';

const { cells, nations, width, height } = new MapGenerator({
  ...DEFAULT_CONFIG,
  seed: 'symbols',
  cellCount: 4000,
}).generate().geopolitics;

describe('map symbols', () => {
  it('are the same for the same world', () => {
    expect(placeMapSymbols(cells, 'a')).toEqual(placeMapSymbols(cells, 'a'));
  });

  it('stay apart from each other and off the water', () => {
    const symbols = placeMapSymbols(cells, 'a');
    expect(symbols.length).toBeGreaterThan(10);
    const water = new Set(
      cells.filter((c) => c.isWater || c.isLake).map((c) => `${c.site[0]},${c.site[1]}`)
    );
    symbols.forEach((symbol, index) => {
      expect(water.has(`${symbol.x},${symbol.y}`)).toBe(false);
      for (const other of symbols.slice(index + 1)) {
        expect(Math.hypot(symbol.x - other.x, symbol.y - other.y)).toBeGreaterThanOrEqual(11);
      }
    });
  });
});

describe('settlements', () => {
  it('are local peaks of population and never a capital or hub', () => {
    const settlements = findSettlements(cells, 'a');
    expect(settlements.length).toBeGreaterThan(0);
    for (const { cellId } of settlements) {
      const cell = cells[cellId];
      expect(cell.isCapital || cell.isEconomicHub || cell.isWater).toBe(false);
      for (const id of cell.neighbors) {
        expect(cells[id].population).toBeLessThanOrEqual(cell.population);
      }
    }
  });
});

describe('roads', () => {
  it('join a capital to a hub over land, cell by cell', () => {
    for (const road of buildNationRoads(cells, nations)) {
      expect(cells[road[0]].isCapital).toBe(true);
      road.forEach((id, index) => {
        expect(cells[id].isWater).toBe(false);
        if (index > 0) expect(cells[road[index - 1]].neighbors).toContain(id);
      });
    }
  });
});

it('keeps the compass inside the map', () => {
  const [x, y] = pickCompassSpot(cells, width, height, 42);
  expect(Math.min(x, y, width - x, height - y)).toBeGreaterThan(42);
});
