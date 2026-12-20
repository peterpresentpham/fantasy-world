import {
  buildRegionArcs,
  buildRegionRings,
  findJunctions,
  labelCells,
  TRegionArc,
  UNCLAIMED_LABEL,
  WATER_LABEL,
} from 'src/services/rendering/regions';
import { isSameList } from 'src/services/rendering/terrainRaster';
import { TCell, TEdge, TMesh, TPoint } from 'src/types/global';

export type TRegionShapes = {
  /** filled outline per region id */
  regions: Map<number, Path2D>;
  /** borders between two regions, without the coast */
  borders: Path2D;
};

export type TMapGeometry = {
  land: Path2D;
  coast: Path2D;
  nation: TRegionShapes;
  getEthnic: () => TRegionShapes;
  getProvinceBorders: () => Path2D;
};

function addLine(path: Path2D, points: TPoint[]) {
  path.moveTo(points[0][0], points[0][1]);
  for (let index = 1; index < points.length; index += 1) {
    path.lineTo(points[index][0], points[index][1]);
  }
}

function toLinePath(arcs: TRegionArc[]) {
  const path = new Path2D();
  for (const arc of arcs) addLine(path, arc.points);
  return path;
}

function toFillPath(rings: TPoint[][]) {
  const path = new Path2D();
  for (const ring of rings) {
    addLine(path, ring);
    path.closePath();
  }
  return path;
}

const isLandLabel = (label: number) => label >= 0 || label === UNCLAIMED_LABEL;

function buildRegionShapes(arcs: TRegionArc[]): TRegionShapes {
  const arcsByRegion = new Map<number, TRegionArc[]>();
  for (const arc of arcs) {
    for (const label of arc.labels) {
      if (label < 0) continue;
      const list = arcsByRegion.get(label);
      if (list) list.push(arc);
      else arcsByRegion.set(label, [arc]);
    }
  }
  const regions: TRegionShapes['regions'] = new Map();
  for (const [id, regionArcs] of arcsByRegion) {
    regions.set(id, toFillPath(buildRegionRings(regionArcs, (label) => label === id)));
  }
  return {
    regions,
    borders: toLinePath(arcs.filter(({ labels }) => labels[0] >= 0 && labels[1] >= 0)),
  };
}

function buildMapGeometry(
  { cells, edges, vertices }: TMesh,
  nationLabels: Int32Array,
  ethnicLabels: Int32Array
): TMapGeometry {
  // Land, nations and ethnic groups share one coastline, so every fill ends exactly at the coast
  const junctions = findJunctions(nationLabels, edges);
  for (const id of findJunctions(ethnicLabels, edges)) junctions.add(id);
  const nationArcs = buildRegionArcs(nationLabels, edges, vertices, junctions);
  let ethnic: TRegionShapes | null = null;
  let provinceBorders: Path2D | null = null;

  return {
    land: toFillPath(buildRegionRings(nationArcs, isLandLabel)),
    coast: toLinePath(
      nationArcs.filter(({ labels }) => labels.includes(WATER_LABEL) && labels.some(isLandLabel))
    ),
    nation: buildRegionShapes(nationArcs),
    getEthnic() {
      ethnic ??= buildRegionShapes(buildRegionArcs(ethnicLabels, edges, vertices, junctions));
      return ethnic;
    },
    getProvinceBorders() {
      if (provinceBorders) return provinceBorders;
      // Province ids may repeat between nations, so number each (nation, province) pair
      const idByPair = new Map<string, number>();
      const nationByPair: number[] = [];
      const labels = labelCells(cells, (cell) => {
        if (cell.nationId === null || cell.provinceId === null) return null;
        const key = `${cell.nationId}:${cell.provinceId}`;
        let id = idByPair.get(key);
        if (id === undefined) {
          id = nationByPair.length;
          idByPair.set(key, id);
          nationByPair.push(cell.nationId);
        }
        return id;
      });
      provinceBorders = toLinePath(
        buildRegionArcs(labels, edges, vertices).filter(
          ({ labels: [low, high] }) =>
            low >= 0 && high >= 0 && nationByPair[low] === nationByPair[high]
        )
      );
      return provinceBorders;
    },
  };
}

// Keyed by the list of land cells, which is rebuilt after every terrain stroke; `cells` itself is
// changed in place while painting and would keep serving old outlines.
const cache = new WeakMap<TCell[], TMapGeometry>();

type TLastBuild = {
  edges: TEdge[];
  nationLabels: Int32Array;
  ethnicLabels: Int32Array;
  geometry: TMapGeometry;
};
let lastBuild: TLastBuild | null = null;

/**
 * Outlines of everything on the map. Most terrain strokes turn land into other land and move no
 * border, so the last outlines are used again (the same object) when all labels are unchanged.
 */
export function getMapGeometry(mesh: TMesh, landCells: TCell[]): TMapGeometry {
  const cached = cache.get(landCells);
  if (cached) return cached;

  const nationLabels = labelCells(mesh.cells, (cell) => cell.nationId);
  const ethnicLabels = labelCells(mesh.cells, (cell) => cell.ethnicId);
  const isUnchanged =
    lastBuild !== null &&
    lastBuild.edges === mesh.edges &&
    isSameList(lastBuild.nationLabels, nationLabels) &&
    isSameList(lastBuild.ethnicLabels, ethnicLabels);
  const geometry =
    isUnchanged && lastBuild
      ? lastBuild.geometry
      : buildMapGeometry(mesh, nationLabels, ethnicLabels);
  lastBuild = { edges: mesh.edges, nationLabels, ethnicLabels, geometry };
  cache.set(landCells, geometry);
  return geometry;
}
