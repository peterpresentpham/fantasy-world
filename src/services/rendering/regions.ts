import { TCell, TEdge, TPoint, TVertex } from 'src/types/global';

/** Region labels for cells that belong to no region. Real region ids are never negative. */
export const WATER_LABEL = -1;
export const UNCLAIMED_LABEL = -2;
const OUTSIDE_LABEL = -3;

/** One smoothed stretch of border. Both regions beside it use the same points, so no gap can open. */
export type TRegionArc = {
  points: TPoint[];
  startVertexId: number;
  endVertexId: number;
  /** labels of the two regions the arc separates */
  labels: readonly [number, number];
};

type TBorderEdge = { a: number; b: number; low: number; high: number };

const SMOOTHING_PASSES = 2;
/** How far an edge's midpoint may move sideways, as a share of the edge's length. */
const WOBBLE = 0.22;

function hashUnit(a: number, b: number) {
  let hash = Math.imul(a + 1, 73856093) ^ Math.imul(b + 1, 19349663);
  hash = Math.imul(hash ^ (hash >>> 15), 0x2c1b3c6d);
  hash = Math.imul(hash ^ (hash >>> 12), 0x297a2d39);
  return ((hash ^ (hash >>> 15)) >>> 0) / 4294967295;
}

/** Chaikin corner cutting. The two ends of an open line stay where they are. */
function smoothLine(points: TPoint[], isClosed: boolean): TPoint[] {
  let current = points;
  for (let pass = 0; pass < SMOOTHING_PASSES; pass += 1) {
    const next: TPoint[] = isClosed ? [] : [current[0]];
    for (let index = 0; index < current.length - 1; index += 1) {
      const [ax, ay] = current[index];
      const [bx, by] = current[index + 1];
      next.push([ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25]);
      next.push([ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75]);
    }
    next.push(isClosed ? next[0] : current[current.length - 1]);
    current = next;
  }
  return current;
}

function traceLine(vertexIds: number[], vertices: TVertex[]): TPoint[] {
  const points: TPoint[] = [vertices[vertexIds[0]].point];
  for (let index = 1; index < vertexIds.length; index += 1) {
    const fromId = vertexIds[index - 1];
    const toId = vertexIds[index];
    const [ax, ay] = vertices[fromId].point;
    const [bx, by] = vertices[toId].point;
    const offset = (hashUnit(Math.min(fromId, toId), Math.max(fromId, toId)) - 0.5) * 2 * WOBBLE;
    points.push([(ax + bx) / 2 - (by - ay) * offset, (ay + by) / 2 + (bx - ax) * offset]);
    points.push([bx, by]);
  }
  return points;
}

/** The two labels an edge separates, lowest first, or null when both sides are the same. */
function getEdgeLabels(labels: ArrayLike<number>, cellIds: number[]) {
  const left = labels[cellIds[0]];
  const right = cellIds.length > 1 ? labels[cellIds[1]] : OUTSIDE_LABEL;
  if (left === right) return null;
  return left < right ? ([left, right] as const) : ([right, left] as const);
}

/** Vertices where more than two borders meet. Smoothing keeps these points in place. */
export function findJunctions(labels: ArrayLike<number>, edges: TEdge[]): Set<number> {
  const count = new Map<number, number>();
  for (const { vertexIds, cellIds } of edges) {
    if (vertexIds[0] === vertexIds[1] || !getEdgeLabels(labels, cellIds)) continue;
    for (const id of vertexIds) count.set(id, (count.get(id) ?? 0) + 1);
  }
  const junctions = new Set<number>();
  for (const [id, degree] of count) if (degree !== 2) junctions.add(id);
  return junctions;
}

/**
 * Joins the cell edges between differently labelled cells into long smooth lines. Two sets of
 * regions built with the same `junctions` share the exact same line wherever they share a coast.
 */
