import { HOT_DISTANCE, MAX_GUESSES, MIN_TARGET_LAND, WARM_DISTANCE } from 'src/configs/map/daily';
import { groupLandByNation } from 'src/services/lore/borders';
import { createSeededRandom } from 'src/services/utils/math';
import { TCell, TNation, TPoint } from 'src/types/global';
import { TCapitalGuess, TCapitalResult } from 'src/types/daily';

// Clockwise from east, because y grows downwards on the map
const DIRECTIONS = [
  'east',
  'south-east',
  'south',
  'south-west',
  'west',
  'north-west',
  'north',
  'north-east',
] as const;

/** The nation whose capital is to be found today. Small ones would be a lucky click. */
export function pickTargetNation(cells: TCell[], nations: TNation[], seed: string) {
  const landByNation = groupLandByNation(cells);
  const withCapital = nations.filter(
    ({ id, capitalCellId }) => capitalCellId !== null && landByNation.has(id)
  );
  const bigEnough = withCapital.filter(
    ({ id }) => (landByNation.get(id)?.length ?? 0) >= MIN_TARGET_LAND
  );
  const choices = bigEnough.length > 0 ? bigEnough : withCapital;
  if (choices.length === 0) return null;
  const random = createSeededRandom(`${seed}:daily:capital`);
  return choices[Math.floor(random() * choices.length)];
}

export function describeDirection(from: TPoint, to: TPoint) {
  const turn = Math.atan2(to[1] - from[1], to[0] - from[0]) / (Math.PI * 2);
  return DIRECTIONS[Math.round((turn + 1) * 8) % 8];
}

export function judgeGuess(cells: TCell[], guessId: number, capitalId: number): TCapitalGuess {
  const guess = cells[guessId];
  const capital = cells[capitalId];
  const distance = Math.round(
    Math.hypot(guess.site[0] - capital.site[0], guess.site[1] - capital.site[1])
  );
  // A cell is a few pixels wide; hitting the one next to it is close enough
  const isFound = guessId === capitalId || capital.neighbors.includes(guessId);
  const heat = isFound
    ? 'found'
    : distance <= HOT_DISTANCE
      ? 'hot'
      : distance <= WARM_DISTANCE
        ? 'warm'
        : 'cold';
  return {
    cellId: guessId,
    distance,
    direction: describeDirection(guess.site, capital.site),
    heat,
  };
}

/** Adds a guess. A finished game and a place already tried change nothing. */
export function addGuess(result: TCapitalResult, guess: TCapitalGuess): TCapitalResult {
  if (result.finished || result.guesses.some(({ cellId }) => cellId === guess.cellId)) {
    return result;
  }
  const guesses = [...result.guesses, guess];
  const solved = guess.heat === 'found';
  return { guesses, solved, finished: solved || guesses.length >= MAX_GUESSES };
}
