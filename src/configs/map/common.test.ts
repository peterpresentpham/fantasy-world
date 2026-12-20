import { describe, expect, it } from 'vitest';
import { NATION_COLORS } from './common';

const toLinear = (value: number) =>
  value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((at) => toLinear(parseInt(hex.slice(at, at + 2), 16) / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string) {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

describe('nation colours', () => {
  it('are 40 different colours', () => {
    expect(new Set(NATION_COLORS).size).toBe(40);
  });

  it('can be read as text on the dark and the parchment panels', () => {
    for (const color of NATION_COLORS) {
      expect(contrast(color, '#17110e')).toBeGreaterThan(2.7);
      expect(contrast(color, '#f5e9d0')).toBeGreaterThan(2.7);
    }
  });
});
