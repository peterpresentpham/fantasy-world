'use client';

import { useCallback } from 'react';
import { useMapContext } from 'src/contexts/map.context';
import useDailyPuzzle from 'src/hooks/useDailyPuzzle';
import { addGuess, judgeGuess } from 'src/services/daily/capitalGame';
import { addAttempt, joinStops, scoreRoute, walkBetween } from 'src/services/daily/routeGame';
import { useDailyStore } from 'src/store/dailyStore';

/** What a click on the map and the buttons of the panel do in the daily challenge. */
export default function useDailyPlay() {
  const { mesh } = useMapContext();
  const puzzle = useDailyPuzzle();

  const playCell = useCallback(
    (cellId: number) => {
      const { game, result, stops, saveResult, setStops } = useDailyStore.getState();
      const cell = mesh.cells[cellId];
      if (!puzzle || !result || !cell || cell.isWater) return;
      if (game === 'capital') {
        const capitalId = puzzle.target?.capitalCellId ?? null;
        if (capitalId === null) return;
        const guess = judgeGuess(mesh.cells, cellId, capitalId);
        const capital = addGuess(result.capital, guess);
        if (capital !== result.capital) saveResult({ capital });
        return;
      }
      if (!puzzle.route || result.route.finished) return;
      const last = stops.at(-1) ?? puzzle.route.startCellId;
      if (last === puzzle.route.goalCellId || last === cellId) return;
      // Clicking right beside the goal means the goal
      const isGoal = mesh.cells[puzzle.route.goalCellId].neighbors.includes(cellId);
      const stop = isGoal ? puzzle.route.goalCellId : cellId;
      if (walkBetween(mesh.cells, last, stop)) setStops([...stops, stop]);
    },
    [mesh, puzzle]
  );

  const submitRoute = useCallback(() => {
    const { result, stops, saveResult, setStops } = useDailyStore.getState();
    if (!puzzle?.route || !result) return;
    const { startCellId, goalCellId, bestCost } = puzzle.route;
    const ends = stops.at(-1) === goalCellId ? stops : [...stops, goalCellId];
    const path = joinStops(mesh.cells, [startCellId, ...ends]);
    if (!path) return;
    setStops(ends);
    saveResult({ route: addAttempt(result.route, scoreRoute(mesh.cells, path, bestCost)) });
  }, [mesh, puzzle]);

  return { puzzle, playCell, submitRoute };
}
