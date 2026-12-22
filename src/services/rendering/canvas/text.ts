import { TMapStyle } from 'src/configs/map/mapStyles';
import { fitLabelCurve, largestPiece, TLabelCurve } from 'src/services/rendering/labelCurve';
import { clamp } from 'src/services/utils/math';
import { TCell, TEthnic, TNation, TPoint, TRiver } from 'src/types/global';
import { isLandCell } from './borders';
import { fill } from 'src/services/utils/i18n';
import { TMessages } from 'src/types/i18n';

const MIN_REGION_CELLS = 12;
/** Average glyph width of the map font, as a share of the font size. */
const GLYPH_WIDTH = 0.56;

type TTextStyle = {
  size: number;
  /** extra space after each letter, in world units */
  spacing: number;
  fontFamily: string;
  italic?: boolean;
  style: TMapStyle['label'];
};

/** The family name next/font gave the map font; it is only known in the browser. */
export function getMapFontFamily() {
  const family = getComputedStyle(document.documentElement).getPropertyValue('--font-fell').trim();
  return family ? `${family}, Georgia, serif` : 'Georgia, serif';
}

function applyTextStyle(context: CanvasRenderingContext2D, text: TTextStyle) {
  context.font = `${text.italic ? 'italic ' : ''}${text.size}px ${text.fontFamily}`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.lineJoin = 'round';
  context.lineWidth = (text.style.haloWidth * text.size) / 13;
  context.strokeStyle = text.style.halo;
  context.fillStyle = text.style.fill;
}

function pointAt(points: TPoint[], lengths: number[], distance: number) {
  let index = 1;
  while (index < points.length - 1 && lengths[index] < distance) index += 1;
  const [ax, ay] = points[index - 1];
  const [bx, by] = points[index];
  const span = lengths[index] - lengths[index - 1];
  const t = span > 0 ? (distance - lengths[index - 1]) / span : 0;
  return { x: ax + (bx - ax) * t, y: ay + (by - ay) * t, angle: Math.atan2(by - ay, bx - ax) };
}

/** Draws text centred on a line, turning each letter with it. Returns false when it does not fit. */
export function drawTextOnLine(
  context: CanvasRenderingContext2D,
  text: string,
  line: TPoint[],
  textStyle: TTextStyle
) {
  const points = line[0][0] <= line[line.length - 1][0] ? line : [...line].reverse();
  const lengths = [0];
  for (let index = 1; index < points.length; index += 1) {
    const [ax, ay] = points[index - 1];
    const [bx, by] = points[index];
    lengths.push(lengths[index - 1] + Math.hypot(bx - ax, by - ay));
  }

  context.save();
  applyTextStyle(context, textStyle);
  const letters = [...text];
  const widths = letters.map((letter) => context.measureText(letter).width);
  const total =
    widths.reduce((sum, width) => sum + width, 0) + textStyle.spacing * (letters.length - 1);
  const start = (lengths[lengths.length - 1] - total) / 2;
  if (start < 0) {
    context.restore();
    return false;
  }

  const transform = context.getTransform();
  // All halos first, so one letter's halo never covers the letter before it
  for (const pass of ['halo', 'letters'] as const) {
    let distance = start;
    letters.forEach((letter, index) => {
      const spot = pointAt(points, lengths, distance + widths[index] / 2);
      distance += widths[index] + textStyle.spacing;
      context.translate(spot.x, spot.y);
      context.rotate(spot.angle);
      if (pass === 'halo') context.strokeText(letter, 0, 0);
      else context.fillText(letter, 0, 0);
      context.setTransform(transform);
    });
  }
  context.restore();
  return true;
}

export function drawPlaceName(
  context: CanvasRenderingContext2D,
  name: string,
  x: number,
  y: number,
  textStyle: TTextStyle
) {
  context.save();
  applyTextStyle(context, textStyle);
  context.strokeText(name, x, y);
  context.fillText(name, x, y);
  context.restore();
}

type TRegionKey = 'nationId' | 'ethnicId';
const curveCache = new WeakMap<TCell[], Map<TRegionKey, Map<number, TLabelCurve>>>();

