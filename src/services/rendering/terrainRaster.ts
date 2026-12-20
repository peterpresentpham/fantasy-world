import { createSeededRandom, smoothStep } from 'src/services/utils/math';
import { TCell } from 'src/types/global';

/** Colour per cell, three channels each, 0..255. */
export type TCellColors = Float32Array;

/** The part of the world to paint, in world units, and the size of the picture in pixels. */
export type TRasterView = {
  x: number;
  y: number;
  scale: number;
  width: number;
  height: number;
};

const NOISE_SIZE = 64;
/** World units per noise cell, and how strong each layer is. */
const NOISE_LAYERS = [
  { size: 9, strength: 9 },
  { size: 2.6, strength: 7 },
] as const;

function buildNoiseLattice(seed: string) {
  const random = createSeededRandom(`${seed}:surface-noise`);
  return Float32Array.from({ length: NOISE_SIZE * NOISE_SIZE }, () => random() * 2 - 1);
}

function sampleNoise(lattice: Float32Array, x: number, y: number) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const tx = smoothStep(x - x0);
  const ty = smoothStep(y - y0);
  const mask = NOISE_SIZE - 1;
  const top = (y0 & mask) * NOISE_SIZE;
  const bottom = ((y0 + 1) & mask) * NOISE_SIZE;
  const left = x0 & mask;
  const right = (x0 + 1) & mask;
  const a = lattice[top + left] * (1 - tx) + lattice[top + right] * tx;
  const b = lattice[bottom + left] * (1 - tx) + lattice[bottom + right] * tx;
  return a * (1 - ty) + b * ty;
}

/** Moves each cell's colour towards its neighbours', so a lone odd cell does not stand out. */
export function softenColors(
  cells: TCell[],
  colors: TCellColors,
  isInside: (cell: TCell) => boolean,
  amount: number
) {
  const source = colors.slice();
  for (const cell of cells) {
    if (!isInside(cell)) continue;
    const near = cell.neighbors.filter((id) => isInside(cells[id]));
    if (near.length === 0) continue;
    for (let channel = 0; channel < 3; channel += 1) {
      let sum = 0;
      for (const id of near) sum += source[id * 3 + channel];
      const index = cell.id * 3 + channel;
      colors[index] = source[index] * (1 - amount) + (sum / near.length) * amount;
    }
  }
}

/**
 * Carries colours one cell past the region, so blending right at the coast never mixes land with
 * sea; the smooth coastline then cuts the picture. Returns which cells have a colour.
 */
export function extendColors(
  cells: TCell[],
  colors: TCellColors,
  isInside: (cell: TCell) => boolean
): Uint8Array {
  const known = Uint8Array.from(cells, (cell) => (isInside(cell) ? 1 : 0));
  const result = known.slice();
  for (const cell of cells) {
    if (known[cell.id] === 1) continue;
    let count = 0;
    let r = 0;
    let g = 0;
    let b = 0;
    for (const neighborId of cell.neighbors) {
      if (known[neighborId] !== 1) continue;
      count += 1;
      r += colors[neighborId * 3];
      g += colors[neighborId * 3 + 1];
      b += colors[neighborId * 3 + 2];
    }
    if (count === 0) continue;
    colors[cell.id * 3] = r / count;
    colors[cell.id * 3 + 1] = g / count;
    colors[cell.id * 3 + 2] = b / count;
    result[cell.id] = 1;
  }
  return result;
}

type TNoiseField = { key: string; values: Float32Array };
let lastNoise: TNoiseField | null = null;

/** Brightness shift per pixel. It depends only on the seed and the view, so the last one is kept. */
function getNoiseField(seed: string, view: TRasterView): Float32Array {
  const { x: left, y: top, scale, width, height } = view;
  const key = JSON.stringify([seed, left, top, scale, width, height]);
  if (lastNoise?.key === key) return lastNoise.values;
  const lattice = buildNoiseLattice(seed);
  const values = new Float32Array(width * height);
  for (let y = 0; y < height; y += 1) {
    const worldY = top + (y + 0.5) / scale;
    for (let x = 0; x < width; x += 1) {
      const worldX = left + (x + 0.5) / scale;
      let shift = 0;
      for (const { size, strength } of NOISE_LAYERS) {
        shift += sampleNoise(lattice, worldX / size, worldY / size) * strength;
      }
      values[y * width + x] = shift;
    }
  }
  lastNoise = { key, values };
  return values;
}

