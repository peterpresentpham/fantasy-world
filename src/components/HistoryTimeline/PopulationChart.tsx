'use client';

import { TPopulationSeries } from 'src/hooks/usePopulationSeries';
import useI18n from 'src/hooks/useI18n';
import { fill } from 'src/services/utils/i18n';
import { formatCount } from 'src/services/utils/worldSummary';

type TProps = {
  series: TPopulationSeries;
  year: number;
  /** names the chart for screen readers */
  label: string;
  /** write the year next to the number, for a chart away from the timeline */
  withYear?: boolean;
};

const WIDTH = 100;
const HEIGHT = 24;

/** A small area chart of people through the years, with the year on screen marked. */
export default function PopulationChart({ series, year, label, withYear = false }: TProps) {
  const { locale, t } = useI18n();
  const { years, values } = series;
  const first = years[0];
  const last = years[years.length - 1];
  const max = Math.max(1, ...values);
  const x = (value: number) => ((value - first) / Math.max(1, last - first)) * WIDTH;
  const y = (value: number) => HEIGHT - (value / max) * (HEIGHT - 2);
  const line = years.map((at, index) => `${x(at).toFixed(2)},${y(values[index]).toFixed(2)}`);
  const area = `M0,${HEIGHT} L${line.join(' L')} L${WIDTH},${HEIGHT} Z`;
  // The nearest point at or before the year on screen
  const index = Math.max(
    0,
    years.findLastIndex((at) => at <= year)
  );
  const peak = values.indexOf(Math.max(...values));

  return (
    <div className="flex items-center gap-2">
      <svg
        role="img"
        aria-label={label}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="none"
        className="h-6 min-w-0 flex-1"
      >
        <path d={area} className="fill-primary/25" />
        <polyline
          points={line.join(' ')}
          fill="none"
          className="stroke-primary"
          strokeWidth={1}
          vectorEffect="non-scaling-stroke"
        />
        <line
          x1={x(years[index])}
          x2={x(years[index])}
          y1={0}
          y2={HEIGHT}
          className="stroke-foreground/70"
          strokeWidth={1}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <p className="text-muted-foreground shrink-0 text-right text-xs tabular-nums">
        <span className="text-foreground">
          {withYear
            ? fill(t.timelinePopulation.at, {
                year: years[index],
                value: formatCount(values[index], locale),
              })
            : fill(t.timelinePopulation.value, { value: formatCount(values[index], locale) })}
        </span>
        <br />
        {fill(t.timelinePopulation.peak, {
          value: formatCount(values[peak], locale),
          year: years[peak],
        })}
      </p>
    </div>
  );
}
