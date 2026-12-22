'use client';

import { Minus, Plus, ScanSearch } from 'lucide-react';
import { Button } from 'src/components/ui/button';
import { ButtonGroup } from 'src/components/ui/button-group';
import useSheetAvoidance from 'src/hooks/useSheetAvoidance';
import { MAX_ZOOM } from 'src/configs/map/viewport';
import { useHistoryStore } from 'src/store/historyStore';
import { useViewportStore } from 'src/store/viewportStore';
import MapViewportMinimap from './MapViewportMinimap';
import useI18n from 'src/hooks/useI18n';

export default function MapViewControls() {
  const { t } = useI18n();
  const avoidSheet = useSheetAvoidance();
  const scale = useViewportStore((s) => s.viewport.scale);
  const frameSize = useViewportStore((s) => s.frameSize);
  const layerSize = useViewportStore((s) => s.layerSize);
  // The map overflows the frame when zoomed, or when it covers a tall frame.
  const overflows = scale > 1 || layerSize.width > frameSize.width + 1;
  const historyOpen = useHistoryStore((s) => s.open);
  const zoomStep = useViewportStore((s) => s.zoomStep);
  const reset = useViewportStore((s) => s.reset);

  return (
    <div
      className={`pointer-events-none absolute bottom-3 left-3 z-10 flex flex-col items-start gap-2 ${avoidSheet}`}
    >
      {overflows && (
        // On a phone the timeline needs this room
        <div className={historyOpen ? 'max-sm:hidden' : undefined}>
          <MapViewportMinimap />
        </div>
      )}
      <ButtonGroup
        aria-label={t.zoom.group}
        className="fantasy-glass-strong pointer-events-auto rounded-lg p-1"
      >
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t.zoom.out}
          title={t.zoom.outTitle}
          disabled={scale <= 1}
          onClick={() => zoomStep(-1)}
        >
          <Minus />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label={t.zoom.reset}
          title={t.zoom.resetTitle}
          disabled={scale <= 1}
          onClick={reset}
        >
          <ScanSearch /> {Math.round(scale * 100)}%
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t.zoom.in}
          title={t.zoom.inTitle}
          disabled={scale >= MAX_ZOOM}
          onClick={() => zoomStep(1)}
        >
          <Plus />
        </Button>
      </ButtonGroup>
    </div>
  );
}
