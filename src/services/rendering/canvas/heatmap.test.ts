import { describe, expect, it } from 'vitest';
import { getPopulationColor } from './heatmap';

describe('population colours', () => {
  it('are pale for the fewest people and dark blue for the most', () => {
    expect(getPopulationColor(10, 10, 100_000)).toBe('rgb(224, 243, 255)');
    expect(getPopulationColor(100_000, 10, 100_000)).toBe('rgb(8, 48, 107)');
  });

  it('give the countryside shades of its own on a log scale', () => {
    expect(getPopulationColor(1_000, 10, 100_000)).not.toBe(getPopulationColor(5_000, 10, 100_000));
  });

  it('stay pale below the scale, as in a past year with fewer people than today', () => {
    expect(getPopulationColor(2, 10, 100_000)).toBe('rgb(224, 243, 255)');
  });
});
