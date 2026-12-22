import { RELIGION, RELIGION_KIND_OF_THEME, RELIGION_KINDS } from 'src/configs/map/culture';
import { RULER_ENDS, RULER_STARTS } from 'src/configs/map/lore';
import { createRegionalName } from 'src/services/geopolitics/shared/names';
import { createPlaceName } from 'src/services/rendering/mapSymbols';
import { fill } from 'src/services/utils/i18n';
import { TCell } from 'src/types/global';
import { TMessages } from 'src/types/i18n';
import { TFolkBelief, TReligion, TReligionChange } from 'src/types/culture';

const pick = <T>(items: readonly T[], random: () => number) =>
  items[Math.floor(random() * items.length)];

/** Cells within `reach` steps of `start` over land, `start` included. */
export function cellsWithin(cells: TCell[], start: number, reach: number): number[] {
  const seen = new Set([start]);
  let frontier = [start];
  for (let step = 0; step < reach; step += 1) {
    const next: number[] = [];
    for (const id of frontier) {
      for (const neighborId of cells[id].neighbors) {
        if (seen.has(neighborId) || cells[neighborId].isWater) continue;
        seen.add(neighborId);
        next.push(neighborId);
      }
    }
    frontier = next;
  }
  return [...seen];
}

export function distance(cells: TCell[], a: number, b: number) {
  const [ax, ay] = cells[a].site;
  const [bx, by] = cells[b].site;
  return Math.hypot(ax - bx, ay - by);
}

/** What the religion simulation keeps between steps. */
export type TReligionState = {
  religions: TReligion[];
  /** religion of each cell now; -1 for folk belief only */
  current: Int32Array;
  changes: TReligionChange[][];
  /** religions that already split once */
  split: Set<number>;
};

export function setReligion(
  state: TReligionState,
  cellId: number,
  religionId: number,
  year: number
) {
  if (state.current[cellId] === religionId) return;
  state.current[cellId] = religionId;
  const changes = state.changes[cellId];
  if (changes.at(-1)?.year === year) changes.pop();
  changes.push({ year, religionId });
}

type TFounding = {
  cells: TCell[];
  cellId: number;
  year: number;
  folk: TFolkBelief | undefined;
  parent: TReligion | null;
  seed: string;
  random: () => number;
  t: TMessages;
};

/** A new faith with its holy city at `cellId`, which takes it at once with the cells around. */
export function foundReligion(state: TReligionState, founding: TFounding): TReligion {
  const { cells, cellId, year, folk, parent, seed, random, t } = founding;
  const id = state.religions.length;
  const usual = parent?.kind ?? (folk ? RELIGION_KIND_OF_THEME[folk.theme] : 'polytheism');
  const kind = random() < RELIGION.oddKindChance && !parent ? pick(RELIGION_KINDS, random) : usual;
  const religion: TReligion = {
    id,
    name: fill(t.culture.names[kind], { root: createRegionalName(seed, 'religion', id) }),
    kind,
    deity: `${pick(RULER_STARTS, random)}${pick(RULER_ENDS, random)}`,
    tenet: pick(t.culture.tenets[kind], random),
    holyCellId: cellId,
    holyCityName: createPlaceName(seed, cellId),
    foundedYear: year,
    parentId: parent?.id ?? null,
  };
  state.religions.push(religion);
  for (const id of cellsWithin(cells, cellId, 1)) setReligion(state, id, religion.id, year);
  return religion;
}

type TSpread = {
  cells: TCell[];
  owners: Int32Array;
  people: Float64Array;
  /** faith of each realm's court */
  stateFaith: Map<number, number>;
  random: () => number;
  year: number;
};

function isRough(cell: TCell) {
  return (
    cell.landform === 'mountain' || cell.biome === 'desert_hot' || cell.biome === 'desert_cold'
  );
}

/**
 * One pass of faiths walking from cell to cell. A crowded neighbour converts more easily; a faith
 * held by the realm's court spreads faster in it and holds out longer against others; an organised
 * faith gives way less easily than a folk belief.
 */
export function spreadReligions(state: TReligionState, spread: TSpread) {
  const { cells, owners, people, stateFaith, random, year } = spread;
  const before = state.current.slice();
  for (const cell of cells) {
    if (cell.isWater) continue;
    const mine = before[cell.id];
    const court = stateFaith.get(owners[cell.id]) ?? -1;
    for (const neighborId of cell.neighbors) {
      const theirs = before[neighborId];
      if (theirs < 0 || theirs === mine || cells[neighborId].isWater) continue;
      const pull = (2 * people[neighborId]) / (people[neighborId] + people[cell.id] + 1);
      let chance = RELIGION.spreadChance * Math.min(1.6, pull);
      if (isRough(cell)) chance *= RELIGION.roughGround;
      if (court === theirs) chance *= RELIGION.stateFavour;
      if (mine >= 0) chance *= RELIGION.organisedResistance;
      if (mine >= 0 && court === mine) chance *= RELIGION.stateResistance;
      if (random() < chance) {
        setReligion(state, cell.id, theirs, year);
        break;
      }
    }
  }
}

/** Splits `religion` at a far city: the cells nearer to the new holy city than the old follow it. */
export function splitReligion(
  state: TReligionState,
  cells: TCell[],
  religion: TReligion,
  founding: Omit<TFounding, 'parent' | 'cells'>
): TReligion {
  const offshoot = foundReligion(state, { ...founding, cells, parent: religion });
  state.split.add(religion.id);
  state.split.add(offshoot.id);
  state.current.forEach((religionId, cellId) => {
    if (religionId !== religion.id) return;
    const toNew = distance(cells, cellId, offshoot.holyCellId);
    if (toNew < distance(cells, cellId, religion.holyCellId)) {
      setReligion(state, cellId, offshoot.id, founding.year);
    }
  });
  return offshoot;
}
