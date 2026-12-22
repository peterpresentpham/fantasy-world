'use client';

import { useMemo } from 'react';
import { useMapContext } from 'src/contexts/map.context';
import { NATION_SERIES_STEP } from 'src/configs/map/lore';
import { getPeopleFactors } from 'src/services/culture/capacity';
import { getOwnersAt } from 'src/services/lore/history';
import { TWorldLore } from 'src/types/lore';
import { TPopulationSeries } from './usePopulationSeries';

/** People of one nation, on the land it held in each year, from its founding to today. */
export default function useNationPopulationSeries(
  lore: TWorldLore | null,
  nationId: number
): TPopulationSeries | null {
  const { mesh } = useMapContext();
  return useMemo(() => {
    if (!lore) return null;
    const { presentYear } = lore.history;
    const founded = lore.history.foundedYears.get(nationId);
    if (founded === undefined) return null;
    const start = Math.floor(founded / NATION_SERIES_STEP) * NATION_SERIES_STEP;
    const years: number[] = [];
    for (let year = start; year < presentYear; year += NATION_SERIES_STEP) years.push(year);
    years.push(presentYear);
    const values = years.map((year) => {
      const owners = getOwnersAt(lore.history, year);
      const factors = getPeopleFactors(lore, year);
      let people = 0;
      for (const cell of mesh.cells) {
        if (owners[cell.id] === nationId) people += cell.population * factors[cell.id];
      }
      return Math.round(people);
    });
    return { years, values };
  }, [lore, nationId, mesh.cells]);
}
