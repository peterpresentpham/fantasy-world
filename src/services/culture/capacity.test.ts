import { CAPACITY } from 'src/configs/map/culture';
import { TCapacity } from 'src/types/culture';
import { describe, expect, it } from 'vitest';
import { fillCapacities, getCellCapacity } from './capacity';

// Cells 0–2 lie on the home island (landmass 0) of owner 7; cell 3 is across the sea
const capacity: TCapacity = {
  landmass: Int32Array.from([0, 0, 0, 1]),
  homeMass: new Map([[7, 0]]),
  cityFounded: Float64Array.from([Number.NaN, 400, Number.NaN, Number.NaN]),
  realmSeats: new Map([[2, { foundedYear: 100, fallenYear: 500 }]]),
  places: [1, 2],
  present: new Float64Array(4).fill(1),
};
const levels = (agriculture: number, navigation: number) =>
  Float32Array.from([agriculture, 0, navigation, 0, 0, 0]);

describe('what the land holds', () => {
  it('is bare farmland without an owner or knowledge', () => {
    expect(getCellCapacity(capacity, 0, -1, null, 900)).toBe(1);
    expect(getCellCapacity(capacity, 0, 7, levels(0, 0), 900)).toBe(1);
  });

  it('grows with each level of farming', () => {
    expect(getCellCapacity(capacity, 0, 7, levels(2, 0), 900)).toBeCloseTo(
      1 + 2 * CAPACITY.farming
    );
  });

  it('fills land across the sea only as ships get better', () => {
    expect(getCellCapacity(capacity, 3, 7, levels(0, 0), 900)).toBeCloseTo(CAPACITY.overseasBase);
    expect(getCellCapacity(capacity, 3, 7, levels(0, 2), 900)).toBeCloseTo(
      CAPACITY.overseasBase + 2 * CAPACITY.overseasPerLevel
    );
    expect(getCellCapacity(capacity, 3, 7, levels(0, 5), 900)).toBeCloseTo(CAPACITY.overseasMax);
  });

  it('lets a city grow to its size after its nation is founded', () => {
    expect(getCellCapacity(capacity, 1, -1, null, 300)).toBeCloseTo(CAPACITY.cityStart);
    const halfway = 400 + CAPACITY.cityGrowthYears / 2;
    expect(getCellCapacity(capacity, 1, -1, null, halfway)).toBeCloseTo(0.5);
    expect(getCellCapacity(capacity, 1, -1, null, 900)).toBe(1);
  });

  it('crowds the seat of a realm while it stands, and empties it after the fall', () => {
    expect(getCellCapacity(capacity, 2, -1, null, 50)).toBe(1);
    expect(getCellCapacity(capacity, 2, -1, null, 300)).toBeCloseTo(CAPACITY.realmSeat);
    const halfway = 500 + CAPACITY.realmSeatFade / 2;
    expect(getCellCapacity(capacity, 2, -1, null, halfway)).toBeCloseTo(
      1 + (CAPACITY.realmSeat - 1) / 2
    );
    expect(getCellCapacity(capacity, 2, -1, null, 900)).toBe(1);
  });

  it('is the same for the whole map at once as cell by cell', () => {
    const owners = Int32Array.from([7, -1, 7, 7]);
    for (const year of [50, 300, 450, 530, 900]) {
      const all = fillCapacities(capacity, owners, () => levels(2, 1), year, new Float64Array(4));
      owners.forEach((owner, id) => {
        const one = getCellCapacity(capacity, id, owner, owner < 0 ? null : levels(2, 1), year);
        expect(all[id]).toBeCloseTo(one, 10);
      });
    }
  });
});
