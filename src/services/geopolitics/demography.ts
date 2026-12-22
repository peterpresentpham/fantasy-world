import {
  DEMOGRAPHY,
  KM_PER_UNIT,
  LANDFORM_DENSITY,
  RURAL_DENSITY,
} from 'src/configs/map/demography';
import { polygonArea } from 'src/services/utils/geometry';
import { clamp, createSeededRandom, tentScore } from 'src/services/utils/math';
import { TCell, TDelaunayMesh } from 'src/types/global';
import { getCityCells } from './cities';
import { isLand } from './shared';

/** Land area of a cell in km². */
export function cellAreaKm2(cell: TCell): number {
  return polygonArea(cell.polygon) * KM_PER_UNIT * KM_PER_UNIT;
}

function touchesRiverOrLake(cell: TCell, cells: TCell[]) {
  return cell.neighbors.some((id) => cells[id].isRiver || cells[id].isLake);
}

function isDesert(cell: TCell) {
  return cell.biome === 'desert_hot' || cell.biome === 'desert_cold';
}

/** People per km² the cell feeds outside its cities. */
export function ruralDensity(cell: TCell, cells: TCell[], noise: number): number {
  const { climate, climateFactor } = DEMOGRAPHY;
  const fitness =
    tentScore(cell.temperature, climate.tempIdeal, climate.tempTolerance) * 0.55 +
    tentScore(cell.precipitation, climate.precipIdeal, climate.precipTolerance) * 0.45;
  let density =
    RURAL_DENSITY[cell.biome] *
    LANDFORM_DENSITY[cell.landform] *
    (climateFactor.min + climateFactor.range * clamp(fitness, 0, 1));
  if (cell.isRiver) density *= DEMOGRAPHY.river;
  else if (touchesRiverOrLake(cell, cells)) density *= DEMOGRAPHY.nearWater;
  if (cell.isRiver && isDesert(cell)) density = Math.max(density, DEMOGRAPHY.oasisDensity);
  return density * noise;
}

function hasGoodSite(cell: TCell, cells: TCell[]) {
  return (
    cell.isRiver ||
    cell.isRiverMouth ||
    cell.neighbors.some((id) => cells[id].landform === 'marine_shallow' || cells[id].isRiver)
  );
}

/** Each land cell within `reach` steps goes to the nearest city; a tie goes to the first city. */
function assignHinterlands(cells: TCell[], centres: number[], reach: number): Int32Array {
  const owner = new Int32Array(cells.length).fill(-1);
  let frontier: number[] = [];
  for (const id of centres) {
    if (owner[id] !== -1) continue;
    owner[id] = id;
    frontier.push(id);
  }
  for (let step = 0; step < reach && frontier.length > 0; step += 1) {
    const next: number[] = [];
    for (const id of frontier) {
      for (const neighborId of cells[id].neighbors) {
        if (owner[neighborId] !== -1 || !isLand(cells[neighborId])) continue;
        owner[neighborId] = owner[id];
        next.push(neighborId);
      }
    }
    frontier = next;
  }
  return owner;
}

/**
 * Turns the settlement scores that shaped nations, provinces and capitals into numbers of people:
 * rural density × area, plus cities fed by the land around them. Runs after the borders are drawn,
 * so it never moves them. Economy keeps its output per person.
 */
export function buildDemography(mesh: TDelaunayMesh, seed: string): TDelaunayMesh {
  const { cells } = mesh;
  const random = createSeededRandom(`${seed}:demography`);
  const nationScale = new Map(mesh.nations.map((n) => [n.id, n.populationMultiplier]));
  const rural = new Float64Array(cells.length);
  let landArea = 0;
  let landCells = 0;
  for (const cell of cells) {
    if (!isLand(cell)) continue;
    const area = cellAreaKm2(cell);
    landArea += area;
    landCells += 1;
    const noise = DEMOGRAPHY.noise.min + random() * DEMOGRAPHY.noise.range;
    const scale = cell.nationId === null ? 1 : (nationScale.get(cell.nationId) ?? 1);
    rural[cell.id] = ruralDensity(cell, cells, noise) * area * scale;
  }

  // Cities: the peaks of the settlement score, capitals and trade hubs, biggest first
  const centres = [
    ...new Set([
      ...cells.filter((c) => isLand(c) && c.isCapital).map((c) => c.id),
      ...cells.filter((c) => isLand(c) && c.isEconomicHub).map((c) => c.id),
      ...getCityCells(cells),
    ]),
  ];
  // A step from cell to cell is about the side of an average cell, whatever the detail of the map
  const stepKm = Math.sqrt(landArea / Math.max(1, landCells));
  const reach = Math.max(1, Math.round(DEMOGRAPHY.urban.reachKm / stepKm));
  const hinterland = assignHinterlands(cells, centres, reach);
  const fed = new Map<number, number>();
  for (const cell of cells) {
    const centre = hinterland[cell.id];
    if (centre >= 0) fed.set(centre, (fed.get(centre) ?? 0) + rural[cell.id]);
  }
  const urban = new Float64Array(cells.length);
  const { urban: rules } = DEMOGRAPHY;
  for (const id of centres) {
    const cell = cells[id];
    const pull =
      (cell.isCapital ? rules.capital : 1) *
      (cell.isEconomicHub ? rules.hub : 1) *
      (hasGoodSite(cell, cells) ? rules.site : 1);
    urban[id] = Math.min(rules.max, (fed.get(id) ?? 0) * rules.share * pull);
  }

  let scores = 0;
  let output = 0;
  for (const cell of cells) {
    if (!isLand(cell) || cell.population <= 0) continue;
    scores += cell.population;
    output += cell.economy;
  }
  const averagePerPerson = scores > 0 ? output / scores : 0;
  const nextCells = cells.map((cell): TCell => {
    if (!isLand(cell)) return cell;
    const population = Math.round(rural[cell.id] + urban[cell.id]);
    const perPerson = cell.population > 0 ? cell.economy / cell.population : averagePerPerson;
    return { ...cell, population, economy: Math.round(population * perPerson) };
  });
  return { ...mesh, cells: nextCells };
}
