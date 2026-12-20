import { DAILY_PARAM, DAILY_TOPOGRAPHIES, DAILY_WORLD } from 'src/configs/map/daily';
import { createSeededRandom } from 'src/services/utils/math';
import { TDailyWorld } from 'src/types/daily';

/** The UTC day, so everyone on Earth plays the same world at the same moment. */
export function getDateKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

/** The day before a date key. */
export function getPreviousDateKey(dateKey: string) {
  return getDateKey(new Date(Date.parse(`${dateKey}T00:00:00Z`) - 24 * 60 * 60 * 1000));
}

export function getDailyWorld(dateKey: string): TDailyWorld {
  const seed = `daily-${dateKey}`;
  const random = createSeededRandom(`${seed}:topography`);
  return {
    ...DAILY_WORLD,
    seed,
    topography: DAILY_TOPOGRAPHIES[Math.floor(random() * DAILY_TOPOGRAPHIES.length)],
  };
}

export function isDailyLink(search: string) {
  return new URLSearchParams(search).has(DAILY_PARAM);
}
