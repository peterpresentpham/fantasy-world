import { computeBorderFade, REGION_WASH } from 'src/services/rendering/borderFade';
import { labelCells } from 'src/services/rendering/regions';
import { extendColors, rasterizeCellColors } from 'src/services/rendering/terrainRaster';
import { getEthnicColor, getNationColor } from 'src/services/utils';
import { TCell, TDelaunayMesh } from 'src/types/global';
import { isLandCell } from './borders';
import { getMapGeometry, TMapGeometry } from './geometry';

type TTintKind = 'nation' | 'ethnic';

/** A picture whose opacity says how strongly the region colour shows at each point. */
function paintFadeMask(mesh: TDelaunayMesh, kind: TTintKind) {
  const { cells, width, height } = mesh;
  const labels = labelCells(cells, (cell) => (kind === 'nation' ? cell.nationId : cell.ethnicId));
  const fade = computeBorderFade(cells, labels);
  const colors = new Float32Array(cells.length * 3);
  fade.forEach((value, id) => {
    colors[id * 3] = value * 255;
  });
  const known = extendColors(cells, colors, isLandCell);
  const view = { x: 0, y: 0, scale: 1, width, height };
  const pixels = rasterizeCellColors(cells, mesh.delaunay.triangles, colors, known, view, null);
  for (let offset = 0; offset < pixels.length; offset += 4) {
    // No triangle reaches the strip along the frame; the plain wash belongs there
    pixels[offset + 3] = pixels[offset + 3] === 0 ? REGION_WASH * 255 : pixels[offset];
  }
  const mask = document.createElement('canvas');
  mask.width = width;
  mask.height = height;
  mask.getContext('2d')?.putImageData(new ImageData(pixels, width, height), 0, 0);
  return mask;
}

// The mask depends only on where the borders run, which is exactly when the geometry changes
const maskCache = new WeakMap<TMapGeometry, Map<TTintKind, HTMLCanvasElement>>();

function getFadeMask(mesh: TDelaunayMesh, geometry: TMapGeometry, kind: TTintKind) {
  let masks = maskCache.get(geometry);
  if (!masks) {
    masks = new Map();
    maskCache.set(geometry, masks);
  }
  let mask = masks.get(kind);
  if (!mask) {
    mask = paintFadeMask(mesh, kind);
    masks.set(kind, mask);
  }
  return mask;
}

/** Tints each nation or ethnic region, strongest along its border. */
export function drawRegionTint(
  context: CanvasRenderingContext2D,
  mesh: TDelaunayMesh,
  landCells: TCell[],
  kind: TTintKind,
  strength: number
) {
  const geometry = getMapGeometry(mesh, landCells);
  const { regions } = kind === 'nation' ? geometry.nation : geometry.getEthnic();

  // Flat colours with sharp outlines first, then the mask thins them out, then onto the map
  const layer = document.createElement('canvas');
  layer.width = context.canvas.width;
  layer.height = context.canvas.height;
  const layerContext = layer.getContext('2d');
  if (!layerContext) return;
  layerContext.setTransform(context.getTransform());
  for (const [regionId, fill] of regions) {
    layerContext.fillStyle =
      kind === 'nation' ? getNationColor(regionId) : getEthnicColor(mesh.ethnics, regionId);
    layerContext.fill(fill, 'evenodd');
  }
  layerContext.globalCompositeOperation = 'destination-in';
  layerContext.drawImage(getFadeMask(mesh, geometry, kind), 0, 0, mesh.width, mesh.height);

  context.save();
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.globalAlpha = strength;
  context.drawImage(layer, 0, 0);
  context.restore();
}
