'use client';

import BlurCard from 'src/components/BlurCard';
import PopulationChart from 'src/components/HistoryTimeline/PopulationChart';
import { PRESENT_YEAR } from 'src/configs/map/lore';
import useI18n from 'src/hooks/useI18n';
import useNationPopulationSeries from 'src/hooks/useNationPopulationSeries';
import { TWorldLore } from 'src/types/lore';

type TProps = {
  lore: TWorldLore;
  nationId: number;
};

/** How many people the nation had on its land, from its founding to today. */
export default function NationPopulationHistory({ lore, nationId }: TProps) {
  const { t } = useI18n();
  const series = useNationPopulationSeries(lore, nationId);
  if (!series) return null;
  return (
    <BlurCard title={t.timelinePopulation.nationTitle}>
      <PopulationChart
        series={series}
        year={PRESENT_YEAR}
        label={t.timelinePopulation.nationLabel}
        withYear
      />
    </BlurCard>
  );
}
