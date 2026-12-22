'use client';

import { fill } from 'src/services/utils/i18n';
import { TMessages } from 'src/types/i18n';
import { Route } from 'lucide-react';
import { Button } from 'src/components/ui/button';
import useLogisticsRoute from 'src/hooks/useLogisticsRoute';
import { useLogisticsGameStore } from 'src/store/logisticsGameStore';
import useI18n from 'src/hooks/useI18n';

function hintFor(t: TMessages, start: number | null, goal: number | null, distance: number) {
  if (start === null) return t.toolbar.routeStart;
  if (goal === null) return t.toolbar.routeGoal;
  return fill(t.toolbar.routeLength, { distance });
}

export default function RouteButton() {
  const { t } = useI18n();
  useLogisticsRoute();
  const enabled = useLogisticsGameStore((s) => s.enabled);
  const setEnabled = useLogisticsGameStore((s) => s.setEnabled);
  const startCellId = useLogisticsGameStore((s) => s.startCellId);
  const goalCellId = useLogisticsGameStore((s) => s.goalCellId);
  const routeDistance = useLogisticsGameStore((s) => s.routeDistance);

  return (
    <div className="flex items-center gap-2">
      <Button
        type="button"
        variant={enabled ? 'default' : 'secondary'}
        size="icon"
        aria-label={t.toolbar.findRoute}
        aria-pressed={enabled}
        title={t.toolbar.findRouteTitle}
        onClick={() => setEnabled(!enabled)}
      >
        <Route />
      </Button>
      {enabled && (
        <span role="status" className="text-muted-foreground text-xs">
          {hintFor(t, startCellId, goalCellId, routeDistance)}
        </span>
      )}
    </div>
  );
}
