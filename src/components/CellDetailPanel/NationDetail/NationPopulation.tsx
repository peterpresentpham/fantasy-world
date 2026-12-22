'use client';

import { useMemo, useState } from 'react';
import BlurCard from 'src/components/BlurCard';
import ChartTagList from 'src/components/charts/ChartTagList';
import ChartToolbar from 'src/components/charts/ChartToolbar';
import { TBarChartData, TPieChartData } from 'src/types/global';
import { TNationProvinceData } from 'src/hooks/useNationStatistic';
import useI18n from 'src/hooks/useI18n';
import { fill, formatDecimal, formatNumber } from 'src/services/utils/i18n';
import { TLocale, TMessages } from 'src/types/i18n';
import { formatPopulation } from 'src/services/utils';
import ProvinceChart from './ProvinceChart';

type TProps = {
  provinces: TNationProvinceData[];
};

export type TProvinceChartOption =
  | 'population'
  | 'economy'
  | 'cells'
  | 'pop-per-cell'
  | 'eco-per-cell';

const COLOR_STEP = 47;

const CHART_OPTIONS: { key: TProvinceChartOption; label: keyof TMessages['charts'] }[] = [
  { key: 'population', label: 'population' },
  { key: 'economy', label: 'economy' },
  { key: 'cells', label: 'area' },
  { key: 'pop-per-cell', label: 'density' },
  { key: 'eco-per-cell', label: 'ecoDensity' },
];

function provinceColor(index: number) {
  return `hsl(${(index * COLOR_STEP) % 360} 72% 55%)`;
}

function formatValue(key: TProvinceChartOption, value: number, locale: TLocale): string {
  switch (key) {
    case 'population':
      return formatPopulation(value, locale);
    case 'economy':
      return formatPopulation(value, locale);
    case 'cells':
      return formatNumber(Math.round(value), locale);
    case 'pop-per-cell':
      return formatDecimal(value, 1, locale);
    case 'eco-per-cell':
      return formatDecimal(value, 2, locale);
  }
}

export default function NationPopulation({ provinces }: TProps) {
  const { locale, t } = useI18n();
  const [activeChart, setActiveChart] = useState<TProvinceChartOption>('population');
  const [showData, setShowData] = useState(false);

  const legend = useMemo(
    () =>
      provinces.map((p, i) => ({
        label: fill(t.charts.province, { id: p.id }),
        color: provinceColor(i),
      })),
    [provinces, t]
  );

  const { populationPie, economyPie, cellPie, popBar, ecoBar } = useMemo(() => {
    const pp: Array<TPieChartData & { cellCount: number }> = [];
    const ep: Array<TPieChartData & { cellCount: number }> = [];
    const cp: Array<TPieChartData & { cellCount: number }> = [];
    const pb: TBarChartData[] = [];
    const eb: TBarChartData[] = [];

    provinces.forEach((p, i) => {
      const c = provinceColor(i);
      pp.push({
        label: fill(t.charts.province, { id: p.id }),
        value: p.population,
        color: c,
        cellCount: p.cellCount,
      });
      ep.push({
        label: fill(t.charts.province, { id: p.id }),
        value: p.economy,
        color: c,
        cellCount: p.cellCount,
      });
      cp.push({
        label: fill(t.charts.province, { id: p.id }),
        value: p.area,
        color: c,
        cellCount: p.cellCount,
      });
      pb.push({
        label: fill(t.charts.province, { id: p.id }),
        value: p.population / Math.max(1, p.area),
        color: c,
      });
      eb.push({
        label: fill(t.charts.province, { id: p.id }),
        value: p.economy / Math.max(1, p.area),
        color: c,
      });
    });

    return { populationPie: pp, economyPie: ep, cellPie: cp, popBar: pb, ecoBar: eb };
  }, [provinces, t]);

  const activeData = useMemo(() => {
    switch (activeChart) {
      case 'population':
        return populationPie;
      case 'economy':
        return economyPie;
      case 'cells':
        return cellPie;
      case 'pop-per-cell':
        return popBar;
      case 'eco-per-cell':
        return ecoBar;
    }
  }, [activeChart, populationPie, economyPie, cellPie, popBar, ecoBar]);

  if (provinces.length === 0) {
    return (
      <BlurCard title={t.charts.provinces}>
        <p className="text-muted-foreground py-2 text-center">{t.charts.noProvinces}</p>
      </BlurCard>
    );
  }

  return (
    <BlurCard title={t.charts.provinces} containerProps={{ className: 'space-y-4' }}>
      <ChartTagList
        items={showData ? activeData : legend}
        formatValue={showData ? (value) => formatValue(activeChart, value, locale) : undefined}
      />
      <ChartToolbar
        options={CHART_OPTIONS.map((option) => ({ ...option, label: t.charts[option.label] }))}
        activeKey={activeChart}
        onSelect={setActiveChart}
        showData={showData}
        onToggleData={() => setShowData((v) => !v)}
      />
      <ProvinceChart
        activeChart={activeChart}
        populationPie={populationPie}
        economyPie={economyPie}
        cellPie={cellPie}
        popBar={popBar}
        ecoBar={ecoBar}
      />
    </BlurCard>
  );
}
