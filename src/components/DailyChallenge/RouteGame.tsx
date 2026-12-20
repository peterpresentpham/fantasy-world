'use client';

import { Check, Undo2 } from 'lucide-react';
import { Button } from 'src/components/ui/button';
import { MAX_ROUTE_ATTEMPTS } from 'src/configs/map/daily';
import useDailyPlay from 'src/hooks/useDailyPlay';
import { useDailyStore } from 'src/store/dailyStore';

export default function RouteGame() {
  const { puzzle, submitRoute } = useDailyPlay();
  const route = useDailyStore((s) => s.result?.route);
  const stops = useDailyStore((s) => s.stops);
  const setStops = useDailyStore((s) => s.setStops);
  if (!puzzle || !route) return null;
  if (!puzzle.route) return <p className="text-sm">There is no road to plan today.</p>;

  const left = MAX_ROUTE_ATTEMPTS - route.attempts.length;

  return (
    <div className="space-y-2">
      <p className="text-sm">
        Lead a caravan from <strong>{puzzle.route.startName}</strong> (A) to{' '}
        <strong>{puzzle.route.goalName}</strong> (B). Click the map to add stops. Mountains, swamps,
        rivers and borders cost extra.
      </p>
      {route.attempts.length > 0 && (
        <ol aria-label="Tries" className="space-y-1 text-xs">
          {route.attempts.map((percent, index) => (
            <li key={index} className="flex items-center gap-2">
              <span className="text-muted-foreground w-10">Try {index + 1}</span>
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
            <Check /> Send the caravan
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={stops.length === 0}
            onClick={() => setStops(stops.slice(0, -1))}
          >
            <Undo2 /> Undo
          </Button>
        </div>
      )}
      <p role="status" className="text-muted-foreground text-xs">
        {route.finished
          ? 'Done for today. The green line is the cheapest route.'
          : `100% is the cheapest route possible. ${left} ${left === 1 ? 'try' : 'tries'} left`}
      </p>
    </div>
  );
}
