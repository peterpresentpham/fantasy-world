import { BIOME_CONFIG, LANDFORM_CONFIG } from 'src/configs/map/landform-biome';
import { TBiome, TLandform, TPieChartData } from 'src/types/global';
import useI18n from 'src/hooks/useI18n';
import { fill, formatNumber } from 'src/services/utils/i18n';
import BlurCard from './BlurCard';
import PieChart from './charts/PieChart';

interface TStatistic {
  terrain: string;
  count: number;
  percent: number;
}

interface TProps {
  data: TStatistic[];
  title?: string;
}

export default function TerrainStatistic({ data, title }: TProps) {
  const { locale, t } = useI18n();
  const pieData: Array<TPieChartData & { type: string; cellCount: number; icon: string }> =
    data.map((item) => {
      const landformKey = item.terrain as TLandform;
      const biomeKey = item.terrain as TBiome;
      const landform = LANDFORM_CONFIG[landformKey];
      const biome = BIOME_CONFIG[biomeKey];

      if (landform) {
        return {
          type: item.terrain,
          label: t.landform[landformKey],
          value: item.percent,
          color: landform.color,
          cellCount: item.count,
          icon: landform.icon,
        };
      }

      if (biome) {
        return {
          type: item.terrain,
          label: t.biome[biomeKey],
          value: item.percent,
          color: biome.color,
          cellCount: item.count,
          icon: biome.icon,
        };
      }

      return {
        type: item.terrain,
        label: item.terrain,
        value: item.percent,
        color: '#64748b',
        cellCount: item.count,
        icon: '🌿',
      };
    });

  return (
    <BlurCard title={title ?? t.ethnicDetail.terrain}>
      <div className="mt-2 flex justify-center">
        <PieChart
          data={pieData}
          renderTooltip={(tooltip) => (
            <div className="w-25">
              <div className="font-semibold">
                {tooltip.label} {tooltip.datum.icon}
              </div>
              <div>
                {fill(t.charts.cellsValue, {
                  value: formatNumber(tooltip.datum.cellCount, locale),
                })}
              </div>
              <div>{fill(t.ethnicDetail.percent, { value: tooltip.percent })}</div>
            </div>
          )}
        />
      </div>
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        {pieData.map((item) => (
          <div
            key={`terrain-legend-${item.type}`}
            className="border-border bg-muted/60 text-foreground inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px]"
          >
            <span
              className="inline-block size-2 rounded-full"
              style={{ backgroundColor: item.color }}
            />
            <span>{item.label}</span>
          </div>
        ))}
      </div>
    </BlurCard>
  );
}
