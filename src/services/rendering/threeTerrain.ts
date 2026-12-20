import * as THREE from 'three';
import { LANDFORM_CONFIG } from 'src/configs/map/landform-biome';
import { TERRAIN_HEIGHTS } from 'src/configs/map/three';
import { getBiomeColor } from 'src/services/rendering/canvas/heatmap';
import { clamp } from 'src/services/utils/math';
import { TCell, TLandform, TMesh } from 'src/types/global';

const LANDFORM_HEIGHT: Partial<Record<TLandform, number>> = {
  mountain: 2.1,
  volcanic_field: 2.1,
  hills: 1.4,
  plateau: 1.3,
  valley: 0.8,
};
const SAND = new THREE.Color('#b89a6a');
const SNOW = new THREE.Color('#e9eef5');
const DEEP_FLOOR = new THREE.Color('#12303a');

/** Height above the sea surface; the floor of the sea is below zero, all land is above it. */
export function getCellHeight(
  { elevation, landform, isWater }: Pick<TCell, 'elevation' | 'landform' | 'isWater'>,
  seaLevel: number
): number {
  if (isWater) {
    const depth = clamp((seaLevel - elevation) / Math.max(seaLevel, 0.001), 0, 1);
    return -1.5 - depth * TERRAIN_HEIGHTS.seaFloor;
  }
  const rise = clamp((elevation - seaLevel) / Math.max(1 - seaLevel, 0.001), 0, 1);
  return TERRAIN_HEIGHTS.shore + rise * TERRAIN_HEIGHTS.land * (LANDFORM_HEIGHT[landform] ?? 1);
}

function getCellColor(cell: TCell, seaLevel: number): THREE.Color {
  const height = getCellHeight(cell, seaLevel);
  if (cell.isWater) return SAND.clone().lerp(DEEP_FLOOR, clamp(-height / 8, 0, 1));
  const biome = new THREE.Color(getBiomeColor(cell, seaLevel));
  const color = biome.lerp(new THREE.Color(LANDFORM_CONFIG[cell.landform].color), 0.3);
  if (cell.landform === 'mountain') color.lerp(SNOW, clamp((height - 32) / 14, 0, 0.75));
  return color;
}

type TSkirt = { positions: number[]; colors: number[]; indices: number[] };

/** A wall from one edge of the frame down to the base, with points of its own for a sharp corner. */
function addSkirt(
  skirt: TSkirt,
  pointCount: number,
  positions: Float32Array,
  colors: Float32Array,
  [first, second]: [number, number]
) {
  const start = pointCount + skirt.positions.length / 3;
  for (const id of [first, second]) {
    const [x, y, z] = positions.subarray(id * 3, id * 3 + 3);
    skirt.positions.push(x, y, z, x, TERRAIN_HEIGHTS.base, z);
    const [red, green, blue] = colors.subarray(id * 3, id * 3 + 3);
    for (let level = 0; level < 2; level += 1) {
      skirt.colors.push(red * 0.6, green * 0.6, blue * 0.6);
    }
  }
  skirt.indices.push(start + 1, start + 3, start + 2, start + 1, start + 2, start);
}

/**
 * One smooth surface for the whole map: every cell is a fan of triangles around its own centre, and
 * neighbouring cells share the points between them, so there are no steps from cell to cell. A
 * skirt closes the sides along the frame. The caller owns the geometry's lifetime.
 */
export function buildTerrainGeometry(
  { cells, edges, vertices }: Pick<TMesh, 'cells' | 'edges' | 'vertices'>,
  seaLevel: number
): THREE.BufferGeometry | null {
  if (cells.length === 0) return null;

  // Cell centres come first, then the corners. A corner is the average of the cells around it.
  const cornerOffset = cells.length;
  const pointCount = cells.length + vertices.length;
  const positions = new Float32Array(pointCount * 3);
  const colors = new Float32Array(pointCount * 3);
  const sharing = new Uint8Array(vertices.length);
  for (const cell of cells) {
    const height = getCellHeight(cell, seaLevel);
    const { r, g, b } = getCellColor(cell, seaLevel);
    positions.set([cell.site[0], height, cell.site[1]], cell.id * 3);
    colors.set([r, g, b], cell.id * 3);
    for (const id of cell.vertexIds) {
      const offset = (cornerOffset + id) * 3;
      sharing[id] += 1;
      positions[offset + 1] += height;
      colors[offset] += r;
      colors[offset + 1] += g;
      colors[offset + 2] += b;
    }
  }
  for (const { id, point } of vertices) {
    const offset = (cornerOffset + id) * 3;
    const count = Math.max(1, sharing[id]);
    positions[offset] = point[0];
    positions[offset + 1] /= count;
    positions[offset + 2] = point[1];
    for (let channel = 0; channel < 3; channel += 1) colors[offset + channel] /= count;
  }

  const indices: number[] = [];
  const skirt: TSkirt = { positions: [], colors: [], indices: [] };
  for (const cell of cells) {
    const corners = cell.vertexIds;
    corners.forEach((id, index) => {
      const nextId = corners[(index + 1) % corners.length];
      const [ax, ay] = vertices[id].point;
      const [bx, by] = vertices[nextId].point;
      const [x, y] = cell.site;
      // Faces must turn the same way whatever the order of the corners, or light hits the wrong side
      const isClockwise = (ax - x) * (by - y) - (ay - y) * (bx - x) > 0;
      const [first, second] = isClockwise ? [nextId, id] : [id, nextId];
      indices.push(cell.id, cornerOffset + first, cornerOffset + second);
      if (edges[cell.edgeIds[index]]?.isBoundary) {
        addSkirt(skirt, pointCount, positions, colors, [
          cornerOffset + first,
          cornerOffset + second,
        ]);
      }
    });
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([...positions, ...skirt.positions], 3)
  );
  geometry.setAttribute('color', new THREE.Float32BufferAttribute([...colors, ...skirt.colors], 3));
  geometry.setIndex([...indices, ...skirt.indices]);
  geometry.computeVertexNormals();
  return geometry;
}