function getLabelCurves(cells: TCell[], landCells: TCell[], key: TRegionKey) {
  let byKey = curveCache.get(landCells);
  if (!byKey) {
    byKey = new Map();
    curveCache.set(landCells, byKey);
  }
  let curves = byKey.get(key);
  if (!curves) {
    curves = new Map();
    const idsByRegion = new Map<number, number[]>();
    for (const cell of landCells) {
      const regionId = cell[key];
      if (regionId === null || regionId < 0 || !isLandCell(cell)) continue;
      const ids = idsByRegion.get(regionId);
      if (ids) ids.push(cell.id);
      else idsByRegion.set(regionId, [cell.id]);
    }
    for (const [regionId, ids] of idsByRegion) {
      if (ids.length < MIN_REGION_CELLS) continue;
      const curve = fitLabelCurve(largestPiece(cells, ids).map((id) => cells[id].site));
      if (curve) curves.set(regionId, curve);
    }
    byKey.set(key, curves);
  }
  return curves;
}

/** Writes each region's name along an arc through its longest stretch of land. */
export function drawCurvedRegionNames(
  context: CanvasRenderingContext2D,
  cells: TCell[],
  landCells: TCell[],
  regions: readonly (TNation | TEthnic)[],
  key: TRegionKey,
  style: TMapStyle['label'],
  detailScale: number
) {
  const curves = getLabelCurves(cells, landCells, key);
  const fontFamily = getMapFontFamily();
  for (const { id, name } of regions) {
    const curve = curves.get(id);
    if (!curve) continue;
    const fitted = (curve.length * 0.86) / (name.length * GLYPH_WIDTH * 1.25);
    const size = clamp(Math.min(fitted, curve.thickness * 0.75), 10, 34) * detailScale;
    const natural = name.length * GLYPH_WIDTH * size;
    const spacing = clamp((curve.length * 0.7 - natural) / name.length, 0, size * 0.55);
    const textStyle = { size, spacing, fontFamily, style };
    if (drawTextOnLine(context, name, curve.points, textStyle)) continue;
    // Too small for its own name: write it straight across
    const middle = curve.points[Math.floor(curve.points.length / 2)];
    drawPlaceName(context, name, middle[0], middle[1], textStyle);
  }
}

/** River names come as "Thal-8 river"; on the map that reads better as "Thal River". */
/** "Glen-3 stream" → "Glen Stream" in English, "Suối Glen" in Vietnamese. */
export function toMapRiverName(name: string, t: TMessages) {
  const match = /^(\S+?)(?:-\d+)? (\S+)$/.exec(name);
  if (!match) return name;
  const [, prefix, kind] = match;
  const word =
    t.riverNames.kinds[kind as keyof TMessages['riverNames']['kinds']] ??
    kind.charAt(0).toUpperCase() + kind.slice(1);
  return fill(t.riverNames.name, { prefix, kind: word });
}

/** Writes river names along the longest rivers. */
export function drawRiverNames(
  context: CanvasRenderingContext2D,
  rivers: TRiver[],
  style: TMapStyle,
  size: number,
  t: TMessages
) {
  const { r, g, b } = style.river.wide;
  const textStyle: TTextStyle = {
    size,
    spacing: size * 0.08,
    fontFamily: getMapFontFamily(),
    italic: true,
    style: { ...style.label, fill: style.river.glow ? '#cfeaff' : `rgb(${r}, ${g}, ${b})` },
  };
  for (const river of rivers) {
    if (river.polyline.length < 3 || !river.name) continue;
    // Smooth the bends away, then lift the line so the text sits beside the water
    const line = river.polyline.map(([x, y], index, all): TPoint => {
      const near = all.slice(Math.max(0, index - 3), index + 4);
      const meanX = near.reduce((sum, [px]) => sum + px, 0) / near.length;
      const meanY = near.reduce((sum, [, py]) => sum + py, 0) / near.length;
      return [(x + meanX * 3) / 4, (y + meanY * 3) / 4 - size * 0.75];
    });
    drawTextOnLine(context, toMapRiverName(river.name, t), line, textStyle);
  }
}
