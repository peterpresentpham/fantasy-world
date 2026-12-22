import BlurCard from 'src/components/BlurCard';
import { Button } from 'src/components/ui/button';
import { Input } from 'src/components/ui/input';
import useI18n from 'src/hooks/useI18n';
import { useLogisticsGameStore } from 'src/store/logisticsGameStore';

export default function LogisticsGamePanel() {
  const {
    enabled,
    startCellId,
    goalCellId,
    budget,
    roadEdges,
    routeDistance,
    routeRisk,
    routeScore,
    routeTotalCost,
    setEnabled,
    buildRoadOnCurrentRoute,
    resetRouteSelection,
    resetGame,
  } = useLogisticsGameStore();
  const { t } = useI18n();

  return (
    <BlurCard title={t.generate.logistics}>
      <div className="space-y-2">
        <label className="flex cursor-pointer items-center gap-2 text-xs">
          <Input
            type="checkbox"
            checked={enabled}
            onChange={(event) => setEnabled(event.target.checked)}
            className="accent-accent size-4"
          />
          <span>{t.generate.enableLogistics}</span>
        </label>
        <p
          className="fantasy-text-muted text-xs"
          dangerouslySetInnerHTML={{ __html: t.generate.logisticsHelp }}
        />

        <div className="grid grid-cols-2 gap-2 text-xs">
          <span className="fantasy-text-muted">{t.generate.start}</span>
          <span>{startCellId ?? '-'}</span>
          <span className="fantasy-text-muted">{t.generate.goal}</span>
          <span>{goalCellId ?? '-'}</span>
          <span className="fantasy-text-muted">{t.generate.budget}</span>
          <span>{budget}</span>
          <span className="fantasy-text-muted">{t.generate.roadEdges}</span>
          <span>{roadEdges.length}</span>
          <span className="fantasy-text-muted">{t.generate.cost}</span>
          <span>{routeTotalCost.toFixed(2)}</span>
          <span className="fantasy-text-muted">{t.generate.distance}</span>
          <span>{routeDistance}</span>
          <span className="fantasy-text-muted">{t.generate.risk}</span>
          <span>{routeRisk.toFixed(2)}</span>
          <span className="fantasy-text-muted">{t.generate.score}</span>
          <span>{routeScore.toFixed(1)}</span>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            onClick={buildRoadOnCurrentRoute}
            disabled={!enabled || routeDistance < 2 || budget < 2}
          >
            {t.generate.buildRoad}
          </Button>
          <Button type="button" onClick={resetRouteSelection}>
            {t.generate.clearRoute}
          </Button>
          <Button type="button" onClick={resetGame}>
            {t.generate.reset}
          </Button>
        </div>
      </div>
    </BlurCard>
  );
}
