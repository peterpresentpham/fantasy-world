import { TDeterministicMinHeap } from 'src/services/utils/collections';
import { TCell } from 'src/types/global';

/** Share of the region colour in the middle of a region, and what is added right at its border. */
export const REGION_WASH = 0.42;
const REGION_EDGE = 0.38;
/** World units over which the border colour fades out. */
const FADE_DISTANCE = 22;

/**
 * How strongly each cell takes its region's colour (0..1): strongest next to another region or
 * the sea, fading towards the middle. The frame of the map is not a border.
 */
export function computeBorderFade(cells: TCell[], labels: ArrayLike<number>): Float32Array {
  const distance = new Float64Array(cells.length).fill(FADE_DISTANCE);
  const frontier = new TDeterministicMinHeap<number>();
  const gap = (a: TCell, b: TCell) => Math.hypot(a.site[0] - b.site[0], a.site[1] - b.site[1]);

  for (const cell of cells) {
    for (const neighborId of cell.neighbors) {
      if (labels[neighborId] === labels[cell.id]) continue;
      // The border runs halfway between the two cells
      distance[cell.id] = Math.min(distance[cell.id], gap(cell, cells[neighborId]) / 2);
    }
    if (distance[cell.id] < FADE_DISTANCE) frontier.push(cell.id, distance[cell.id]);
  }

  while (frontier.size > 0) {
    const id = frontier.pop() as number;
    for (const neighborId of cells[id].neighbors) {
      if (labels[neighborId] !== labels[id]) continue;
      const next = distance[id] + gap(cells[id], cells[neighborId]);
      if (next >= distance[neighborId]) continue;
      distance[neighborId] = next;
      frontier.push(neighborId, next);
    }
  }

  return Float32Array.from(
    distance,
    (value) => REGION_WASH + REGION_EDGE * (1 - value / FADE_DISTANCE) ** 1.5
  );
}
