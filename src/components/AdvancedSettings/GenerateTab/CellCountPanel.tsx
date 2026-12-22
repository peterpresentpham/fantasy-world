import { useEffect, useState } from 'react';
import BlurCard from 'src/components/BlurCard';
import { Button } from 'src/components/ui/button';
import { Input } from 'src/components/ui/input';
import { DEFAULT_CONFIG } from 'src/configs/map/common';
import useI18n from 'src/hooks/useI18n';
import { fill } from 'src/services/utils/i18n';
import { useMapExplorerStore } from 'src/store/mapExplorerStore';

export default function CellCountPanel() {
  const { t } = useI18n();
  const { cellCount, setCellCount, resetCounter } = useMapExplorerStore();
  const [draftCount, setDraftCount] = useState(String(cellCount));
  const [error, setError] = useState('');

  useEffect(() => {
    setDraftCount(String(cellCount));
    setError('');
  }, [resetCounter, cellCount]);

  function handleApplyCount() {
    const nextValue = Number(draftCount);
    if (
      !Number.isFinite(nextValue) ||
      !Number.isInteger(nextValue) ||
      nextValue < DEFAULT_CONFIG.minCells ||
      nextValue > DEFAULT_CONFIG.maxCells
    ) {
      setError(
        fill(t.generate.cellsError, { min: DEFAULT_CONFIG.minCells, max: DEFAULT_CONFIG.maxCells })
      );
      return;
    }

    setCellCount(nextValue);
    setError('');
  }

  return (
    <BlurCard title={t.generate.worldDetail}>
      <div className="space-y-2">
        <label className="fantasy-text-muted text-xs">
          {fill(t.generate.cellsHelp, {
            min: DEFAULT_CONFIG.minCells,
            max: DEFAULT_CONFIG.maxCells,
          })}
        </label>
        <div className="flex items-center gap-2">
          <Input
            type="number"
            min={DEFAULT_CONFIG.minCells}
            max={DEFAULT_CONFIG.maxCells}
            step={1}
            value={draftCount}
            onChange={(event) => setDraftCount(event.target.value)}
          />
          <Button type="button" onClick={handleApplyCount} size="sm">
            {t.generate.apply}
          </Button>
        </div>
        {error && <p className="text-destructive text-xs">{error}</p>}
      </div>
    </BlurCard>
  );
}
