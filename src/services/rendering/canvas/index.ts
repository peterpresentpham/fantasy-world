import { LANDFORM_CONFIG } from 'src/configs/map/landform-biome';
import { TMapStyle } from 'src/configs/map/mapStyles';
import { MINOR_RIVER_WIDTH } from 'src/configs/map/viewport';
import {
  extendColors,
  isSameList,
  rasterizeCellColors,
  softenColors,
  TRasterView,
} from 'src/services/rendering/terrainRaster';
import { getRiverStrokeWidth } from 'src/services/utils';
import { TCell, TCellStats, TDelaunayMesh, TDisplaySettings } from 'src/types/global';
import {
  getBiomeColor,
  getEconomyColor,
  getPopulationColor,
  getPrecipitationColor,
  getRainShadowColor,
  getTemperatureColor,
} from './heatmap';
import { isLandCell } from './borders';
import { drawCellShape, drawRiverCurve } from './primitives';
import { getSlopeLight, shadeColor } from './relief';
import { clamp01, interpolateColor, mixColors, parseColor, toRgbString, TRgbColor } from './shared';

const T_SITE_MARKER_LIMIT = 4000;
const T_UNIFORM_LAND_COLOR = '#3f3f46';
/** How much colour the terrain loses under a nation or ethnic tint, so the tint stays readable. */
const TINTED_TERRAIN_GRAY = 0.6;
const TERRAIN_SOFTENING = 0.45;
const SNOW_COLOR: TRgbColor = { r: 232, g: 244, b: 253 };

type TLayerPlan = {
  showUniformLand: boolean;
  showLandformReliefBase: boolean;
  showBiomeReliefBase: boolean;
  showShadedRelief: boolean;
  showSiteMarkers: boolean;
};

export function createLayerPlan(displaySettings: TDisplaySettings, totalCells: number): TLayerPlan {
  const showUniformLand =
    !displaySettings.landform &&
    !displaySettings.landformRelief &&
    !displaySettings.biome &&
    !displaySettings.biomeRelief &&
    !displaySettings.population &&
    !displaySettings.temperature &&
    !displaySettings.precipitation &&
    !displaySettings.rainShadow &&
    !displaySettings.economy;

  const showLandformReliefBase =
    displaySettings.landformRelief &&
    !displaySettings.landform &&
    !displaySettings.biome &&
    !displaySettings.population &&
    !displaySettings.temperature &&
    !displaySettings.precipitation &&
    !displaySettings.rainShadow &&
    !displaySettings.economy;

  const showBiomeReliefBase =
    displaySettings.biomeRelief &&
    !displaySettings.biome &&
    !displaySettings.landform &&
    !displaySettings.population &&
    !displaySettings.temperature &&
    !displaySettings.precipitation &&
    !displaySettings.rainShadow &&
    !displaySettings.economy;

  const showShadedRelief =
    (displaySettings.landformRelief || displaySettings.biomeRelief) &&
    (displaySettings.landform ||
      displaySettings.biome ||
      showLandformReliefBase ||
      showBiomeReliefBase) &&
    !displaySettings.population &&
    !displaySettings.temperature &&
    !displaySettings.precipitation &&
    !displaySettings.rainShadow &&
    !displaySettings.economy;

  const showSiteMarkers =
    (displaySettings.landform || displaySettings.biome) &&
    !displaySettings.population &&
    !displaySettings.temperature &&
    !displaySettings.precipitation &&
    !displaySettings.rainShadow &&
    !displaySettings.economy &&
    totalCells <= T_SITE_MARKER_LIMIT;

  return {
    showUniformLand,
    showLandformReliefBase,
    showBiomeReliefBase,
    showShadedRelief,
    showSiteMarkers,
  };
}

export function renderBackground(context: CanvasRenderingContext2D, width: number, height: number) {
  context.clearRect(0, 0, width, height);
  context.fillStyle = '#09131f';
  context.fillRect(0, 0, width, height);
}

type TLandLayer =
  | 'none'
  | 'landform'
  | 'biome'
  | 'population'
  | 'precipitation'
  | 'rainShadow'
  | 'temperature'
  | 'economy'
  | 'uniform';

/**
 * Display-mode checkboxes aren't mutually exclusive in the UI, but each
 * fill below is drawn fully opaque, so when several are enabled at once
 * only the last-enabled one ends up visible. This picks that single
 * winning layer up front instead of drawing (and fully overpainting) every
 * enabled layer in turn.
 */
function resolveActiveLandLayer(
  displaySettings: TDisplaySettings,
  layerPlan: TLayerPlan
): TLandLayer {
  let active: TLandLayer = layerPlan.showUniformLand ? 'uniform' : 'none';
  if (displaySettings.landform || layerPlan.showLandformReliefBase) active = 'landform';
  if (displaySettings.biome || layerPlan.showBiomeReliefBase) active = 'biome';
  if (displaySettings.population) active = 'population';
  if (displaySettings.precipitation) active = 'precipitation';
  if (displaySettings.rainShadow) active = 'rainShadow';
  if (displaySettings.temperature) active = 'temperature';
  if (displaySettings.economy) active = 'economy';
  return active;
}

