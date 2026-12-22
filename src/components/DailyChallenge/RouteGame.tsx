'use client';

import { Check, Undo2 } from 'lucide-react';
import { Button } from 'src/components/ui/button';
import { MAX_ROUTE_ATTEMPTS } from 'src/configs/map/daily';
import useDailyPlay from 'src/hooks/useDailyPlay';
import { escapeHtml, fill } from 'src/services/utils/i18n';
import { useDailyStore } from 'src/store/dailyStore';
import useI18n from 'src/hooks/useI18n';

export default function RouteGame() {
  const { t } = useI18n();
  const { puzzle, submitRoute } = useDailyPlay();
  const route = useDailyStore((s) => s.result?.route);
  const stops = useDailyStore((s) => s.stops);
  const setStops = useDailyStore((s) => s.setStops);
  if (!puzzle || !route) return null;
  if (!puzzle.route) return <p className="text-sm">{t.daily.noRoute}</p>;

  const left = MAX_ROUTE_ATTEMPTS - route.attempts.length;

  return (
    <div className="space-y-2">
      <p
        className="text-sm"
        dangerouslySetInnerHTML={{
          __html: fill(t.daily.routeQuestion, {
            start: escapeHtml(puzzle.route.startName),
            goal: escapeHtml(puzzle.route.goalName),
          }),
        }}
      />
      {route.attempts.length > 0 && (
        <ol aria-label={t.daily.tries} className="space-y-1 text-xs">
          {route.attempts.map((percent, index) => (
            <li key={index} className="flex items-center gap-2">
              <span className="text-muted-foreground w-10">
                {fill(t.daily.tryNumber, { number: index + 1 })}
              </span>
              <span className="bg-muted h-2 flex-1 overflow-hidden rounded-full">
                <span className="bg-primary block h-full" style={{ width: `${percent}%` }} />
              </span>
              <span className="w-9 text-right tabular-nums">{percent}%</span>
            </li>
          ))}
        </ol>
      )}
      {!route.finished && (
        <div className="flex items-center gap-2">
          <Button type="button" size="sm" onClick={submitRoute}>
            <Check /> {t.daily.send}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={stops.length === 0}
            onClick={() => setStops(stops.slice(0, -1))}
          >
            <Undo2 /> {t.daily.undo}
          </Button>
        </div>
      )}
      <p role="status" className="text-muted-foreground text-xs">
        {route.finished
          ? t.daily.routeDone
          : fill(left === 1 ? t.daily.tryLeft : t.daily.triesLeft, { count: left })}
      </p>
    </div>
  );
}
