'use client';

import { useEffect, useMemo, useState } from 'react';
import { useMapContext } from 'src/contexts/map.context';
import { describeCell } from 'src/services/rendering/descriptors/describeCell';
import useI18n from 'src/hooks/useI18n';
import { fill } from 'src/services/utils/i18n';
import { clamp } from 'src/services/utils/math';
import { useDailyStore } from 'src/store/dailyStore';
import { useMapExplorerStore } from 'src/store/mapExplorerStore';

const PANEL_OFFSET = 16;
const PANEL_PADDING = 10;
const PANEL_WIDTH = 288;
const COMPACT_HEIGHT = 120;
const FULL_HEIGHT = 300;
const TOOLTIP_DELAY_MS = 300;

type TRow = { label: string; value: string; accent?: boolean };

export default function HoverCellOverview() {
  const { locale, t } = useI18n();
  const hoverIndex = useMapExplorerStore((s) => s.hoverIndex);
  const point = useMapExplorerStore((s) => s.hoverClientPoint);
  const cellDataEnabled = useMapExplorerStore((s) => s.displaySettings.cellData);
  // A cell's facts would give the daily games away
  const isPlayingDaily = useDailyStore((s) => s.world !== null);
  const { mesh, paintVersion } = useMapContext();
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const [delayedIndex, setDelayedIndex] = useState<number | null>(null);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const onResize = () => setViewport({ width: window.innerWidth, height: window.innerHeight });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Shift') setExpanded(event.type === 'keydown');
    };
    const collapse = () => setExpanded(false);
    onResize();
    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);
    window.addEventListener('blur', collapse);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
      window.removeEventListener('blur', collapse);
    };
  }, []);

  useEffect(() => {
    if (hoverIndex === null) {
      setDelayedIndex(null);
      return;
    }
    const timer = window.setTimeout(() => setDelayedIndex(hoverIndex), TOOLTIP_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [hoverIndex]);

  const { cell, description } = useMemo(() => {
    const next = delayedIndex !== null && !isPlayingDaily ? mesh.cells[delayedIndex] : null;
    if (next) return { cell: next, description: describeCell(next, t, locale) };
    return { cell: undefined, description: undefined };
    // `paintVersion`: cells are mutated in place while painting, so re-describe on each stroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [delayedIndex, isPlayingDaily, mesh, paintVersion, t, locale]);

  const compactRows = useMemo<TRow[]>(
    () =>
      description
        ? [
            { label: t.cell.terrain, value: description.terrainType, accent: true },
            { label: t.cell.biome, value: description.biome, accent: true },
            { label: t.cell.nation, value: description.nationId },
            { label: t.cell.population, value: description.population, accent: true },
          ]
        : [],
    [description, t]
  );

  const extraRows = useMemo<TRow[]>(
    () =>
      description
        ? [
            { label: t.cell.elevation, value: description.elevation },
            { label: t.cell.temp, value: description.temperature },
            { label: t.cell.precip, value: description.precipitation },
            { label: t.cell.rainShadow, value: description.rainShadow },
            { label: t.cell.river, value: description.riverState },
            { label: t.cell.flow, value: description.flow },
            { label: t.cell.suitability, value: description.suitability },
            { label: t.cell.province, value: description.provinceId },
            { label: t.cell.ethnic, value: description.ethnicId },
            { label: t.cell.zone, value: description.zoneType },
          ]
        : [],
    [description, t]
  );

  const summary =
    description && cell
      ? fill(t.cell.summary, {
          id: cell.id,
          terrain: description.terrainType,
          biome: description.biome,
          nation: description.nationId,
        })
      : t.cell.idle;

  const height = expanded ? FULL_HEIGHT : COMPACT_HEIGHT;
  const style = useMemo(() => {
    if (!point) return null;
    const flipX = point.x + PANEL_OFFSET + PANEL_WIDTH > viewport.width - PANEL_PADDING;
    const flipY = point.y + PANEL_OFFSET + height > viewport.height - PANEL_PADDING;
    const left = flipX ? point.x - PANEL_WIDTH - PANEL_OFFSET : point.x + PANEL_OFFSET;
    const top = flipY ? point.y - height - PANEL_OFFSET : point.y + PANEL_OFFSET;
    return {
      left: clamp(
        left,
        PANEL_PADDING,
        Math.max(PANEL_PADDING, viewport.width - PANEL_WIDTH - PANEL_PADDING)
      ),
      top: clamp(
        top,
        PANEL_PADDING,
        Math.max(PANEL_PADDING, viewport.height - height - PANEL_PADDING)
      ),
    };
  }, [point, viewport, height]);

  return (
    <>
      <p id="map-hover-description" className="sr-only" aria-live="polite">
        {summary}
      </p>
      {cellDataEnabled && cell && style && (
        <div className="pointer-events-none fixed z-1000000" style={style}>
          <div className="fantasy-glass-strong w-72 rounded-xl p-3 pb-2.5 shadow-2xl">
            <p className="fantasy-text-muted mb-2 text-xs font-bold tracking-wider uppercase">
              {fill(t.cell.title, { id: cell.id })}
            </p>
            <div className="flex flex-wrap gap-x-3 gap-y-1">
              {(expanded ? [...compactRows, ...extraRows] : compactRows).map((row) => (
                <span
                  key={row.label}
                  className="inline-flex items-baseline gap-1 text-xs leading-tight"
                >
                  <span className="fantasy-text-muted">{row.label}</span>
                  <span className={row.accent ? 'fantasy-text-gold font-semibold' : 'font-medium'}>
                    {row.value}
                  </span>
                </span>
              ))}
            </div>
            {!expanded && <p className="fantasy-text-muted mt-2 text-[10px]">{t.cell.holdShift}</p>}
          </div>
        </div>
      )}
    </>
  );
}
