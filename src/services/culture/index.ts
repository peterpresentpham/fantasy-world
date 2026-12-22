import { CAPACITY, CULTURE_STEP, RELIGION, TECH, TECH_FIELDS } from 'src/configs/map/culture';
import { cellAreaKm2 } from 'src/services/geopolitics/demography';
import { NO_OWNER } from 'src/services/lore/history';
import { getPopulationFactors } from 'src/services/lore/populationHistory';
import { fill } from 'src/services/utils/i18n';
import { createSeededRandom } from 'src/services/utils/math';
import { TCapacity, TReligion, TWorldCulture } from 'src/types/culture';
import { TMesh } from 'src/types/global';
import { TMessages } from 'src/types/i18n';
import { THistoryEvent, TPopulationTrend, TWorldHistory } from 'src/types/lore';
import { createCapacityModel, fillCapacities, getCapacities } from './capacity';
import { createFolkBeliefs } from './folk';
import {
  cellsWithin,
  distance,
  foundReligion,
  splitReligion,
  spreadReligions,
  TReligionState,
} from './religion';
import { advanceTechnology, createOwnerMeasure, FIELD_COUNT } from './technology';

type TCultureInputs = {
  mesh: TMesh;
  history: TWorldHistory;
  population: TPopulationTrend;
  seed: string;
  t: TMessages;
};

/**
 * Faiths and knowledge through history, on top of who held the land and how many people lived on
 * it. Faiths are founded only in crowded cities and walk along the people; knowledge grows with
 * people, towns and trade, passes to neighbours and is lost in hard times. Same seed, same story.
 */
