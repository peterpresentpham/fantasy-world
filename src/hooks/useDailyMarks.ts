'use client';

import { useMemo } from 'react';
import { useMapContext } from 'src/contexts/map.context';
import useDailyPuzzle from 'src/hooks/useDailyPuzzle';
import { joinStops } from 'src/services/daily/routeGame';
import { TDailyMarks } from 'src/services/rendering/canvas/daily';
import { useDailyStore } from 'src/store/dailyStore';

/** What the open daily game draws on the map, or null outside of it. */
export default function useDailyMarks(): TDailyMarks | null {
  const { mesh } = useMapContext();
  const puzzle = useDailyPuzzle();
  const game = useDailyStore((s) => s.game);
  const result = useDailyStore((s) => s.result);
  const stops = useDailyStore((s) => s.stops);

  return useMemo(() => {
    if (!puzzle || !result) return null;
    const empty = { guesses: [], answerId: null, ends: null, path: [], bestPath: [] };
    if (game === 'capital') {
      return {
        ...empty,
        guesses: result.capital.guesses,
        answerId: result.capital.finished ? (puzzle.target?.capitalCellId ?? null) : null,
      };
    }
    if (!puzzle.route) return empty;
    const { startCellId, goalCellId, bestPath } = puzzle.route;
    return {
      ...empty,
      ends: { startId: startCellId, goalId: goalCellId },
      path: joinStops(mesh.cells, [startCellId, ...stops]) ?? [],
      bestPath: result.route.finished ? bestPath : [],
    };
  }, [mesh, puzzle, game, result, stops]);
}
