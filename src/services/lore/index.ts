import { EN_MESSAGES } from 'src/configs/i18n/en';
import { RULER_ENDS, RULER_STARTS, TFaithTheme } from 'src/configs/map/lore';
import { createWorldCulture } from 'src/services/culture';
import { findFaithTheme } from 'src/services/culture/folk';
import { createRegionalName } from 'src/services/geopolitics/shared/names';
import { createPlaceName } from 'src/services/rendering/mapSymbols';
import { fill } from 'src/services/utils/i18n';
import { createSeededRandom, shuffleSeeded } from 'src/services/utils/math';
import { TCell, TMesh, TNation } from 'src/types/global';
import { TMessages } from 'src/types/i18n';
import { TNationLore, TRuin, TWorldHistory, TWorldLore } from 'src/types/lore';
import { findMainRival, groupLandByNation, measureSharedBorders } from './borders';
import { createWorldHistory } from './history';
import { createPopulationTrend } from './populationHistory';

/** Folk belief of the people most of a land belongs to. */
function folkOfLand(land: TCell[], folkOfEthnic: Map<number, number>): number | undefined {
  const count = new Map<number, number>();
  for (const cell of land) {
    if (cell.ethnicId !== null) count.set(cell.ethnicId, (count.get(cell.ethnicId) ?? 0) + 1);
  }
  const [ethnicId] = [...count].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0] ?? [];
  return ethnicId === undefined ? undefined : folkOfEthnic.get(ethnicId);
}

/** Lonely ruins beside the capitals of lost realms, and how far apart they stay. */
const LONELY_RUINS = 6;
const RUIN_GAP = 90;

function pick<T>(items: readonly T[], random: () => number): T {
  return items[Math.floor(random() * items.length)];
}

/** People believe in what surrounds them. */
function createRuins(cells: TCell[], history: TWorldHistory, seed: string, t: TMessages): TRuin[] {
  const random = createSeededRandom(`${seed}:lore:ruins`);
  const ruins = history.lostRealms.map(
    (realm): TRuin => ({
      cellId: realm.capitalCellId,
      name: fill(t.lore.ruinsOf, { place: createPlaceName(seed, realm.capitalCellId) }),
      story: fill(t.lore.realmRuinStory, {
        realm: realm.name,
        year: realm.fallenYear,
        story: pick(t.lore.ruinStories, random),
      }),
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
      name: fill(t.lore.ruinName, {
        place: pick(t.lore.ruinPlaces, random),
        region: createRegionalName(seed, 'ruin', cell.id),
      }),
      story: pick(t.lore.ruinStories, random),
      nationId: cell.nationId,
    });
  }
  return ruins;
}

function describeRival(
  nation: TNation,
  rival: TNation,
  history: TWorldHistory,
  random: () => number,
  t: TMessages
) {
  const war = history.wars.find(
    ({ attackerId, defenderId }) =>
      (attackerId === nation.id && defenderId === rival.id) ||
      (attackerId === rival.id && defenderId === nation.id)
  );
  const reason = pick(t.lore.rivalReasons, random);
  if (!war) return fill(t.lore.rivalOld, { reason });
  return fill(t.lore.rivalWar, {
    reason,
    nation: nation.name,
    outcome: war.winnerId === nation.id ? t.lore.won : t.lore.lost,
    war: war.name,
    from: war.year,
    to: war.endYear,
  });
}

/**
 * Ruler, faith, rival and ruins of every nation, with the history they refer to. The language
 * changes only the words: every list has the same length in each language, so the same seed picks
 * the same story.
 */
export function createWorldLore(mesh: TMesh, seed: string, t: TMessages = EN_MESSAGES): TWorldLore {
  const { cells, nations } = mesh;
  const history = createWorldHistory(cells, nations, seed, t);
  const population = createPopulationTrend(cells, history);
  const { culture, capacity, events } = createWorldCulture({ mesh, history, population, seed, t });
  history.events = [...history.events, ...events].sort(
    (a, b) => a.year - b.year || a.title.localeCompare(b.title, 'en')
  );
  const folkById = new Map(culture.folkBeliefs.map((belief) => [belief.id, belief]));
  const ruins = createRuins(cells, history, seed, t);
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
      title: pick(t.lore.titles, random),
      name: `${pick(RULER_STARTS, random)}${pick(RULER_ENDS, random)}`,
      epithet: pick(t.lore.epithets, random),
    };
    // The draw is kept so the rest of the story stays the same; the faith is its people's
    const landFaith = pick(t.lore.faiths[findFaithTheme(land, cells)], random);
    const folkId = folkOfLand(land, culture.folkOfEthnic);
    const folk = folkId === undefined ? undefined : folkById.get(folkId);
    const faith = folk ? { name: folk.name, tenet: folk.tenet } : landFaith;
    const deity = `${pick(RULER_STARTS, random)}${pick(RULER_ENDS, random)}`;
    const rivalId = findMainRival(nation.id, borders);
    const rival = rivalId === null ? undefined : nationById.get(rivalId);
    const ownRuins = ruins.filter(({ nationId }) => nationId === nation.id);
    const capitalName =
      nation.capitalCellId === null ? t.lore.noCity : createPlaceName(seed, nation.capitalCellId);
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
            reason: describeRival(nation, rival, history, random, t),
          }
        : null,
      foundedYear,
      legend: formerRealm
        ? fill(t.lore.legendRealm, {
            nation: nation.name,
            realm: formerRealm.name,
            year: formerRealm.fallenYear,
          })
        : fill(t.lore.legendRuled, {
            nation: nation.name,
            capital: capitalName,
            year: foundedYear,
          }),
      ruins: ownRuins,
    });
  }
  return { nations: lore, ruins, history, population, culture, capacity };
}
