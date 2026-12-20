import { buildMesh } from 'src/services/terrain/mesh';
import { describe, expect, it } from 'vitest';
import { computeBorderFade, REGION_WASH } from './borderFade';

const mesh = buildMesh({ width: 400, height: 300, seed: 'fade', cellCount: 1500 });
const labels = Int32Array.from(mesh.cells, (cell) => (cell.site[0] < 200 ? 0 : 1));
const fade = computeBorderFade(mesh.cells, labels);

describe('border fade', () => {
  it('is stronger at the border than anywhere far from it', () => {
    for (const cell of mesh.cells) {
      const distance = Math.abs(cell.site[0] - 200);
      if (distance < 4) expect(fade[cell.id]).toBeGreaterThan(REGION_WASH + 0.15);
      if (distance > 40) expect(fade[cell.id]).toBeCloseTo(REGION_WASH, 6);
    }
  });

  it('does not treat the frame of the map as a border', () => {
    const corner = mesh.delaunay.find(2, 2);
    expect(fade[corner]).toBeCloseTo(REGION_WASH, 6);
  });
});
