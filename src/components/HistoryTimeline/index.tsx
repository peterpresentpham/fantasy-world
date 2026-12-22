'use client';

import { List, Pause, Play, XIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from 'src/components/ui/button';
import { PRESENT_YEAR, TIMELINE_STEP } from 'src/configs/map/lore';
import useTimelinePlayback from 'src/hooks/useTimelinePlayback';
import useWorldLore from 'src/hooks/useWorldLore';
import { fill } from 'src/services/utils/i18n';
import { useHistoryStore } from 'src/store/historyStore';
import usePopulationSeries from 'src/hooks/usePopulationSeries';
import EventList from './EventList';
import PopulationChart from './PopulationChart';
import TimelineTrack from './TimelineTrack';
import useI18n from 'src/hooks/useI18n';

/** Plays the history of the world on the map, from empty land to the borders of today. */
export default function HistoryTimeline() {
  const { t } = useI18n();
  useTimelinePlayback();
  const lore = useWorldLore();
  const population = usePopulationSeries(lore);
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
  const title = isPresent ? t.timeline.present : (latest?.title ?? t.timeline.beforeKings);
  const text = isPresent ? t.timeline.pressPlay : (latest?.text ?? t.timeline.noBanner);

  return (
    <section
      aria-label={t.timeline.region}
      className="fantasy-glass-strong pointer-events-auto absolute inset-x-2 bottom-16 z-20 flex flex-col gap-2 rounded-xl p-3 shadow-lg sm:inset-x-auto sm:bottom-3 sm:left-1/2 sm:w-[min(34rem,calc(100%-24rem))] sm:min-w-80 sm:-translate-x-1/2"
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-heading text-base">
            {fill(t.timeline.year, { year })}{' '}
            <span className="text-muted-foreground">· {title}</span>
          </p>
          {/* Two lines kept free, so the panel does not jump while playing */}
          <p className="text-muted-foreground line-clamp-2 min-h-8 text-xs">{text}</p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t.timeline.close}
          onClick={closeTimeline}
        >
          <XIcon />
        </Button>
      </div>
      {population && (
        <PopulationChart series={population} year={year} label={t.timelinePopulation.label} />
      )}
      <div className="flex items-center gap-2">
        <Button
          type="button"
          size="icon-sm"
          aria-label={playing ? t.timeline.pause : t.timeline.play}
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
          aria-label={t.timeline.list}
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
