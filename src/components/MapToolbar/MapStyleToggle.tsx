'use client';

import { Feather } from 'lucide-react';
import { Button } from 'src/components/ui/button';
import { useMapExplorerStore } from 'src/store/mapExplorerStore';
import { useUiStore } from 'src/store/uiStore';

export default function MapStyleToggle() {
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
      aria-label="Hand-drawn map"
      aria-pressed={isAntique}
      title={isFlat ? 'Draw the map in ink on old paper' : 'Switch to 2D to use the hand-drawn map'}
      disabled={!isFlat}
      onClick={() => setMapStyle(isAntique ? 'modern' : 'antique')}
    >
      <Feather />
    </Button>
  );
}
