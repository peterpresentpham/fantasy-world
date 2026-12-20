import { MAP_STYLES } from 'src/configs/map/mapStyles';
import { TMapSymbol } from 'src/services/rendering/mapSymbols';
import { TPoint } from 'src/types/global';

const INK = '#4a3019';
const PAPER = '#eddcb4';
/** Ink lines that follow the coast out to sea: distance from the shore, and strength. */
const SEA_LINES = [
  { distance: 11, alpha: 0.22 },
  { distance: 7, alpha: 0.34 },
  { distance: 3.6, alpha: 0.5 },
] as const;
const FRAME_INSET = 7;
const FRAME_BAND = 8;

/** Enough pixels per world unit for these soft lines; more only costs time. */
const SEA_LINE_RESOLUTION = 2;
let keptSeaLines: { coast: Path2D; resolution: number; layer: HTMLCanvasElement } | null = null;

function paintSeaLines(coast: Path2D, view: TSeaView, resolution: number) {
  const layer = document.createElement('canvas');
  layer.width = Math.ceil(view.width * resolution);
  layer.height = Math.ceil(view.height * resolution);
  const context = layer.getContext('2d');
  if (!context) return layer;
  context.setTransform(resolution, 0, 0, resolution, -view.x * resolution, -view.y * resolution);
  context.lineJoin = 'round';
  context.lineCap = 'round';
  context.strokeStyle = INK;
  for (const { distance, alpha } of SEA_LINES) {
    context.globalCompositeOperation = 'source-over';
    context.globalAlpha = alpha;
    context.lineWidth = distance * 2 + 0.9;
    context.stroke(coast);
    context.globalCompositeOperation = 'destination-out';
    context.globalAlpha = 1;
    context.lineWidth = distance * 2 - 0.9;
    context.stroke(coast);
  }
  return layer;
}

/** Part of the world to cover, in world units. */
type TSeaView = { x: number; y: number; width: number; height: number };

/**
 * Lines that echo the coast at growing distance. The land is painted over their inner half.
 * Wide strokes round a long coast are slow, so the whole-map picture is kept until the coast changes.
 */
export function drawSeaLines(
  context: CanvasRenderingContext2D,
  coast: Path2D,
  view: TSeaView,
  isWholeMap: boolean
) {
  const resolution = Math.min(context.getTransform().a, SEA_LINE_RESOLUTION);
  let layer: HTMLCanvasElement;
  if (!isWholeMap) {
    layer = paintSeaLines(coast, view, resolution);
  } else {
    if (keptSeaLines?.coast !== coast || keptSeaLines.resolution !== resolution) {
      keptSeaLines = { coast, resolution, layer: paintSeaLines(coast, view, resolution) };
    }
    layer = keptSeaLines.layer;
  }
  context.drawImage(layer, view.x, view.y, layer.width / resolution, layer.height / resolution);
}

type TInk = (context: CanvasRenderingContext2D, size: number, variant: number) => void;

const drawPeak: TInk = (context, size, variant) => {
  const half = size * 0.72;
  const top = -size * (0.95 + variant * 0.2);
  const lean = (variant - 0.5) * size * 0.25;
  context.beginPath();
  context.moveTo(-half, 0);
  context.quadraticCurveTo(-half * 0.45, top * 0.45, lean, top);
  context.quadraticCurveTo(half * 0.4, top * 0.55, half, 0);
  context.fill();
  context.stroke();
  // Hatching on the shaded side
  context.beginPath();
  for (let line = 1; line <= 3; line += 1) {
    const t = line / 4;
    const x = lean + (half - lean) * t * 0.85;
    const y = top * (1 - t) * 0.95;
    context.moveTo(x, y);
    context.lineTo(x - size * 0.08, y * 0.35 - size * 0.06);
  }
  context.globalAlpha *= 0.65;
  context.stroke();
};

const SYMBOL_INK: Record<TMapSymbol['kind'], TInk> = {
  mountain: drawPeak,
  volcano(context, size, variant) {
    drawPeak(context, size, 0.5);
    context.globalAlpha = 0.6;
    context.beginPath();
    context.moveTo(0, -size * 1.1);
    context.bezierCurveTo(
      -size * 0.3,
      -size * 1.4,
      size * 0.35,
      -size * 1.5,
      size * (variant - 0.4) * 0.5,
      -size * 1.85
    );
    context.stroke();
  },
  hill(context, size) {
    context.beginPath();
    context.moveTo(-size * 0.8, 0);
    context.quadraticCurveTo(0, -size * 1.1, size * 0.8, 0);
    context.fill();
    context.stroke();
  },
  pine(context, size) {
    context.beginPath();
    context.moveTo(0, -size);
    context.lineTo(size * 0.36, -size * 0.18);
    context.lineTo(-size * 0.36, -size * 0.18);
    context.closePath();
    context.fill();
    context.moveTo(0, -size * 0.18);
    context.lineTo(0, 0);
    context.stroke();
  },
  tree(context, size) {
    context.beginPath();
    context.arc(0, -size * 0.62, size * 0.38, 0, Math.PI * 2);
    context.fill();
    context.moveTo(0, -size * 0.24);
    context.lineTo(0, 0);
    context.stroke();
  },
  dune(context, size) {
    context.globalAlpha *= 0.7;
    context.beginPath();
    context.moveTo(-size * 0.7, 0);
    context.quadraticCurveTo(-size * 0.2, -size * 0.45, size * 0.1, 0);
    context.moveTo(size * 0.05, -size * 0.06);
    context.quadraticCurveTo(size * 0.45, -size * 0.4, size * 0.8, 0);
    context.stroke();
  },
};

