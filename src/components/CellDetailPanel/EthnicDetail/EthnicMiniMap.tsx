'use client';

import { useRef, useState } from 'react';
import BlurCard from 'src/components/BlurCard';
import useI18n from 'src/hooks/useI18n';
import { Button } from 'src/components/ui/button';
import { ButtonGroup } from 'src/components/ui/button-group';
import useEthnicMiniMap from 'src/hooks/useEthnicMiniMap';
import { TDelaunayMesh, TEthnicMiniMapDisplay } from 'src/types/global';

type TProps = {
  ethnicId: number;
  mesh: TDelaunayMesh;
};

const DISPLAY_OPTIONS: {
  key: TEthnicMiniMapDisplay;
  label: 'terrain' | 'biome' | 'nation' | 'ethnic';
}[] = [
  { key: 'terrain', label: 'terrain' },
  { key: 'biome', label: 'biome' },
  { key: 'nation', label: 'nation' },
];

export default function EthnicMiniMap({ ethnicId, mesh }: TProps) {
  const { t } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [displayMode, setDisplayMode] = useState<TEthnicMiniMapDisplay>('nation');

  useEthnicMiniMap({ canvasRef, mesh, ethnicId, displayMode });

  return (
    <BlurCard title={t.views3d.map} containerProps={{ className: 'space-y-3' }}>
      <div className="flex justify-center">
        <ButtonGroup className="w-full max-w-full flex-wrap justify-center">
          {DISPLAY_OPTIONS.map((opt) => (
            <Button
              key={opt.key}
              size="xs"
              variant={displayMode === opt.key ? 'default' : 'ghost'}
              onClick={() => setDisplayMode(opt.key)}
            >
              {t.views3d[opt.label]}
            </Button>
          ))}
        </ButtonGroup>
      </div>
      <div className="flex justify-center">
        <canvas
          ref={canvasRef}
          className="border-border max-w-full rounded border"
          style={{ maxHeight: '420px' }}
        />
      </div>
    </BlurCard>
  );
}
