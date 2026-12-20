import { buildMesh } from 'src/services/terrain/mesh';
import { TPoint } from 'src/types/global';
import { describe, expect, it } from 'vitest';
import {
  buildRegionArcs,
  buildRegionRings,
  findJunctions,
  isFrameArc,
  WATER_LABEL,
} from './regions';

const mesh = buildMesh({ width: 400, height: 300, seed: 'regions', cellCount: 600 });

/** Two countries on one round island, split down the middle, with a lake in the left one. */
const labels = Int32Array.from(mesh.cells, ({ site: [x, y] }) => {
  if (Math.hypot(x - 200, y - 150) > 110 || Math.hypot(x - 140, y - 150) < 25) return WATER_LABEL;
  return x < 200 ? 0 : 1;
});

const arcs = buildRegionArcs(labels, mesh.edges, mesh.vertices);

function ringArea(ring: TPoint[]) {
  let sum = 0;
  ring.forEach(([x, y], index) => {
    const [nextX, nextY] = ring[(index + 1) % ring.length];
    sum += x * nextY - nextX * y;
  });
  return Math.abs(sum) / 2;
}

const cellArea = (accept: (label: number) => boolean) =>
  mesh.cells
    .filter((cell) => accept(labels[cell.id]))
    .reduce((sum, cell) => sum + ringArea(cell.polygon), 0);

/** Even-odd area of an outline whose holes lie inside its one outer ring. */
const filledArea = (rings: TPoint[][]) => {
  const areas = rings.map(ringArea).sort((a, b) => b - a);
  return areas.slice(1).reduce((rest, area) => rest - area, areas[0]);
};

describe('region outlines', () => {
  it('closes every ring', () => {
    for (const id of [0, 1]) {
      for (const ring of buildRegionRings(arcs, (label) => label === id)) {
        expect(ring[ring.length - 1]).toEqual(ring[0]);
      }
    }
  });

  it('gives the land one outer ring and one hole for the lake', () => {
    expect(buildRegionRings(arcs, (label) => label >= 0)).toHaveLength(2);
  });

  it('keeps the size of a region when smoothing it', () => {
    const land = filledArea(buildRegionRings(arcs, (label) => label >= 0));
    const expected = cellArea((label) => label >= 0);
    expect(Math.abs(land - expected) / expected).toBeLessThan(0.02);
  });

  it('leaves no gap between two countries: their areas add up to the land', () => {
    const land = filledArea(buildRegionRings(arcs, (label) => label >= 0));
    const left = filledArea(buildRegionRings(arcs, (label) => label === 0));
    const right = filledArea(buildRegionRings(arcs, (label) => label === 1));
    expect(left + right).toBeCloseTo(land, 4);
  });

  it('draws the same coast for two region sets that share their junctions', () => {
    const other = Int32Array.from(mesh.cells, (cell) => {
      if (labels[cell.id] === WATER_LABEL) return WATER_LABEL;
      return cell.site[1] < 150 ? 0 : 1;
    });
    const junctions = findJunctions(labels, mesh.edges);
    for (const id of findJunctions(other, mesh.edges)) junctions.add(id);
    const coastOf = (regionLabels: Int32Array) =>
      buildRegionArcs(regionLabels, mesh.edges, mesh.vertices, junctions)
        .filter((arc) => arc.labels.includes(WATER_LABEL) && !isFrameArc(arc))
        .flatMap((arc) => arc.points.map(([x, y]) => `${x.toFixed(6)},${y.toFixed(6)}`))
        .sort();
    expect([...new Set(coastOf(labels))]).toEqual([...new Set(coastOf(other))]);
  });

  it('keeps the frame of the map straight', () => {
    const frame = arcs.filter(isFrameArc).flatMap((arc) => arc.points);
    expect(frame.length).toBeGreaterThan(0);
    for (const [x, y] of frame) {
      const distance = Math.min(x, y, mesh.width - x, mesh.height - y);
      expect(Math.abs(distance)).toBeLessThan(1e-6);
    }
  });
});
