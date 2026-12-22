import { DAILY_PARAM, MAX_GUESSES } from 'src/configs/map/daily';
import { fill } from 'src/services/utils/i18n';
import { TDailyResult, TGuessHeat, TStreak } from 'src/types/daily';
import { TMessages } from 'src/types/i18n';
import { getPreviousDateKey } from './dailyWorld';

export function createEmptyResult(dateKey: string): TDailyResult {
  return {
    dateKey,
    capital: { guesses: [], finished: false, solved: false },
    route: { attempts: [], finished: false },
  };
}

/** Counts a day once, however many of its games are finished. */
export function extendStreak(streak: TStreak, dateKey: string): TStreak {
  // An older day can come in when a game begun before midnight is finished after it
  if (streak.lastDateKey !== null && dateKey <= streak.lastDateKey) return streak;
  const count = streak.lastDateKey === getPreviousDateKey(dateKey) ? streak.count + 1 : 1;
  return { lastDateKey: dateKey, count, best: Math.max(streak.best, count) };
}

/** The streak to show today: it is gone once a whole day was missed. */
export function getLiveStreak(streak: TStreak, today: string) {
  const isAlive = streak.lastDateKey !== null && streak.lastDateKey >= getPreviousDateKey(today);
  return isAlive ? streak.count : 0;
}

const HEAT_MARKS: Record<TGuessHeat, string> = { found: '🟩', hot: '🟧', warm: '🟨', cold: '🟦' };

/** A result to paste into a chat. It gives away nothing about the world. */
export function createShareText(
  result: TDailyResult,
  streakCount: number,
  origin: string,
  t: TMessages
) {
  const { capital, route } = result;
  const lines = [fill(t.daily.shareTitle, { date: result.dateKey })];
  if (capital.finished) {
    const score = capital.solved ? capital.guesses.length : 'X';
    const marks = capital.guesses.map(({ heat }) => HEAT_MARKS[heat]).join('');
    lines.push(fill(t.daily.shareCapital, { score, max: MAX_GUESSES, marks }));
  }
  if (route.finished) {
    lines.push(fill(t.daily.shareRoute, { percent: Math.max(...route.attempts) }));
  }
  if (streakCount > 1) lines.push(fill(t.daily.shareStreak, { count: streakCount }));
  lines.push(`${origin}/?${DAILY_PARAM}`);
  return lines.join('\n');
}
