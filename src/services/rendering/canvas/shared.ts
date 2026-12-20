import { TPoint } from 'src/types/global';
import { clamp } from 'src/services/utils/math';

export type TRgbColor = { r: number; g: number; b: number };

export function clamp01(value: number) {
  return clamp(value, 0, 1);
}

function interpolateChannel(start: number, end: number, factor: number) {
  return Math.round(start + (end - start) * factor);
}

export function toRgbString(color: TRgbColor) {
  return `rgb(${color.r}, ${color.g}, ${color.b})`;
}

export function mixColors(start: TRgbColor, end: TRgbColor, factor: number): TRgbColor {
  return {
    r: interpolateChannel(start.r, end.r, factor),
    g: interpolateChannel(start.g, end.g, factor),
    b: interpolateChannel(start.b, end.b, factor),
  };
}

export function interpolateColor(start: TRgbColor, end: TRgbColor, factor: number) {
  return toRgbString(mixColors(start, end, factor));
}

export function hexToRgb(hex: string): TRgbColor {
  const h = hex.replace('#', '');
  return {
    r: parseInt(h.substring(0, 2), 16),
    g: parseInt(h.substring(2, 4), 16),
    b: parseInt(h.substring(4, 6), 16),
  };
}

/** Reads the two colour formats used for map layers: `#rrggbb` and `rgb(r, g, b)`. */
export function parseColor(color: string): TRgbColor {
  if (color.startsWith('#')) return hexToRgb(color);
  const [r, g, b] = color
    .slice(color.indexOf('(') + 1, -1)
    .split(',')
    .map(Number);
  return { r, g, b };
}

export function drawPolygon(context: CanvasRenderingContext2D, polygon: TPoint[]) {
  if (polygon.length === 0) return;

  context.beginPath();
  context.moveTo(polygon[0][0], polygon[0][1]);

  for (let pointIndex = 1; pointIndex < polygon.length; pointIndex += 1) {
    context.lineTo(polygon[pointIndex][0], polygon[pointIndex][1]);
  }
  context.closePath();
}
