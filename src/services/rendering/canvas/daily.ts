import { TCell } from 'src/types/global';
import { TGuessHeat } from 'src/types/daily';

export type TDailyMarks = {
  guesses: { cellId: number; heat: TGuessHeat }[];
  /** the capital, shown once the game is over */
  answerId: number | null;
  ends: { startId: number; goalId: number } | null;
  path: number[];
  bestPath: number[];
};

export const HEAT_COLORS: Record<TGuessHeat, string> = {
  found: '#3f9b5c',
  hot: '#d9732c',
  warm: '#d8a72f',
  cold: '#4a82b8',
};
const PATH_COLOR = '#b02a37';
const BEST_PATH_COLOR = '#2f8f5b';

function drawPath(
  context: CanvasRenderingContext2D,
  cells: TCell[],
  path: number[],
  color: string
) {
  if (path.length < 2) return;
  context.beginPath();
  path.forEach((id, index) => {
    const [x, y] = cells[id].site;
    if (index === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  });
  context.strokeStyle = '#fff8e6';
  context.lineWidth = 5;
  context.stroke();
  context.strokeStyle = color;
  context.lineWidth = 2.8;
  context.stroke();
}

function drawPin(
  context: CanvasRenderingContext2D,
  cells: TCell[],
  id: number,
  text: string,
  color: string
) {
  const [x, y] = cells[id].site;
  context.beginPath();
  context.arc(x, y, 9, 0, Math.PI * 2);
  context.fillStyle = color;
  context.strokeStyle = '#fff8e6';
  context.lineWidth = 2;
  context.fill();
  context.stroke();
  context.fillStyle = '#ffffff';
  context.font = 'bold 11px sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(text, x, y + 0.5);
}

/** The player's guesses and route, over the map. */
export function drawDailyMarks(
  context: CanvasRenderingContext2D,
  cells: TCell[],
  marks: TDailyMarks
) {
  context.save();
  context.lineJoin = 'round';
  context.lineCap = 'round';
  drawPath(context, cells, marks.bestPath, BEST_PATH_COLOR);
  drawPath(context, cells, marks.path, PATH_COLOR);
  marks.guesses.forEach(({ cellId, heat }, index) =>
    drawPin(context, cells, cellId, String(index + 1), HEAT_COLORS[heat])
  );
  if (marks.answerId !== null) drawPin(context, cells, marks.answerId, '★', HEAT_COLORS.found);
  if (marks.ends) {
    drawPin(context, cells, marks.ends.startId, 'A', PATH_COLOR);
    drawPin(context, cells, marks.ends.goalId, 'B', PATH_COLOR);
  }
  context.restore();
}
