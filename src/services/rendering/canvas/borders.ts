import { TMapStyle } from 'src/configs/map/mapStyles';
import { TCell } from 'src/types/global';
import { TMapGeometry } from './geometry';

export function isLandCell(cell: TCell) {
  return !cell.isWater && !cell.isLake;
}

export function drawCoastline(
  context: CanvasRenderingContext2D,
  coast: Path2D,
  style: TMapStyle['coast'],
  detailScale: number
) {
  context.save();
  context.lineJoin = 'round';
  context.lineCap = 'round';
  context.strokeStyle = style.color;
  context.lineWidth = style.width * detailScale;
  context.globalAlpha = style.alpha;
  context.stroke(coast);
  context.restore();
}

export function drawBorders(
  context: CanvasRenderingContext2D,
  geometry: TMapGeometry,
  flags: { nation: boolean; ethnic: boolean; province: boolean },
  style: TMapStyle['border'],
  detailScale: number
) {
  context.save();
  context.lineJoin = 'round';
  context.lineCap = 'round';
  context.strokeStyle = style.color;
  if (flags.province) {
    context.lineWidth = style.provinceWidth * detailScale;
    context.globalAlpha = 0.8;
    context.setLineDash([3 * detailScale, 3 * detailScale]);
    context.stroke(geometry.getProvinceBorders());
    context.setLineDash([]);
  }
  context.lineWidth = style.width * detailScale;
  context.globalAlpha = 0.95;
  if (flags.nation) context.stroke(geometry.nation.borders);
  if (flags.ethnic) context.stroke(geometry.getEthnic().borders);
  context.restore();
}
