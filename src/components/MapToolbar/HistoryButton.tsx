'use client';

import { Hourglass } from 'lucide-react';
import { Button } from 'src/components/ui/button';
import { applyViewMode } from 'src/services/utils/viewPreset';
import { useHistoryStore } from 'src/store/historyStore';
import { useMapExplorerStore } from 'src/store/mapExplorerStore';

export default function HistoryButton() {
  const open = useHistoryStore((s) => s.open);
  const openTimeline = useHistoryStore((s) => s.openTimeline);
  const closeTimeline = useHistoryStore((s) => s.closeTimeline);

  function toggle() {
    if (open) {
      closeTimeline();
      return;
    }
    // History is drawn on the flat map only
    const { displaySettings, setDisplaySettings } = useMapExplorerStore.getState();
    setDisplaySettings(applyViewMode(displaySettings, '2d'));
    openTimeline();
  }

  return (
    <Button
      type="button"
      variant={open ? 'default' : 'secondary'}
      size="icon"
      aria-label="World history"
      aria-pressed={open}
      title="Watch how the nations rose and fell"
      onClick={toggle}
    >
      <Hourglass />
    </Button>
  );
}