export function buildRegionArcs(
  labels: ArrayLike<number>,
  edges: TEdge[],
  vertices: TVertex[],
  junctions: ReadonlySet<number> = findJunctions(labels, edges)
): TRegionArc[] {
  const borderEdges: TBorderEdge[] = [];
  const edgesByVertex = new Map<number, number[]>();
  const addToVertex = (vertexId: number, edgeIndex: number) => {
    const list = edgesByVertex.get(vertexId);
    if (list) list.push(edgeIndex);
    else edgesByVertex.set(vertexId, [edgeIndex]);
  };

  for (const { vertexIds, cellIds } of edges) {
    const [a, b] = vertexIds;
    if (a === b) continue;
    const pair = getEdgeLabels(labels, cellIds);
    if (!pair) continue;
    const edgeIndex = borderEdges.length;
    borderEdges.push({ a, b, low: pair[0], high: pair[1] });
    addToVertex(a, edgeIndex);
    addToVertex(b, edgeIndex);
  }

  const used = new Uint8Array(borderEdges.length);
  const arcs: TRegionArc[] = [];

  const walk = (startVertexId: number, firstEdge: number) => {
    const { low, high } = borderEdges[firstEdge];
    const path = [startVertexId];
    let edgeIndex = firstEdge;
    let vertexId = startVertexId;
    while (edgeIndex >= 0) {
      used[edgeIndex] = 1;
      const edge = borderEdges[edgeIndex];
      vertexId = edge.a === vertexId ? edge.b : edge.a;
      path.push(vertexId);
      const around = edgesByVertex.get(vertexId) as number[];
      edgeIndex =
        !junctions.has(vertexId) && vertexId !== startVertexId
          ? (around.find((index) => used[index] === 0) ?? -1)
          : -1;
    }
    // The frame of the map is straight and has real corners
    const isFrame = low === OUTSIDE_LABEL;
    const isLoop = vertexId === startVertexId && !junctions.has(vertexId);
    arcs.push({
      points: isFrame
        ? path.map((id) => vertices[id].point)
        : smoothLine(traceLine(path, vertices), isLoop),
      startVertexId,
      endVertexId: vertexId,
      labels: [low, high],
    });
  };

  // Lines that start where three regions meet, then the closed loops that are left (islands)
  for (const [vertexId, around] of edgesByVertex) {
    if (!junctions.has(vertexId)) continue;
    for (const edgeIndex of around) if (used[edgeIndex] === 0) walk(vertexId, edgeIndex);
  }
  for (let index = 0; index < borderEdges.length; index += 1) {
    if (used[index] === 0) walk(borderEdges[index].a, index);
  }
  return arcs;
}

/** Closed outlines of everything `isInside` accepts. Fill them with the even-odd rule. */
export function buildRegionRings(
  arcs: TRegionArc[],
  isInside: (label: number) => boolean
): TPoint[][] {
  const outline = arcs.filter(({ labels }) => isInside(labels[0]) !== isInside(labels[1]));
  const byVertex = new Map<number, number[]>();
  outline.forEach((arc, index) => {
    for (const vertexId of [arc.startVertexId, arc.endVertexId]) {
      const list = byVertex.get(vertexId);
      if (list) list.push(index);
      else byVertex.set(vertexId, [index]);
    }
  });

  const used = new Uint8Array(outline.length);
  const rings: TPoint[][] = [];
  for (let first = 0; first < outline.length; first += 1) {
    if (used[first] === 1) continue;
    const ring: TPoint[] = [];
    const homeVertexId = outline[first].startVertexId;
    let vertexId = homeVertexId;
    let index = first;
    while (index >= 0) {
      used[index] = 1;
      const arc = outline[index];
      const isForward = arc.startVertexId === vertexId;
      const points = isForward ? arc.points : [...arc.points].reverse();
      for (const point of points) ring.push(point);
      vertexId = isForward ? arc.endVertexId : arc.startVertexId;
      if (vertexId === homeVertexId) break;
      index = byVertex.get(vertexId)?.find((candidate) => used[candidate] === 0) ?? -1;
    }
    rings.push(ring);
  }
  return rings;
}

/** True for a piece of the map's own frame, which is no real border. */
export function isFrameArc({ labels }: TRegionArc) {
  return labels[0] === OUTSIDE_LABEL;
}

/** A region label per cell; lakes and sea are water. */
export function labelCells(cells: TCell[], getRegionId: (cell: TCell) => number | null) {
  return Int32Array.from(cells, (cell) => {
    if (cell.isWater || cell.isLake) return WATER_LABEL;
    const regionId = getRegionId(cell);
    return regionId === null || regionId < 0 ? UNCLAIMED_LABEL : regionId;
  });
}
