'use client';

import { useMemo } from 'react';
import { useMapContext } from 'src/contexts/map.context';
import { createWorldLore } from 'src/services/lore';
import { TDelaunayMesh } from 'src/types/global';
import { TWorldLore } from 'src/types/lore';

// Several parts of the page need the lore of the same world; work it out once per mesh
const cache = new WeakMap<TDelaunayMesh, TWorldLore>();

/** Rulers, ruins and history of the current world, or null while there is no world yet. */
export default function useWorldLore(): TWorldLore | null {
  const { mesh, worldSeed } = useMapContext();
  return useMemo(() => {
    if (mesh.cells.length === 0) return null;
    let lore = cache.get(mesh);
    if (!lore) {
      lore = createWorldLore(mesh, worldSeed);
      cache.set(mesh, lore);
    }
    return lore;
  }, [mesh, worldSeed]);
}
