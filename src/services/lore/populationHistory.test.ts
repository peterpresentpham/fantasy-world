import { EN_MESSAGES } from 'src/configs/i18n/en';
import { COLLAPSE_CAUSES, POPULATION_HISTORY } from 'src/configs/map/lore';
import { TCell, TDelaunayMesh } from 'src/types/global';
import { TCollapseCause, TOwnerChange, TWorldHistory } from 'src/types/lore';
import { describe, expect, it } from 'vitest';
import { NO_OWNER } from './history';
import { createPastMesh } from './pastMesh';
import {
  createPopulationTrend,
  getPopulationFactors,
  getWorldPopulationSeries,
} from './populationHistory';

const PRESENT = 1000;
const REALM = 2;

/** A row of 20 land cells, each touching the next, with 1,000 people each today. */
const cells = Array.from(
  { length: 20 },
  (_, id) =>
    ({
      id,
      isWater: false,
      isRiver: false,
      population: 1000,
      economy: 2000,
      nationId: id < 10 ? 0 : 1,
      neighbors: [id - 1, id + 1].filter((n) => n >= 0 && n < 20),
    }) as TCell
);

/**
 * Cells 0–4 belong to a realm from the year 100; from 400 they pass to nation 0, and the realm
 * falls in 450. Cells 5–9 are settled by nation 0 in 600, cells 10–19 by nation 1 in 300.
 */
function makeHistory(cause: TCollapseCause, wars: TWorldHistory['wars'] = []): TWorldHistory {
  const ownerChanges = cells.map(({ id }): TOwnerChange[] => {
    if (id < 5)
      return [
        { year: 100, ownerId: REALM },
        { year: 400, ownerId: 0 },
      ];
    if (id < 10) return [{ year: 600, ownerId: 0 }];
    return [{ year: 300, ownerId: 1 }];
  });
  return {
    startYear: 0,
    presentYear: PRESENT,
    events: [],
    wars,
    foundedYears: new Map(),
    lostRealms: [
      { id: REALM, name: 'Old', capitalCellId: 0, foundedYear: 100, fallenYear: 450, cause },
    ],
    ownerChanges,
  };
}

const at = (cause: TCollapseCause, year: number, wars?: TWorldHistory['wars']) =>
  getPopulationFactors(createPopulationTrend(cells, makeHistory(cause, wars)), PRESENT, year);

describe('people through history', () => {
  it('has exactly the people of today in the present year', () => {
    expect(Array.from(at('famine', PRESENT))).toEqual(cells.map(() => 1));
  });

  it('starts with scattered tribes and grows once a realm holds the land', () => {
    const early = at('mutiny', 50);
    expect(early[12]).toBeCloseTo(POPULATION_HISTORY.tribal, 2);
    // Settled in 300 and 600: the older land is fuller in 700
    const later = at('mutiny', 700);
    expect(later[12]).toBeGreaterThan(later[7]);
    expect(later[7]).toBeGreaterThan(POPULATION_HISTORY.tribal);
  });

  it('loses people when a realm starts to fall, by the cause of its fall, and recovers', () => {
    // The first province leaves in 400, when the trouble starts
    const before = at('famine', 399)[2];
    const after = at('famine', 400)[2];
    expect(after / before).toBeCloseTo(1 - POPULATION_HISTORY.collapseDrop.famine, 2);
    expect(at('plague', 400)[2]).toBeLessThan(after);
    expect(at('famine', 600)[2]).toBeGreaterThan(before);
  });

  it('lets a plague reach the lands around a fallen realm, and a famine stay inside', () => {
    expect(at('plague', 400)[7] / at('plague', 399)[7]).toBeCloseTo(
      1 - POPULATION_HISTORY.plagueNeighbourDrop,
      2
    );
    expect(at('famine', 400)[7]).toBeCloseTo(at('famine', 399)[7], 2);
  });

  it('hurts the cells near the front of a war, not the far side of the realm', () => {
    const war = { name: 'w', year: 800, endYear: 810, attackerId: 0, defenderId: 1, winnerId: 0 };
    const quiet = at('mutiny', 800);
    const fought = at('mutiny', 800, [war]);
    expect(fought[9] / quiet[9]).toBeCloseTo(1 - POPULATION_HISTORY.warDrop, 2);
    expect(fought[10] / quiet[10]).toBeCloseTo(1 - POPULATION_HISTORY.warDrop, 2);
    expect(fought[19]).toBeCloseTo(quiet[19], 5);
  });

  it('counts a world that grows from its first year to today', () => {
    const trend = createPopulationTrend(cells, makeHistory('civilWar'));
    const [first, last] = getWorldPopulationSeries(
      cells,
      (year) => getPopulationFactors(trend, PRESENT, year),
      [0, PRESENT]
    );
    expect(last).toBe(20_000);
    expect(first).toBeLessThan(last * 0.3);
  });

  it('draws a past year with the people of that year', () => {
    const history = makeHistory('famine');
    const mesh = { cells, nations: [] } as unknown as TDelaunayMesh;
    const past = createPastMesh(
      mesh,
      { history, population: createPopulationTrend(cells, history) },
      700
    );
    expect(past.cells[7].population).toBeLessThan(1000);
    expect(past.cells[7].economy).toBeLessThan(2000);
  });

  it('knows a kind for every story of a fall', () => {
    expect(COLLAPSE_CAUSES).toHaveLength(EN_MESSAGES.lore.collapseCauses.length);
    expect(NO_OWNER).toBeLessThan(0);
  });
});