type TTerrainPaint = {
  mesh: TDelaunayMesh;
  landCells: TCell[];
  land: Path2D;
  displaySettings: TDisplaySettings;
  layerPlan: TLayerPlan;
  mapCellStats: TCellStats;
  seaLevel: number;
  seed: string;
  style: TMapStyle;
  /** null paints the whole map and keeps the picture for later frames */
  view: TRasterView | null;
};

function getLandColor(
  cell: TCell,
  activeLayer: TLandLayer,
  stats: TCellStats,
  seaLevel: number
): TRgbColor {
  switch (activeLayer) {
    case 'landform':
      return parseColor(LANDFORM_CONFIG[cell.landform].color);
    case 'population':
      return parseColor(
        getPopulationColor(cell.population, stats.minPopulation, stats.maxPopulation)
      );
    case 'precipitation':
      return parseColor(getPrecipitationColor(cell.precipitation));
    case 'rainShadow':
      return parseColor(getRainShadowColor(cell.rainShadow));
    case 'temperature':
      return parseColor(
        getTemperatureColor(cell.temperature, stats.minTemperature, stats.maxTemperature)
      );
    case 'economy':
      return parseColor(getEconomyColor(cell.economy, stats.minEconomy, stats.maxEconomy));
    case 'biome': {
      const base = parseColor(getBiomeColor(cell, seaLevel));
      const elevNorm = (cell.elevation - seaLevel) / Math.max(1 - seaLevel, 0.001);
      if (elevNorm < 0.52 || cell.temperature > 0.3) return base;
      const snow = clamp01((elevNorm - 0.52) * 2.8 + (0.3 - cell.temperature) * 2) * 0.8;
      return mixColors(base, SNOW_COLOR, snow);
    }
    default:
      return parseColor(T_UNIFORM_LAND_COLOR);
  }
}

function getWaterColor(cell: TCell, seaLevel: number, style: TMapStyle): TRgbColor {
  const depth = clamp01((seaLevel - cell.elevation) / Math.max(seaLevel, 0.001));
  return mixColors(style.shallowWater, style.deepWater, depth);
}

type TPaintedLayer = {
  image: HTMLCanvasElement;
  view: TRasterView;
  edgeCells: { cell: TCell; color: string }[];
};

type TLastPaint = {
  /** tells which mesh it was; past years are copies of the cells on the same vertices */
  vertices: TDelaunayMesh['vertices'];
  colors: Float32Array;
  noiseSeed: string | null;
  layer: TPaintedLayer;
};
const lastPaints = new Map<'water' | 'land', TLastPaint>();

/** Paints one layer. A stroke that leaves all its colours alone gets the last picture again. */
function paintLayer(
  kind: 'water' | 'land',
  mesh: TDelaunayMesh,
  isInside: (cell: TCell) => boolean,
  getColor: (cell: TCell) => TRgbColor,
  noiseSeed: string | null,
  partialView: TRasterView | null
): TPaintedLayer {
  const { cells } = mesh;
  const view = partialView ?? { x: 0, y: 0, scale: 1, width: mesh.width, height: mesh.height };
  const { width, height } = view;
  const colors = new Float32Array(cells.length * 3);
  for (const cell of cells) {
    if (!isInside(cell)) continue;
    const { r, g, b } = getColor(cell);
    colors[cell.id * 3] = r;
    colors[cell.id * 3 + 1] = g;
    colors[cell.id * 3 + 2] = b;
  }
  if (noiseSeed !== null) softenColors(cells, colors, isInside, TERRAIN_SOFTENING);

  // Cells at the frame and the ones next to them cover every gap around the outermost triangles
  const edgeIds = new Set<number>();
  for (const edge of mesh.edges) {
    if (!edge.isBoundary) continue;
    const cell = cells[edge.cellIds[0]];
    edgeIds.add(cell.id);
    for (const id of cell.neighbors) edgeIds.add(id);
  }
  const edgeCells: TPaintedLayer['edgeCells'] = [];
  for (const id of edgeIds) {
    if (!isInside(cells[id])) continue;
    const [r, g, b] = colors.subarray(id * 3, id * 3 + 3);
    edgeCells.push({ cell: cells[id], color: toRgbString({ r, g, b }) });
  }
  const known = extendColors(cells, colors, isInside);
  // Cells outside the layer have no colour; mark them so they never compare equal to black
  for (const cell of cells) if (known[cell.id] === 0) colors[cell.id * 3] = -1;
  const last = lastPaints.get(kind);
  if (
    !partialView &&
    last?.vertices === mesh.vertices &&
    last.noiseSeed === noiseSeed &&
    isSameList(last.colors, colors)
  ) {
    return last.layer;
  }

  const pixels = rasterizeCellColors(
    cells,
    mesh.delaunay.triangles,
    colors,
    known,
    view,
    noiseSeed
  );
  const image = document.createElement('canvas');
  image.width = width;
  image.height = height;
  image.getContext('2d')?.putImageData(new ImageData(pixels, width, height), 0, 0);
  const layer = { image, edgeCells, view };
  if (!partialView) lastPaints.set(kind, { vertices: mesh.vertices, colors, noiseSeed, layer });
  return layer;
}

