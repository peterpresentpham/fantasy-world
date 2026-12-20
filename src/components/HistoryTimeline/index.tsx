'use client';

import { List, Pause, Play, XIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from 'src/components/ui/button';
import { PRESENT_YEAR, TIMELINE_STEP } from 'src/configs/map/lore';
import useTimelinePlayback from 'src/hooks/useTimelinePlayback';
import useWorldLore from 'src/hooks/useWorldLore';
import { useHistoryStore } from 'src/store/historyStore';
import EventList from './EventList';
import TimelineTrack from './TimelineTrack';

/** Plays the history of the world on the map, from empty land to the borders of today. */
export default function HistoryTimeline() {
  useTimelinePlayback();
  const lore = useWorldLore();
  const year = useHistoryStore((s) => s.year);
  const playing = useHistoryStore((s) => s.playing);
  const setYear = useHistoryStore((s) => s.setYear);
  const setPlaying = useHistoryStore((s) => s.setPlaying);
  const closeTimeline = useHistoryStore((s) => s.closeTimeline);
  const [listOpen, setListOpen] = useState(false);
  if (!lore) return null;

  const { events } = lore.history;
  const isPresent = year >= PRESENT_YEAR;
  const latest = isPresent ? null : (events.filter((event) => event.year <= year).at(-1) ?? null);
  const title = isPresent ? 'The present day' : (latest?.title ?? 'Before the first kings');
  const text = isPresent
    ? 'Press play to watch how these borders came to be.'
    : (latest?.text ?? 'No banner flies over these lands yet.');

  return (
    <section
      aria-label="World history"
      className="fantasy-glass-strong pointer-events-auto absolute inset-x-2 bottom-16 z-20 flex flex-col gap-2 rounded-xl p-3 shadow-lg sm:inset-x-auto sm:bottom-3 sm:left-1/2 sm:w-[min(34rem,calc(100%-24rem))] sm:min-w-80 sm:-translate-x-1/2"
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-heading text-base">
            Year {year} <span className="text-muted-foreground">· {title}</span>
          </p>
          {/* Two lines kept free, so the panel does not jump while playing */}
          <p className="text-muted-foreground line-clamp-2 min-h-8 text-xs">{text}</p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Close history"
          onClick={closeTimeline}
        >
          <XIcon />
        </Button>
      </div>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          size="icon-sm"
          aria-label={playing ? 'Pause' : 'Play history'}
          onClick={() => setPlaying(!playing)}
        >
          {playing ? <Pause /> : <Play />}
        </Button>
        <TimelineTrack
          events={events}
          year={year}
          step={TIMELINE_STEP}
          onChange={(next) => {
            setPlaying(false);
            setYear(next);
          }}
        />
        <Button
          type="button"
          variant={listOpen ? 'default' : 'ghost'}
          size="icon-sm"
          aria-label="List of events"
          aria-expanded={listOpen}
          onClick={() => setListOpen(!listOpen)}
        >
          <List />
        </Button>
      </div>
      {listOpen && (
        <EventList
          events={events}
          year={year}
          onPick={(next) => {
            setPlaying(false);
            setYear(next);
          }}
        />
      )}
    </section>
  );
}
