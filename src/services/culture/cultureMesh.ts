import { CULTURE_STEP, ERA_COLORS, LEVEL_COLORS, TECH_FIELDS } from 'src/configs/map/culture';
import { fill } from 'src/services/utils/i18n';
import { TWorldCulture } from 'src/types/culture';
import { TCell, TDelaunayMesh, TDisplaySettings, TEthnic } from 'src/types/global';
import { TMessages } from 'src/types/i18n';
import { FIELD_COUNT, getEraIndex } from './technology';

export type TCultureView = 'religion' | 'belief' | 'technology';

/** The culture view the settings ask for, or null for any other view. */
export function getCultureView(settings: TDisplaySettings): TCultureView | null {
  if (settings.religion) return 'religion';
  if (settings.belief) return 'belief';
  if (settings.technology) return 'technology';
  return null;
}

/** Religion of a cell in `year`, -1 for its folk belief only. */
export function getReligionAt(culture: TWorldCulture, cellId: number, year: number): number {
  let religionId = -1;
  for (const change of culture.religionChanges[cellId]) {
    if (change.year > year) break;
    religionId = change.religionId;
  }
  return religionId;
}

/** Technology levels of an owner in the sample at or before `year`, or null if it did not exist. */
export function getTechAt(
  culture: TWorldCulture,
  ownerId: number,
  year: number
): Float32Array | null {
  const samples = culture.techLevels.get(ownerId);
  if (!samples) return null;
  const first = culture.techYears[0];
  const index = Math.min(
    culture.techYears.length - 1,
    Math.max(0, Math.floor((year - first) / CULTURE_STEP))
  );
  const levels = samples.slice(index * FIELD_COUNT, (index + 1) * FIELD_COUNT);
  return Number.isNaN(levels[0]) ? null : levels;
}

type TRegionOf = (cell: TCell) => number | null;

/** Words a culture map needs, and the technology field it shows (null = the era). */
export type TCultureNames = {
  eras: readonly string[];
  field: number | null;
  /** names of levels 0–5 of that field */
  levels: readonly string[];
};

/** Names for the technology map in the language on screen. */
export function getCultureNames(
  messages: TMessages['culture'],
  field: number | null
): TCultureNames {
  const inventions = field === null ? [] : messages.inventions[TECH_FIELDS[field]];
  return {
    eras: messages.eras,
    field,
    levels: [
      messages.noLevel,
      ...inventions.map((invention, index) =>
        fill(messages.levelName, { level: index + 1, invention })
      ),
    ],
  };
}

/**
 * The map of a culture view, drawn by the same means as the peoples: each faith, folk belief or
 * era becomes a region in `ethnicId`, and `ethnics` names them. Owners are those of `mesh`, so a
 * past mesh gives the culture of its year.
 */
export function createCultureMesh(
  mesh: TDelaunayMesh,
  culture: TWorldCulture,
  view: TCultureView,
  year: number,
  names: TCultureNames
): TDelaunayMesh {
  const regionNames = new Map<number, string>();
  const colors = new Map<number, string>();
  let regionOf: TRegionOf;
  if (view === 'religion') {
    for (const religion of culture.religions) regionNames.set(religion.id, religion.name);
    regionOf = (cell) => {
      const religionId = getReligionAt(culture, cell.id, year);
      return religionId < 0 ? null : religionId;
    };
  } else if (view === 'belief') {
    // Regions are numbered in list order, so neighbouring beliefs get colours far apart
    const indexOf = new Map(culture.folkBeliefs.map((belief, index) => [belief.id, index]));
    culture.folkBeliefs.forEach((belief, index) => regionNames.set(index, belief.name));
    regionOf = (cell) => {
      const beliefId = cell.ethnicId === null ? undefined : culture.folkOfEthnic.get(cell.ethnicId);
      return beliefId === undefined ? null : (indexOf.get(beliefId) ?? null);
    };
  } else {
    // Eras, or the levels of one field, are ordered, so their colours run from light to dark
    const { field } = names;
    const steps = field === null ? names.eras : names.levels;
    const palette = field === null ? ERA_COLORS : LEVEL_COLORS;
    steps.forEach((name, index) => {
      regionNames.set(index, name);
      colors.set(index, palette[Math.min(index, palette.length - 1)]);
    });
    const stepOf = new Map<number, number | null>();
    regionOf = (cell) => {
      if (cell.nationId === null) return null;
      if (!stepOf.has(cell.nationId)) {
        const levels = getTechAt(culture, cell.nationId, year);
        const step = !levels
          ? null
          : field === null
            ? getEraIndex(levels)
            : Math.min(steps.length - 1, Math.floor(levels[field]));
        stepOf.set(cell.nationId, step);
      }
      return stepOf.get(cell.nationId) ?? null;
    };
  }

  const firstCell = new Map<number, number>();
  const cells = mesh.cells.map((cell): TCell => {
    const region = cell.isWater ? null : regionOf(cell);
    if (region !== null && !firstCell.has(region)) firstCell.set(region, cell.id);
    return { ...cell, ethnicId: region };
  });
  const ethnics: TEthnic[] = [...firstCell]
    .sort((a, b) => a[0] - b[0])
    .map(([id, coreCellId]) => ({
      id,
      name: regionNames.get(id) ?? '',
      coreCellId,
      ...(colors.has(id) ? { color: colors.get(id) } : {}),
    }));
  return { ...mesh, cells, ethnics };
}
