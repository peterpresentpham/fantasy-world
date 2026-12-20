'use client';

import { useMemo } from 'react';
import { useMapContext } from 'src/contexts/map.context';
import { buildWorldSummary } from 'src/services/utils/worldSummary';

/** Facts about the current world, rebuilt only when the map or seed changes. */
export default function useWorldSummary() {
  const { mesh, worldSeed: seed } = useMapContext();
  return useMemo(() => buildWorldSummary(mesh, seed), [mesh, seed]);
}
