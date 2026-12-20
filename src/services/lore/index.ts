import {
  EPITHETS,
  FAITHS,
  RIVAL_REASONS,
  RUIN_PLACES,
  RUIN_STORIES,
  RULER_ENDS,
  RULER_STARTS,
  RULER_TITLES,
  TFaithTheme,
} from 'src/configs/map/lore';
import { createRegionalName } from 'src/services/geopolitics/shared/names';
import { createPlaceName } from 'src/services/rendering/mapSymbols';
import { createSeededRandom, shuffleSeeded } from 'src/services/utils/math';
import { TCell, TMesh, TNation } from 'src/types/global';
import { TNationLore, TRuin, TWorldHistory, TWorldLore } from 'src/types/lore';
import { findMainRival, groupLandByNation, measureSharedBorders } from './borders';
import { createWorldHistory } from './history';

/** Lonely ruins beside the capitals of lost realms, and how far apart they stay. */
const LONELY_RUINS = 6;
const RUIN_GAP = 90;

function pick<T>(items: readonly T[], random: () => number): T {
  return items[Math.floor(random() * items.length)];
}

/** People believe in what surrounds them. */
function findFaithTheme(land: TCell[], cells: TCell[]): TFaithTheme {
  const share = (test: (cell: TCell) => boolean) => land.filter(test).length / land.length;
  const scores: [TFaithTheme, number][] = [
    ['sea', share((cell) => cell.neighbors.some((id) => cells[id].isWater)) * 1.6],
    ['mountain', share((cell) => ['mountain', 'volcanic_field'].includes(cell.landform))],
    ['desert', share((cell) => cell.biome === 'desert_hot') * 1.4],
    ['forest', share((cell) => cell.biome.endsWith('_forest'))],
    ['cold', share((cell) => ['ice', 'tundra', 'desert_cold'].includes(cell.biome)) * 1.4],
    ['plain', 0.3],
  ];
  return scores.reduce((best, entry) => (entry[1] > best[1] ? entry : best))[0];
}

function createRuins(cells: TCell[], history: TWorldHistory, seed: string): TRuin[] {
  const random = createSeededRandom(`${seed}:lore:ruins`);
  const ruins = history.lostRealms.map(
    (realm): TRuin => ({
      cellId: realm.capitalCellId,
      name: `Ruins of ${createPlaceName(seed, realm.capitalCellId)}`,
      story: `The seat of ${realm.name}, empty since it fell in the year ${realm.fallenYear}. ${pick(RUIN_STORIES, random)}`,
      nationId: cells[realm.capitalCellId].nationId,
    })
  );

  const lonely = shuffleSeeded(
    cells.filter((cell) => !cell.isWater && !cell.isLake && !cell.isCapital && !cell.isEconomicHub),
    random
  );
  for (const cell of lonely) {
    if (ruins.length >= history.lostRealms.length + LONELY_RUINS) break;
    const isClose = ruins.some(({ cellId }) => {
      const [x, y] = cells[cellId].site;
      return Math.hypot(x - cell.site[0], y - cell.site[1]) < RUIN_GAP;
    });
    if (isClose) continue;
    ruins.push({
      cellId: cell.id,
      name: `${pick(RUIN_PLACES, random)} of ${createRegionalName(seed, 'ruin', cell.id)}`,
      story: pick(RUIN_STORIES, random),
      nationId: cell.nationId,
    });
  }
  return ruins;
}

function describeRival(
  nation: TNation,
  rival: TNation,
  history: TWorldHistory,
  random: () => number
) {
  const war = history.wars.find(
    ({ attackerId, defenderId }) =>
      (attackerId === nation.id && defenderId === rival.id) ||
      (attackerId === rival.id && defenderId === nation.id)
  );
  const reason = pick(RIVAL_REASONS, random);
  if (!war) return `They have quarrelled for generations ${reason}.`;
  const outcome = war.winnerId === nation.id ? 'won' : 'lost';
  return `They fell out ${reason}, and ${nation.name} ${outcome} ${war.name} (${war.year}–${war.endYear}).`;
}

/** Ruler, faith, rival and ruins of every nation, with the history they refer to. */
export function createWorldLore(mesh: TMesh, seed: string): TWorldLore {
  const { cells, nations } = mesh;
  const history = createWorldHistory(cells, nations, seed);
  const ruins = createRuins(cells, history, seed);
  const landByNation = groupLandByNation(cells);
  const borders = measureSharedBorders(cells);
  const nationById = new Map(nations.map((nation) => [nation.id, nation]));

  const lore = new Map<number, TNationLore>();
  for (const nation of nations) {
    const land = landByNation.get(nation.id)?.map((id) => cells[id]);
    const foundedYear = history.foundedYears.get(nation.id);
    if (!land || foundedYear === undefined) continue;
    const random = createSeededRandom(`${seed}:lore:nation:${nation.id}`);
    const ruler = {
      title: pick(RULER_TITLES, random),
      name: `${pick(RULER_STARTS, random)}${pick(RULER_ENDS, random)}`,
      epithet: pick(EPITHETS, random),
    };
    const faith = pick(FAITHS[findFaithTheme(land, cells)], random);
    const deity = `${pick(RULER_STARTS, random)}${pick(RULER_ENDS, random)}`;
    const rivalId = findMainRival(nation.id, borders);
    const rival = rivalId === null ? undefined : nationById.get(rivalId);
    const ownRuins = ruins.filter(({ nationId }) => nationId === nation.id);
    const capitalName =
      nation.capitalCellId === null
        ? 'no single city'
        : createPlaceName(seed, nation.capitalCellId);
    const formerRealm = history.lostRealms.find(
      ({ capitalCellId }) => cells[capitalCellId].nationId === nation.id
    );

    lore.set(nation.id, {
      nationId: nation.id,
      capitalName,
      ruler,
      religion: { ...faith, deity },
      rival: rival
        ? {
            nationId: rival.id,
            name: rival.name,
            reason: describeRival(nation, rival, history, random),
          }
        : null,
      foundedYear,
      legend: formerRealm
        ? `${nation.name} stands where ${formerRealm.name} fell in ${formerRealm.fallenYear}, and still builds with its stones.`
        : `${nation.name} has been ruled from ${capitalName} since the year ${foundedYear}.`,
      ruins: ownRuins,
    });
  }
  return { nations: lore, ruins, history };
}
