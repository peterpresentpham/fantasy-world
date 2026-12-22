'use client';

import BlurCard from 'src/components/BlurCard';
import TerrainStatistic from 'src/components/TerrainStatistic';
import { TEthnicData } from 'src/hooks/useEthnicStatistic';
import { cellAreaKm2 } from 'src/services/geopolitics/demography';
import { formatPopulation } from 'src/services/utils';
import { fill, formatDecimal, formatNumber } from 'src/services/utils/i18n';
import { TDelaunayMesh } from 'src/types/global';
import EthnicMiniMap from './EthnicMiniMap';
import EthnicNations from './EthnicNations';
import useI18n from 'src/hooks/useI18n';

type TProps = {
  data: TEthnicData;
  mesh: TDelaunayMesh;
};

export default function EthnicDetail({ data, mesh }: TProps) {
  const { locale, t } = useI18n();
  const area = data.ethnicCells.reduce((sum, cell) => sum + cellAreaKm2(cell), 0);
  return (
    <>
      <EthnicMiniMap ethnicId={data.ethnics.id} mesh={mesh} />
      <div className="grid grid-cols-2 gap-3 @xl:grid-cols-4">
        <BlurCard title={t.detail.population}>
          <p className="mt-1 text-lg font-bold break-words text-cyan-300">
            {formatPopulation(data.totalPopulation, locale)}
          </p>
          <p className="text-muted-foreground text-xs">
            {fill(t.detail.perKm2, {
              value: formatDecimal(data.totalPopulation / Math.max(1, area), 1, locale),
              area: formatNumber(Math.round(area), locale),
            })}
          </p>
        </BlurCard>
        <BlurCard title={t.ethnicDetail.landCells}>
          <p className="text-info mt-1 text-lg font-bold break-words">
            {formatNumber(Math.round(area), locale)}
          </p>
        </BlurCard>
        <BlurCard title={t.ethnicDetail.nationsSpanned}>
          <p className="fantasy-text-gold mt-1 text-lg font-bold break-words">
            {data.nations.length}
          </p>
        </BlurCard>
        <BlurCard title={t.ethnicDetail.avgPerCell}>
          <p className="text-success mt-1 text-lg font-bold break-words">
            {formatDecimal(data.totalPopulation / Math.max(1, area), 1, locale)}
          </p>
        </BlurCard>
      </div>
      <EthnicNations nations={data.nations} />
      <div className="grid grid-cols-1 gap-4 @2xl:grid-cols-2">
        <TerrainStatistic title={t.detail.landform} data={data.landforms} />
        <TerrainStatistic title={t.detail.biome} data={data.biomes} />
      </div>
    </>
  );
}
