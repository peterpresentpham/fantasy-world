import { TCell } from 'src/types/global';

/** Land cells per nation, in cell order. */
export function groupLandByNation(cells: TCell[]) {
  const byNation = new Map<number, number[]>();
  for (const cell of cells) {
    if (cell.isWater || cell.isLake || cell.nationId === null || cell.nationId < 0) continue;
    const ids = byNation.get(cell.nationId);
    if (ids) ids.push(cell.id);
    else byNation.set(cell.nationId, [cell.id]);
  }
  return byNation;
}

/** How many neighbouring land cells two nations share: nation → other nation → count. */
export function measureSharedBorders(cells: TCell[]) {
  const borders = new Map<number, Map<number, number>>();
  for (const cell of cells) {
    const own = cell.nationId;
    if (cell.isWater || cell.isLake || own === null || own < 0) continue;
    for (const id of cell.neighbors) {
      const other = cells[id];
      if (other.isWater || other.isLake || other.nationId === null || other.nationId < 0) continue;
      if (other.nationId === own) continue;
      const shared = borders.get(own) ?? new Map<number, number>();
      shared.set(other.nationId, (shared.get(other.nationId) ?? 0) + 1);
      borders.set(own, shared);
    }
  }
  return borders;
}

/** The neighbour with the longest common border, or null for a nation that touches no other. */
export function findMainRival(
  nationId: number,
  borders: ReadonlyMap<number, ReadonlyMap<number, number>>
) {
  let rival: number | null = null;
  let longest = 0;
  for (const [id, length] of borders.get(nationId) ?? []) {
    if (length > longest || (length === longest && rival !== null && id < rival)) {
      rival = id;
      longest = length;
    }
  }
  return rival;
}

/** Cells in the order a walk from `startId` reaches them; only cells that pass `isOpen` count. */
export function orderByDistance(
  cells: TCell[],
  startIds: number[],
  isOpen: (cell: TCell) => boolean
) {
  const seen = new Uint8Array(cells.length);
  const order = [...startIds];
  for (const id of startIds) seen[id] = 1;
  for (let index = 0; index < order.length; index += 1) {
    for (const id of cells[order[index]].neighbors) {
      if (seen[id] === 1 || !isOpen(cells[id])) continue;
      seen[id] = 1;
      order.push(id);
    }
  }
  return order;
}
