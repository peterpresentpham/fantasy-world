'use client';

import { ListIcon, Table2Icon } from 'lucide-react';
import { useMemo, useState } from 'react';
import BlurCard from 'src/components/BlurCard';
import PieChart from 'src/components/charts/PieChart';
import { Button } from 'src/components/ui/button';
import { formatPopulation, getNationColor } from 'src/services/utils';
import { fill } from 'src/services/utils/i18n';
import { TPieChartData } from 'src/types/global';
import useI18n from 'src/hooks/useI18n';

type TNationPopulation = {
  id: number;
  name: string;
  population: number;
};

type TProps = {
  nations: TNationPopulation[];
};

export default function EthnicNations({ nations }: TProps) {
  const { locale, t } = useI18n();
  const [showData, setShowData] = useState(false);

  const pieData: Array<TPieChartData & { name: string }> = useMemo(
    () =>
      nations.map((n) => ({
        label: n.name,
        value: n.population,
        color: getNationColor(n.id),
        name: n.name,
      })),
    [nations]
  );

  if (nations.length === 0) {
    return (
      <BlurCard title={t.ethnicDetail.byNation}>
        <p className="text-muted-foreground py-2 text-center">{t.ethnicDetail.noNations}</p>
      </BlurCard>
    );
  }

  return (
    <BlurCard title={t.ethnicDetail.byNation} containerProps={{ className: 'space-y-4' }}>
      {/* Legend / Data rows */}
      <div className="flex flex-wrap gap-1.5">
        {showData
          ? pieData.map((item) => (
              <span
                key={item.label}
                className="border-border bg-muted/60 text-foreground inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px]"
              >
                <span
                  className="inline-block size-2 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span>{item.label}</span>
                <span className="text-foreground ml-1 font-medium tabular-nums">
                  {formatPopulation(item.value, locale)}
                </span>
              </span>
            ))
          : pieData.map((item) => (
              <span
                key={item.label}
                className="border-border bg-muted/60 text-foreground inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px]"
              >
                <span
                  className="inline-block size-2 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                {item.label}
              </span>
            ))}
      </div>

      {/* Data toggle */}
      <div className="flex justify-center">
        <Button
          size="xs"
          variant="ghost"
          aria-label={showData ? t.charts.hideData : t.charts.showData}
          aria-pressed={showData}
          onClick={() => setShowData((v) => !v)}
          className={showData ? 'text-info' : ''}
        >
          {showData ? <Table2Icon className="size-3.5" /> : <ListIcon className="size-3.5" />}
        </Button>
      </div>

      {/* Chart */}
      <div className="border-border bg-muted/40 flex justify-center rounded-lg border p-4">
        <PieChart
          data={pieData}
          renderTooltip={(tip) => (
            <>
              <div className="font-semibold">{tip.datum.name}</div>
              <div className="text-foreground">
                {fill(t.charts.populationValue, { value: formatPopulation(tip.value, locale) })}
              </div>
              <div className="text-foreground">{fill(t.charts.share, { value: tip.percent })}</div>
            </>
          )}
        />
      </div>
    </BlurCard>
  );
}
