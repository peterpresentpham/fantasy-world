'use client';

import { Orbit } from 'lucide-react';
import { Button } from 'src/components/ui/button';
import useThreeMap from 'src/hooks/useThreeMap';
import useI18n from 'src/hooks/useI18n';

export default function ThreeMapView() {
  const { t } = useI18n();
  const { containerRef, isOrbiting, setOrbiting } = useThreeMap();

  return (
    <>
      <div
        ref={containerRef}
        className="absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing"
      />
      <Button
        type="button"
        size="sm"
        variant={isOrbiting ? 'default' : 'secondary'}
        className="absolute bottom-3 left-3 z-10"
        aria-pressed={isOrbiting}
        title={t.views3d.orbitTitle}
        onClick={() => setOrbiting(!isOrbiting)}
      >
        <Orbit /> {t.views3d.orbit}
      </Button>
    </>
  );
}
