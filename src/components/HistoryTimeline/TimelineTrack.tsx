'use client';

import { HISTORY_EVENT_COLORS, PRESENT_YEAR } from 'src/configs/map/lore';
import { fill } from 'src/services/utils/i18n';
import { THistoryEvent } from 'src/types/lore';
import useI18n from 'src/hooks/useI18n';

type TProps = {
  events: THistoryEvent[];
  year: number;
  step: number;
  onChange: (year: number) => void;
};

/** A slider over all years, with a mark where something happened. */
export default function TimelineTrack({ events, year, step, onChange }: TProps) {
  const { t } = useI18n();
  return (
    <div className="relative min-w-0 flex-1">
      <input
        type="range"
        aria-label={t.timeline.yearLabel}
        aria-valuetext={fill(t.timeline.year, { year })}
        min={0}
        max={PRESENT_YEAR}
        step={step}
        value={year}
        className="accent-primary block h-6 w-full cursor-pointer"
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <div aria-hidden="true" className="pointer-events-none relative mx-2 h-1.5">
        {events.map((event) => (
          <span
            key={`${event.year}:${event.title}`}
            className="absolute top-0 h-1.5 w-0.5 rounded-full"
            style={{
              left: `${(event.year / PRESENT_YEAR) * 100}%`,
              backgroundColor: HISTORY_EVENT_COLORS[event.kind],
            }}
          />
        ))}
      </div>
    </div>
  );
}
