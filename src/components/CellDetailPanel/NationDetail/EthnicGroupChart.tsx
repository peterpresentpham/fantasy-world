'use client';

import BarChart from 'src/components/charts/BarChart';
import PieChart from 'src/components/charts/PieChart';
import useI18n from 'src/hooks/useI18n';
import { formatPopulation } from 'src/services/utils';
import { fill, formatDecimal, formatNumber } from 'src/services/utils/i18n';
import { TBarChartData, TPieChartData } from 'src/types/global';
import { TEthnicChartOption } from './EthnicGroups';

type TProps = {
  activeChart: TEthnicChartOption;
  cellPie: Array<TPieChartData & { cells: number; ethnicName: string }>;
  populationPie: Array<TPieChartData & { ethnicName: string }>;
  economyPie: Array<TPieChartData & { ethnicName: string }>;
  popPerCell: TBarChartData[];
  ecoPerPerson: TBarChartData[];
};

export default function EthnicGroupChart({
  activeChart,
  cellPie,
  populationPie,
  economyPie,
  popPerCell,
  ecoPerPerson,
}: TProps) {
  const { locale, t } = useI18n();
  return (
    <div className="border-border bg-muted/40 flex justify-center rounded-lg border p-4">
      {activeChart === 'cells' && (
        <PieChart
          data={cellPie}
          renderTooltip={(tip) => (
            <>
              <div className="font-semibold">{tip.datum.ethnicName}</div>
              <div className="text-foreground">
                {fill(t.charts.areaValue, { value: formatNumber(Math.round(tip.value), locale) })}
              </div>
              <div className="text-foreground">{fill(t.charts.share, { value: tip.percent })}</div>
            </>
          )}
        />
      )}
      {activeChart === 'population' && (
        <PieChart
          data={populationPie}
          renderTooltip={(tip) => (
            <>
              <div className="font-semibold">{tip.datum.ethnicName}</div>
              <div className="text-foreground">
                {fill(t.charts.populationValue, { value: formatPopulation(tip.value, locale) })}
              </div>
              <div className="text-foreground">{fill(t.charts.share, { value: tip.percent })}</div>
            </>
          )}
        />
      )}
      {activeChart === 'economy' && (
        <PieChart
          data={economyPie}
          renderTooltip={(tip) => (
            <>
              <div className="font-semibold">{tip.datum.ethnicName}</div>
              <div className="text-foreground">
                {fill(t.charts.economyValue, { value: formatPopulation(tip.value, locale) })}
              </div>
              <div className="text-foreground">{fill(t.charts.share, { value: tip.percent })}</div>
            </>
          )}
        />
      )}
      {activeChart === 'pop-per-cell' && (
        <BarChart
          data={popPerCell}
          renderTooltip={(tip) => (
            <>
              <div className="font-semibold">{tip.label}</div>
              <div className="text-foreground">
                {fill(t.charts.densityValue, { value: formatDecimal(tip.value, 1, locale) })}
              </div>
            </>
          )}
        />
      )}
      {activeChart === 'eco-per-person' && (
        <BarChart
          data={ecoPerPerson}
          renderTooltip={(tip) => (
            <>
              <div className="font-semibold">{tip.label}</div>
              <div className="text-foreground">
                {fill(t.charts.ecoPerPersonValue, { value: formatDecimal(tip.value, 4, locale) })}
              </div>
            </>
          )}
        />
      )}
    </div>
  );
}
