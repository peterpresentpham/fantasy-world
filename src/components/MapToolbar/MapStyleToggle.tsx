'use client';

import { Feather } from 'lucide-react';
import { Button } from 'src/components/ui/button';
import { useMapExplorerStore } from 'src/store/mapExplorerStore';
import { useUiStore } from 'src/store/uiStore';
import useI18n from 'src/hooks/useI18n';

export default function MapStyleToggle() {
  const { t } = useI18n();
  const mapStyle = useUiStore((s) => s.mapStyle);
  const setMapStyle = useUiStore((s) => s.setMapStyle);
  const isFlat = useMapExplorerStore(
    (s) => !s.displaySettings.isometric && !s.displaySettings.threeDim
  );
  const isAntique = mapStyle === 'antique';

  return (
    <Button
      type="button"
      variant={isAntique && isFlat ? 'default' : 'ghost'}
      size="icon"
      aria-label={t.toolbar.handDrawn}
      aria-pressed={isAntique}
      title={isFlat ? t.toolbar.handDrawnTitle : t.toolbar.handDrawnNeeds2d}
      disabled={!isFlat}
      onClick={() => setMapStyle(isAntique ? 'modern' : 'antique')}
    >
      <Feather />
    </Button>
  );
}
