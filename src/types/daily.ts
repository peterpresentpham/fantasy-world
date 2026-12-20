import { TGenerationConfig } from './global';

export type TDailyGame = 'capital' | 'route';

export type TDailyWorld = Omit<TGenerationConfig, 'width' | 'height'>;

export type TGuessHeat = 'found' | 'hot' | 'warm' | 'cold';

export type TCapitalGuess = {
  cellId: number;
  /** straight line to the capital, in leagues */
  distance: number;
  /** compass direction towards the capital, e.g. "north-east" */
  direction: string;
  heat: TGuessHeat;
};

export type TCapitalResult = { guesses: TCapitalGuess[]; finished: boolean; solved: boolean };

export type TRouteResult = {
  /** percent of the best possible for each try */
  attempts: number[];
  finished: boolean;
};

/** What the player did on one day. */
export type TDailyResult = { dateKey: string; capital: TCapitalResult; route: TRouteResult };

export type TStreak = { lastDateKey: string | null; count: number; best: number };
