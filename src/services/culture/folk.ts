import { FAITH_THEMES } from 'src/configs/map/culture';
import { TFaithTheme } from 'src/configs/map/lore';
import { createSeededRandom } from 'src/services/utils/math';
import { TCell, TEthnic } from 'src/types/global';
import { TMessages } from 'src/types/i18n';
import { TFolkBelief } from 'src/types/culture';

/** What a land lives by most: the sea, mountains, desert, forest, cold or open plain. */
export function findFaithTheme(land: TCell[], cells: TCell[]): TFaithTheme {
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

/**
 * The folk belief of every people: one of the beliefs of the land it lives on. Peoples of the same
 * kind of land may share one. Ids are theme × 2 + choice, so they are stable for a seed.
 */
export function createFolkBeliefs(
  cells: TCell[],
  ethnics: TEthnic[],
  seed: string,
  t: TMessages
): { beliefs: TFolkBelief[]; folkOfEthnic: Map<number, number> } {
  const landOf = new Map<number, TCell[]>();
  for (const cell of cells) {
    if (cell.isWater || cell.ethnicId === null) continue;
    const land = landOf.get(cell.ethnicId) ?? [];
    land.push(cell);
    landOf.set(cell.ethnicId, land);
  }
  const byId = new Map<number, TFolkBelief>();
  const folkOfEthnic = new Map<number, number>();
  for (const ethnic of ethnics) {
    const land = landOf.get(ethnic.id);
    if (!land) continue;
    const theme = findFaithTheme(land, cells);
    const choice = createSeededRandom(`${seed}:folk:${ethnic.id}`)() < 0.5 ? 0 : 1;
    const id = FAITH_THEMES.indexOf(theme) * 2 + choice;
    const belief = byId.get(id) ?? { id, theme, ...t.lore.faiths[theme][choice], ethnicIds: [] };
    belief.ethnicIds.push(ethnic.id);
    byId.set(id, belief);
    folkOfEthnic.set(ethnic.id, id);
  }
  return { beliefs: [...byId.values()].sort((a, b) => a.id - b.id), folkOfEthnic };
}
