import { NATION_COLORS } from 'src/configs/map/common';
import { TCell, TEthnic } from 'src/types/global';
import { TLocale } from 'src/types/i18n';
import { formatNumber } from './i18n';

export function toPercent(count: number, total: number) {
  return parseFloat(((count / Math.max(1, total)) * 100).toFixed(2));
}

export function sumCellPopulation(cells: TCell[]) {
  return cells.reduce((sum, cell) => sum + cell.population, 0);
}

export function getMetricRange(values: number[]) {
  if (values.length === 0) return { min: 0, max: 1 };
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  for (const value of values) {
    if (value < min) min = value;
    if (value > max) max = value;
  }
  if (!Number.isFinite(min) || !Number.isFinite(max)) return { min: 0, max: 1 };
  return { min, max };
}

export function sortDescStable<T extends { score: number; cellId: number }>(items: T[]) {
  items.sort((left, right) => {
    if (right.score !== left.score) return right.score - left.score;
    return left.cellId - right.cellId;
  });
  return items;
}

export function formatPopulation(value: number, locale: TLocale = 'en') {
  return formatNumber(Math.round(value), locale);
}

export function getRiverStrokeWidth(cell: TCell) {
  return Math.min(4.8, Math.max(0.75, cell.riverWidth || 0.9));
}

export function computeMiniMapBounds(cells: TCell[]) {
  if (cells.length === 0) return { canvasW: 0, canvasH: 0, scale: 0, worldCX: 0, worldCY: 0 };

  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;

  for (const cell of cells) {
    for (const [px, py] of cell.polygon) {
      if (px < minX) minX = px;
      if (py < minY) minY = py;
      if (px > maxX) maxX = px;
      if (py > maxY) maxY = py;
    }
  }

  const pad = 30;
  const bboxW = maxX - minX + pad * 2;
  const bboxH = maxY - minY + pad * 2;
  const s = Math.min(1, 900 / Math.max(bboxW, bboxH));

  return {
    canvasW: Math.floor(bboxW * s),
    canvasH: Math.floor(bboxH * s),
    scale: s,
    worldCX: (minX + maxX) / 2,
    worldCY: (minY + maxY) / 2,
  };
}

export function getNationColor(nationId: number | null): string {
  if (nationId === null) return '#334155';
  const paletteIndex = Math.abs(nationId) % NATION_COLORS.length;
  return NATION_COLORS[paletteIndex];
}

const regionColorCache = new WeakMap<TEthnic[], Map<number, string>>();

/** Colour of an ethnic region: its own fixed colour if it has one, else the palette's. */
export function getEthnicColor(ethnics: TEthnic[], ethnicId: number | null): string {
  let colors = regionColorCache.get(ethnics);
  if (!colors) {
    colors = new Map();
    for (const region of ethnics) if (region.color) colors.set(region.id, region.color);
    regionColorCache.set(ethnics, colors);
  }
  return (ethnicId !== null && colors.get(ethnicId)) || getNationColor(ethnicId);
}
