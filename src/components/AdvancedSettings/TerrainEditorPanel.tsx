'use client';

import { LANDFORM_CONFIG } from 'src/configs/map/landform-biome';
import { Button } from 'src/components/ui/button';
import { useMapContext } from 'src/contexts/map.context';
import { cn } from 'src/lib/utils';
import { fill } from 'src/services/utils/i18n';
import { TLandform } from 'src/types/global';
import { useTerrainEditorStore } from 'src/store/terrainEditorStore';
import useI18n from 'src/hooks/useI18n';

const PAINTABLE_LANDFORMS: TLandform[] = [
  'mountain',
  'plateau',
  'hills',
  'plain',
  'valley',
  'volcanic_field',
  'coast',
  'lake',
  'marine_shallow',
  'marine_deep',
];

export default function TerrainEditorPanel() {
  const { t } = useI18n();
  const { editMode, selectedLandform, setEditMode, setSelectedLandform } = useTerrainEditorStore();
  const { clearTerrainPaints, applyTerrainEdits, activePaintCount, lockedPaintCount } =
    useMapContext();

  function handleToggleEditMode() {
    const next = !editMode;
    setEditMode(next);
    if (!next) setSelectedLandform(null);
  }

  function handleSelectLandform(lf: TLandform) {
    setSelectedLandform(selectedLandform === lf ? null : lf);
  }

  const hasActivePaints = activePaintCount > 0;
  const hasLockedPaints = lockedPaintCount > 0;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="fantasy-text-muted mb-2 text-xs">{t.terrainEditor.help}</p>
        <Button
          type="button"
          variant={editMode ? 'default' : 'secondary'}
          onClick={handleToggleEditMode}
          className="w-full justify-center gap-2 py-2.5 text-sm"
        >
          <span aria-hidden="true">✏</span>
          <span>{editMode ? t.terrainEditor.painting : t.terrainEditor.enable}</span>
        </Button>
      </div>

      <div>
        <p className="fantasy-text-muted mb-2 text-xs font-medium tracking-wide uppercase">
          {t.terrainEditor.terrainType}
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          {PAINTABLE_LANDFORMS.map((lf) => {
            const cfg = LANDFORM_CONFIG[lf];
            const isSelected = selectedLandform === lf;
            return (
              <Button
                key={lf}
                type="button"
                variant={isSelected ? 'default' : 'secondary'}
                onClick={() => handleSelectLandform(lf)}
                disabled={!editMode}
                className={cn(
                  'justify-start gap-2.5 py-2 text-sm',
                  isSelected && 'fantasy-border-gold'
                )}
              >
                <span
                  className="h-3 w-1 shrink-0 rounded-full"
                  style={{ backgroundColor: cfg.color }}
                  aria-hidden="true"
                />
                <span className="text-base leading-none" aria-hidden="true">
                  {cfg.icon}
                </span>
                <span className="leading-tight">{t.landform[lf]}</span>
              </Button>
            );
          })}
        </div>
      </div>

      {editMode && selectedLandform && (
        <p className="fantasy-glass fantasy-text-gold rounded-lg px-3 py-2 text-center text-xs">
          {t.terrainEditor.paintHint} <strong>{t.landform[selectedLandform]}</strong>
        </p>
      )}

      {editMode && !selectedLandform && (
        <p className="fantasy-glass fantasy-text-muted rounded-lg px-3 py-2 text-center text-xs">
          {t.terrainEditor.pickHint}
        </p>
      )}

      {/* Status badges */}
      {(hasActivePaints || hasLockedPaints) && (
        <div className="flex gap-2 text-xs">
          {hasActivePaints && (
            <span className="fantasy-glass fantasy-text-gold rounded-md px-2 py-1">
              {fill(t.terrainEditor.unapplied, { count: activePaintCount })}
            </span>
          )}
          {hasLockedPaints && (
            <span className="fantasy-glass text-success rounded-md px-2 py-1">
              {fill(t.terrainEditor.locked, { count: lockedPaintCount })}
            </span>
          )}
        </div>
      )}

      {/* Apply button — locks active paints and re-generates downstream stages */}
      <Button
        type="button"
        variant="default"
        onClick={applyTerrainEdits}
        disabled={!hasActivePaints}
        className="w-full justify-center py-2.5 text-sm font-semibold"
      >
        {t.terrainEditor.apply}
      </Button>

      <Button
        type="button"
        variant="destructive"
        onClick={clearTerrainPaints}
        disabled={!hasActivePaints && !hasLockedPaints}
        className="w-full justify-center py-2 text-sm"
      >
        {t.terrainEditor.clear}
      </Button>
    </div>
  );
}
