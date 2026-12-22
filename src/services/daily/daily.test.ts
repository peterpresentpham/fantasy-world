import { EN_MESSAGES } from 'src/configs/i18n/en';
import { VI_MESSAGES } from 'src/configs/i18n/vi';
import { DEFAULT_CONFIG } from 'src/configs/map/common';
import { getPathCost } from 'src/services/logistics/routeFinder';
import { MapGenerator } from 'src/services/pipeline/MapGenerator';
import { describe, expect, it } from 'vitest';
import { addGuess, describeDirection, judgeGuess, pickTargetNation } from './capitalGame';
import { getDailyWorld, getDateKey, getPreviousDateKey, isDailyLink } from './dailyWorld';
import { createEmptyResult, createShareText, extendStreak, getLiveStreak } from './results';
import { addAttempt, joinStops, pickRoutePuzzle, scoreRoute } from './routeGame';

describe('the world of the day', () => {
  it('follows the UTC day', () => {
    expect(getDateKey(new Date('2026-12-20T23:59:59Z'))).toBe('2026-12-20');
    expect(getDateKey(new Date('2026-12-21T06:59:00+07:00'))).toBe('2026-12-20');
    expect(getPreviousDateKey('2026-03-01')).toBe('2026-02-28');
  });

  it('is the same all day and new the next', () => {
    expect(getDailyWorld('2026-12-20')).toEqual(getDailyWorld('2026-12-20'));
    expect(getDailyWorld('2026-12-21').seed).not.toBe(getDailyWorld('2026-12-20').seed);
  });

  it('opens from its link', () => {
    expect(isDailyLink('?daily')).toBe(true);
    expect(isDailyLink('?seed=daily')).toBe(false);
  });
});

const seed = 'daily-test';
const { cells, nations } = new MapGenerator({
  ...DEFAULT_CONFIG,
  seed,
  cellCount: 4000,
}).generate().geopolitics;

describe('guess the capital', () => {
  const target = pickTargetNation(cells, nations, seed);
  const capitalId = target?.capitalCellId ?? -1;

  it('always asks for the same nation, which has a capital', () => {
    expect(capitalId).toBeGreaterThanOrEqual(0);
    expect(pickTargetNation(cells, nations, seed)).toBe(target);
  });

  it('accepts the capital and the cells around it', () => {
    expect(judgeGuess(cells, capitalId, capitalId).heat).toBe('found');
    const next = judgeGuess(cells, cells[capitalId].neighbors[0], capitalId);
    expect(next.heat).toBe('found');
  });

  it('points from the guess to the capital', () => {
    expect(describeDirection([0, 0], [10, 0])).toBe('east');
    expect(describeDirection([0, 0], [0, -10])).toBe('north');
    expect(describeDirection([0, 0], [-10, 10])).toBe('south-west');
  });

  it('ends after six different guesses', () => {
    const cold = { distance: 400, direction: 'north', heat: 'cold' as const };
    let { capital } = createEmptyResult('2026-12-20');
    for (const cellId of [1, 1, 2, 3, 4, 5]) capital = addGuess(capital, { ...cold, cellId });
    expect(capital).toMatchObject({ finished: false });
    expect(capital.guesses).toHaveLength(5);
    capital = addGuess(capital, { ...cold, cellId: 6 });
    expect(capital).toMatchObject({ finished: true, solved: false });
    expect(addGuess(capital, { ...cold, cellId: 7 })).toBe(capital);
  });
});

describe('cheapest route', () => {
  const puzzle = pickRoutePuzzle(cells, seed);

  it('has a best route between two towns', () => {
    expect(puzzle).not.toBeNull();
    expect(puzzle?.bestPath[0]).toBe(puzzle?.startCellId);
    expect(puzzle?.bestPath.at(-1)).toBe(puzzle?.goalCellId);
  });

  it('gives 100 to the best route only', () => {
    if (!puzzle) throw new Error('no puzzle');
    expect(scoreRoute(cells, puzzle.bestPath, puzzle.bestCost)).toBe(100);
    const direct = joinStops(cells, [puzzle.startCellId, puzzle.goalCellId]);
    if (!direct) throw new Error('no way over land');
    expect(getPathCost(cells, direct)).toBeGreaterThanOrEqual(puzzle.bestCost - 1e-6);
    expect(scoreRoute(cells, [...direct, ...[...direct].reverse()], puzzle.bestCost)).toBeLessThan(
      100
    );
  });

  it('walks from stop to stop over land', () => {
    if (!puzzle) throw new Error('no puzzle');
    const middle = puzzle.bestPath[Math.floor(puzzle.bestPath.length / 2)];
    const path = joinStops(cells, [puzzle.startCellId, middle, puzzle.goalCellId]) ?? [];
    expect(path).toContain(middle);
    path.forEach((id, index) => {
      expect(cells[id].isWater).toBe(false);
      if (index > 0) expect(cells[path[index - 1]].neighbors).toContain(id);
    });
  });

  it('ends after three tries or a perfect one', () => {
    const { route } = createEmptyResult('2026-12-20');
    expect(addAttempt(route, 100).finished).toBe(true);
    expect(addAttempt(addAttempt(route, 80), 90).finished).toBe(false);
    expect(addAttempt(addAttempt(addAttempt(route, 80), 90), 85).finished).toBe(true);
  });
});

describe('streak and sharing', () => {
  it('grows day by day, counts a day once and starts over after a gap', () => {
    let streak = extendStreak({ lastDateKey: null, count: 0, best: 0 }, '2026-12-30');
    streak = extendStreak(streak, '2026-12-31');
    streak = extendStreak(streak, '2026-12-31');
    streak = extendStreak(streak, '2027-01-01');
    expect(streak).toEqual({ lastDateKey: '2027-01-01', count: 3, best: 3 });
    expect(getLiveStreak(streak, '2027-01-02')).toBe(3);
    expect(getLiveStreak(streak, '2027-01-03')).toBe(0);
    expect(extendStreak(streak, '2027-01-05')).toMatchObject({ count: 1, best: 3 });
  });

  it('tells the score without giving the answer away', () => {
    const result = createEmptyResult('2026-12-20');
    result.capital = {
      finished: true,
      solved: true,
      guesses: [
        { cellId: 812, distance: 300, direction: 'north', heat: 'cold' },
        { cellId: 944, distance: 0, direction: 'east', heat: 'found' },
      ],
    };
    result.route = { finished: true, attempts: [82, 96, 90] };
    expect(createShareText(result, 4, 'https://example.com', EN_MESSAGES)).toBe(
      [
        'Fantasy World daily 2026-12-20',
        'Capital 2/6 🟦🟩',
        'Route 96%',
        'Streak: 4 days',
        'https://example.com/?daily',
      ].join('\n')
    );
    expect(createShareText(result, 4, 'https://example.com', VI_MESSAGES)).toBe(
      [
        'Fantasy World – thử thách ngày 2026-12-20',
        'Thủ đô 2/6 🟦🟩',
        'Tuyến đường 96%',
        'Chuỗi: 4 ngày',
        'https://example.com/?daily',
      ].join('\n')
    );
  });
});
