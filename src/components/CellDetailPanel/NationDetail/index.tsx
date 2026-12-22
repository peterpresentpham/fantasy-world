'use client';

import BlurCard from 'src/components/BlurCard';
import TerrainStatistic from 'src/components/TerrainStatistic';
import { TDelaunayMesh, TNation } from 'src/types/global';
import { TNationData } from 'src/hooks/useNationStatistic';
import useWorldLore from 'src/hooks/useWorldLore';
import { cellAreaKm2 } from 'src/services/geopolitics/demography';
import { formatPopulation } from 'src/services/utils';
import { fill, formatNumber } from 'src/services/utils/i18n';
import EthnicGroups from './EthnicGroups';
import NationCulture from './NationCulture';
import NationLore from './NationLore';
import NationMiniMap from './NationMiniMap';
import NationPopulation from './NationPopulation';
import NationPopulationHistory from './NationPopulationHistory';
import useI18n from 'src/hooks/useI18n';

type TProps = {
  nation: TNation;
  data: TNationData;
  mesh: TDelaunayMesh;
};

export default function NationDetail({ nation, data, mesh }: TProps) {
  const { locale, t } = useI18n();
  const worldLore = useWorldLore();
  const lore = worldLore?.nations.get(nation.id);
  const area = data.cells.reduce((sum, cell) => sum + cellAreaKm2(cell), 0);
  return (
    <>
      <NationMiniMap nationId={nation.id} mesh={mesh} />
      <div className="grid grid-cols-2 gap-3 @xl:grid-cols-4">
        <BlurCard title={t.detail.population}>
          <p className="mt-1 text-lg font-bold break-words text-cyan-300">
            {formatPopulation(data.population, locale)}
          </p>
          <p className="text-muted-foreground text-xs">
            {fill(t.detail.perKm2, {
              value: formatNumber(data.population / Math.max(1, area), locale, {
                maximumFractionDigits: 1,
                minimumFractionDigits: 1,
              }),
              area: formatNumber(Math.round(area), locale),
            })}
          </p>
        </BlurCard>
        <BlurCard title={t.detail.economy}>
          <p className="fantasy-text-gold mt-1 text-lg font-bold break-words">
            {formatPopulation(data.economy, locale)}
          </p>
          <p className="text-muted-foreground text-xs">
            {fill(t.detail.perPerson, {
              value: formatNumber(data.economy / Math.max(1, data.population), locale, {
                maximumFractionDigits: 2,
                minimumFractionDigits: 2,
              }),
            })}
          </p>
        </BlurCard>
        <BlurCard title={t.detail.capital}>
          <p className="mt-1 text-base font-medium">
            {nation.capitalCellId !== null && lore ? lore.capitalName : t.detail.none}
          </p>
        </BlurCard>
        <BlurCard title={t.detail.hubs}>
          <p className="mt-1 text-base font-medium">
            {nation.economicHubIds.length > 0 ? nation.economicHubIds.length : t.detail.none}
          </p>
        </BlurCard>
      </div>
      {worldLore && lore && (
        <NationLore
          lore={lore}
          events={worldLore.history.events.filter(({ ownerIds }) => ownerIds.includes(nation.id))}
        />
      )}
      {worldLore && <NationPopulationHistory lore={worldLore} nationId={nation.id} />}
      {worldLore && (
        <NationCulture nation={nation} cells={data.cells} culture={worldLore.culture} />
      )}
      <div className="grid grid-cols-1 gap-4 @2xl:grid-cols-2">
        <TerrainStatistic title={t.detail.landform} data={data.landforms} />
        <TerrainStatistic title={t.detail.biome} data={data.biomes} />
      </div>
      <NationPopulation provinces={data.provinces} />
      <EthnicGroups ethnics={data.ethnics} />
    </>
  );
}