/**
 * Paints the triangles between neighbouring cell centres with colours that run smoothly from one
 * centre to the next. Triangles with an unknown corner stay transparent. Returns RGBA pixels.
 */
export function rasterizeCellColors(
  cells: TCell[],
  triangles: ArrayLike<number>,
  colors: TCellColors,
  known: Uint8Array,
  view: TRasterView,
  noiseSeed: string | null
): Uint8ClampedArray<ArrayBuffer> {
  const { width, height, scale } = view;
  const pixels = new Uint8ClampedArray(width * height * 4);
  const noise = noiseSeed === null ? null : getNoiseField(noiseSeed, view);

  for (let index = 0; index < triangles.length; index += 3) {
    const ia = triangles[index];
    const ib = triangles[index + 1];
    const ic = triangles[index + 2];
    if (known[ia] === 0 || known[ib] === 0 || known[ic] === 0) continue;

    // Pixel centres sit at whole numbers here
    const ax = (cells[ia].site[0] - view.x) * scale - 0.5;
    const ay = (cells[ia].site[1] - view.y) * scale - 0.5;
    const bx = (cells[ib].site[0] - view.x) * scale - 0.5;
    const by = (cells[ib].site[1] - view.y) * scale - 0.5;
    const cx = (cells[ic].site[0] - view.x) * scale - 0.5;
    const cy = (cells[ic].site[1] - view.y) * scale - 0.5;
    const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
    if (Math.abs(area) < 1e-9) continue;

    const minX = Math.max(0, Math.ceil(Math.min(ax, bx, cx)));
    const maxX = Math.min(width - 1, Math.floor(Math.max(ax, bx, cx)));
    const minY = Math.max(0, Math.ceil(Math.min(ay, by, cy)));
    const maxY = Math.min(height - 1, Math.floor(Math.max(ay, by, cy)));

    // Corner weights change by a fixed step from one pixel to the next
    const stepB = (cy - ay) / area;
    const stepC = (ay - by) / area;
    const r = colors[ia * 3];
    const g = colors[ia * 3 + 1];
    const b = colors[ia * 3 + 2];
    const rb = colors[ib * 3] - r;
    const gb = colors[ib * 3 + 1] - g;
    const bb = colors[ib * 3 + 2] - b;
    const rc = colors[ic * 3] - r;
    const gc = colors[ic * 3 + 1] - g;
    const bc = colors[ic * 3 + 2] - b;

    for (let y = minY; y <= maxY; y += 1) {
      let wb = ((minX - ax) * (cy - ay) - (cx - ax) * (y - ay)) / area;
      let wc = ((bx - ax) * (y - ay) - (minX - ax) * (by - ay)) / area;
      let pixel = y * width + minX;
      for (let x = minX; x <= maxX; x += 1, pixel += 1, wb += stepB, wc += stepC) {
        if (wb < -1e-6 || wc < -1e-6 || wb + wc > 1 + 1e-6) continue;
        const shift = noise ? noise[pixel] : 0;
        const offset = pixel * 4;
        pixels[offset] = r + rb * wb + rc * wc + shift;
        pixels[offset + 1] = g + gb * wb + gc * wc + shift;
        pixels[offset + 2] = b + bb * wb + bc * wc + shift;
        pixels[offset + 3] = 255;
      }
    }
  }
  return pixels;
}

/** True when two lists hold the same numbers. */
export function isSameList(a: ArrayLike<number>, b: ArrayLike<number>) {
  if (a.length !== b.length) return false;
  for (let index = 0; index < a.length; index += 1) if (a[index] !== b[index]) return false;
  return true;
}
