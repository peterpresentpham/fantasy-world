'use client';

import { useMemo } from 'react';
import { PRESENT_YEAR } from 'src/configs/map/lore';
import { TViewPresetId } from 'src/configs/map/viewPresets';
import { createCultureMesh, getCultureNames, TCultureView } from 'src/services/culture/cultureMesh';
import { createPastMesh } from 'src/services/lore/pastMesh';
import { useHistoryStore } from 'src/store/historyStore';
import { useUiStore } from 'src/store/uiStore';
import { TDelaunayMesh } from 'src/types/global';
import useI18n from './useI18n';
import useWorldLore from './useWorldLore';

const CULTURE_VIEWS: readonly TViewPresetId[] = ['religion', 'belief', 'technology'];

/** For a culture view, the mesh whose regions are the faiths, beliefs or eras of the year shown. */
export default function useCultureLegendMesh(
  mesh: TDelaunayMesh,
  view: TViewPresetId | null
): TDelaunayMesh {
  const { t } = useI18n();
  const lore = useWorldLore();
  const historyOpen = useHistoryStore((s) => s.open);
  const historyYear = useHistoryStore((s) => s.year);
  const techField = useUiStore((s) => s.techField);
  const year = historyOpen ? Math.min(historyYear, PRESENT_YEAR) : PRESENT_YEAR;
  return useMemo(() => {
    if (!lore || !view || !CULTURE_VIEWS.includes(view)) return mesh;
    const timeMesh = year < PRESENT_YEAR ? createPastMesh(mesh, lore, year) : mesh;
    const names = getCultureNames(t.culture, techField);
    return createCultureMesh(timeMesh, lore.culture, view as TCultureView, year, names);
  }, [lore, view, mesh, year, t, techField]);
}
