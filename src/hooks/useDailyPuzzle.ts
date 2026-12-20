'use client';

import { useMemo } from 'react';
import { useMapContext } from 'src/contexts/map.context';
import { pickTargetNation } from 'src/services/daily/capitalGame';
import { pickRoutePuzzle, TRoutePuzzle } from 'src/services/daily/routeGame';
import { useDailyStore } from 'src/store/dailyStore';
import { TDelaunayMesh, TNation } from 'src/types/global';

type TDailyPuzzle = { target: TNation | null; route: TRoutePuzzle | null };

const cache = new WeakMap<TDelaunayMesh, TDailyPuzzle>();

/** Today's questions, or null until today's world is on the map. */
export default function useDailyPuzzle(): TDailyPuzzle | null {
  const { mesh, worldSeed } = useMapContext();
  const dailySeed = useDailyStore((s) => s.world?.seed);
  return useMemo(() => {
    if (!dailySeed || dailySeed !== worldSeed || mesh.cells.length === 0) return null;
    let puzzle = cache.get(mesh);
    if (!puzzle) {
      puzzle = {
        target: pickTargetNation(mesh.cells, mesh.nations, dailySeed),
        route: pickRoutePuzzle(mesh.cells, dailySeed),
      };
      cache.set(mesh, puzzle);
    }
    return puzzle;
  }, [mesh, worldSeed, dailySeed]);
}
