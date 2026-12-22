import {
  TCell,
  TCellStats,
  TDelaunayMesh,
  TDisplaySettings,
  TEthnic,
  TNation,
  TPoint,
} from 'src/types/global';
import { THolySite, TRuin } from 'src/types/lore';
import { MAP_STYLES, TMapStyleId } from 'src/configs/map/mapStyles';
import {
  CITY_NAME_ZOOM,
  MINOR_RIVER_ZOOM,
  RIVER_NAME_ZOOM,
  ROAD_ZOOM,
  TOWN_ZOOM,
} from 'src/configs/map/viewport';
import { createLayerPlan, renderBackground, renderRivers, renderTerrain } from './canvas';
import {
  drawCompass,
  drawInkCity,
  drawMapFrame,
  drawMapSymbols,
  drawSeaLines,
} from './canvas/antique';
import { drawBorders, drawCoastline } from './canvas/borders';
import { getMapGeometry } from './canvas/geometry';
import {
  renderIsoBackgroundAndTerrain,
  renderIsoOverlays,
  renderIsoRegionFill,
} from './canvas/iso-renderer';
import { isoProjectCellPolygon, TIsoCanvasDims } from './canvas/isometric';
import { drawLogisticsRoute, drawRegionNames, drawUrbanHierarchy } from './canvas/overlays';
import { drawSiteMarker } from './canvas/primitives';
import {
  COMPASS_RADIUS,
  drawCityNames,
  drawRoads,
  drawRuinNames,
  drawHolySites,
  drawRuins,
  drawSettlements,
  getMapPlaces,
  isShowingData,
} from './canvas/places';
import { drawCurvedRegionNames, drawRiverNames, getMapFontFamily } from './canvas/text';
import { drawRegionTint } from './canvas/tint';
import { TRasterView } from './terrainRaster';
import { TMessages } from 'src/types/i18n';

type TIsoInputs = {
  sortedWaterCells: TCell[];
  sortedLandCells: TCell[];
  displaySettings: TDisplaySettings;
  mapCellStats: TCellStats;
  cells: TCell[];
  landCells: TCell[];
  nations: TNation[];
  ethnics: TEthnic[];
  logisticsEnabled: boolean;
  routeCellIds: number[];
  startCellId: number | null;
  goalCellId: number | null;
};

export type TTopDownInputs = {
  mesh: TDelaunayMesh;
  landCells: TCell[];
  /** today's world: symbols, villages and the compass stay put while `mesh` shows the past */
  present: { mesh: TDelaunayMesh; landCells: TCell[] };
  ruins: TRuin[];
  /** founding cities of the faiths on the religion map; empty elsewhere */
  holySites: THolySite[];
  isPast: boolean;
  /** leaves out cities, towns and roads, which would give a daily game away */
  hidesPlaces: boolean;
  displaySettings: TDisplaySettings;
  layerPlan: ReturnType<typeof createLayerPlan>;
  mapCellStats: TCellStats;
  logisticsEnabled: boolean;
  routeCellIds: number[];
  startCellId: number | null;
  goalCellId: number | null;
  seaLevel: number;
  seed: string;
  styleId: TMapStyleId;
  /** texts of the language on screen, for words drawn on the map */
  messages: TMessages;
};

/** A sharp picture of one part of the map. The context must already be moved and scaled to it. */
export type TDetailView = {
  /** part of the world to paint, with the resolution for the colour layers */
  raster: TRasterView;
  /** how far the reader has zoomed in; decides which details appear and how big they are */
  zoom: number;
};

export function renderIsometric(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  dims: TIsoCanvasDims,
  elevScale: number,
  inputs: TIsoInputs
) {
  const { ox, oy } = { ox: dims.offsetX, oy: dims.offsetY };
  const es = elevScale;
  const {
    sortedWaterCells,
    sortedLandCells,
    displaySettings,
    mapCellStats,
    cells,
    landCells,
    nations,
    ethnics,
    logisticsEnabled,
    routeCellIds,
    startCellId,
    goalCellId,
  } = inputs;

  // Background + terrain
  renderIsoBackgroundAndTerrain(
    ctx,
    canvasW,
    canvasH,
    ox,
    oy,
    es,
    sortedWaterCells,
    sortedLandCells,
    displaySettings,
    mapCellStats,
    cells
  );

  const getPoly = (poly: TPoint[], elev: number) => isoProjectCellPolygon(poly, elev, ox, oy, es);
  const getPt = (px: number, py: number, elev: number) =>
    isoProjectCellPolygon([[px, py]] as TPoint[], elev, ox, oy, es)[0];

  // Nation/Ethnic fill
  if (displaySettings.nationFill || displaySettings.ethnicFill) {
    renderIsoRegionFill(
      ctx,
      sortedLandCells,
      getPoly,
      displaySettings.nationFill,
      displaySettings.ethnicFill,
      ethnics
    );
  }

  // Overlays (borders, rivers, labels, logistics)
  renderIsoOverlays({
    ctx,
    getPt,
    landCells,
    allCells: cells,
    displaySettings,
    nations,
    ethnics,
    logisticsEnabled,
    routeCellIds,
    startCellId,
    goalCellId,
  });
}

/**
 * Draws the flat map. Without `detail` it paints the whole world the way it looks unzoomed; that
 * picture is also what the minimap and the PNG export use.
 */