export function drawMapSymbols(context: CanvasRenderingContext2D, symbols: TMapSymbol[]) {
  context.save();
  context.lineJoin = 'round';
  context.lineCap = 'round';
  context.strokeStyle = INK;
  context.fillStyle = PAPER;
  context.lineWidth = 0.8;
  const transform = context.getTransform();
  for (const symbol of symbols) {
    context.translate(symbol.x, symbol.y + symbol.size * 0.4);
    context.globalAlpha = 0.85;
    SYMBOL_INK[symbol.kind](context, symbol.size, symbol.variant);
    context.setTransform(transform);
  }
  context.restore();
}

export function drawCompass(
  context: CanvasRenderingContext2D,
  [x, y]: TPoint,
  radius: number,
  fontFamily: string
) {
  context.save();
  context.translate(x, y);
  context.strokeStyle = INK;
  context.lineJoin = 'round';
  context.lineWidth = 0.9;
  for (const ring of [0.74, 0.68, 0.2]) {
    context.beginPath();
    context.arc(0, 0, radius * ring, 0, Math.PI * 2);
    context.stroke();
  }
  // Short rays first, the four main ones on top; each ray has a light and a dark half
  for (const { count, offset, reach, width } of [
    { count: 4, offset: Math.PI / 4, reach: 0.62, width: 0.13 },
    { count: 4, offset: 0, reach: 0.95, width: 0.17 },
  ]) {
    for (let index = 0; index < count; index += 1) {
      context.save();
      context.rotate(offset + (index * Math.PI * 2) / count);
      for (const side of [-1, 1]) {
        context.beginPath();
        context.moveTo(0, 0);
        context.lineTo(side * radius * width, -radius * width);
        context.lineTo(0, -radius * reach);
        context.closePath();
        context.fillStyle = side < 0 ? PAPER : INK;
        context.fill();
        context.stroke();
      }
      context.restore();
    }
  }
  context.fillStyle = INK;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = `${radius * 0.32}px ${fontFamily}`;
  context.fillText('N', 0, -radius * 1.16);
  context.restore();
}

/** Darkened paper edges and a ruled border around the whole map. */
export function drawMapFrame(context: CanvasRenderingContext2D, width: number, height: number) {
  context.save();
  const shade = context.createRadialGradient(
    width / 2,
    height / 2,
    height * 0.45,
    width / 2,
    height / 2,
    width * 0.62
  );
  shade.addColorStop(0, 'rgba(96, 62, 28, 0)');
  shade.addColorStop(1, 'rgba(96, 62, 28, 0.3)');
  context.fillStyle = shade;
  context.fillRect(0, 0, width, height);

  // The margin outside the frame is bare paper
  const outer = FRAME_INSET;
  const inner = FRAME_INSET + FRAME_BAND;
  context.fillStyle = PAPER;
  context.beginPath();
  context.rect(0, 0, width, height);
  context.rect(inner, inner, width - inner * 2, height - inner * 2);
  context.fill('evenodd');

  // Alternating dark and light blocks, as on old sea charts
  context.fillStyle = INK;
  const columns = 24;
  const rows = Math.round((columns * height) / width);
  const stepX = (width - inner * 2) / columns;
  const stepY = (height - inner * 2) / rows;
  const band = FRAME_BAND * 0.45;
  const gap = (FRAME_BAND - band) / 2;
  for (let index = 0; index < columns; index += 2) {
    context.fillRect(inner + index * stepX, outer + gap, stepX, band);
    context.fillRect(inner + (index + 1) * stepX, height - inner + gap, stepX, band);
  }
  for (let index = 0; index < rows; index += 2) {
    context.fillRect(outer + gap, inner + index * stepY, band, stepY);
    context.fillRect(width - inner + gap, inner + index * stepY, band, stepY);
  }
  context.strokeStyle = INK;
  context.lineWidth = 1.1;
  context.strokeRect(outer, outer, width - outer * 2, height - outer * 2);
  context.lineWidth = 0.7;
  context.strokeRect(inner, inner, width - inner * 2, height - inner * 2);
  context.restore();
}

/** Capitals as small towers and hubs as ringed dots, drawn in ink. */
export function drawInkCity(
  context: CanvasRenderingContext2D,
  [x, y]: TPoint,
  size: number,
  isCapital: boolean
) {
  context.save();
  context.translate(x, y);
  context.strokeStyle = MAP_STYLES.antique.coast.color;
  context.lineJoin = 'round';
  context.lineWidth = size * 0.16;
  if (isCapital) {
    context.fillStyle = '#a8321f';
    context.beginPath();
    context.moveTo(-size, size * 0.7);
    for (const [px, py] of [
      [-1, -0.7],
      [-0.5, -0.7],
      [-0.5, -0.2],
      [-0.28, -0.2],
      [-0.28, -1.25],
      [0.28, -1.25],
      [0.28, -0.2],
      [0.5, -0.2],
      [0.5, -0.7],
      [1, -0.7],
      [1, 0.7],
    ]) {
      context.lineTo(px * size, py * size);
    }
    context.closePath();
  } else {
    context.fillStyle = PAPER;
    context.beginPath();
    context.arc(0, 0, size * 0.62, 0, Math.PI * 2);
  }
  context.fill();
  context.stroke();
  context.restore();
}
