import { TMapStyle } from 'src/configs/map/mapStyles';
import { VILLAGE_NAME_ZOOM, VILLAGE_ZOOM } from 'src/configs/map/viewport';
import { buildNationRoads } from 'src/services/logistics/roads';
import {
  createPlaceName,
  findSettlements,
  pickCompassSpot,
  placeMapSymbols,
  TMapSymbol,
  TSettlement,
} from 'src/services/rendering/mapSymbols';
import { TCell, TDisplaySettings, TMesh, TPoint } from 'src/types/global';
import { THolySite, TRuin } from 'src/types/lore';
import { isLandCell } from './borders';
import { drawPlaceName, getMapFontFamily } from './text';

export const COMPASS_RADIUS = 42;

type TMapPlaces = {
  getSymbols: () => TMapSymbol[];
  getSettlements: () => TSettlement[];
  getRoads: () => number[][];
  getCompassSpot: () => TPoint;
};

function once<T>(create: () => T): () => T {
  let made: { value: T } | null = null;
  return () => {
    made ??= { value: create() };
    return made.value;
  };
}

// `landCells` is a new list after every terrain stroke (see getMapGeometry)
const cache = new WeakMap<TCell[], { seed: string; places: TMapPlaces }>();

/** Everything that stands on the map, worked out the first time it is shown. */
export function getMapPlaces(mesh: TMesh, landCells: TCell[], seed: string): TMapPlaces {
  const cached = cache.get(landCells);
  if (cached?.seed === seed) return cached.places;
  const { cells, nations, width, height } = mesh;
  const places: TMapPlaces = {
    getSymbols: once(() => placeMapSymbols(cells, seed)),
    getSettlements: once(() => findSettlements(cells, seed)),
    getRoads: once(() => buildNationRoads(cells, nations)),
    getCompassSpot: once(() => pickCompassSpot(cells, width, height, COMPASS_RADIUS)),
  };
  cache.set(landCells, { seed, places });
  return places;
}

/** True when the land shows measured values, which symbols and villages would only hide. */
export function isShowingData(displaySettings: TDisplaySettings) {
  return (
    displaySettings.population ||
    displaySettings.temperature ||
    displaySettings.precipitation ||
    displaySettings.rainShadow ||
    displaySettings.economy
  );
}

export function drawRoads(
  context: CanvasRenderingContext2D,
  cells: TCell[],
  roads: number[][],
  style: TMapStyle,
  detailScale: number
) {
  const path = new Path2D();
  for (const road of roads) {
    const sites = road.map((id) => cells[id].site);
    path.moveTo(sites[0][0], sites[0][1]);
    for (let index = 1; index < sites.length - 1; index += 1) {
      const [x, y] = sites[index];
      const [nextX, nextY] = sites[index + 1];
      path.quadraticCurveTo(x, y, (x + nextX) / 2, (y + nextY) / 2);
    }
    const [endX, endY] = sites[sites.length - 1];
    path.lineTo(endX, endY);
  }
  context.save();
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.strokeStyle = style.label.halo;
  context.lineWidth = 2.6 * detailScale;
  context.globalAlpha = 0.5;
  context.stroke(path);
  context.strokeStyle = style.id === 'antique' ? '#7a4a26' : '#f3d9a4';
  context.lineWidth = 1.2 * detailScale;
  context.globalAlpha = 0.9;
  context.setLineDash([3.2 * detailScale, 2.4 * detailScale]);
  context.stroke(path);
  context.restore();
}

export function drawSettlements(
  context: CanvasRenderingContext2D,
  settlements: TSettlement[],
  style: TMapStyle,
  zoom: number,
  detailScale: number,
  displaySettings: TDisplaySettings
) {
  const fontFamily = getMapFontFamily();
  context.save();
  context.strokeStyle = style.id === 'antique' ? style.coast.color : '#111827';
  context.fillStyle = style.id === 'antique' ? '#eddcb4' : '#e5e7eb';
  for (const { x, y, name, isTown } of settlements) {
    if (!isTown && zoom < VILLAGE_ZOOM) continue;
    const size = (isTown ? 2.1 : 1.4) * detailScale;
    context.lineWidth = size * 0.45;
    context.beginPath();
    if (isTown) context.rect(x - size, y - size, size * 2, size * 2);
    else context.arc(x, y, size, 0, Math.PI * 2);
    context.fill();
    context.stroke();
    if (!displaySettings.labels || zoom < VILLAGE_NAME_ZOOM) continue;
    drawPlaceName(context, name, x, y - size - 5 * detailScale, {
      size: (isTown ? 8 : 6.8) * detailScale,
      spacing: 0,
      fontFamily,
      style: style.label,
    });
  }
  context.restore();
}