export function createWorldCulture({ mesh, history, population, seed, t }: TCultureInputs): {
  culture: TWorldCulture;
  capacity: TCapacity;
  events: THistoryEvent[];
} {
  const { cells, nations, ethnics } = mesh;
  const { presentYear, lostRealms, wars } = history;
  const random = createSeededRandom(`${seed}:culture`);
  const capacity = createCapacityModel(cells, nations, history);
  const room = new Float64Array(cells.length);
  const { beliefs, folkOfEthnic } = createFolkBeliefs(cells, ethnics, seed, t);
  const beliefById = new Map(beliefs.map((belief) => [belief.id, belief]));
  const events: THistoryEvent[] = [];

  const nameOf = new Map<number, string>([
    ...nations.map((n): [number, string] => [n.id, n.name]),
    ...lostRealms.map((r): [number, string] => [r.id, r.name]),
  ]);
  const seatOf = new Map<number, number>([
    ...nations.flatMap((n): [number, number][] =>
      n.capitalCellId === null ? [] : [[n.id, n.capitalCellId]]
    ),
    ...lostRealms.map((r): [number, number] => [r.id, r.capitalCellId]),
  ]);

  // A step from cell to cell is the side of an average cell; faiths walk so many km a year
  let landArea = 0;
  let landCells = 0;
  for (const cell of cells) {
    if (cell.isWater) continue;
    landArea += cellAreaKm2(cell);
    landCells += 1;
  }
  const stepKm = Math.sqrt(landArea / Math.max(1, landCells));
  const passes = Math.max(1, Math.round((RELIGION.spreadKmPerYear * CULTURE_STEP) / stepKm));
  const cityReach = Math.max(1, Math.round(RELIGION.cityReachKm / stepKm));

  const state: TReligionState = {
    religions: [],
    current: new Int32Array(cells.length).fill(-1),
    changes: cells.map(() => []),
    split: new Set(),
  };
  const techYears: number[] = [];
  for (let year = history.startYear; year <= presentYear; year += CULTURE_STEP)
    techYears.push(year);
  const techLevels = new Map<number, Float32Array>();
  const latest = new Map<number, Float32Array>();
  const peopleBefore = new Map<number, number>();
  const firstKnown = TECH_FIELDS.map(() => 0);

  const owners = new Int32Array(cells.length).fill(NO_OWNER);
  // Every change of hands in one list, oldest first, walked once through the years
  const handovers = history.ownerChanges
    .flatMap((changes, cellId) => changes.map(({ year, ownerId }) => ({ year, cellId, ownerId })))
    .sort((a, b) => a.year - b.year || a.cellId - b.cellId);
  let nextHandover = 0;
  const measureOwners = createOwnerMeasure(cells, stepKm);
  const people = new Float64Array(cells.length);
  let courtFaith = new Map<number, number>();

  techYears.forEach((year, step) => {
    const previousOwners = owners.slice();
    while (nextHandover < handovers.length && handovers[nextHandover].year <= year) {
      const { cellId, ownerId } = handovers[nextHandover];
      owners[cellId] = ownerId;
      nextHandover += 1;
    }
    // People grow with what the land holds under the farming and ships of the step before
    const factors = getPopulationFactors(population, presentYear, year);
    fillCapacities(capacity, owners, (owner) => latest.get(owner) ?? null, year, room);
    for (let id = 0; id < cells.length; id += 1) {
      people[id] = (cells[id].population * factors[id] * room[id]) / CAPACITY.typical;
    }
    const stats = measureOwners(owners, people);
    const seatNow = (owner: number) => {
      const seat = seatOf.get(owner);
      return seat !== undefined && owners[seat] === owner ? seat : undefined;
    };
    const faithOfCourts = () => {
      const faiths = new Map<number, number>();
      for (const owner of stats.keys()) {
        const seat = seatNow(owner);
        if (seat !== undefined) faiths.set(owner, state.current[seat]);
      }
      return faiths;
    };
    const foundedHere = new Set<number>();

    // A crowded city with no faith of its own may found one
    const founded = state.religions.filter(({ parentId }) => parentId === null).length;
    if (year >= RELIGION.firstYear && year <= RELIGION.lastYear && founded < RELIGION.maxFounded) {
      for (const owner of [...stats.keys()].sort((a, b) => a - b)) {
        const seat = seatNow(owner);
        if (seat === undefined || state.current[seat] >= 0) continue;
        if (state.religions.length >= RELIGION.maxReligions) break;
        const crowd = cellsWithin(cells, seat, cityReach).reduce((sum, id) => sum + people[id], 0);
        if (crowd < RELIGION.foundingPeople) continue;
        const near = state.religions.some(
          (r) => distance(cells, r.holyCellId, seat) < RELIGION.holyDistance
        );
        if (near || random() >= RELIGION.foundingChance) continue;
        const ethnicId = cells[seat].ethnicId;
        const folkId = ethnicId === null ? undefined : folkOfEthnic.get(ethnicId);
        const religion = foundReligion(state, {
          cells,
          cellId: seat,
          year,
          folk: folkId === undefined ? undefined : beliefById.get(folkId),
          parent: null,
          seed,
          random,
          t,
        });
        foundedHere.add(owner);
        events.push(foundingEvent(religion, owner, t));
      }
    }

    courtFaith = faithOfCourts();
    for (let pass = 0; pass < passes && state.religions.length > 0; pass += 1) {
      spreadReligions(state, { cells, owners, people, stateFaith: courtFaith, random, year });
    }

    // A faith grown wide and old splits at a far city
    const heldCells = new Int32Array(state.religions.length);
    for (const religionId of state.current) if (religionId >= 0) heldCells[religionId] += 1;
    for (const religion of [...state.religions]) {
      if (state.split.has(religion.id) || state.religions.length >= RELIGION.maxReligions) continue;
      if (year - religion.foundedYear < RELIGION.schismAge) continue;
      if (heldCells[religion.id] < RELIGION.schismShare * landCells) continue;
      const far = [...stats.keys()]
        .map((owner) => seatNow(owner))
        .filter((seat): seat is number => seat !== undefined && state.current[seat] === religion.id)
        .map((seat) => ({ seat, away: distance(cells, seat, religion.holyCellId) }))
        .filter(({ away }) => away >= RELIGION.schismDistance)
        .sort((a, b) => b.away - a.away || a.seat - b.seat)[0];
      if (!far) continue;
      const offshoot = splitReligion(state, cells, religion, {
        cellId: far.seat,
        year,
        folk: undefined,
        seed,
        random,
        t,
      });
      const owner = owners[far.seat];
      foundedHere.add(owner);
      events.push({
        year,
        kind: 'religion',
        title: fill(t.culture.schismTitle, { religion: offshoot.name, parent: religion.name }),
        text: fill(t.culture.schismText, {
          holy: religion.holyCityName,
          city: offshoot.holyCityName,
        }),
        ownerIds: [owner],
      });
    }

    // A court that takes up a faith
    const before = courtFaith;
    courtFaith = faithOfCourts();
    for (const [owner, faith] of courtFaith) {
      if (faith < 0 || foundedHere.has(owner) || !before.has(owner)) continue;
      if (before.get(owner) === faith) continue;
      events.push({
        year,
        kind: 'religion',
        title: fill(t.culture.convertTitle, {
          owner: nameOf.get(owner) ?? '',
          religion: state.religions[faith].name,
        }),
        text: fill(t.culture.convertText, { owner: nameOf.get(owner) ?? '' }),
        ownerIds: [owner],
      });
    }

    // Knowledge
    const next = new Map<number, Float32Array>();
    for (const [owner, own] of stats) {
      const levels = latest.get(owner) ?? inheritedLevels(owner, previousOwners, owners, latest);
      const neighbourLevels = [...own.neighbours]
        .map((other) => latest.get(other))
        .filter((levels): levels is Float32Array => levels !== undefined);
      const lostShare = 1 - own.people / Math.max(1, peopleBefore.get(owner) ?? own.people);
      const advanced = advanceTechnology(
        levels,
        {
          stats: own,
          wars: wars.filter(
            (w) => w.year <= year && (w.attackerId === owner || w.defenderId === owner)
          ).length,
          organisedFaith: (courtFaith.get(owner) ?? -1) >= 0,
        },
        neighbourLevels,
        lostShare
      );
      next.set(owner, advanced);
      peopleBefore.set(owner, own.people);
      TECH_FIELDS.forEach((field, index) => {
        const level = Math.floor(advanced[index]);
        if (level <= firstKnown[index] || level < 1) return;
        firstKnown[index] = level;
        const invention = t.culture.inventions[field][level - 1];
        events.push({
          year,
          kind: 'invention',
          title: fill(t.culture.inventionTitle, { owner: nameOf.get(owner) ?? '', invention }),
          text: fill(t.culture.inventionText, { invention }),
          ownerIds: [owner],
        });
      });
      let samples = techLevels.get(owner);
      if (!samples) {
        samples = new Float32Array(techYears.length * FIELD_COUNT).fill(Number.NaN);
        techLevels.set(owner, samples);
      }
      samples.set(advanced, step * FIELD_COUNT);
    }
    latest.clear();
    for (const [owner, levels] of next) latest.set(owner, levels);
  });

  const culture: TWorldCulture = {
    religions: state.religions,
    folkBeliefs: beliefs,
    folkOfEthnic,
    religionChanges: state.changes,
    techYears,
    techLevels,
  };
  capacity.present = getCapacities(capacity, history, culture, presentYear);
  return { culture, capacity, events };
}

/** A new owner keeps most of what the realm it broke away from knew, or starts with nothing. */
function inheritedLevels(
  owner: number,
  previousOwners: Int32Array,
  owners: Int32Array,
  latest: Map<number, Float32Array>
): Float32Array {
  const count = new Map<number, number>();
  owners.forEach((current, cellId) => {
    const before = previousOwners[cellId];
    if (current === owner && before >= 0 && before !== owner) {
      count.set(before, (count.get(before) ?? 0) + 1);
    }
  });
  const [from] = [...count].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0] ?? [];
  const levels = from === undefined ? undefined : latest.get(from);
  return levels ? levels.map((level) => level * TECH.inherited) : new Float32Array(FIELD_COUNT);
}

function foundingEvent(religion: TReligion, owner: number, t: TMessages): THistoryEvent {
  return {
    year: religion.foundedYear,
    kind: 'religion',
    title: fill(t.culture.foundedTitle, { religion: religion.name, city: religion.holyCityName }),
    text: fill(t.culture.foundedText, {
      city: religion.holyCityName,
      deity: religion.deity,
      tenet: religion.tenet,
    }),
    ownerIds: [owner],
  };
}
