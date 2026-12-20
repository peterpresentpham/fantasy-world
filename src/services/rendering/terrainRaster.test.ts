import { buildMesh } from 'src/services/terrain/mesh';
import { describe, expect, it } from 'vitest';
import { extendColors, rasterizeCellColors } from './terrainRaster';

const mesh = buildMesh({ width: 100, height: 80, seed: 'raster', cellCount: 120 });
const view = { x: 0, y: 0, scale: 1, width: 100, height: 80 };
const everything = new Uint8Array(mesh.cells.length).fill(1);

const paint = (colors: Float32Array, known: Uint8Array, seed: string | null) =>
  rasterizeCellColors(mesh.cells, mesh.delaunay.triangles, colors, known, view, seed);

describe('terrain raster', () => {
  it('keeps one flat colour flat and leaves no hole in the middle', () => {
    const pixels = paint(new Float32Array(mesh.cells.length * 3).fill(120), everything, null);
    for (let y = 20; y < 60; y += 1) {
      for (let x = 20; x < 80; x += 1) {
        const offset = (y * 100 + x) * 4;
        expect(Array.from(pixels.slice(offset, offset + 4))).toEqual([120, 120, 120, 255]);
      }
    }
  });

  it('is transparent where a colour is unknown', () => {
    const pixels = paint(
      new Float32Array(mesh.cells.length * 3),
      new Uint8Array(mesh.cells.length),
      null
    );
    expect(pixels.every((value) => value === 0)).toBe(true);
  });

  it('gives the same noise for the same seed and another for a different one', () => {
    const colors = new Float32Array(mesh.cells.length * 3).fill(120);
    expect(paint(colors, everything, 'a')).toEqual(paint(colors, everything, 'a'));
    expect(paint(colors, everything, 'a')).not.toEqual(paint(colors, everything, 'b'));
  });

  it('carries a region colour exactly one cell outwards', () => {
    const inside = mesh.cells[60];
    const colors = new Float32Array(mesh.cells.length * 3);
    colors.set([10, 20, 30], inside.id * 3);
    const known = extendColors(mesh.cells, colors, (cell) => cell.id === inside.id);
    const expected = new Set([inside.id, ...inside.neighbors]);
    for (const cell of mesh.cells) {
      expect(known[cell.id]).toBe(expected.has(cell.id) ? 1 : 0);
      if (!expected.has(cell.id)) continue;
      expect(Array.from(colors.slice(cell.id * 3, cell.id * 3 + 3))).toEqual([10, 20, 30]);
    }
  });
});