// Painting a layer takes tens of milliseconds, so it is kept until something it shows changes.
// `landCells` is a new list after every terrain stroke (see getMapGeometry).
const MAX_CACHED_LAYERS = 5;
const layerCache = new WeakMap<TCell[], Map<string, TPaintedLayer>>();

function getPaintedLayer(landCells: TCell[], key: string, paint: () => TPaintedLayer) {
  let layers = layerCache.get(landCells);
  if (!layers) {
    layers = new Map();
    layerCache.set(landCells, layers);
  }
  let layer = layers.get(key);
  if (!layer) {
    layer = paint();
    layers.set(key, layer);
    // Oldest first: a Map keeps the order in which keys were added
    if (layers.size > MAX_CACHED_LAYERS) layers.delete([...layers.keys()][0]);
  }
  return layer;
}

function drawPaintedLayer(
  context: CanvasRenderingContext2D,
  { image, view, edgeCells }: TPaintedLayer
) {
  // The triangles stop at the outermost cell centres; flat cells fill the strip up to the frame
  for (const { cell, color } of edgeCells) {
    drawCellShape(context, cell, color, 1, color, 1);
  }
  context.drawImage(image, view.x, view.y, view.width / view.scale, view.height / view.scale);
}

/** Paints the sea, then the land cut along the smooth coastline. */
export function renderTerrain(
  context: CanvasRenderingContext2D,
  paint: TTerrainPaint,
  /** drawn between sea and land */
  drawOnSea?: () => void
) {
  const { mesh, landCells, land, displaySettings, layerPlan, mapCellStats, seaLevel } = paint;
  const { seed, style, view } = paint;
  const { cells } = mesh;
  const getLayer = (key: string, create: () => TPaintedLayer) =>
    view ? create() : getPaintedLayer(landCells, key, create);

  const water = getLayer(`water:${style.id}:${seaLevel}:${seed}`, () =>
    paintLayer(
      'water',
      mesh,
      (cell) => !isLandCell(cell),
      (cell) => getWaterColor(cell, seaLevel, style),
      // Paper has a grain everywhere; the modern sea is smooth
      style.paperMix > 0 ? seed : null,
      view
    )
  );
  drawPaintedLayer(context, water);
  drawOnSea?.();

  const activeLayer = resolveActiveLandLayer(displaySettings, layerPlan);
  if (activeLayer === 'none') return;

  // Data layers stay clean: noise there would read as data
  const isTerrainLook = activeLayer === 'biome' || activeLayer === 'landform';
  const paperMix = isTerrainLook ? style.paperMix : style.dataPaperMix;
  const hasRelief = layerPlan.showShadedRelief;
  const isTinted = displaySettings.nationFill || displaySettings.ethnicFill;
  const key = `land:${style.id}:${activeLayer}:${isTinted}:${hasRelief}:${seaLevel}:${seed}`;
  const landLayer = getLayer(key, () =>
    paintLayer(
      'land',
      mesh,
      isLandCell,
      (cell) => {
        let color = getLandColor(cell, activeLayer, mapCellStats, seaLevel);
        if (isTinted) {
          const gray = color.r * 0.3 + color.g * 0.59 + color.b * 0.11;
          color = mixColors(color, { r: gray, g: gray, b: gray }, TINTED_TERRAIN_GRAY);
        }
        if (hasRelief) color = shadeColor(color, getSlopeLight(cell, cells));
        return paperMix > 0 ? mixColors(color, style.paper, paperMix) : color;
      },
      isTerrainLook ? seed : null,
      view
    )
  );
  context.save();
  context.clip(land, 'evenodd');
  drawPaintedLayer(context, landLayer);
  context.restore();
}

/** `showMinor` false leaves out the thin headwater stretches, so a zoomed-out map stays readable. */
export function renderRivers(
  context: CanvasRenderingContext2D,
  cells: TCell[],
  showMinor: boolean,
  style: TMapStyle['river'],
  detailScale: number
) {
  context.save();
  context.lineCap = 'round';

  for (const cell of cells) {
    if (!cell.isRiver || cell.downstreamId === null) continue;
    if (!showMinor && cell.riverWidth < MINOR_RIVER_WIDTH) continue;
    const downstreamCell = cells[cell.downstreamId];
    if (!downstreamCell) continue;

    const flowNorm = clamp01(cell.flow / 600);
    context.strokeStyle = interpolateColor(style.thin, style.wide, flowNorm);
    context.globalAlpha = 0.92 + flowNorm * 0.06;
    if (style.glow) {
      context.shadowColor = interpolateColor(
        { r: 147, g: 223, b: 245 },
        { r: 66, g: 165, b: 245 },
        flowNorm
      );
      context.shadowBlur = 2 + flowNorm * 4;
    }

    drawRiverCurve(context, cell, downstreamCell);
    context.lineWidth = getRiverStrokeWidth(cell) * detailScale;
    context.stroke();
  }
  context.restore();
}
