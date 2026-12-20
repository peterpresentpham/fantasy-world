'use client';

import { PRESENT_YEAR } from 'src/configs/map/lore';
import { useUiStore } from 'src/store/uiStore';
import { create } from 'zustand';

type THistoryStore = {
  /** the timeline is on screen */
  open: boolean;
  /** PRESENT_YEAR shows the real map */
  year: number;
  playing: boolean;
  openTimeline: (year?: number) => void;
  closeTimeline: () => void;
  setYear: (year: number) => void;
  setPlaying: (playing: boolean) => void;
};

/** Which year of the world's history the map shows. Not saved: a visit starts in the present. */
export const useHistoryStore = create<THistoryStore>()((set, get) => ({
  open: false,
  year: PRESENT_YEAR,
  playing: false,
  openTimeline(year = PRESENT_YEAR) {
    // The side panel describes the present, which the map no longer shows
    useUiStore.getState().closeDetail();
    useUiStore.getState().setToolsOpen(false);
    set({ open: true, year, playing: false });
  },
  closeTimeline() {
    set({ open: false, year: PRESENT_YEAR, playing: false });
  },
  setYear(year) {
    set({ year, playing: get().playing && year < PRESENT_YEAR });
  },
  setPlaying(playing) {
    // Playing from the present means: start over
    set({ playing, year: playing && get().year >= PRESENT_YEAR ? 0 : get().year });
  },
}));
