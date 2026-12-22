'use client';

import { useMemo } from 'react';
import { useMapContext } from 'src/contexts/map.context';
import { POPULATION_SERIES_STEP } from 'src/configs/map/lore';
import { getPeopleFactors } from 'src/services/culture/capacity';
import { getWorldPopulationSeries } from 'src/services/lore/populationHistory';
import { TWorldLore } from 'src/types/lore';

export type TPopulationSeries = { years: number[]; values: number[] };

/** People in the world every `POPULATION_SERIES_STEP` years, from the first year to today. */
export default function usePopulationSeries(lore: TWorldLore | null): TPopulationSeries | null {
  const { mesh } = useMapContext();
  return useMemo(() => {
    if (!lore) return null;
    const { startYear, presentYear } = lore.history;
    const years: number[] = [];
    for (let year = startYear; year < presentYear; year += POPULATION_SERIES_STEP) years.push(year);
    years.push(presentYear);
    const values = getWorldPopulationSeries(
      mesh.cells,
      (year) => getPeopleFactors(lore, year),
      years
    );
    return { years, values };
  }, [lore, mesh.cells]);
}
