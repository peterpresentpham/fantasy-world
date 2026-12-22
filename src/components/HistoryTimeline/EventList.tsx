'use client';

import { HISTORY_EVENT_COLORS } from 'src/configs/map/lore';
import { cn } from 'src/lib/utils';
import { THistoryEvent } from 'src/types/lore';
import useI18n from 'src/hooks/useI18n';

type TProps = {
  events: THistoryEvent[];
  /** events after this year are dimmed */
  year: number;
  onPick: (year: number) => void;
};

export default function EventList({ events, year, onPick }: TProps) {
  const { t } = useI18n();
  return (
    <ol aria-label={t.timeline.events} className="max-h-48 space-y-0.5 overflow-y-auto">
      {events.map((event) => (
        <li key={`${event.year}:${event.title}`}>
          <button
            type="button"
            title={event.text}
            className={cn(
              'hover:bg-accent flex w-full items-center gap-2 rounded px-1.5 py-1 text-left text-xs',
              event.year > year && 'opacity-60'
            )}
            onClick={() => onPick(event.year)}
          >
            <span
              aria-hidden="true"
              className="size-2 shrink-0 rounded-full"
              style={{ backgroundColor: HISTORY_EVENT_COLORS[event.kind] }}
            />
            <span className="text-muted-foreground w-7 shrink-0 tabular-nums">{event.year}</span>
            <span className="min-w-0">{event.title}</span>
          </button>
        </li>
      ))}
    </ol>
  );
}
