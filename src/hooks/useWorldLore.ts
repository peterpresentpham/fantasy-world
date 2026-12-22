'use client';

import { useMemo } from 'react';
import { useMapContext } from 'src/contexts/map.context';
import { createWorldLore } from 'src/services/lore';
import { TDelaunayMesh } from 'src/types/global';
import { TLocale } from 'src/types/i18n';
import { TWorldLore } from 'src/types/lore';
import useI18n from './useI18n';

// Several parts of the page need the lore of the same world; work it out once per mesh and language
const cache = new WeakMap<TDelaunayMesh, Map<TLocale, TWorldLore>>();

/** Rulers, ruins and history of the current world, or null while there is no world yet. */
export default function useWorldLore(): TWorldLore | null {
  const { mesh, worldSeed } = useMapContext();
  const { locale, t } = useI18n();
  return useMemo(() => {
    if (mesh.cells.length === 0) return null;
    const byLocale = cache.get(mesh) ?? new Map<TLocale, TWorldLore>();
    cache.set(mesh, byLocale);
    let lore = byLocale.get(locale);
    if (!lore) {
      lore = createWorldLore(mesh, worldSeed, t);
      byLocale.set(locale, lore);
    }
    return lore;
  }, [mesh, worldSeed, locale, t]);
}
