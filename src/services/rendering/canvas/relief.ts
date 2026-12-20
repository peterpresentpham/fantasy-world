import { clamp } from 'src/services/utils/math';
import { TCell } from 'src/types/global';
import { TRgbColor } from './shared';

const VERTICAL_EXAGGERATION = 10.5;
// Light from the top left, as maps usually have it
const LIGHT_LENGTH = Math.hypot(-0.65, -0.65, 0.6);
const LIGHT_X = -0.65 / LIGHT_LENGTH;
const LIGHT_Y = -0.65 / LIGHT_LENGTH;
const LIGHT_Z = 0.6 / LIGHT_LENGTH;

function getCellSlopeVector(cell: TCell, cells: TCell[]) {
  let gx = 0;
  let gy = 0;
  let totalWeight = 0;

  for (const neighborId of cell.neighbors) {
    const neighbor = cells[neighborId];
    if (!neighbor) continue;
    const dx = neighbor.site[0] - cell.site[0];
    const dy = neighbor.site[1] - cell.site[1];
    const distance = Math.hypot(dx, dy);
    if (distance <= 0.000001) continue;
    const weight = 1 / distance;
    const rise = (neighbor.elevation - cell.elevation) * weight;
    gx += rise * (dx / distance);
    gy += rise * (dy / distance);
    totalWeight += weight;
  }

  if (totalWeight <= 0.000001) return { gx: 0, gy: 0 };
  return { gx: gx / totalWeight, gy: gy / totalWeight };
}

/** Slope light for one cell: negative in shadow, positive in the light, 0 on flat ground. */
export function getSlopeLight(cell: TCell, cells: TCell[]) {
  const { gx, gy } = getCellSlopeVector(cell, cells);
  const nx = -gx * VERTICAL_EXAGGERATION;
  const ny = -gy * VERTICAL_EXAGGERATION;
  const lambert = (nx * LIGHT_X + ny * LIGHT_Y + LIGHT_Z) / Math.hypot(nx, ny, 1);
  return lambert - LIGHT_Z;
}

export function shadeColor(color: TRgbColor, light: number): TRgbColor {
  if (light < 0) {
    const keep = 1 - clamp(-light * 0.75, 0, 0.5);
    return { r: color.r * keep, g: color.g * keep, b: color.b * keep };
  }
  const lift = clamp(light * 0.75, 0, 0.35);
  return {
    r: color.r + (255 - color.r) * lift,
    g: color.g + (255 - color.g) * lift,
    b: color.b + (255 - color.b) * lift,
  };
}
