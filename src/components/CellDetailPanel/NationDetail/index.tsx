'use client';

import BlurCard from 'src/components/BlurCard';
import TerrainStatistic from 'src/components/TerrainStatistic';
import { TDelaunayMesh, TNation } from 'src/types/global';
import { TNationData } from 'src/hooks/useNationStatistic';
import useWorldLore from 'src/hooks/useWorldLore';
import { formatPopulation } from 'src/services/utils';
import EthnicGroups from './EthnicGroups';
import NationLore from './NationLore';
import NationMiniMap from './NationMiniMap';
import NationPopulation from './NationPopulation';

type TProps = {
  nation: TNation;
  data: TNationData;
  mesh: TDelaunayMesh;
};

export default function NationDetail({ nation, data, mesh }: TProps) {
  const worldLore = useWorldLore();
  const lore = worldLore?.nations.get(nation.id);
  return (
    <>
      <NationMiniMap nationId={nation.id} mesh={mesh} />
      <div className="grid grid-cols-2 gap-3 @xl:grid-cols-4">
        <BlurCard title="Population">
          <p className="mt-1 text-lg font-bold break-words text-cyan-300">
            {formatPopulation(data.population)}
          </p>
          <p className="text-muted-foreground text-xs">
            {(data.population / data.cells.length).toFixed(1)} / cell
          </p>
        </BlurCard>
        <BlurCard title="Economy">
          <p className="fantasy-text-gold mt-1 text-lg font-bold break-words">
            {formatPopulation(data.economy)}
          </p>
          <p className="text-muted-foreground text-xs">
            {(data.economy / Math.max(1, data.population)).toFixed(2)} / person
          </p>
        </BlurCard>
        <BlurCard title="Capital">
          <p className="mt-1 text-base font-medium">
            {nation.capitalCellId !== null && lore ? lore.capitalName : 'None'}
          </p>
        </BlurCard>
        <BlurCard title="Economic Hubs">
          <p className="mt-1 text-base font-medium">
            {nation.economicHubIds.length > 0 ? nation.economicHubIds.length : 'None'}
          </p>
        </BlurCard>
      </div>
      {worldLore && lore && (
        <NationLore
          lore={lore}
          events={worldLore.history.events.filter(({ ownerIds }) => ownerIds.includes(nation.id))}
        />
      )}
      <div className="grid grid-cols-1 gap-4 @2xl:grid-cols-2">
        <TerrainStatistic title="Landform" data={data.landforms} />
        <TerrainStatistic title="Biome" data={data.biomes} />
      </div>
      <NationPopulation provinces={data.provinces} />
      <EthnicGroups ethnics={data.ethnics} />
    </>
  );
}
