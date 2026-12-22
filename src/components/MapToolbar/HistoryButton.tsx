'use client';

import { Hourglass } from 'lucide-react';
import { Button } from 'src/components/ui/button';
import { applyViewMode } from 'src/services/utils/viewPreset';
import { useHistoryStore } from 'src/store/historyStore';
import { useMapExplorerStore } from 'src/store/mapExplorerStore';
import useI18n from 'src/hooks/useI18n';

export default function HistoryButton() {
  const { t } = useI18n();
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
      aria-label={t.toolbar.history}
      aria-pressed={open}
      title={t.toolbar.historyTitle}
      onClick={toggle}
    >
      <Hourglass />
    </Button>
  );
}
