'use client';

import { useEffect } from 'react';
import { PRESENT_YEAR, TIMELINE_FRAME_MS, TIMELINE_STEP } from 'src/configs/map/lore';
import { useMapContext } from 'src/contexts/map.context';
import { useHistoryStore } from 'src/store/historyStore';

/** Moves the year forward while playing, and returns to the present when the world changes. */
export default function useTimelinePlayback() {
  const { mesh } = useMapContext();
  const year = useHistoryStore((s) => s.year);
  const playing = useHistoryStore((s) => s.playing);
  const setYear = useHistoryStore((s) => s.setYear);

  useEffect(() => {
    useHistoryStore.setState({ year: PRESENT_YEAR, playing: false });
  }, [mesh]);

  // One timer per drawn year, so a slow device skips nothing and never falls behind
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(
      () => setYear(Math.min(PRESENT_YEAR, year + TIMELINE_STEP)),
      TIMELINE_FRAME_MS
    );
    return () => window.clearTimeout(timer);
  }, [playing, year, setYear]);
}
