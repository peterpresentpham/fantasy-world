'use client';

import { RefObject, useEffect, useMemo } from 'react';
import { useMapContext } from 'src/contexts/map.context';
import { PRESENT_YEAR } from 'src/configs/map/lore';
import useMapFont from 'src/hooks/useMapFont';
import useWorldLore from 'src/hooks/useWorldLore';
import {
  createCultureMesh,
  getCultureNames,
  getCultureView,
} from 'src/services/culture/cultureMesh';
import { createPastMesh } from 'src/services/lore/pastMesh';
import { renderIsometric, renderTopDown, TTopDownInputs } from 'src/services/rendering';
import { createLayerPlan } from 'src/services/rendering/canvas';
import { isLandCell } from 'src/services/rendering/canvas/borders';
import {
  DEFAULT_ELEV_SCALE,
  getIsoCanvasDims,
  sortByDepth,
} from 'src/services/rendering/canvas/isometric';
import { setupCanvas } from 'src/services/rendering/canvas/primitives';
import { computeCellStats } from 'src/services/rendering/canvas/stats';
import { getPastDisplay, getPlainNationDisplay } from 'src/services/utils/viewPreset';
import { useDailyStore } from 'src/store/dailyStore';
import { useHistoryStore } from 'src/store/historyStore';
import { useLogisticsGameStore } from 'src/store/logisticsGameStore';
import { useMapExplorerStore } from 'src/store/mapExplorerStore';
import { getEthnicColor } from 'src/services/utils';
import { useUiStore } from 'src/store/uiStore';
import { useViewportStore } from 'src/store/viewportStore';
import { useShallow } from 'zustand/react/shallow';
import useI18n from './useI18n';

type TProps = {
  canvasRef: RefObject<HTMLCanvasElement | null>;
};

