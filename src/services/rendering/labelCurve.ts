import { clamp } from 'src/services/utils/math';
import { TCell, TPoint } from 'src/types/global';

export type TLabelCurve = {
  /** runs left to right */
  points: TPoint[];
  length: number;
  /** rough height of the region across the curve */
  thickness: number;
};

const CURVE_STEPS = 24;
/** Steeper text is hard to read. */
const MAX_ANGLE = (42 * Math.PI) / 180;
/** Highest bow of the curve, as a share of its length. */
const MAX_BOW = 0.16;

/** The largest connected piece of `cellIds`. */
export function largestPiece(cells: TCell[], cellIds: number[]): number[] {
  const open = new Set(cellIds);
  let best: number[] = [];
  for (const start of cellIds) {
    if (!open.delete(start)) continue;
    const piece = [start];
    for (const id of piece) {
      for (const neighborId of cells[id].neighbors) {
        if (open.delete(neighborId)) piece.push(neighborId);
      }
    }
    if (piece.length > best.length) best = piece;
  }
  return best;
}

/** Solves the least-squares parabola y = a·x² + c through points whose mean x is 0. */
function fitParabola(xs: number[], ys: number[]) {
  const n = xs.length;
  let x2 = 0;
  let x4 = 0;
  let y = 0;
  let x2y = 0;
  for (let i = 0; i < n; i += 1) {
    const square = xs[i] * xs[i];
    x2 += square;
    x4 += square * square;
    y += ys[i];
    x2y += square * ys[i];
  }
  const determinant = n * x4 - x2 * x2;
  if (Math.abs(determinant) < 1e-9) return { a: 0, c: y / n };
  return { a: (n * x2y - x2 * y) / determinant, c: (x4 * y - x2 * x2y) / determinant };
}

/** How much of the line lies within the region, 0..1. */
function coverOf(points: TPoint[], occupied: ReadonlySet<string>) {
  const hits = points.filter(([x, y]) => occupied.has(toGridKey(x, y))).length;
  return hits / points.length;
}

const GRID_SIZE = 12;
function toGridKey(x: number, y: number) {
  return `${Math.floor(x / GRID_SIZE)},${Math.floor(y / GRID_SIZE)}`;
}

function buildCurve(sites: TPoint[], mean: TPoint, angle: number, occupied: ReadonlySet<string>) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const along = sites.map(([x, y]) => (x - mean[0]) * cos + (y - mean[1]) * sin);
  const across = sites.map(([x, y]) => (y - mean[1]) * cos - (x - mean[0]) * sin);

  const sorted = [...along].sort((a, b) => a - b);
  const from = sorted[Math.floor(sorted.length * 0.06)];
  const to = sorted[Math.ceil(sorted.length * 0.94) - 1];
  const length = to - from;
  if (length <= 0) return null;

  const { a, c } = fitParabola(along, across);
  const maxA = (MAX_BOW * length) / (length / 2) ** 2;
  const bend = clamp(a, -maxA, maxA);
  // After limiting the bend, shift the arc back to the middle of the region
  const meanSquare = along.reduce((sum, x) => sum + x * x, 0) / along.length;
  const middle = bend === a ? c : -bend * meanSquare;
  const spread = Math.sqrt(
    along.reduce((sum, x, i) => sum + (across[i] - (bend * x * x + middle)) ** 2, 0) / along.length
  );

  // A bay or a neighbour may fill the middle of the region; slide sideways to where the land is
  let best: { points: TPoint[]; cover: number } | null = null;
  for (const shift of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2]) {
    const points: TPoint[] = [];
    for (let step = 0; step <= CURVE_STEPS; step += 1) {
      const x = from + (length * step) / CURVE_STEPS;
      const y = bend * x * x + middle + shift * spread;
      points.push([mean[0] + x * cos - y * sin, mean[1] + x * sin + y * cos]);
    }
    const cover = coverOf(points, occupied);
    if (!best || cover > best.cover + 0.04) best = { points, cover };
  }
  return best && { ...best, length, thickness: spread * 3.4 };
}

/** A gentle arc through the long axis of a region, for its name to run along. */
export function fitLabelCurve(sites: TPoint[]): TLabelCurve | null {
  if (sites.length < 3) return null;
  const mean: TPoint = [
    sites.reduce((sum, [x]) => sum + x, 0) / sites.length,
    sites.reduce((sum, [, y]) => sum + y, 0) / sites.length,
  ];
  let xx = 0;
  let xy = 0;
  let yy = 0;
  for (const [x, y] of sites) {
    xx += (x - mean[0]) ** 2;
    xy += (x - mean[0]) * (y - mean[1]);
    yy += (y - mean[1]) ** 2;
  }
  // Long axis of the cloud; the formula always gives an angle that reads left to right
  const axis = clamp(0.5 * Math.atan2(2 * xy, xx - yy), -MAX_ANGLE, MAX_ANGLE);
  const occupied = new Set(sites.map(([x, y]) => toGridKey(x, y)));

  let best: (TLabelCurve & { score: number }) | null = null;
  for (const angle of [axis, axis / 2, 0]) {
    const curve = buildCurve(sites, mean, angle, occupied);
    if (!curve) continue;
    const { points, length, thickness, cover } = curve;
    const score = cover * cover * Math.sqrt(length);
    if (!best || score > best.score) best = { points, length, thickness, score };
  }
  return best && { points: best.points, length: best.length, thickness: best.thickness };
}
