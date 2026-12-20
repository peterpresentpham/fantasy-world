import { TCell, TNation } from 'src/types/global';
import { buildRoadEdgeKey, findLogisticsRoute } from './routeFinder';

/** The cheapest land roads from each capital to its nation's economic hubs, as cell paths. */
export function buildNationRoads(cells: TCell[], nations: TNation[]): number[][] {
  const roads: number[][] = [];
  for (const nation of nations) {
    if (nation.capitalCellId === null) continue;
    // Later roads of a nation join the earlier ones where that is cheaper
    const built = new Set<string>();
    for (const hubId of nation.economicHubIds) {
      if (hubId === nation.capitalCellId || !cells[hubId]) continue;
      const route = findLogisticsRoute({
        cells,
        startCellId: nation.capitalCellId,
        goalCellId: hubId,
        roadEdges: built,
      });
      if (!route) continue;
      roads.push(route.pathCellIds);
      for (const key of buildRoadEdgeKey(route.pathCellIds)) built.add(key);
    }
  }
  return roads;
}
