'use client';

import { getDailyWorld, getDateKey, isDailyLink } from 'src/services/daily/dailyWorld';
import { createEmptyResult, extendStreak } from 'src/services/daily/results';
import { applyViewMode } from 'src/services/utils/viewPreset';
import { useHistoryStore } from 'src/store/historyStore';
import { useMapExplorerStore } from 'src/store/mapExplorerStore';
import { useTerrainEditorStore } from 'src/store/terrainEditorStore';
import { useUiStore } from 'src/store/uiStore';
import { TDailyGame, TDailyResult, TDailyWorld, TStreak } from 'src/types/daily';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type TDailyStore = {
  /** set while the challenge is open; the map then shows this world instead of the player's own */
  world: TDailyWorld | null;
  game: TDailyGame;
  /** stops the player has put on the route so far, without the start */
  stops: number[];
  result: TDailyResult | null;
  streak: TStreak;
  openChallenge: () => void;
  closeChallenge: () => void;
  setGame: (game: TDailyGame) => void;
  setStops: (stops: number[]) => void;
  saveResult: (change: Partial<Pick<TDailyResult, TDailyGame>>) => void;
};

export const useDailyStore = create<TDailyStore>()(
  persist(
    (set, get) => ({
      world: null,
      game: 'capital',
      stops: [],
      result: null,
      streak: { lastDateKey: null, count: 0, best: 0 },
      openChallenge() {
        // The day is fixed here, so midnight never swaps the world in the middle of a game
        const dateKey = getDateKey(new Date());
        const saved = get().result;
        useHistoryStore.getState().closeTimeline();
        useTerrainEditorStore.getState().setEditMode(false);
        const ui = useUiStore.getState();
        ui.closeDetail();
        ui.setConfigOpen(false);
        ui.setToolsOpen(false);
        const { displaySettings, setDisplaySettings, resetSelection } =
          useMapExplorerStore.getState();
        resetSelection();
        setDisplaySettings(applyViewMode(displaySettings, '2d'));
        set({
          world: getDailyWorld(dateKey),
          stops: [],
          result: saved?.dateKey === dateKey ? saved : createEmptyResult(dateKey),
        });
      },
      closeChallenge() {
        set({ world: null, stops: [] });
      },
      setGame(game) {
        set({ game });
      },
      setStops(stops) {
        set({ stops });
      },
      saveResult(change) {
        const { result, streak } = get();
        if (!result) return;
        const next = { ...result, ...change };
        const isFinished = next.capital.finished || next.route.finished;
        set({ result: next, streak: isFinished ? extendStreak(streak, next.dateKey) : streak });
      },
    }),
    {
      name: 'daily-challenge',
      version: 1,
      partialize: ({ game, result, streak }) => ({ game, result, streak }),
    }
  )
);

// Before React renders, so a challenge link never generates the visitor's own world first
if (typeof window !== 'undefined' && isDailyLink(window.location.search)) {
  useDailyStore.getState().openChallenge();
}