export function renderTopDown(
  ctx: CanvasRenderingContext2D,
  inputs: TTopDownInputs,
  detail: TDetailView | null = null
) {
  const { mesh, landCells, displaySettings, layerPlan, seaLevel, seed } = inputs;
  const { cells, nations, ethnics, rivers, width, height } = mesh;
  const style = MAP_STYLES[inputs.styleId];
  const isAntique = style.id === 'antique';
  const zoom = detail?.zoom ?? 1;
  // Lines and text grow slower than the map, so zooming in makes room for more detail
  const detailScale = zoom ** -0.55;

  renderBackground(ctx, width, height);
  if (cells.length === 0) return;

  const geometry = getMapGeometry(mesh, landCells);
  // The coast is the same in every year, so the kept sea lines serve the whole timeline
  const presentCoast = inputs.isPast
    ? getMapGeometry(inputs.present.mesh, inputs.present.landCells).coast
    : geometry.coast;
  const raster = detail?.raster ?? null;
  const seaView = raster
    ? {
        x: raster.x,
        y: raster.y,
        width: raster.width / raster.scale,
        height: raster.height / raster.scale,
      }
    : { x: 0, y: 0, width, height };
  renderTerrain(
    ctx,
    {
      mesh,
      landCells,
      land: geometry.land,
      displaySettings,
      layerPlan,
      mapCellStats: inputs.mapCellStats,
      seaLevel,
      seed,
      style,
      view: raster,
    },
    isAntique ? () => drawSeaLines(ctx, presentCoast, seaView, raster === null) : undefined
  );

  if (displaySettings.nationFill) drawRegionTint(ctx, mesh, landCells, 'nation', style.tint);
  if (displaySettings.ethnicFill) drawRegionTint(ctx, mesh, landCells, 'ethnic', style.tint);

  const isDataLayer = isShowingData(displaySettings);
  if (displaySettings.rivers) {
    renderRivers(ctx, cells, zoom >= MINOR_RIVER_ZOOM, style.river, detailScale);
  }
  drawBorders(
    ctx,
    geometry,
    {
      nation: displaySettings.nationBorders,
      ethnic: displaySettings.ethnicBorders,
      province: displaySettings.nationBorders && displaySettings.provinceBorders,
    },
    style.border,
    detailScale
  );
  drawCoastline(ctx, geometry.coast, style.coast, detailScale);

  const places = getMapPlaces(inputs.present.mesh, inputs.present.landCells, seed);
  const hasTowns = !inputs.isPast && !inputs.hidesPlaces;
  if (!isDataLayer) {
    if (hasTowns && zoom >= ROAD_ZOOM && displaySettings.nationBorders) {
      drawRoads(ctx, cells, places.getRoads(), style, detailScale);
    }
    if (isAntique) drawMapSymbols(ctx, places.getSymbols());
    if (isAntique || zoom >= TOWN_ZOOM) drawRuins(ctx, cells, inputs.ruins, style, detailScale);
    if (hasTowns && zoom >= TOWN_ZOOM) {
      drawSettlements(ctx, places.getSettlements(), style, zoom, detailScale, displaySettings);
    }
  }

  drawHolySites(ctx, cells, inputs.holySites, style, detailScale);

  if (displaySettings.nationBorders && !inputs.hidesPlaces) {
    if (isAntique) {
      for (const cell of cells) {
        if (cell.isCapital || cell.isEconomicHub) {
          drawInkCity(ctx, cell.site, (cell.isCapital ? 4.6 : 3.6) * detailScale, cell.isCapital);
        }
      }
    } else {
      drawUrbanHierarchy(ctx, cells, detailScale);
    }
  }

  const { labels } = displaySettings;
  if (labels && displaySettings.rivers && zoom >= RIVER_NAME_ZOOM) {
    drawRiverNames(ctx, rivers, style, 9 * detailScale, inputs.messages);
  }
  const showsEthnic =
    displaySettings.ethnicLabels ||
    (labels && (displaySettings.ethnicFill || displaySettings.ethnicBorders));
  const labelMode = showsEthnic
    ? 'ethnic'
    : labels && displaySettings.nationBorders
      ? 'nation'
      : null;
  if (labelMode && isAntique) {
    drawCurvedRegionNames(
      ctx,
      cells,
      landCells,
      labelMode === 'nation' ? nations : ethnics,
      labelMode === 'nation' ? 'nationId' : 'ethnicId',
      style.label,
      detailScale
    );
  } else if (labelMode) {
    drawRegionNames(ctx, cells, nations, ethnics, labelMode, detailScale);
  }
  if (labels && displaySettings.nationBorders && !inputs.hidesPlaces && zoom >= CITY_NAME_ZOOM) {
    drawCityNames(ctx, cells, seed, style, detailScale);
    if (!isDataLayer) drawRuinNames(ctx, cells, inputs.ruins, style, detailScale);
  }

  if (layerPlan.showSiteMarkers) {
    for (const cell of cells) {
      drawSiteMarker(ctx, cell, 1.4, cell.isWater ? '#dbeafe' : '#fef3c7', 0.22);
    }
  }

  if (inputs.logisticsEnabled) {
    const { routeCellIds, startCellId, goalCellId } = inputs;
    drawLogisticsRoute(ctx, cells, routeCellIds, startCellId, goalCellId, detailScale);
  }

  if (isAntique) {
    drawCompass(ctx, places.getCompassSpot(), COMPASS_RADIUS, getMapFontFamily());
    drawMapFrame(ctx, width, height);
  }
}