export function drawCityNames(
  context: CanvasRenderingContext2D,
  cells: TCell[],
  seed: string,
  style: TMapStyle,
  detailScale: number
) {
  const fontFamily = getMapFontFamily();
  for (const cell of cells) {
    if (!cell.isCapital && !cell.isEconomicHub) continue;
    const [x, y] = cell.site;
    drawPlaceName(context, createPlaceName(seed, cell.id), x, y - 11 * detailScale, {
      size: (cell.isCapital ? 11 : 9) * detailScale,
      spacing: 0,
      fontFamily,
      style: style.label,
    });
  }
}

/** Broken columns where a ruin stands. A ruin the sea has been painted over is gone. */
export function drawRuins(
  context: CanvasRenderingContext2D,
  cells: TCell[],
  ruins: TRuin[],
  style: TMapStyle,
  detailScale: number
) {
  const isAntique = style.id === 'antique';
  const size = 5 * detailScale;
  context.save();
  context.fillStyle = isAntique ? '#cdb78c' : '#d6d3d1';
  context.strokeStyle = isAntique ? style.coast.color : '#111827';
  context.lineJoin = 'round';
  context.lineWidth = size * 0.16;
  for (const { cellId } of ruins) {
    if (!isLandCell(cells[cellId])) continue;
    const [x, y] = cells[cellId].site;
    context.beginPath();
    context.rect(x - size, y + size * 0.55, size * 2, size * 0.35);
    for (const [left, height] of [
      [-0.85, 1.3],
      [-0.2, 0.7],
      [0.45, 1.05],
    ]) {
      // Each column ends in a slanted break
      context.moveTo(x + left * size, y + size * 0.55);
      context.lineTo(x + left * size, y + size * (0.55 - height));
      context.lineTo(x + (left + 0.4) * size, y + size * (0.8 - height));
      context.lineTo(x + (left + 0.4) * size, y + size * 0.55);
      context.closePath();
    }
    context.fill();
    context.stroke();
  }
  context.restore();
}

/** A rayed sun where a faith was founded, in the colour of that faith. */
export function drawHolySites(
  context: CanvasRenderingContext2D,
  cells: TCell[],
  sites: THolySite[],
  style: TMapStyle,
  detailScale: number
) {
  const size = 5.5 * detailScale;
  context.save();
  context.strokeStyle = style.id === 'antique' ? style.coast.color : '#111827';
  context.lineJoin = 'round';
  context.lineWidth = size * 0.18;
  for (const { cellId, color } of sites) {
    const [x, y] = cells[cellId].site;
    context.beginPath();
    for (let point = 0; point < 16; point += 1) {
      const angle = (point / 16) * Math.PI * 2 - Math.PI / 2;
      const radius = point % 2 === 0 ? size : size * 0.5;
      const px = x + Math.cos(angle) * radius;
      const py = y + Math.sin(angle) * radius;
      if (point === 0) context.moveTo(px, py);
      else context.lineTo(px, py);
    }
    context.closePath();
    context.fillStyle = color;
    context.fill();
    context.stroke();
  }
  context.restore();
}

export function drawRuinNames(
  context: CanvasRenderingContext2D,
  cells: TCell[],
  ruins: TRuin[],
  style: TMapStyle,
  detailScale: number
) {
  const fontFamily = getMapFontFamily();
  for (const { cellId, name } of ruins) {
    if (!isLandCell(cells[cellId])) continue;
    const [x, y] = cells[cellId].site;
    drawPlaceName(context, name, x, y + 11 * detailScale, {
      size: 7.5 * detailScale,
      spacing: 0,
      fontFamily,
      italic: true,
      style: style.label,
    });
  }
}