export default function useMapCanvas({ canvasRef }: TProps) {
  const presentSettings = useMapExplorerStore((s) => s.displaySettings);
  const {
    enabled: routeEnabled,
    startCellId,
    goalCellId,
    routeCellIds,
  } = useLogisticsGameStore(
    useShallow((s) => ({
      enabled: s.enabled,
      startCellId: s.startCellId,
      goalCellId: s.goalCellId,
      routeCellIds: s.routeCellIds,
    }))
  );
  const styleId = useUiStore((s) => s.mapStyle);
  const { t } = useI18n();
  const fontReady = useMapFont();
  const { mesh: presentMesh, worldSeed: seed, seaLevel, paintVersion } = useMapContext();
  const lore = useWorldLore();
  const historyOpen = useHistoryStore((s) => s.open);
  const historyYear = useHistoryStore((s) => s.year);
  const dailyGame = useDailyStore((s) => (s.world ? s.game : null));
  const isPast =
    historyOpen &&
    historyYear < PRESENT_YEAR &&
    !presentSettings.isometric &&
    !presentSettings.threeDim;
  const timeMesh = useMemo(
    () => (isPast && lore ? createPastMesh(presentMesh, lore, historyYear) : presentMesh),
    [isPast, lore, presentMesh, historyYear]
  );
  // Faiths, beliefs and eras are drawn as regions, the way the peoples are
  const cultureView = dailyGame || !lore ? null : getCultureView(presentSettings);
  const techField = useUiStore((s) => s.techField);
  const mesh = useMemo(
    () =>
      cultureView && lore
        ? createCultureMesh(
            timeMesh,
            lore.culture,
            cultureView,
            isPast ? historyYear : PRESENT_YEAR,
            getCultureNames(t.culture, techField)
          )
        : timeMesh,
    [cultureView, lore, timeMesh, isPast, historyYear, t, techField]
  );
  const displaySettings = useMemo(() => {
    if (dailyGame) return getPlainNationDisplay(presentSettings);
    const settings = isPast ? getPastDisplay(presentSettings) : presentSettings;
    return cultureView ? { ...settings, ethnicFill: true, ethnicBorders: true } : settings;
  }, [isPast, dailyGame, presentSettings, cultureView]);
  const logisticsEnabled = routeEnabled && !isPast && !dailyGame;
  const { cells, width, height, nations, ethnics } = mesh;
  const isIso = displaySettings.isometric;
  const isThree = displaySettings.threeDim;
  const elevScale = DEFAULT_ELEV_SCALE;

  // `cells` keeps the same array reference across terrain-paint strokes
  // (cells are mutated in place) — paintVersion is an intentional extra dep
  // that forces these to recompute when painted content changes, without
  // copying the whole cells array on every stroke.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const waterCells = useMemo(() => cells.filter((c) => !isLandCell(c)), [cells, paintVersion]);
  const presentLand = useMemo(
    () => presentMesh.cells.filter((c) => isLandCell(c)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [presentMesh, paintVersion]
  );
  const landCells = useMemo(
    () => (isPast || cultureView ? cells.filter((c) => isLandCell(c)) : presentLand),
    [isPast, cultureView, cells, presentLand]
  );

  const ruins = useMemo(() => {
    if (!lore) return [];
    if (!isPast) return lore.ruins;
    const { lostRealms } = lore.history;
    const fallen = lostRealms.filter(({ fallenYear }) => fallenYear <= historyYear);
    return lore.ruins.filter(({ cellId }) => fallen.some((r) => r.capitalCellId === cellId));
  }, [lore, isPast, historyYear]);

  // Each faith founded by the year shown, marked at its holy city
  const holySites = useMemo(() => {
    if (!lore || cultureView !== 'religion') return [];
    const year = isPast ? historyYear : PRESENT_YEAR;
    return lore.culture.religions
      .filter(({ foundedYear }) => foundedYear <= year)
      .map(({ id, holyCellId }) => ({
        cellId: holyCellId,
        color: getEthnicColor(mesh.ethnics, id),
      }));
  }, [lore, cultureView, isPast, historyYear, mesh.ethnics]);

  const layerPlan = useMemo(
    () => createLayerPlan(displaySettings, cells.length),
    [cells.length, displaySettings]
  );

  const isoDims = useMemo(
    () => getIsoCanvasDims(cells, elevScale, isIso),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cells, elevScale, isIso, paintVersion]
  );

  const sortedLandCells = useMemo(
    () => (isIso ? sortByDepth(landCells) : landCells),
    [landCells, isIso]
  );
  const sortedWaterCells = useMemo(
    () => (isIso ? sortByDepth(waterCells) : waterCells),
    [waterCells, isIso]
  );

  // Colours of a past year are measured against today, so the land fills up as the years go by
  const mapCellStats = useMemo(
    () => computeCellStats(displaySettings, presentLand),
    [displaySettings, presentLand]
  );

  const topDownInputs = useMemo<TTopDownInputs>(
    () => ({
      mesh,
      landCells,
      present: { mesh: presentMesh, landCells: presentLand },
      ruins,
      holySites,
      isPast,
      hidesPlaces: dailyGame !== null,
      displaySettings,
      layerPlan,
      mapCellStats,
      logisticsEnabled,
      routeCellIds,
      startCellId,
      goalCellId,
      seaLevel,
      seed,
      styleId,
      messages: t,
    }),
    [
      mesh,
      landCells,
      presentMesh,
      presentLand,
      ruins,
      holySites,
      isPast,
      dailyGame,
      displaySettings,
      layerPlan,
      mapCellStats,
      logisticsEnabled,
      routeCellIds,
      startCellId,
      goalCellId,
      seaLevel,
      seed,
      styleId,
      t,
    ]
  );

  useEffect(() => {
    // Three.js mode → clear base canvas and bail
    if (isThree) {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) ctx.clearRect(0, 0, width, height);
      }
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    const canvasW = isIso && isoDims ? isoDims.width : width;
    const canvasH = isIso && isoDims ? isoDims.height : height;
    const pixelRatio = window.devicePixelRatio || 1;
    const ctx = setupCanvas(canvas, canvasW, canvasH, pixelRatio);
    if (!ctx) return;

    if (isIso && isoDims) {
      renderIsometric(ctx, canvasW, canvasH, isoDims, elevScale, {
        sortedWaterCells,
        sortedLandCells,
        displaySettings,
        mapCellStats,
        cells,
        landCells,
        nations,
        ethnics,
        logisticsEnabled,
        routeCellIds,
        startCellId,
        goalCellId,
      });
    } else {
      renderTopDown(ctx, topDownInputs);
    }
    useViewportStore.getState().bumpRender();
  }, [
    canvasRef,
    cells,
    displaySettings,
    ethnics,
    goalCellId,
    height,
    width,
    isIso,
    isThree,
    isoDims,
    elevScale,
    logisticsEnabled,
    nations,
    routeCellIds,
    startCellId,
    landCells,
    sortedLandCells,
    sortedWaterCells,
    mapCellStats,
    topDownInputs,
    fontReady,
  ]);

  return { topDownInputs, isFlat: !isIso && !isThree, fontReady };
}
