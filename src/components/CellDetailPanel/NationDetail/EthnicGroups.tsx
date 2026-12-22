'use client';

import { useMemo, useState } from 'react';
import BlurCard from 'src/components/BlurCard';
import ChartTagList from 'src/components/charts/ChartTagList';
import ChartToolbar from 'src/components/charts/ChartToolbar';
import { TNationEthnicData } from 'src/hooks/useNationStatistic';
import useI18n from 'src/hooks/useI18n';
import { fill, formatDecimal, formatNumber } from 'src/services/utils/i18n';
import { TLocale, TMessages } from 'src/types/i18n';
import { formatPopulation, getNationColor } from 'src/services/utils';
import { TBarChartData, TPieChartData } from 'src/types/global';
import EthnicGroupChart from './EthnicGroupChart';

type TProps = {
  ethnics: TNationEthnicData[];
};

export type TEthnicChartOption =
  | 'cells'
  | 'population'
  | 'economy'
  | 'pop-per-cell'
  | 'eco-per-person';

const CHART_OPTIONS: { key: TEthnicChartOption; label: keyof TMessages['charts'] }[] = [
  { key: 'cells', label: 'area' },
  { key: 'population', label: 'population' },
  { key: 'economy', label: 'economy' },
  { key: 'pop-per-cell', label: 'density' },
  { key: 'eco-per-person', label: 'ecoPerPerson' },
];

function formatValue(key: TEthnicChartOption, value: number, locale: TLocale): string {
  switch (key) {
    case 'population':
      return formatPopulation(value, locale);
    case 'economy':
      return formatPopulation(value, locale);
    case 'cells':
      return formatNumber(Math.round(value), locale);
    case 'pop-per-cell':
      return formatDecimal(value, 1, locale);
    case 'eco-per-person':
      return formatDecimal(value, 4, locale);
  }
}

export default function EthnicGroups({ ethnics }: TProps) {
  const { locale, t } = useI18n();
  const [activeChart, setActiveChart] = useState<TEthnicChartOption>('cells');
  const [showData, setShowData] = useState(false);

  const legend = useMemo(
    () =>
      ethnics.map((item) => ({
        label: item.name,
        color: getNationColor(item.id),
      })),
    [ethnics]
  );

  const { cellPie, populationPie, economyPie, popPerCell, ecoPerPerson } = useMemo(() => {
    const cPie: Array<TPieChartData & { cells: number; ethnicName: string }> = [];
    const pPie: Array<TPieChartData & { ethnicName: string }> = [];
    const ePie: Array<TPieChartData & { ethnicName: string }> = [];
    const ppc: TBarChartData[] = [];
    const epp: TBarChartData[] = [];

    ethnics.forEach((item) => {
      const color = getNationColor(item.id);
      cPie.push({
        label: item.name,
        value: item.area,
        color,
        cells: item.count,
        ethnicName: item.name,
      });
      pPie.push({ label: item.name, value: item.population, color, ethnicName: item.name });
      ePie.push({ label: item.name, value: item.economy, color, ethnicName: item.name });
      ppc.push({ label: item.name, value: item.population / Math.max(1, item.area), color });
      epp.push({ label: item.name, value: item.economy / Math.max(1, item.population), color });
    });

    return {
      cellPie: cPie,
      populationPie: pPie,
      economyPie: ePie,
      popPerCell: ppc,
      ecoPerPerson: epp,
    };
  }, [ethnics]);

  const activeData = useMemo(() => {
    switch (activeChart) {
      case 'cells':
        return cellPie;
      case 'population':
        return populationPie;
      case 'economy':
        return economyPie;
      case 'pop-per-cell':
        return popPerCell;
      case 'eco-per-person':
        return ecoPerPerson;
    }
  }, [activeChart, cellPie, populationPie, economyPie, popPerCell, ecoPerPerson]);

  if (ethnics.length === 0) {
    return (
      <BlurCard title={t.charts.ethnicGroups}>
        <p className="text-muted-foreground py-2 text-center">{t.charts.noEthnics}</p>
      </BlurCard>
    );
  }

  return (
    <BlurCard title={t.charts.ethnicGroups} containerProps={{ className: 'space-y-4' }}>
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
      <EthnicGroupChart
        activeChart={activeChart}
        cellPie={cellPie}
        populationPie={populationPie}
        economyPie={economyPie}
        popPerCell={popPerCell}
        ecoPerPerson={ecoPerPerson}
      />
    </BlurCard>
  );
}
