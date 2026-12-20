import { TCell, TDelaunayMesh, TNation } from 'src/types/global';
import { TWorldHistory } from 'src/types/lore';
import { getOwnersAt, NO_OWNER } from './history';

/** Economic hubs grow up some time after their nation is founded. */
const HUB_AGE = 120;

/** The world as it stood in `year`: same land, the owners and capitals of that time. */
export function createPastMesh(
  mesh: TDelaunayMesh,
  history: TWorldHistory,
  year: number
): TDelaunayMesh {
  const owners = getOwnersAt(history, year);
  const realmCapitals = new Set(
    history.lostRealms
      .filter(({ foundedYear, fallenYear }) => foundedYear <= year && year < fallenYear)
      .map(({ capitalCellId }) => capitalCellId)
  );
  const cells = mesh.cells.map((cell): TCell => {
    const ownerId = owners[cell.id] === NO_OWNER ? null : owners[cell.id];
    const isHeld = ownerId !== null && ownerId === cell.nationId;
    const founded = isHeld ? (history.foundedYears.get(ownerId) ?? 0) : 0;
    return {
      ...cell,
      nationId: ownerId,
      provinceId: null,
      isCapital: realmCapitals.has(cell.id) || (cell.isCapital && isHeld),
      isEconomicHub: cell.isEconomicHub && isHeld && year >= founded + HUB_AGE,
    };
  });
  const lostNations = history.lostRealms.map(
    ({ id, name, capitalCellId }): TNation => ({
      id,
      name,
      populationMultiplier: 1,
      economyMultiplier: 1,
      capitalCellId,
      capitalCoords: mesh.cells[capitalCellId].site,
      economicHubIds: [],
      economicHubPoints: [],
    })
  );
  return { ...mesh, cells, nations: [...mesh.nations, ...lostNations] };
}
