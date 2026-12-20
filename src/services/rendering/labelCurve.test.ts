import { TPoint } from 'src/types/global';
import { describe, expect, it } from 'vitest';
import { fitLabelCurve } from './labelCurve';

const fill = (inside: (x: number, y: number) => boolean): TPoint[] => {
  const sites: TPoint[] = [];
  for (let x = 0; x <= 300; x += 8) {
    for (let y = 0; y <= 300; y += 8) if (inside(x, y)) sites.push([x, y]);
  }
  return sites;
};

describe('fitLabelCurve', () => {
  it('runs left to right along a wide region', () => {
    const curve = fitLabelCurve(fill((_, y) => y > 120 && y < 180));
    expect(curve).not.toBeNull();
    const points = curve?.points ?? [];
    expect(points[points.length - 1][0] - points[0][0]).toBeGreaterThan(240);
    for (const [, y] of points) expect(Math.abs(y - 150)).toBeLessThan(12);
  });

  it('never gets steeper than readable, even in a tall region', () => {
    const { points } = fitLabelCurve(fill((x) => x > 120 && x < 180)) ?? { points: [] };
    const [first, last] = [points[0], points[points.length - 1]];
    const angle = Math.atan2(last[1] - first[1], last[0] - first[0]);
    expect(Math.abs(angle)).toBeLessThan((50 * Math.PI) / 180);
  });

  it('bends with a crescent', () => {
    const crescent = fill((x, y) => {
      const distance = Math.hypot(x - 150, y - 260);
      return distance > 150 && distance < 200 && y < 230;
    });
    const { points } = fitLabelCurve(crescent) ?? { points: [] };
    const middle = points[Math.floor(points.length / 2)];
    expect(middle[1]).toBeLessThan((points[0][1] + points[points.length - 1][1]) / 2 - 10);
  });

  it('has nothing to offer for a single cell', () => {
    expect(fitLabelCurve([[5, 5]])).toBeNull();
  });
});
