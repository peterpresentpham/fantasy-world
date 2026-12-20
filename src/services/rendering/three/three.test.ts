import { TERRAIN_HEIGHTS } from 'src/configs/map/three';
import { getCellHeight } from 'src/services/rendering/threeTerrain';
import { describe, expect, it } from 'vitest';
import { createWavePixels } from './water';

describe('3D heights', () => {
  it('keep all land above the water and the sea floor below it', () => {
    for (const elevation of [0, 0.3, 0.5, 0.8, 1]) {
      const land = getCellHeight({ elevation, landform: 'valley', isWater: false }, 0.5);
      const sea = getCellHeight({ elevation, landform: 'marine_deep', isWater: true }, 0.5);
      expect(land).toBeGreaterThan(0);
      expect(sea).toBeLessThan(0);
      expect(sea).toBeGreaterThan(TERRAIN_HEIGHTS.base);
    }
  });

  it('make mountains stand out', () => {
    const at = (landform: 'mountain' | 'plain') =>
      getCellHeight({ elevation: 0.8, landform, isWater: false }, 0.5);
    expect(at('mountain')).toBeGreaterThan(at('plain') * 1.8);
  });
});

it('makes a wave pattern that repeats without a seam', () => {
  const size = 32;
  const pixels = createWavePixels(size);
  const red = (x: number, y: number) => pixels[(y * size + x) * 4];
  let biggestStep = 0;
  for (let y = 0; y < size; y += 1) {
    for (let x = 1; x < size; x += 1) {
      biggestStep = Math.max(biggestStep, Math.abs(red(x, y) - red(x - 1, y)));
    }
  }
  for (let y = 0; y < size; y += 1) {
    expect(Math.abs(red(0, y) - red(size - 1, y))).toBeLessThanOrEqual(biggestStep * 1.5);
  }
});
