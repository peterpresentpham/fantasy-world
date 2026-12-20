import { TTopography } from 'src/types/global';

// Every player must get the same world, so these are fixed here on purpose instead of following
// DEFAULT_CONFIG: changing a default there must not change today's challenge.
export const DAILY_WORLD = {
  cellCount: 15000,
  seaLevel: 0.5,
  nationCount: 10,
  climateControl: {
    temperatureOffset: 0,
    temperatureContrast: 1,
    precipitationScale: 1.3,
    precipitationOffset: 0.12,
    humanImpact: 0.5,
  },
} as const;

export const DAILY_TOPOGRAPHIES: readonly TTopography[] = [
  'balanced',
  'continental',
  'ranges',
  'rifted',
  'archipelago',
  'volcanic',
];

export const MAX_GUESSES = 6;
export const MAX_ROUTE_ATTEMPTS = 3;
/** Leagues from the capital that still count as warm or hot. */
export const HOT_DISTANCE = 45;
export const WARM_DISTANCE = 130;
/** A nation needs this much land to be worth searching. */
export const MIN_TARGET_LAND = 200;
/** Cells between the two ends of the route game. */
export const ROUTE_LENGTH = { min: 35, max: 80 } as const;

/** Opens the challenge straight from a link, e.g. "/?daily". */
export const DAILY_PARAM = 'daily';
